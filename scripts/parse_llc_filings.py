"""Parse the saved LLC filing PDFs into one CSV of the people listed on each filing.

Run by hand after scrape_llc_filings.py adds or replaces PDFs (about once a year).
Needs pypdf, which the site build doesn't: set up once with

    python3 -m venv .venv && .venv/bin/pip install -r scripts/requirements-local.txt

then run

    .venv/bin/python scripts/parse_llc_filings.py

Input:  data/raw/llc_filings/<searched name>.pdf — each a saved copy of the LLC's
        "Business Entity Summary" page on the Massachusetts Corporations Division site
Output: data/raw/llc_filing_people.csv (committed), one row per person per role:
        search_name, llc_name, llc_id, entity_type, person_name, person_address, role
        role is resident_agent, manager, signatory or re_authorization.

The PDFs are read in pypdf's layout mode, which keeps the filing's table columns, so a
name and its address are split by column position rather than guessed (guessing split
'GIORGIO POZZETTO CORSO VERCELLI 38 MILAN' in the wrong place).
"""
import csv
import os
import re
import sys

from pypdf import PdfReader

HERE = os.path.dirname(__file__)
PDF_DIR = os.path.join(HERE, "../data/raw/llc_filings")
OUTPUT = os.path.join(HERE, "../data/raw/llc_filing_people.csv")

# Section headings on the filing page -> the role of the people in the table under it
SECTIONS = [
    ("name and business address of each Manager", "manager"),
    ("authorized to execute documents to", "signatory"),
    ("interest in real property", "re_authorization"),
]
TITLES = {"MANAGER", "SOC SIGNATORY", "REAL PROPERTY"}

# Lines that end a people table (the next heading or the page's closing sections)
TABLE_END = re.compile(
    r"^\s*(In addition to|The name and|Consent|Conse|View filings|recordable instrument|be filed with)"
)
# Browser print headers/footers on PDFs saved by hand ("12/22/26, 1:49 PM", URLs, "1/2")
NOISE = re.compile(r"^\s*(\d{1,2}/\d{1,2}/\d{2,4},|https?://|\d+/\d+\s*$)")


def squash(text):
    return re.sub(r"\s+", " ", text or "").strip()


def name_key(name):
    """Letters and digits only, for comparing a searched name with the filed name."""
    return re.sub(r"[^A-Z0-9]", "", (name or "").upper())


def field(text, label):
    m = re.search(rf"{label}\s*(.*)", text)
    return squash(m.group(1)) if m else ""


def resident_agent(lines):
    """Name and 'street, city/state/zip' from the Resident Agent block."""
    for i, line in enumerate(lines):
        if "name and address of the Resident Agent" in line:
            block = "\n".join(lines[i + 1:i + 8])
            name = field(block, r"Name:")
            street = field(block, r"Address:")
            place = field(block, r"City or town, State, Zip code, Country:")
            address = ", ".join(p for p in (street, place) if p)
            return name, address
    return "", ""


def people_tables(lines):
    """Yields (role, name, address) for every row of the Manager / Signatory /
    Real Property tables, joining names and addresses that wrap onto a second line."""
    role = None
    cols = None  # (name column start, address column start) from the table's header row
    row = None

    def finish():
        if row and squash(row[1]):
            yield row[0], squash(row[1]), squash(row[2])

    for line in lines:
        if NOISE.match(line):
            continue
        heading = next((r for text, r in SECTIONS if text in line), None)
        if heading:
            yield from finish()
            role, cols, row = heading, None, None
            continue
        if role and "Individual name" in line and "Address" in line:
            cols = (line.index("Individual name"), line.index("Address"))
            continue
        if not cols:
            continue
        if TABLE_END.match(line):
            yield from finish()
            role, cols, row = None, None, None
            continue
        if not line.strip():
            continue
        name_at, addr_at = cols
        title = line[:name_at].strip()
        name_part = line[name_at:addr_at]
        addr_part = line[addr_at:]
        if title in TITLES:
            yield from finish()
            row = [role, name_part, addr_part]
        elif not title and row:
            # Wrapped onto the next line: continue the name and/or address
            row[1] += " " + name_part
            row[2] += " " + addr_part
        else:
            yield from finish()
            role, cols, row = None, None, None
    yield from finish()


def parse(path):
    reader = PdfReader(path)
    text = "\n".join(page.extract_text(extraction_mode="layout") for page in reader.pages)
    lines = text.splitlines()
    llc_name = field(text, r"Summary for:")
    info = {
        "llc_name": llc_name,
        "llc_id": (re.search(r"Identification Number:\s*(\w+)", text) or [None, ""])[1],
        "entity_type": field(text, r"Entity type:"),
    }
    rows = []
    agent_name, agent_address = resident_agent(lines)
    if agent_name:
        rows.append({**info, "person_name": agent_name, "person_address": agent_address, "role": "resident_agent"})
    for role, name, address in people_tables(lines):
        # Drop a trailing country that wrapped onto its own line ("... USA USA")
        address = re.sub(r"\b(USA)( USA)+$", r"\1", address)
        rows.append({**info, "person_name": name, "person_address": address, "role": role})
    return info, rows


def main():
    files = sorted(f for f in os.listdir(PDF_DIR) if f.lower().endswith(".pdf"))
    out, problems = [], []
    for f in files:
        search_name = f[:-4]
        try:
            info, rows = parse(os.path.join(PDF_DIR, f))
        except Exception as e:  # a damaged PDF shouldn't stop the rest
            problems.append(f"{f}: could not read ({e})")
            continue
        if not info["llc_name"]:
            problems.append(f"{f}: no entity name found")
        elif name_key(info["llc_name"]) != name_key(search_name):
            # Not always wrong (punctuation, 'L.L.C.'), but worth a look: the scraper
            # took the first search result, which may be a different LLC
            problems.append(f"{f}: filed name is {info['llc_name']!r}")
        if not rows:
            problems.append(f"{f}: no people found")
        out.extend({"search_name": search_name, **r} for r in rows)

    fields = ["search_name", "llc_name", "llc_id", "entity_type", "person_name", "person_address", "role"]
    with open(OUTPUT, "w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=fields)
        writer.writeheader()
        writer.writerows(out)
    print(f"Wrote {len(out)} rows from {len(files)} filings to {os.path.relpath(OUTPUT)}")
    if problems:
        print(f"\n{len(problems)} to check:", file=sys.stderr)
        for p in problems:
            print("  " + p, file=sys.stderr)


if __name__ == "__main__":
    main()
