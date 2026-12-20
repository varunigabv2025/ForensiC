import pytest
from backend import app as server

@pytest.fixture(autouse=True)
def temporary(tmp_path,monkeypatch):
    monkeypatch.setenv("CASE_DB",str(tmp_path/"fixture.db"))
    monkeypatch.delenv("NEO_URI",raising=False)
    monkeypatch.setattr(server,"pg",None)
    monkeypatch.setattr(server,"demo",True)
