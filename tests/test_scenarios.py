import json,itertools
from pathlib import Path
import pytest
from backend.analysis import review,ask
from backend.seed import initial
from backend.app import app
from fastapi.testclient import TestClient
from backend.retrieval import similarity
from copy import deepcopy
from fitz import open as open_pdf

dataset=json.loads(Path("evaluation/cases.json").read_text())

@pytest.mark.parametrize("fixture",dataset,ids=[x["case"] for x in dataset])
def test_extraction(fixture):
    rows=[dict(id=str(i),text=text,source=str(i),kind="Document",title="",tags="",collector="",date="",place="",verified=False) for i,text in enumerate(fixture["documents"])]
    result=review(dict(items=rows,links={}))
    links=[[int(e["a"]),int(e["b"])] for e in result["edges"]]
    conflicts=[[int(e["a"]),int(e["b"]),f["attribute"]] for e in result["issues"] for f in e["differences"]]
    assert links==fixture["linked"]
    assert conflicts==fixture["conflicts"]
    for h in result["scenarios"]:
        assert h["support"] and h["contrary"] and h["gaps"] and h["uncertainty"]
        assert set(h["support"]).isdisjoint(h["contrary"])

def test_source_gating():
    c=initial()[0]
    c["items"][2]["source"]=""
    assert not review(c)["scenarios"]

def test_semantics():
    c=initial()[0]
    assert similarity("cellular device","phone")>similarity("cellular device","ceramic mug")
    assert ask(c,"cellular device",None)["sources"][0]["id"]=="EV-002"

def test_new_room():
    api=TestClient(app,headers={"X-Training":"1"})
    prefix="/api/cases"
    assert api.post(prefix,json=dict(title="Test",room="unknown")).status_code==422
    p=prefix+"/"+api.post(prefix,json=dict(title="Test",room="lab")).json()
    assert api.get(p).json()["room"]=="lab"
    assert not api.get(p).json()["items"]
    first=api.post(p+"/evidence",json=dict(title="A",kind="Document",source="First",text="Bag Q-9 was red.")).json()
    point=dict(x=25,y=70,wx=-1,height=.9,z=.4)
    assert api.put(p+"/markers/"+first,json={**point,"x":120}).status_code==422
    assert api.put(p+"/markers/"+first,json=point).json()["anchors"]["1"]==list(point.values())
    second=api.post(p+"/evidence",json=dict(title="B",kind="Location",source="Second",spot=1,text="Bag Q-9 was blue.")).json()
    assert api.get(p).json()["items"][1]["spot"]==1
    assert len(api.get(p).json()["scenarios"])==2
    assert api.put(p+"/markers/"+second,json={**point,"x":40}).json()["anchors"]["1"][0]==40
    assert api.get("/api/cases/CG-0248").json()["anchors"]["1"][0]==36

def test_independent_reports():
    api=TestClient(app)
    for row in initial():
        p="/api/cases/"+row["id"]
        assert api.get(p).json()["scenarios"]
        doc=open_pdf(stream=api.get(p+"/report").content,filetype="pdf")
        text="".join(pg.get_text() for pg in doc)
        assert row["title"] in text and "Scenario analysis" in text
        assert all(other["title"] not in text for other in initial() if other["id"]!=row["id"])
