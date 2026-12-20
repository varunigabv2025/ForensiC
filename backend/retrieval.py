"""Small offline semantic index. Mean pooling of pre-encoded MiniLM vocabulary."""
import json,re,math
from pathlib import Path
from functools import lru_cache

@lru_cache
def vocabulary():
    return json.loads(Path(__file__).with_name("vectors.json").read_text())

@lru_cache(maxsize=2048)
def vector(text):
    table=vocabulary()
    words=[w for w in re.findall("[a-z]{3,}",text.lower()) if w in table and w not in "the and with was what where when how which from this for are that".split()]
    if not words:return ()
    v=[sum(t) for t in zip(*(table[w] for w in words))]
    length=math.sqrt(sum(x*x for x in v)) or 1
    return tuple(x/length for x in v)

def similarity(a,b):
    return sum(i*j for i,j in zip(vector(a),vector(b)))
