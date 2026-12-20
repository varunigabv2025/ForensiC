"""Build the packaged browser vocabulary from the synthetic corpus only."""
import re, json, pathlib
from backend.seed import initial
from backend.analysis import encoder
texts=[r["title"]+" "+r["text"] for c in initial() for r in c["items"]]
extra="""cellular device mobile smartphone telephone handset computer portable notebook
temperature refrigerator cold storage warm cooler degrees measurement monitor
count quantity how many containers shipment package packaging boxes artworks museum
evidence inventory tablet parcel locker vehicle car glass ceramic cup beverage
cabinet unlocked locked open shut closed doorway seal missing discrepancies
transfer account handover drive USB archive flash paper documents log files 
silver blue black white orange green red yellow brown key badge receipt bottle
bag backpack briefcase watch wallet crate shipment delivery sculpture sensor 
laboratory display aquarium fish tanks sea water marine sample specimen fridge"""
vocab=sorted(set(re.findall(r"[a-z]{3,}",(" ".join(texts)+" "+extra).lower())))
vectors=encoder().encode(vocab,normalize_embeddings=True)
pathlib.Path("backend/vectors.json").write_text(json.dumps(dict(zip(vocab,(vectors*256).round().astype(int).tolist())),separators=(',',':')))
print(len(vocab))
