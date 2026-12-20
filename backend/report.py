import math,textwrap,fitz

def pdf(c):
    doc=fitz.open()
    def new():
        nonlocal p,y
        p=doc.new_page(width=595,height=842)
        p.draw_rect((0,0,595,64),fill=(.07,.1,.12))
        p.insert_text((36,39),"ClueGraph    /    "+c["id"]+"    /    SYNTHETIC TRAINING ONLY",fontsize=13,color=(1,.79,.34))
        p.insert_text((36,817),f"Unvalidated training review     |     {len(doc)}",fontsize=9)
        y=92
    p=y=None
    new()
    def line(t,bold=False):
        nonlocal y
        for s in textwrap.wrap(str(t),64 if bold else 85):
            if y>780:new()
            p.insert_text((36,y),s,fontsize=12 if bold else 10,fontname="hebo" if bold else "helv")
            y+=18 if bold else 14
        y+=4
    line(c["title"]+" / "+c["status"]+" / "+c["category"],True)
    line(c["summary"])
    line("Inventory",True)
    for r in c["items"]:
        line(f'{r["id"]}  {r["title"]} | {r["kind"]} | {r["source"] or "source missing"} | '+("Verified" if r["verified"] else "Pending"))
        if r.get("sha"):line("SHA-256 "+r["sha"])
    line("Documented timeline",True)
    for r in sorted(c["items"],key=lambda x:x["date"] or "z"):
        kind="Incomplete" if not r["date"] or not r["source"] else "Claim" if r["kind"]=="Statement" else "Documented"
        line(f'{r["date"] or "Undated"} | {kind} | {r["id"]} | {r["place"]} | {r["title"]}')
    new()
    line("Relationships / teal verified, amber suggested",True)
    n=len(c["items"])
    pts={r["id"]:(295+190*math.cos(i*6.283/n),324+180*math.sin(i*6.283/n)) for i,r in enumerate(c["items"])}
    for e in c["edges"]:
        if e["status"]!="Rejected":p.draw_line(pts[e["a"]],pts[e["b"]],color=(0,.5,.48) if e["status"]=="Verified" else (.9,.6,.12))
    for key,(x,z) in pts.items():p.insert_text((x-16,z),key,fontsize=9)
    y=536
    for e in c["edges"]:line(f'{e["a"]} / {e["b"]} | {e["status"]} | {e["label"]} | {e["why"]}')
    line("Automated suggestions / "+c["engine"],True)
    line("Differences require review. No finding of deception or guilt.")
    for i in c["issues"]:
        line(i["reason"],True)
        for r in c["items"]:
            if r["id"] in (i["a"],i["b"]):line(r["id"]+" "+r["text"])
    line("Scenario analysis / automated hypotheses only",True)
    if not c["scenarios"]:line("No competing sourced observations extracted.")
    for h in c["scenarios"]:
        line(h["title"],True)
        line(h["explanation"])
        line("Support "+", ".join(h["support"])+" | Contrary "+", ".join(h["contrary"]))
        line(h["uncertainty"])
        for gap in h["gaps"]:line(gap)
    line("Review checklist",True)
    for t in c["tasks"]:line(("Reviewed: " if t in c["done"] else "Pending: ")+t)
    line("Notes and audit history",True)
    for t in c["notes"]+c["history"]:line(t)
    return doc.tobytes(deflate=True)
