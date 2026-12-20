from collections import defaultdict

def alternatives(rows,issues,tasks):
    """Each candidate is a conditional interpretation of a sourced value."""
    records={r["id"]:r for r in rows}
    groups=defaultdict(lambda:defaultdict(set))
    for issue in issues:
        for f in issue.get("differences",[]):
            if not all(records[i]["source"] for i in (issue["a"],issue["b"])):continue
            group=groups[f["entity"],f["attribute"]]
            group[f["left"]].add(issue["a"])
            group[f["right"]].add(issue["b"])
    result=[]
    for (entity,attribute),values in groups.items():
        for value,support in values.items():
            contrary=set.union(*(ids for v,ids in values.items() if v!=value))
            if support&contrary:continue
            ids=support|contrary
            gaps=[t for t in tasks if any(t.startswith(i+" · Check") for i in ids)]
            gap={"quantity":"Check the original signed count and its scope.",
                "temperature":"Check measurement time, units and sensor calibration.",
                "date":"Confirm whether each date refers to observation or entry.",
                "location":"Confirm whether both observations refer to the same time."}.get(attribute,
                    "Confirm that the descriptions refer to the same object and observation.")
            result.append(dict(entity=entity,attribute=attribute,value=value,
                title=f"{entity.upper()} · {attribute} = {value}",
                explanation=f'If {", ".join(sorted(support))} describes the target observation, the recorded {attribute} could be {value}. The competing entries may reflect a different observation or a recording discrepancy.',
                support=sorted(support),contrary=sorted(contrary),gaps=[gap]+gaps,
                uncertainty="Unresolved. The records disagree and do not establish why. Verification of a source does not settle its contents."))
    return result
