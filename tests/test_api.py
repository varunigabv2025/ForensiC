from fastapi.testclient import TestClient
from backend import app as server
import fitz,hashlib

client=TestClient(server.app,headers={"X-Training":"1"})
path="/api/cases/CG-0248"

def test_isolated():
    new=client.post("/api/cases",json=dict(title="Practice")).json()
    assert not client.get("/api/cases/"+new).json()["items"]
    assert client.get("/api/cases/unknown").status_code==404
    assert client.patch("/api/cases/"+new,json=dict(action="verify",a="EV-001",value="Verified")).status_code==404

def test_review():
    c=client.get(path).json()
    assert c["issues"] and c["tasks"]
    link=c["edges"][1]
    result=client.patch(path,json=dict(**link,action="link",value="Rejected")).json()
    assert any(e["status"]=="Rejected" for e in result["edges"])
    assert "Rejected" in result["history"][-1]

def test_files():
    data=b"Manifest describes a tangerine container."
    r=client.post(path+"/evidence",json=dict(title="Manifest",source="Register 9",kind="Document")).json()
    p=path+"/"+r
    assert client.post(p+"/file",files={"file":("x.png",data)}).status_code==422
    assert client.post(p+"/file",files={"file":("x.txt",data)}).json()==hashlib.sha256(data).hexdigest()
    assert client.post(p+"/file",files={"file":("x.txt",data)}).status_code==409
    assert client.get(p+"/file").content==data
    assert client.post(p+"/check",files={"file":("x.txt",data)}).json()
    assert not client.post(p+"/check",files={"file":("x.txt",data+b"x")}).json()
    assert client.get("/api/cases/CG-0247/"+r+"/file").status_code==404
    response=client.post(path+"/ask",json={"q":"tangerine"}).json()
    assert response["sources"][0]["excerpt"]==data.decode()
    assert not client.post(path+"/ask",json={"q":"Who is guilty?"}).json()["sources"]

def test_report():
    doc=fitz.open(stream=client.get(path+"/report").content,filetype="pdf")
    text=" ".join(p.get_text() for p in doc)
    assert all(x in text for x in ("EV-001","Relationships","checklist","audit history","timeline"))

def test_auth(monkeypatch):
    monkeypatch.setattr(server,"demo",False)
    monkeypatch.setattr(server,"viewer","example-viewer-only")
    with TestClient(server.app,headers={"X-Training":"1"}) as guest:
        assert guest.get(path).status_code==401
        assert guest.post("/api/login",json={"password":"example-viewer-only"}).status_code==200
        assert guest.get(path).json()["role"]=="viewer"
        assert guest.patch(path,json=dict(action="note",value="example")).status_code==403
        guest.post("/api/logout")
        assert guest.get(path).status_code==401
