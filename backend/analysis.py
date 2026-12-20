"""Case-local suggestions. All outputs are leads for manual inspection."""
import re, os, itertools
from functools import lru_cache

NEURAL = os.getenv("NEURAL") == "1"

SEMANTIC = NEURAL or os.getenv("SEMANTIC") == "1"

@lru_cache
def encoder():
    from sentence_transformers import SentenceTransformer
    return SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")

@lru_cache
def models():
    import spacy
    from transformers import pipeline
    return (spacy.load("en_core_web_sm"),
            encoder(),
            pipeline("text-classification", model="cross-encoder/nli-deberta-v3-small"))

def words(s):
    return set(re.findall(r"[\w-]{3,}",s.lower()))-set("the and was with from about what where when how for show does this that are which have can tell record records".split())

def entities(r):
    names=set(x.strip().lower() for x in r["tags"].split(",") if x.strip())
    if NEURAL:
        names.update(e.text.lower() for e in models()[0](r["text"]).ents if e.label_ in ("PERSON","ORG","GPE","FAC","PRODUCT"))
    return names

def facts(s):
    patterns={"Date":r"\b\d{4}-\d\d-\d\d\b","Description":r"\b(?:red|black|white|blue|brown|green|silver|gold|open|closed|locked|unlocked)\b",
              "Location":r"\b(?:on|in|at|near|by|location:)\s+(?:the )?([a-z ]{2,35})(?=[.,;!]|$)"}
    return {k:{x.lower().strip() for x in re.findall(p,s,re.I)} for k,p in patterns.items()}

def review(c):
    rows=c["items"]
    names={r["id"]:entities(r) for r in rows}
    links=dict(c["links"])
    issues=[]
    tasks=[]
    for a in rows:
        missing=[k for k in ("source","place","date","collector","text") if not a[k]]
        if not a["verified"]: missing.append("source verification")
        if a["kind"] in ("Object","Photograph") and not a.get("photo") and not a.get("mime","").startswith("image/"): missing.append("supporting photograph")
        if missing: tasks.append(a["id"]+" · Check "+", ".join(missing))
    for a,b in itertools.combinations(rows,2):
        x,y=a["id"],b["id"]
        key="|".join(sorted([x,y]))
        shared=names[x]&names[y]
        reasons=["Shared entity: "+v for v in sorted(shared)]
        reasons += [f"Same {k}: {a[k]}" for k in ("source","place","date") if a[k] and a[k].lower()==b[k].lower()]
        if reasons and key not in links:
            links[key]=dict(a=x,b=y,label=reasons[0],why=" · ".join(reasons),status="Suggested")
        if not shared and not (words(a["title"])&words(b["title"])): continue
        fa,fb=facts(a["text"]),facts(b["text"])
        diff=[k for k in fa if fa[k] and fb[k] and fa[k].isdisjoint(fb[k])]
        if a["date"] and b["date"] and a["date"]!=b["date"]: diff.append("Record date")
        if a["place"] and b["place"] and a["place"].lower()!=b["place"].lower(): diff.append("Recorded location")
        if NEURAL and a["text"] and b["text"]:
            result=models()[2](dict(text=a["text"],text_pair=b["text"]),truncation=True,max_length=512)
            if isinstance(result,list): result=result[0]
            if result["label"].lower()=="contradiction" and result["score"]>=.75: diff.append("NLI suggestion")
        if diff:
            issues.append(dict(a=x,b=y,reason=", ".join(diff)))
            tasks.append(f"{x} / {y} · Compare "+", ".join(diff))
    return dict(edges=list(links.values()),issues=issues,tasks=tasks,engine="spaCy + MiniLM + NLI" if NEURAL else "MiniLM + pattern rules" if SEMANTIC else "Keyword retrieval + pattern rules")

def ask(c,q,db):
    if re.search(r"guilt|culprit|perpetrator|suspect|accus|blame|who\b|committ|responsible|liar|lying|stole|thief|criminal|murder|did .+ do it",q,re.I):
        return dict(answer="Attribution is outside this tool. Ask about a documented item or source.",sources=[])
    passages=[]
    for r in c["items"]:
        if not r["source"]: continue
        for part in re.split(r'(?<=[.!?])\s+|\n+',r["text"]):
            for i in range(0,len(part),500):
                passages.append(dict(id=r["id"],source=r["source"],excerpt=part[i:i+500],title=r["title"],verified=r["verified"]))
    scores=[len(words(q)&words(" ".join([p["id"],p["excerpt"],p["title"],p["source"]]))) for p in passages]
    if SEMANTIC and passages:
        vectors=encoder().encode([q]+[p["excerpt"] for p in passages],normalize_embeddings=True)
        if os.getenv("DATABASE_URL"):
            db.execute("CREATE TEMP TABLE chunks(i integer, v vector(384)) ON COMMIT DROP")
            for i,v in enumerate(vectors[1:]):
                db.execute("INSERT INTO chunks VALUES(%s,%s::vector)",(i,str(v.tolist())))
            pairs=db.execute("SELECT i,1-(v <=> %s::vector) FROM chunks",(str(vectors[0].tolist()),)).fetchall()
        else: pairs=enumerate(vectors[1:]@vectors[0])
        for i,score in pairs:
            if score>.38: scores[i]+=float(score)*2
    top=[passages[i] for i in sorted(range(len(scores)),key=lambda i:-scores[i]) if scores[i]>0][:4]
    answer="No matching sourced passage. Try an evidence ID or a specific object."
    if top:
        answer=f'According to {top[0]["id"]} ({top[0]["source"]}), “{top[0]["excerpt"]}”'
    return dict(answer=answer,sources=top)
