import os
from fastapi.testclient import TestClient
from backend.app import app

def connect(p):
 client=TestClient(app)
 def route(r):
    req=r.request
    res=client.request(req.method,req.url,headers=req.headers,content=req.post_data_buffer)
    r.fulfill(status=res.status_code,headers=dict(res.headers),body=res.content)
 p.route('http://training.test/**',route)
 p.goto('http://training.test/')
