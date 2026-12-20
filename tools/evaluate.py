"""Run from the project root with python -m tools.evaluate (requires ML dependencies)."""
import os,json
from pathlib import Path
os.environ["SEMANTIC"]="1"
os.environ.pop("DATABASE_URL",None)
from backend.analysis import ask
from backend.seed import initial

def main():
    cases={c["id"]:c for c in initial()}
    examples=json.loads(Path("evaluation/retrieval.json").read_text())
    hits=0
    for e in examples:
        answer=ask(cases[e["case"]],e["query"],None)
        top=next(iter(answer["sources"]),{}).get("id")
        print(e["case"],e["query"],top,e["target"])
        hits+=top==e["target"]
    print(f"Top-1 matches: {hits}/{len(examples)}")
    if hits!=len(examples):raise SystemExit(1)
if __name__=="__main__":main()
