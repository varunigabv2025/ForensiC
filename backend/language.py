"""Transparent English extraction. Compare aligned attributes, never infer actors."""
import re
from collections import defaultdict

ALIASES = {
    "cellphone":"phone","smartphone":"phone","handset":"phone","mobile phone":"phone",
    "notebook computer":"laptop","usb stick":"drive","flash drive":"drive",
    "boxes":"crate","box":"crate","container":"crate","carton":"crate","cup":"mug",
    "specimen":"sample","test tube":"vial","refrigerator":"fridge","chiller":"fridge",
    "doorway":"door","shut":"closed","unsealed":"open","sealed":"closed",
    "unlocked":"open","locked":"closed","grey":"gray","parcel":"package",
}
NOUNS=set("bag backpack crate box envelope sample fridge freezer vial phone laptop drive tablet seal folder key card door cabinet locker mug window package safe sculpture painting case badge book gate drawer bottle".split())
COLORS=set("red green blue black white gray silver gold yellow brown orange purple pink navy".split())
OBJECT_ID=re.compile(r"\b[a-z]{1,12}[-_]\d{1,8}\b",re.I)
NUMBERS=dict(zip("zero one two three four five six seven eight nine ten".split(),map(str,range(11))))

def normalize(s):
    s=s.lower()
    for phrase,canonical in ALIASES.items():
        s=re.sub(r"\b"+phrase+r"s?\b",canonical,s)
    return re.sub(r"\b(\w+)s\b",lambda m:m[1] if m[1] in NOUNS else m[0],s)

def extract(text):
    # entity -> (attribute, value, original passage). IDs outrank generic nouns.
    out=defaultdict(list)
    for raw in re.split(r"(?<=[.?!;])\s+|\n+",text):
        s=normalize(raw)
        tokens=re.findall(r"[a-z]+-\d+|[a-z]+|\d+",s)
        ids=set(OBJECT_ID.findall(s))
        if len(ids)>1: continue
        nouns=set(tokens)&NOUNS
        keys=ids or nouns
        for key in keys: out[key].append(("mention",key,raw))
        if len(keys)!=1: continue
        key=next(iter(keys))
        def put(attr,val): out[key].append((attr,val,raw))
        if re.search(r"\b(may|might|possibly|unclear|unknown|perhaps|either)\b",s):continue
        for d in re.findall(r"\b\d{4}-\d\d-\d\d\b",s):put("date",d)
        for match in re.finditer(r"\b(?:(not|never)\s+)?(open|closed|present|absent|missing|intact|broken)\b",s):
            state=match[2].replace("missing","absent")
            if match[1]: state={"open":"closed","closed":"open","present":"absent","absent":"present","intact":"broken","broken":"intact"}[state]
            put("state",state)
        for color in COLORS&set(tokens):
            if not re.search(r"\bnot (?:a )?"+color+r"\b",s):put("color",color)
        for m in re.finditer(r"\b(\d+|"+'|'.join(NUMBERS)+r")\s+(?:wooden |sealed )?([a-z]+)\b",s):
            if m[2] in NOUNS: put("quantity",NUMBERS.get(m[1],m[1]))
        for m in re.finditer(r"\b(?:at|in|near|inside|on) (?:the )?([a-z][\w -]{1,35}?)(?= (?:on|at|in|was|is|and|with) |[.,;!?]|$)",s):
            put("location",m[1].strip())
        for m in re.finditer(r"(-?\d+(?:\.\d+)?)\s*°?\s*(?:c|celsius)\b",s):put("temperature",str(float(m[1]))+" C")
    return out

def compare(a,b):
    shared=sorted(a.keys()&b.keys())
    conflicts=[]
    for entity in shared:
        for attr in ("color","state","location","date","quantity","temperature"):
            left={v:q for k,v,q in a[entity] if k==attr}
            right={v:q for k,v,q in b[entity] if k==attr}
            if len(left)!=1 or len(right)!=1 or left.keys()==right.keys():continue
            x,y=next(iter(left)),next(iter(right))
            if attr=="state" and {x,y} not in ({"open","closed"},{"present","absent"},{"intact","broken"}):continue
            conflicts.append(dict(entity=entity,attribute=attr,left=x,right=y,passages=[left[x],right[y]]))
    return shared,conflicts
