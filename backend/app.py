import os,json,hashlib,secrets,sqlite3,time,threading,base64,io
from datetime import date as CalendarDate,datetime,timezone
from contextlib import contextmanager
from pathlib import Path
from typing import Literal
from fastapi import FastAPI,Depends,HTTPException,Request,Response,UploadFile,File
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel,Field,ConfigDict
from PIL import Image
from .analysis import review,ask
from .report import pdf

app=FastAPI(title="ClueGraph · synthetic training")
pg=os.getenv("DATABASE_URL")
lock=threading.RLock()
sessions={}
attempts={}
password=os.getenv("TRAINING_PASSWORD")
viewer=os.getenv("VIEWER_PASSWORD")
demo=not password and os.getenv("LOCAL_DEMO","1")=="1"
if not demo and (not password or len(password)<12 or viewer==password):
    raise RuntimeError("Set distinct training credentials with at least 12 characters")
if viewer and len(viewer)<12: raise RuntimeError("Viewer password too short")

@contextmanager
def store():
    with lock:
        if pg:
            import psycopg
            db=psycopg.connect(pg)
        else: db=sqlite3.connect(os.getenv("CASE_DB","training.db"))
        try:
            if pg: db.execute("CREATE EXTENSION IF NOT EXISTS vector")
            db.execute("CREATE TABLE IF NOT EXISTS cases(id TEXT PRIMARY KEY, body TEXT NOT NULL)")
            db.execute("CREATE TABLE IF NOT EXISTS files(k TEXT PRIMARY KEY, data TEXT NOT NULL)")
            from .scenes import migrate
            db.execute("CREATE TABLE IF NOT EXISTS upgrades(name TEXT PRIMARY KEY)")
            if not db.execute("SELECT 1 FROM upgrades WHERE name='scene-anchors'").fetchone():
                migrate(db,save)
                db.execute("INSERT INTO upgrades VALUES('scene-anchors')")
            yield db
            db.commit()
        finally: db.close()

def query(db,sql,*args):
    return db.execute(sql.replace("?","%s") if pg else sql,args)

def save(db,c):
    query(db,"INSERT INTO cases VALUES(?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body",c["id"],json.dumps(c))

def get(db,cid):
    row=query(db,"SELECT body FROM cases WHERE id=?",cid).fetchone()
    if not row: raise HTTPException(404,"Unknown case")
    return json.loads(row[0])

def find(c,eid):
    for r in c["items"]:
        if r["id"]==eid:return r
    raise HTTPException(404,"Unknown evidence")

def auth(req:Request):
    if req.method!="GET" and req.headers.get("x-training")!="1": raise HTTPException(403,"Use the training client")
    if demo:return "investigator"
    role,end=sessions.get(req.cookies.get("session"),("",0))
    if end<time.time():raise HTTPException(401,"Sign in")
    return role

def write(role=Depends(auth)):
    if role!="investigator":raise HTTPException(403,"Read-only role")
    return role

class Login(BaseModel):
    password:str=Field(max_length=256)

@app.post("/api/login")
def login(body:Login,req:Request,res:Response):
    ip=req.client.host
    now=time.time()
    attempts[ip]=[t for t in attempts.get(ip,[]) if now-t<60]
    if len(attempts[ip])>=8: raise HTTPException(429,"Try again in one minute")
    for role,secret in [("investigator",password),("viewer",viewer)]:
        if secret and secrets.compare_digest(secret.encode(),body.password.encode()):
            token=secrets.token_urlsafe(32)
            sessions[token]=(role,now+3600)
            res.set_cookie("session",token,httponly=True,samesite="strict",secure=os.getenv("HTTPS")=="1",max_age=3600)
            return role
    attempts[ip].append(now)
    raise HTTPException(401,"Invalid password")

@app.post("/api/logout")
def logout(req:Request,res:Response,role=Depends(auth)):
    sessions.pop(req.cookies.get("session"),None)
    res.delete_cookie("session")

class Form(BaseModel):
    model_config=ConfigDict(str_strip_whitespace=True,str_max_length=180)
    title:str=Field(min_length=1)
    category:str="Training"
    summary:str=Field(default="",max_length=1500)

class NewCase(Form):
    room:Literal["loft","gallery","lab"]="loft"

class Placement(BaseModel):
    x:float=Field(ge=0,le=100)
    y:float=Field(ge=0,le=100)
    wx:float=Field(ge=-4,le=4)
    height:float=Field(ge=0,le=3)
    z:float=Field(ge=-3.5,le=3.5)

class Evidence(Form):
    kind:Literal["Photograph","Document","Object","Statement","Location","Lab report"]
    text:str=Field(default="",max_length=16000)
    date:CalendarDate|None=None
    collector:str=""
    place:str=""
    source:str=""
    tags:str=""
    spot:int=Field(default=0,ge=0)

class Change(BaseModel):
    action:Literal["details","note","status","verify","link","task"]
    value:str=Field(min_length=1,max_length=1500)
    a:str=""
    b:str=""
    label:str=Field(default="",max_length=90)
    why:str=Field(default="",max_length=500)

def audit(c,msg):
    c["history"].append(datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")+" · Investigator · "+msg)

def expand(c,role):
    result=review(c)
    if os.getenv("NEO_URI"):
        from neo4j import GraphDatabase
        with GraphDatabase.driver(os.environ["NEO_URI"],auth=("neo4j",os.environ["NEO_PASSWORD"])) as driver:
            with driver.session() as session:
                session.run("UNWIND $rows AS row MERGE (a:Evidence {caseId:$cid,id:row.a}) MERGE (b:Evidence {caseId:$cid,id:row.b}) MERGE (a)-[r:LINK]->(b) SET r=row",rows=result["edges"],cid=c["id"]).consume()
                result["edges"]=[r["edge"] for r in session.run("MATCH (:Evidence {caseId:$cid})-[r:LINK]->(:Evidence {caseId:$cid}) RETURN properties(r) AS edge",cid=c["id"])]
    return dict(c,**result,role=role,demo=demo)

@app.get("/api/cases")
def listing(role=Depends(auth)):
    with store() as db:
        return [{k:c[k] for k in ("id","title","category","status","room")} for c in map(lambda x:json.loads(x[0]),db.execute("SELECT body FROM cases"))]

@app.post("/api/cases")
def create(body:NewCase,role=Depends(write)):
    with store() as db:
        c=dict(body.model_dump(),anchors={},id="CG-"+secrets.token_hex(4).upper(),items=[],notes=[],history=[],links={},done=[],status="Open")
        audit(c,"Created training case")
        save(db,c)
        return c["id"]

@app.get("/api/cases/{cid}")
def read(cid:str,role=Depends(auth)):
    with store() as db:return expand(get(db,cid),role)

@app.put("/api/cases/{cid}/markers/{eid}")
def place(cid:str,eid:str,body:Placement,role=Depends(write)):
    with store() as db:
        c=get(db,cid)
        r=find(c,eid)
        if not r["spot"]:r["spot"]=max(map(int,c["anchors"]),default=0)+1
        c["anchors"][str(r["spot"])]=list(body.model_dump().values())
        audit(c,f'{eid} · Positioned marker {r["spot"]} at {c["anchors"][str(r["spot"])]}')
        save(db,c)
        return expand(c,role)

@app.patch("/api/cases/{cid}")
def change(cid:str,body:Change,role=Depends(write)):
    with store() as db:
        c=get(db,cid)
        a,b,v=body.a,body.b,body.value.strip()
        bad=HTTPException(422,"Check the requested change or source")
        if not v:raise bad
        if body.action=="details":
            if not body.label.strip() or not body.why.strip():raise bad
            c.update(title=body.label.strip(),category=body.why.strip(),summary=v)
        elif body.action=="note":c["notes"].append(v)
        elif body.action=="task":
            if v not in review(c)["tasks"]:raise bad
            if v in c["done"]:c["done"].remove(v)
            else:c["done"].append(v)
        elif body.action=="status":
            if v not in ("Open","In review","Closed"):raise bad
            c["status"]=v
        elif body.action=="verify":
            item=find(c,a)
            if not item["source"] or v not in ("Verified","Pending"):raise bad
            item["verified"]=v=="Verified"
        else:
            find(c,a);find(c,b)
            if a==b or v not in ("Verified","Rejected","Suggested"):raise bad
            key="|".join(sorted([a,b]))
            if not body.label.strip() or not body.why.strip():raise bad
            c["links"][key]=dict(a=a,b=b,label=body.label,why=body.why,status=v)
        audit(c,f"{body.action} {a} {b} {body.label} {v}")
        save(db,c)
        return expand(c,role)

def validate(file):
    data=file.file.read(4_000_001)
    if not 0<len(data)<=4_000_000:raise HTTPException(413,"Choose a nonempty file up to 4 MB")
    ext=Path(file.filename or "").suffix.lower()
    try:
        if ext==".txt":
            txt=data.decode("utf-8")
            if len(txt)>15000 or "\0" in txt:raise ValueError
            return data,"text/plain",txt
        if ext==".pdf":
            import fitz
            with fitz.open(stream=data,filetype="pdf") as doc:
                if doc.needs_pass or len(doc)>20 or not data.startswith(b"%PDF-"):raise ValueError
                txt="\n".join(p.get_text() for p in doc)
                if len(txt)>15000:raise ValueError
                return data,"application/pdf",txt
        with Image.open(io.BytesIO(data)) as im:
            if im.width*im.height>12000000 or im.format!={".png":"PNG",".jpg":"JPEG",".jpeg":"JPEG"}.get(ext):raise ValueError
            im.verify()
        return data,"image/png" if ext==".png" else "image/jpeg",""
    except Exception:raise HTTPException(422,"Use PNG/JPEG ≤12 MP, UTF-8 TXT or PDF ≤20 pages and 15,000 characters")

@app.post("/api/cases/{cid}/evidence")
def register(cid:str,body:Evidence,role=Depends(write)):
    with store() as db:
        c=get(db,cid)
        if body.spot and str(body.spot) not in c["anchors"]:raise HTTPException(422,"Unknown anchor")
        item=body.model_dump(mode="json",exclude={"category","summary"})
        item.update(id=f'EV-{len(c["items"])+1:03}',verified=False,date=item["date"] or "")
        c["items"].append(item)
        audit(c,"Registered "+item["id"]+" "+item["title"])
        save(db,c)
        return item["id"]

@app.put("/api/cases/{cid}/evidence/{eid}")
def update_record(cid:str,eid:str,body:Evidence,role=Depends(write)):
    with store() as db:
        c=get(db,cid)
        r=find(c,eid)
        for key in ("date","collector","place","source","tags"):
            value=body.model_dump(mode="json")[key] or ""
            if value!=r[key]:
                audit(c,f"{eid} {key}: {r[key] or '(missing)'} → {value or '(missing)'}")
                r[key]=value
                r["verified"]=False
        save(db,c)
        return expand(c,role)

@app.post("/api/cases/{cid}/{eid}/file")
def attach(cid:str,eid:str,file:UploadFile=File(),role=Depends(write)):
    data,mime,txt=validate(file)
    with store() as db:
        c=get(db,cid)
        r=find(c,eid)
        if "sha" in r: raise HTTPException(409,"Original is sealed")
        r.update(sha=hashlib.sha256(data).hexdigest(),mime=mime,verified=False)
        if txt:r["text"]=(r["text"]+"\n"+txt).strip()
        query(db,"INSERT INTO files VALUES(?,?)",cid+"/"+eid,base64.b64encode(data).decode())
        audit(c,"Sealed "+eid+" SHA-256 "+r["sha"])
        save(db,c)
        return r["sha"]

@app.get("/api/cases/{cid}/{eid}/file")
def download(cid:str,eid:str,role=Depends(auth)):
    with store() as db:
        r=find(get(db,cid),eid)
        if not r.get("sha"):raise HTTPException(404)
        data=base64.b64decode(query(db,"SELECT data FROM files WHERE k=?",cid+"/"+eid).fetchone()[0])
        if hashlib.sha256(data).hexdigest()!=r["sha"]: raise HTTPException(409,"Stored file hash mismatch")
        return Response(data,media_type=r["mime"],headers={"X-Content-Type-Options":"nosniff","Content-Disposition":"attachment; filename="+eid+"."+r["mime"].split("/")[1]})

@app.post("/api/cases/{cid}/{eid}/check")
def check(cid:str,eid:str,file:UploadFile=File(),role=Depends(write)):
    with store() as db:
        c=get(db,cid)
        r=find(c,eid)
        if not r.get("sha"):raise HTTPException(404)
        data=file.file.read(4000001)
        match=len(data)<=4000000 and hashlib.sha256(data).hexdigest()==r["sha"]
        audit(c,eid+(" · SHA-256 match" if match else " · SHA-256 mismatch"))
        save(db,c)
        return match

class Question(BaseModel):
    q:str=Field(min_length=1,max_length=400)

@app.post("/api/cases/{cid}/ask")
def question(cid:str,body:Question,role=Depends(auth)):
    with store() as db:return ask(get(db,cid),body.q,db)

@app.get("/api/cases/{cid}/report")
def report(cid:str,role=Depends(auth)):
    with store() as db:
        c=get(db,cid)
        return Response(pdf(expand(c,role)),media_type="application/pdf",headers={"Content-Disposition":f"attachment; filename={cid}.pdf"})

if Path("dist").is_dir():app.mount("/",StaticFiles(directory="dist",html=True))

