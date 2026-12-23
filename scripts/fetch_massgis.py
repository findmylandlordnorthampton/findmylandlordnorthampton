"""Snapshot Northampton's assessor table from MassGIS into data/raw/.

Run by hand when a new fiscal year's assessor data is published (about once a
year). The build never calls this — process.py reads the committed snapshot, so
`next build` stays offline.
"""
import csv
import json
import os
import sys
import urllib.parse
import urllib.request

ENDPOINT = (
    "https://services1.arcgis.com/hGdibHYSPO59RG1h/arcgis/rest/services/"
    "Massachusetts_Property_Tax_Parcels/FeatureServer/0/query"
)
TOWN_ID = 214  # Northampton
PAGE_SIZE = 2000  # service maxRecordCount
MIN_EXPECTED = 10000  # Northampton has ~11.4k records; far fewer means something broke
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "../data/raw")


def fetch_page(offset):
    query = urllib.parse.urlencode({
        "where": f"TOWN_ID={TOWN_ID}",
        "outFields": "*",
        "returnGeometry": "false",
        "orderByFields": "OBJECTID",
        "resultOffset": offset,
        "resultRecordCount": PAGE_SIZE,
        "f": "json",
    }, safe="*")  # ArcGIS rejects outFields=%2A
    with urllib.request.urlopen(f"{ENDPOINT}?{query}", timeout=60) as resp:
        data = json.load(resp)
    if "error" in data:
        raise RuntimeError(f"MassGIS error: {data['error']}")
    return [f["attributes"] for f in data["features"]]


def fetch_all():
    rows = []
    offset = 0
    while True:
        page = fetch_page(offset)
        rows.extend(page)
        if len(page) < PAGE_SIZE:
            return rows
        offset += PAGE_SIZE


def main():
    rows = fetch_all()
    if len(rows) < MIN_EXPECTED:
        sys.exit(f"Only {len(rows)} records returned (expected >= {MIN_EXPECTED}); not writing.")

    fiscal_years = sorted({r["FY"] for r in rows if r.get("FY")})
    if not fiscal_years:
        sys.exit("No FY values in response; not writing.")
    fy = fiscal_years[-1]

    os.makedirs(OUTPUT_DIR, exist_ok=True)
    output = os.path.join(OUTPUT_DIR, f"massgis_northampton_fy{fy}.csv")
    fields = list(rows[0].keys())
    with open(output, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)
    print(f"Wrote {len(rows)} records (FY {', '.join(map(str, fiscal_years))}) to {output}")


if __name__ == "__main__":
    main()
