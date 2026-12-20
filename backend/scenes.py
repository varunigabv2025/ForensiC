"""Anchors use image percentages, then x, height and z in scene units."""
LOFT = [[36,65,-1.14,.58,.05],[53,67,.21,.58,.45],[69,66,1.17,.58,.07],
        [15,77,-2.7,.05,1.12],[79,49,2.78,.04,-2.35]]

def prepare(c):
    if "room" in c:return c
    c.update(room="loft",anchors={})
    for r in c["items"]:
        if r.get("spot"):
            c["anchors"][str(r["spot"])]=LOFT[r["spot"]-1]
    if c["id"]=="CG-0248":
        for r in c["items"]:
            if r["source"]=="Interview C / 06" and not r["spot"]:r["spot"]=5
    return c

def exercise(cid,title,room,summary,day,rows):
    c=dict(id=cid,title=title,category="Inventory check" if room=="gallery" else "Record discrepancy",
           summary=summary,status="Open",room=room,anchors={},notes=[],history=[day+" · Training case registered"],links={},items=[],done=[])
    for n,(name,kind,passage,source,anchor,place,verified) in enumerate(rows,1):
        c["items"].append(dict(id=f"EV-{n:03}",title=name,kind=kind,text=passage,source=source,
            collector="Survey team" if verified else "",date=day,place=place,verified=verified,
            tags="",photo=True,spot=n))
        c["anchors"][str(n)]=anchor
    return c

def additional():
    gallery=exercise("CG-0247","Gallery transfer","gallery",
        "Check whether the receiving tally agrees with shipment G-17 at the morning intake.","2026-06-02",[
        ("Shipping register","Document","The intake manifest lists two crates for G-17.","Manifest 17 / p1",[34,79,-1.23,.86,1.37],"West crate",True),
        ("Receiving account","Statement","At intake I counted three boxes for G-17.","Intake interview / 2",[82,74,1.84,.85,1.14],"East crate",False),
        ("Bronze study","Photograph","The sculpture is on the plinth.","Gallery survey / 3",[54,65,.59,.1,-.5],"Central plinth",True),
        ("Door reader","Lab report","The reader export for G-17 lists two crates at intake.","Reader audit / 4",[88,51,3.16,1.1,-3.15],"Reader",True)])
    lab=exercise("CG-0249","Tidepool station","lab",
        "Compare the recorded cold storage readings for sample S-42 at the 08:00 handover.","2026-07-18",[
        ("Sample vial","Object","The orange cap is visible on sample S-42.","Survey L / 1",[32,74,-1.04,.95,.77],"Worktable",True),
        ("Intake notebook","Document","At 08:00 the reading for S-42 was 4 C.","Notebook / p8",[66,75,1.04,.95,.77],"Worktable",False),
        ("Sensor export","Lab report","The sensor recorded 8 C for S-42 at 08:00.","Sensor log / row 8",[64,55,.66,1.04,-2.29],"Instrument desk",True),
        ("Cold cabinet","Statement","The cabinet display for S-42 read 4 C at 08:00.","Shift account / 4",[83,62,2.8,1,-1.19],"Cold cabinet",False),
        ("Observation tanks","Photograph","Two rows of tanks are visible beside the bench.","Survey L / 5",[17,63,-2.94,.7,-.31],"West tanks",True)])
    return [gallery,lab]

def migrate(db,save):
    from .seed import initial
    import json
    existing={cid:json.loads(body) for cid,body in db.execute("SELECT id,body FROM cases")}
    for sample in initial():
        old=existing.pop(sample["id"],None)
        if old is None:
            save(db,sample)
            continue
        if "room" in old:continue
        if old["id"]=="CG-0247" and len(old["items"])==1 and old["items"][0]["text"]=="Packing list records two crates." and len(old["history"])==1:
            # Preserve the original inventory entry and add the new survey separately.
            sample["items"][0]["id"]="EV-005"
            sample["items"].insert(0,old["items"][0])
            sample["history"].append("Preserved legacy gallery register EV-001")
            save(db,sample)
        else:save(db,prepare(old))
    for c in existing.values():
        if "room" not in c:save(db,prepare(c))
