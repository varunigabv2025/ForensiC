def initial():
    case=dict(id="CG-0248",title="Meridian Loft",category="Property theft",status="In review",
              summary="A missing archive drive was reported in apartment 4B. Compare the room survey with the handover records and flag gaps for follow-up.",
              notes=[],history=["2026-05-14 · Training case registered"],links={},items=[],done=[])
    def item(title,kind,text,place,source,tags,verified=True,date="2026-05-14",photo=False):
        n=len(case["items"])+1
        case["items"].append(dict(id=f"EV-{n:03}",title=title,kind=kind,text=text,place=place,source=source,tags=tags,verified=verified,date=date,collector="Unit 04" if verified else "",photo=photo,spot=n if photo else 0))
    item("Silver laptop","Object","An open silver laptop was photographed on the coffee table.","Living room","Survey A / 01","laptop",photo=True)
    item("Mobile phone","Photograph","A black phone was visible beside the laptop.","Living room","Survey A / 02","phone, laptop",photo=True)
    item("Loose documents","Document","The handover slip lists a blue drive on 2026-05-14 in the living room.","Living room","Slip B / 03","archive drive",False,photo=True)
    item("Ceramic mug","Object","A white mug lies on its side near the windows.","Window bay","Survey A / 04","mug",photo=True)
    item("Entry seal","Location","Two tape strips mark the doorway to the hall.","Hallway","Survey A / 05","seal",photo=True)
    item("Handover account","Statement","I logged a black drive on 2026-05-13 in the hallway.","Hallway","Interview C / 06","archive drive",False,"2026-05-13")
    item("Surface sample","Lab report","The sample envelope refers to the mug. The control sheet is absent.","Window bay","Lab D / 07","mug",False,"")
    case["links"]["EV-001|EV-002"]=dict(a="EV-001",b="EV-002",label="Photographed together",why="Survey A frames 01 and 02 show both devices on the table.",status="Verified")
    second=dict(case,id="CG-0247",title="Gallery transfer",category="Inventory check",summary="Check a fictional gallery handover.",status="Open",links={},items=[dict(case["items"][2],id="EV-001",title="Shipping register",text="Packing list records two crates.",place="Gallery",tags="crates",spot=0,photo=False,source="Gallery log")])
    return [case,second]
