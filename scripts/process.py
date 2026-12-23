import csv
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(__file__)
# Every property and its owner: the full MassGIS assessor snapshot
# (scripts/fetch_massgis.py). Newest fiscal year wins.
MASSGIS_INPUT = max(glob.glob(os.path.join(HERE, "../data/raw/massgis_northampton_fy*.csv")), default=None)
# The people listed on each LLC's state filing (scripts/parse_llc_filings.py)
FILINGS_INPUT = os.path.join(HERE, "../data/raw/llc_filing_people.csv")
# Assessor owner names that are misspelled, mapped to the LLC's name on its filing
CORRECTIONS_INPUT = os.path.join(HERE, "../data/llc_name_corrections.csv")
# People whose name is misspelled on a filing, corrected for that LLC only
PERSON_CORRECTIONS_INPUT = os.path.join(HERE, "../data/person_name_corrections.csv")
# Owner names the assessor misspells, so one owner's parcels stay together
OWNER_CORRECTIONS_INPUT = os.path.join(HERE, "../data/owner_name_corrections.csv")

# Assessor use codes (MA Department of Revenue classification) that count as homes
# people rent. Everything else is left out: condominium units (102), commercial,
# industrial, vacant land, and tax-exempt property other than public housing.
RENTAL_USE_CODES = {
    "101": "single-family house",
    "103": "mobile home",
    "104": "two-family house",
    "105": "three-family house",
    "109": "several houses on one lot",
    "111": "apartments, 4 to 8 units",
    "112": "apartments, more than 8 units",
    # MassGIS: "Affordable Housing Units (Greater than 50% of the units qualify)"
    # (Meadowbrook, Prospect Place, Village at Hospital Hill, Michael's House)
    "114": "affordable housing (more than half the units qualify)",
    "013": "mixed use, mostly residential",
    "031": "mixed use, mostly commercial with housing",
    "970": "Housing Authority (public housing)",
}
# The Biggest landlords page can leave out every landlord that owns one of these
PUBLIC_OR_AFFORDABLE_CODES = {"114", "970"}
OUTPUT = os.path.join(os.path.dirname(__file__), "../data/processed/landlords.json")
OUTPUT_PERSONS = os.path.join(os.path.dirname(__file__), "../data/processed/persons.json")
OUTPUT_TOP_OWNERS = os.path.join(os.path.dirname(__file__), "../data/processed/top-owners.json")


STREET_ABBREVS = {
    'st': 'street', 'ave': 'avenue', 'rd': 'road', 'dr': 'drive',
    'blvd': 'boulevard', 'ln': 'lane', 'ct': 'court', 'pl': 'place',
    'ter': 'terrace', 'terr': 'terrace', 'cir': 'circle', 'sq': 'square',
    'hwy': 'highway', 'pkwy': 'parkway', 'expy': 'expressway', 'rte': 'route',
}


def clean(val):
    return val.strip() if val and val.strip() else None


def normalize_name(name):
    """Token set for loose person-name matching (handles 'LAST FIRST &' vs 'FIRST LAST')."""
    if not name:
        return frozenset()
    return frozenset(re.sub(r'[^A-Za-z\s]', ' ', name.upper()).split())


def normalize_for_search(text):
    """Lowercase, strip punctuation, expand street abbreviations for search indexing."""
    if not text:
        return ''
    text = text.lower()
    text = re.sub(r'[^\w\s]', ' ', text)
    text = re.sub(r'\s+', ' ', text).strip()
    return ' '.join(STREET_ABBREVS.get(w, w) for w in text.split())


def is_llc(owner):
    return bool(re.search(r"\bL\.?\s?L\.?\s?C\b", (owner or "").upper()))


def llc_key(name):
    """Compares LLC names across sources: the assessor's owner name, the name searched
    on the state site (the PDF's file name, which dropped '&' and punctuation) and the
    state's registered name. 'MAPLE & NORTH LLC', 'MAPLE  NORTH LLC' and
    'MAPLE AND NORTH, LLC' all give MAPLENORTHLLC."""
    name = re.sub(r"&|\bAND\b", " ", (name or "").upper())
    return re.sub(r"[^A-Z0-9]", "", name)


def is_owner_occupied(row):
    """True if the owner's tax bill is mailed to the property itself."""
    if is_llc(row["OWNER1"]):
        return False  # LLCs are never owner-occupied
    if row["USE_CODE"].startswith("970"):
        return False  # The Housing Authority's bills go to its own buildings

    # normalize_for_search expands street types, so '19 ALDRICH ST' matches
    # '19 ALDRICH STREET' (plain punctuation-stripping missed ~136 homes)
    prop = normalize_for_search(row["SITE_ADDR"])
    mail = normalize_for_search(row["OWN_ADDR"])
    return prop and mail and prop == mail


def parse_units(val):
    try:
        return int(float(val))
    except (TypeError, ValueError):
        return None


def load_filings(corrections):
    """LLC key -> its filing: {llcName, residentAgent, residentAgentAddress, people}, where
    people is one row per (person, role). Filings are found by the name that was searched
    (the PDF's file name). A PDF whose filed name is a different LLC is skipped and
    reported: the scraper took the first search result, which isn't always the one
    searched. A correction's state name counts as a match for its own search."""
    rows_by_file = {}
    with open(FILINGS_INPUT, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            rows_by_file.setdefault(row["search_name"], []).append(row)
    corrected = {llc_key(state) for state in corrections.values()}
    person_fixes = {}
    if os.path.exists(PERSON_CORRECTIONS_INPUT):
        with open(PERSON_CORRECTIONS_INPUT, newline="", encoding="utf-8") as f:
            for r in csv.DictReader(f):
                person_fixes[(llc_key(r["llc_name"]), r["filed_name"])] = r["corrected_name"]

    filings, skipped = {}, []
    for search_name, rows in rows_by_file.items():
        filed = rows[0]["llc_name"]
        if llc_key(filed) != llc_key(search_name) and llc_key(search_name) not in corrected:
            skipped.append(f"{search_name}.pdf is {filed}")
            continue
        for r in rows:
            fix = person_fixes.get((llc_key(filed), r["person_name"]))
            if fix:
                r["person_name"] = fix
        agent = next((r for r in rows if r["role"] == "resident_agent"), None)
        filings[llc_key(search_name)] = {
            "llcName": filed,
            "residentAgent": agent["person_name"] if agent else None,
            "residentAgentAddress": agent["person_address"] if agent else None,
            "people": rows,
        }
    if skipped:
        print("Filings skipped, wrong LLC in the PDF: " + "; ".join(skipped))
    return filings


def load_corrections():
    """Assessor owner name -> the LLC's name on its state filing (data/llc_name_corrections.csv)."""
    if not os.path.exists(CORRECTIONS_INPUT):
        return {}
    with open(CORRECTIONS_INPUT, newline="", encoding="utf-8") as f:
        return {llc_key(r["assessor_name"]): r["state_name"] for r in csv.DictReader(f)}


def filing_for(owner, filings, corrections):
    key = llc_key(owner)
    return filings.get(llc_key(corrections[key])) if key in corrections else filings.get(key)


def load_owner_corrections():
    """Assessor owner name -> corrected name (data/owner_name_corrections.csv)."""
    if not os.path.exists(OWNER_CORRECTIONS_INPUT):
        return {}
    with open(OWNER_CORRECTIONS_INPUT, newline="", encoding="utf-8") as f:
        return {clean(r["assessor_name"]): clean(r["corrected_name"]) for r in csv.DictReader(f)}


def rental_parcels(massgis_rows):
    """One row per (address, owner) among the rental use codes. An owner can have more
    than one parcel at an address (two buildings); their units are added together.
    Misspelled owner names are corrected first (data/owner_name_corrections.csv)."""
    owner_fixes = load_owner_corrections()
    merged = {}
    for row in massgis_rows:
        if (row["USE_CODE"] or "")[:3] not in RENTAL_USE_CODES or not clean(row["SITE_ADDR"]):
            continue
        fixed = owner_fixes.get(clean(row["OWNER1"]))
        if fixed:
            row = {**row, "OWNER1": fixed}
        key = (clean(row["SITE_ADDR"]), clean(row["OWNER1"]))
        units = parse_units(row["UNITS"])
        if key in merged:
            prev = merged[key]["_units"]
            merged[key]["_units"] = units if prev is None else prev + (units or 0)
        else:
            merged[key] = {**row, "_units": units}
    return list(merged.values())


def sum_units(addresses, units_by_address):
    return sum(units_by_address.get(a) or 0 for a in addresses)


def units_complete(addresses, units_by_address):
    """False when any address has no MassGIS unit count, so its sum is a lower bound."""
    return all(units_by_address.get(a) is not None for a in addresses)


def build_landlords(parcels, filings, corrections, llc_people):
    records, skipped, no_filing = [], 0, set()
    for row in parcels:
        if is_owner_occupied(row):
            skipped += 1
            continue
        address = clean(row["SITE_ADDR"])
        owner = clean(row["OWNER1"])
        filing = filing_for(owner, filings, corrections) if is_llc(owner) else None
        if is_llc(owner) and not filing:
            no_filing.add(owner)
        llc_name = filing["llcName"] if filing else None
        resident_agent = filing["residentAgent"] if filing else None
        records.append({
            "address": address,
            "city": clean(row["CITY"]),
            "owner": owner,
            "ownerAddress": clean(row["OWN_ADDR"]),
            "ownerCity": clean(row["OWN_CITY"]),
            "ownerState": clean(row["OWN_STATE"]),
            "ownerZip": clean(row["OWN_ZIP"]),
            "llcName": llc_name,
            "residentAgent": resident_agent,
            "residentAgentAddress": filing["residentAgentAddress"] if filing else None,
            "units": row["_units"],
            "publicOrAffordable": (row["USE_CODE"] or "")[:3] in PUBLIC_OR_AFFORDABLE_CODES,
            "people": llc_people.get(llc_name, []) if llc_name else [],
            "addressSearch": normalize_for_search(address),
            "ownerSearch": normalize_for_search(owner),
            "llcSearch": normalize_for_search(llc_name),
            "agentSearch": normalize_for_search(resident_agent),
        })
    return records, skipped, sorted(no_filing)


ROLE_FLAGS = {
    "resident_agent": "is_resident_agent",
    "manager": "is_manager",
    "signatory": "is_signatory",
    "re_authorization": "is_re_authorization",
}


def person_rows(parcels, filings, corrections):
    """One row per (property, person) for every LLC-owned rental, with that person's
    roles on the LLC's filing, in the shape the person functions below read. A person
    listed under several roles is one row with several flags; Is_Only_Resident_Agent
    marks someone who is the Resident Agent and nothing else."""
    rows = []
    for parcel in parcels:
        owner = clean(parcel["OWNER1"])
        filing = filing_for(owner, filings, corrections) if is_llc(owner) else None
        if not filing:
            continue
        people = {}
        for r in filing["people"]:
            name = clean(r["person_name"])
            if not name:
                continue
            p = people.setdefault(name, {
                "Property_Address": clean(parcel["SITE_ADDR"]),
                "Owner": filing["llcName"],
                "Owner_Address": clean(parcel["OWN_ADDR"]),
                "LLC_Affiliate_name": name,
                "LLC_Affiliate_address": r["person_address"],
                **{flag: "FALSE" for flag in ROLE_FLAGS.values()},
            })
            p[ROLE_FLAGS[r["role"]]] = "TRUE"
        for p in people.values():
            only_agent = p["is_resident_agent"] == "TRUE" and not any(
                p[f] == "TRUE" for f in ("is_manager", "is_signatory", "is_re_authorization")
            )
            p["Is_Only_Resident_Agent"] = "TRUE" if only_agent else "FALSE"
            rows.append(p)
    return rows


def name_key(name):
    """Letters only — 'KILLIAN O'CONNELL', 'KILLIANOCONNELL' and 'Killian OConnell' are
    one person entered differently in the filings (spacing/punctuation only)."""
    return re.sub(r"[^A-Z]", "", name.upper())


def canonical_names(rows):
    """Map every affiliate-name spelling to one display name per name_key: the most
    readable variant (most spaces/punctuation, e.g. 'STEVEN J. NIEDBALA' over
    'STEVEN J NIEDBALA'), so the same person isn't listed twice."""
    variants = {}
    for row in rows:
        name = clean(row["LLC_Affiliate_name"])
        if name:
            variants.setdefault(name_key(name), set()).add(name)
    canon = {}
    merged = 0
    for names in variants.values():
        best = max(names, key=lambda n: (sum(not c.isalpha() for c in n), n))
        merged += len(names) - 1
        for n in names:
            canon[n] = best
    print(f"Persons: merged {merged} name variants that differ only by spacing/punctuation")
    return canon


def build_llc_people(rows, canon):
    """Groups the v3 CSV by LLC into a deduplicated, ranked list of affiliated people.
    Ranked so managers/signatories/RE-authorizations (the people actually running the
    property) come before agent-only entries (often just a lawyer or filing service)."""
    llc_people = {}
    for row in rows:
        llc = clean(row["Owner"])
        name = clean(row["LLC_Affiliate_name"])
        name = canon.get(name, name)
        if not llc or not name:
            continue
        people = llc_people.setdefault(llc, {})
        if name not in people:
            people[name] = {
                "name": name,
                "address": clean(row["LLC_Affiliate_address"]),
                "isResidentAgent": False,
                "isManager": False,
                "isSignatory": False,
                "isReAuthorization": False,
            }
        p = people[name]
        p["isResidentAgent"] = p["isResidentAgent"] or row["is_resident_agent"] == "TRUE"
        p["isManager"] = p["isManager"] or row["is_manager"] == "TRUE"
        p["isSignatory"] = p["isSignatory"] or row["is_signatory"] == "TRUE"
        p["isReAuthorization"] = p["isReAuthorization"] or row["is_re_authorization"] == "TRUE"

    ranked = {}
    for llc, people in llc_people.items():
        entries = list(people.values())
        entries.sort(key=lambda p: not (p["isManager"] or p["isSignatory"] or p["isReAuthorization"]))
        ranked[llc] = entries
    return ranked


def build_persons(rows, units_by_address, canon):
    """Build person-centric view from v3 CSV: one entry per person with all their LLC roles."""
    persons = {}

    for row in rows:
        name = clean(row["LLC_Affiliate_name"])
        name = canon.get(name, name)
        if not name:
            continue

        if name not in persons:
            persons[name] = {
                "name": name,
                "address": clean(row["LLC_Affiliate_address"]),
                "roles": [],
                "propertyAddresses": set(),
                "llcNames": set(),
            }

        p = persons[name]
        llc_name = clean(row["Owner"])
        prop_addr = clean(row["Property_Address"])

        p["roles"].append({
            "llcName": llc_name,
            "propertyAddress": prop_addr,
            "isResidentAgent": row["is_resident_agent"] == "TRUE",
            "isManager": row["is_manager"] == "TRUE",
            "isSignatory": row["is_signatory"] == "TRUE",
            "isReAuthorization": row["is_re_authorization"] == "TRUE",
            "isOnlyResidentAgent": row["Is_Only_Resident_Agent"] == "TRUE",
        })

        if prop_addr:
            p["propertyAddresses"].add(prop_addr)
        if llc_name:
            p["llcNames"].add(llc_name)

    result = []
    for p in persons.values():
        has_non_agent_role = any(
            r["isManager"] or r["isSignatory"] or r["isReAuthorization"]
            for r in p["roles"]
        )
        result.append({
            "name": p["name"],
            "address": p["address"],
            "roles": p["roles"],
            "llcRoles": group_roles_by_llc(p["roles"], units_by_address),
            "properties": sorted(p["propertyAddresses"]),
            "llcs": sorted(p["llcNames"]),
            "propertyCount": len(p["propertyAddresses"]),
            "unitCount": sum_units(p["propertyAddresses"], units_by_address),
            "unitCountComplete": units_complete(p["propertyAddresses"], units_by_address),
            "llcCount": len(p["llcNames"]),
            "hasOwnershipRole": has_non_agent_role,
            "nameSearch": normalize_for_search(p["name"]),
        })

    result.sort(key=lambda x: x["propertyCount"], reverse=True)
    return result


def group_roles_by_llc(roles, units_by_address):
    """Collapse per-property role rows into one entry per LLC for detail-card display."""
    groups = {}
    for r in roles:
        llc = r["llcName"]
        if llc not in groups:
            groups[llc] = {
                "llcName": llc,
                "properties": set(),
                "isResidentAgent": False,
                "isManager": False,
                "isSignatory": False,
                "isReAuthorization": False,
            }
        g = groups[llc]
        if r["propertyAddress"]:
            g["properties"].add(r["propertyAddress"])
        g["isResidentAgent"] = g["isResidentAgent"] or r["isResidentAgent"]
        g["isManager"] = g["isManager"] or r["isManager"]
        g["isSignatory"] = g["isSignatory"] or r["isSignatory"]
        g["isReAuthorization"] = g["isReAuthorization"] or r["isReAuthorization"]

    return sorted(
        (
            {
                **g,
                "properties": sorted(g["properties"]),
                "unitCount": sum_units(g["properties"], units_by_address),
                "unitCountComplete": units_complete(g["properties"], units_by_address),
            }
            for g in groups.values()
        ),
        key=lambda x: x["llcName"] or "",
    )


def attach_direct_ownership(persons, landlord_records, units_by_address):
    """Cross-check person names against non-LLC OWNER1 records (e.g. resident agent
    'JORDI HEROLD' also appears as owner 'HEROLD JORDI &' on other properties). Keeps
    the raw owner string per match so the UI can look up that owner's profile directly."""
    direct_index = [
        (normalize_name(r["owner"]), r["address"], r["city"], r["owner"], r["units"])
        for r in landlord_records
        if not r["llcName"] and r["owner"]
    ]

    for p in persons:
        person_tokens = normalize_name(p["name"])
        # Needs at least two real name tokens: a bare "FRANK N" (first name + initial)
        # would match every owner with a Frank and an N in it
        if sum(1 for t in person_tokens if len(t) > 1) < 2:
            p["directlyOwnedProperties"] = []
            continue
        matches = {
            address: {"address": address, "city": city, "owner": owner_raw, "units": units}
            for tokens, address, city, owner_raw, units in direct_index
            if person_tokens.issubset(tokens)
        }
        p["directlyOwnedProperties"] = [matches[a] for a in sorted(matches)]

    # Whole-portfolio totals (LLC properties + directly owned) for the person card's H1
    # and search rows; propertyCount/unitCount stay LLC-only (they rank top-owners.json)
    for p in persons:
        llc_addresses = set(p["properties"])
        direct = [d for d in p["directlyOwnedProperties"] if d["address"] not in llc_addresses]
        p["totalPropertyCount"] = p["propertyCount"] + len(direct)
        p["totalUnitCount"] = p["unitCount"] + sum(d["units"] or 0 for d in direct)
        p["totalUnitCountComplete"] = p["unitCountComplete"] and all(d["units"] is not None for d in direct)

        # "Estimated units linked to this person" on the person card: only LLCs where
        # they hold an ownership role (shown as Manager), not ones where they're only the
        # Resident Agent, plus what they own directly. Each address counted once.
        linked = {d["address"] for d in p["directlyOwnedProperties"]}
        for r in p["llcRoles"]:
            if is_ownership_role(r):
                linked.update(r["properties"])
        p["linkedUnitCount"] = sum_units(linked, units_by_address)
        p["linkedUnitCountComplete"] = units_complete(linked, units_by_address)


def attach_linked_persons(landlord_records, persons):
    """The reverse of attach_direct_ownership: on each individual-owner record, the
    persons whose name matched that owner, with their LLCs — so the owner card for
    'HEROLD JORDI & ELIZABETH SMITH' can link back to JORDI HEROLD. Joint owners can
    match several persons. Persons with no LLC roles are left out (nothing to link to)."""
    by_owner = {}
    for p in persons:
        llcs = [
            {
                "llcName": r["llcName"],
                "propertyCount": len(r["properties"]),
                "unitCount": r["unitCount"],
                "unitCountComplete": r["unitCountComplete"],
            }
            for r in p["llcRoles"]
            if r["llcName"]
        ]
        if not llcs:
            continue
        owners = {d["owner"] for d in p["directlyOwnedProperties"]}
        for owner in owners:
            by_owner.setdefault(owner, []).append({"name": p["name"], "llcs": llcs})

    for r in landlord_records:
        if not r["llcName"]:
            r["linkedPersons"] = sorted(by_owner.get(r["owner"], []), key=lambda x: x["name"])


def is_ownership_role(r):
    return r["isManager"] or r["isSignatory"] or r["isReAuthorization"]


def build_top_owners(persons, landlord_records, units_by_address):
    """Landlord groups for the Biggest landlords chart. People and LLCs are connected
    through ownership roles only (manager, signatory, RE authorization), and each
    connected cluster is one group, so the people behind one LLC share one bar instead
    of each getting its whole portfolio. Resident agent links don't connect: an agent
    is often a lawyer or filing service shared by unrelated LLCs. A group's portfolio is
    its LLCs' properties plus its people's directly owned ones, each address counted once.
    Owners with no LLC (Smith College, trusts, individuals) are their own group with
    `people` empty, unless their owner name already matched a grouped person.
    `ownsPublicOrAffordable`: the group owns at least one building with use code 114 or
    970, so the "Excluding public & affordable housing" view leaves the whole group out.
    """
    public_addresses = {r["address"] for r in landlord_records if r["publicOrAffordable"]}
    # Every property of each LLC, whoever's row it came from
    llc_properties = {}
    for p in persons:
        for r in p["llcRoles"]:
            if r["llcName"]:
                llc_properties.setdefault(r["llcName"], set()).update(r["properties"])

    # Union-find over ("person", name) and ("llc", name) nodes
    parent = {}

    def find(x):
        parent.setdefault(x, x)
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    by_name = {p["name"]: p for p in persons if p["hasOwnershipRole"]}
    for p in by_name.values():
        find(("person", p["name"]))
        for r in p["llcRoles"]:
            if r["llcName"] and is_ownership_role(r):
                parent[find(("person", p["name"]))] = find(("llc", r["llcName"]))

    clusters = {}
    for node in list(parent):
        clusters.setdefault(find(node), []).append(node)

    groups = []
    for nodes in clusters.values():
        people = [by_name[n] for kind, n in nodes if kind == "person"]
        llcs = sorted(n for kind, n in nodes if kind == "llc")
        # Lead (listed first): the person who is Manager of the most LLCs, then the most
        # ownership-role LLCs, then by name, so a signer (often staff or a lawyer) isn't
        # shown ahead of the LLC's Manager
        people.sort(key=lambda p: (
            -sum(1 for r in p["llcRoles"] if r["isManager"]),
            -sum(1 for r in p["llcRoles"] if is_ownership_role(r)),
            p["name"],
        ))
        addresses = set()
        for llc in llcs:
            addresses |= llc_properties[llc]
        for p in people:
            addresses |= {d["address"] for d in p["directlyOwnedProperties"]}
        groups.append({
            "id": people[0]["name"],
            "people": [p["name"] for p in people],
            "owner": None,
            "llcs": [{"llcName": llc, "propertyCount": len(llc_properties[llc])} for llc in llcs],
            "propertyCount": len(addresses),
            "unitCount": sum_units(addresses, units_by_address),
            "unitCountComplete": units_complete(addresses, units_by_address),
            "ownsPublicOrAffordable": bool(addresses & public_addresses),
        })

    # Owners holding property in their own name, not already counted with a person
    claimed = {d["owner"] for p in by_name.values() for d in p["directlyOwnedProperties"]}
    direct = {}
    for r in landlord_records:
        if not r["llcName"] and r["owner"] and r["owner"] not in claimed:
            direct.setdefault(r["owner"], set()).add(r["address"])
    for owner, addresses in direct.items():
        groups.append({
            "id": owner,
            "people": [],
            "owner": owner,
            "llcs": [],
            "propertyCount": len(addresses),
            "unitCount": sum_units(addresses, units_by_address),
            "unitCountComplete": units_complete(addresses, units_by_address),
            "ownsPublicOrAffordable": bool(addresses & public_addresses),
        })

    groups.sort(key=lambda g: (-g["unitCount"], -g["propertyCount"], g["id"]))
    return groups


def process():
    if not MASSGIS_INPUT:
        sys.exit("No MassGIS snapshot in data/raw/ (run scripts/fetch_massgis.py)")
    with open(MASSGIS_INPUT, newline="", encoding="utf-8") as f:
        parcels = rental_parcels(csv.DictReader(f))
    print(f"Parcels: {len(parcels)} rentals by use code from {os.path.basename(MASSGIS_INPUT)}")

    corrections = load_corrections()
    filings = load_filings(corrections)
    v3_rows = person_rows(parcels, filings, corrections)

    os.makedirs(os.path.dirname(OUTPUT), exist_ok=True)

    canon = canonical_names(v3_rows)
    llc_people = build_llc_people(v3_rows, canon)
    records, skipped, no_filing = build_landlords(parcels, filings, corrections, llc_people)
    print(f"LLCs with no filing yet ({len(no_filing)}): {', '.join(no_filing) or 'none'}")

    units_by_address = {}
    for r in records:
        if r["units"] is not None:
            units_by_address.setdefault(r["address"], r["units"])

    persons = build_persons(v3_rows, units_by_address, canon)
    attach_direct_ownership(persons, records, units_by_address)
    attach_linked_persons(records, persons)

    # Written after the persons pass so individual-owner records carry linkedPersons
    with open(OUTPUT, "w", encoding="utf-8") as f:
        json.dump(records, f, indent=2)
    print(f"Wrote {len(records)} records to {OUTPUT} (skipped {skipped} owner-occupied)")
    with open(OUTPUT_PERSONS, "w", encoding="utf-8") as f:
        json.dump(persons, f, indent=2)
    print(f"Wrote {len(persons)} persons to {OUTPUT_PERSONS}")

    top_owners = build_top_owners(persons, records, units_by_address)
    with open(OUTPUT_TOP_OWNERS, "w", encoding="utf-8") as f:
        json.dump(top_owners, f, indent=2)
    print(f"Wrote {len(top_owners)} landlord groups to {OUTPUT_TOP_OWNERS}")


if __name__ == "__main__":
    process()
