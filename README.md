# Find My Landlord Northampton

## Run locally

```bash
npm install
npm run dev   # http://localhost:3000 — run `python3 scripts/process.py` first to build the data
```

## Data

The site is built from public records saved in `data/raw/`: Northampton's assessor table from MassGIS, and each LLC's filing from the Massachusetts Corporations Division (as PDFs). `npm run build` turns them into the site's JSON with `scripts/process.py`, which needs only Python 3. **What the rules are and why is on the site's [Methodology page](app/methodology/page.js)**; this section is only how to run things.

Refresh about once a year, when MassGIS publishes a new fiscal year:

```bash
# One-time setup for the by-hand scripts (the build doesn't need these)
python3 -m venv .venv
.venv/bin/pip install -r scripts/requirements-local.txt
.venv/bin/playwright install chromium

cp -r data/processed /tmp/data-before                 # to compare afterwards
python3 scripts/fetch_massgis.py                       # 1. new assessor snapshot
.venv/bin/python scripts/scrape_llc_filings.py --list  # 2. LLC owners with no saved filing…
.venv/bin/python scripts/scrape_llc_filings.py         #    …download them (a few seconds each)
.venv/bin/python scripts/parse_llc_filings.py          # 3. PDFs → data/raw/llc_filing_people.csv
python3 scripts/process.py                             # 4. build the site data
python3 scripts/compare_data.py /tmp/data-before       # 5. review what changed, then commit
```

When the scraper or `process.py` lists an LLC it can't find, look it up on the [Corporations Division site](https://corp.sec.state.ma.us/corpweb/CorpSearch/CorpSearch.aspx), print its summary page to PDF into `data/raw/llc_filings/` named after the LLC, and, if the assessor misspells the name, add a row to `data/llc_name_corrections.csv`. Misspelled people on a filing go in `data/person_name_corrections.csv`. An owner the assessor spells two ways goes in `data/owner_name_corrections.csv`.
