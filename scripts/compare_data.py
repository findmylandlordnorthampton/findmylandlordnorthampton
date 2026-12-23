"""Compare two sets of processed site data (landlords / persons / top-owners JSON).

Use it to see what a data refresh changes before committing it: copy data/processed
somewhere, refresh (new MassGIS year, new filings, rule changes), run process.py, then

    python3 scripts/compare_data.py OLD_DIR [NEW_DIR]   # NEW_DIR defaults to data/processed
"""
import collections
import csv
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(__file__)


def load(d, name):
    with open(os.path.join(d, f"{name}.json"), encoding="utf-8") as f:
        return json.load(f)


def use_codes():
    path = max(glob.glob(os.path.join(HERE, "../data/raw/massgis_northampton_fy*.csv")))
    codes = {}
    with open(path, newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            codes.setdefault(r["SITE_ADDR"], set()).add(r["USE_CODE"][:3])
    return codes


def section(title):
    print(f"\n## {title}")


def roles(p):
    if p["isManager"]:
        main = "Manager"
    elif p["isReAuthorization"] and not p["isSignatory"]:
        main = "Authorized signer"
    elif p["isSignatory"]:
        main = ""
    else:
        main = ""
    return ", ".join(x for x in (main, "Resident Agent" if p["isResidentAgent"] else "") if x)


def main(old_dir, new_dir):
    old_l, new_l = load(old_dir, "landlords"), load(new_dir, "landlords")
    codes = use_codes()

    section("Properties")
    old_by = {r["address"]: r for r in old_l}
    new_by = {r["address"]: r for r in new_l}
    added = [a for a in new_by if a not in old_by]
    removed = [a for a in old_by if a not in new_by]
    changed = [a for a in new_by if a in old_by and new_by[a]["owner"] != old_by[a]["owner"]]
    print(f"old {len(old_l)}, new {len(new_l)}: {len(added)} added, {len(removed)} removed, "
          f"{len(changed)} with a different owner")
    for label, addrs in (("Added", added), ("Removed", removed)):
        by_code = collections.Counter(",".join(sorted(codes.get(a, {"not in MassGIS"}))) for a in addrs)
        print(f"{label} by use code: " + ", ".join(f"{c} {n}" for c, n in by_code.most_common()))
    added_units = collections.Counter()
    for a in added:
        added_units[new_by[a]["owner"]] += new_by[a]["units"] or 0
    print("Biggest additions by owner (units): " + ", ".join(f"{o} {u}" for o, u in added_units.most_common(8)))
    print("Owner changed (first 15):")
    for a in changed[:15]:
        print(f"  {a}: {old_by[a]['owner']} -> {new_by[a]['owner']}")

    section("LLCs")
    old_llc = {r["llcName"]: len(r["people"]) for r in old_l if r["llcName"]}
    new_llc = {r["llcName"]: len(r["people"]) for r in new_l if r["llcName"]}
    print(f"LLCs with a filing: old {len(old_llc)}, new {len(new_llc)}")
    print("Gained a filing: " + ", ".join(sorted(set(new_llc) - set(old_llc))))
    print("No longer on the site: " + ", ".join(sorted(set(old_llc) - set(new_llc))))

    section("People on LLC cards: role changes")
    print("Label as shown on the card; 'no label' = Signatory only. Names that only")
    print("changed spelling (e.g. 'C/O ...' moved to the address) are matched up.")

    def by_person(records):
        out = {}
        for r in records:
            if r["llcName"] in shared:
                for p in r["people"]:
                    k = (r["llcName"], re.sub(r"[^A-Z]", "", p["name"].split(" C/O ")[0].upper()))
                    out[k] = (p["name"], roles(p) or "no label")
        return out

    shared = set(old_llc) & set(new_llc)
    old_p, new_p = by_person(old_l), by_person(new_l)
    renamed, changed = [], []
    for k in sorted(set(old_p) | set(new_p)):
        o, n = old_p.get(k), new_p.get(k)
        if o and n and o[0] != n[0]:
            renamed.append(f"  {k[0]}: {o[0]!r} -> {n[0]!r}")
        if (o and o[1]) != (n and n[1]):
            changed.append(f"  {k[0]} | {(n or o)[0]}: {o[1] if o else 'not on card'} -> {n[1] if n else 'not on card'}")
    print(f"\nRole changed ({len(changed)}):")
    print("\n".join(changed))
    print(f"\nSame person, name spelled differently ({len(renamed)}):")
    print("\n".join(renamed))

    section("Biggest landlords, top 50 by units")
    old_t, new_t = load(old_dir, "top-owners"), load(new_dir, "top-owners")
    old_rank = {g["id"]: (i + 1, g["unitCount"]) for i, g in enumerate(old_t)}
    for i, g in enumerate(new_t[:50]):
        before = old_rank.get(g["id"])
        was = f"was #{before[0]}, {before[1]} units" if before else "new"
        print(f"  #{i + 1} {g['id']} — {g['unitCount']} units ({was})")
    dropped = [g["id"] for g in old_t[:50] if g["id"] not in {x["id"] for x in new_t[:50]}]
    print("Left the top 50: " + ", ".join(dropped))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, "../data/processed"))
