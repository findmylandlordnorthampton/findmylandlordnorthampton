"""Download the state filing for each LLC that owns a rental in Northampton.

Run by hand, about once a year after fetch_massgis.py, then run parse_llc_filings.py
and process.py. The site build never calls this.

    .venv/bin/python scripts/scrape_llc_filings.py           # only LLCs with no saved filing
    .venv/bin/python scripts/scrape_llc_filings.py --all     # every LLC (replaces saved PDFs)
    .venv/bin/python scripts/scrape_llc_filings.py --list    # print which LLCs it would fetch

Setup (once): .venv/bin/pip install -r scripts/requirements-local.txt
              .venv/bin/playwright install chromium

For each LLC owner in the MassGIS snapshot (among the rental use codes in process.py),
it searches the Massachusetts Corporations Division site and saves the LLC's "Business
Entity Summary" page as data/raw/llc_filings/<searched name>.pdf. Misspelled assessor
names are searched under their corrected name from data/llc_name_corrections.csv.

Only a search result whose name matches the searched name is saved. (The original
notebook took the first result, which once saved PIONEER DEVELOPMENT LLC's filing as
BLACK SHEEP DEVELOPMENT LLC.) Unmatched names are listed at the end for a manual
lookup: find the LLC on the site, print its summary page to PDF under its state name,
and add a row to data/llc_name_corrections.csv.

The pace is deliberately slow (a few seconds between LLCs) to keep load on the state's
site low. Ported from a volunteer's original notebook.

Not yet confirmed to work: in December 2026 the site answered this script's searches
with an "Access Denied, Error 15" page, before any results loaded.
"""
import asyncio
import csv
import os
import random
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
import process  # noqa: E402  (shared rules: which parcels count, LLC name matching)

SEARCH_URL = "https://corp.sec.state.ma.us/corpweb/CorpSearch/CorpSearch.aspx"
PDF_DIR = os.path.join(os.path.dirname(__file__), "../data/raw/llc_filings")
# Same browser identity the original notebook used, which the site has accepted
USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
)
PAUSE_SECONDS = (2.5, 7.5)  # random wait between LLCs
TIMEOUT_MS = 15000


def pdf_name(search_name):
    """File name used for a filing, as the notebook made them: letters, digits, spaces."""
    return "".join(c for c in search_name if c.isalnum() or c in " _").strip() + ".pdf"


def llcs_to_fetch(fetch_all):
    """Search names for every LLC owner of a rental, or only those without a usable
    saved filing. Corrected names replace misspelled ones."""
    with open(process.MASSGIS_INPUT, newline="", encoding="utf-8") as f:
        parcels = process.rental_parcels(csv.DictReader(f))
    corrections = process.load_corrections()
    filings = {} if fetch_all else process.load_filings(corrections)
    names = {}
    for row in parcels:
        owner = process.clean(row["OWNER1"])
        if not process.is_llc(owner) or process.filing_for(owner, filings, corrections):
            continue
        search = corrections.get(process.llc_key(owner), owner)
        search = re.sub(r"\s*&\s*$", "", search)  # 'BOURGEOIS PROPERITIES LLC &'
        names.setdefault(process.llc_key(search), search)
    return sorted(names.values())


async def fetch(page, search_name):
    """Saves the filing PDF; returns None, or the reason it wasn't saved."""
    await page.goto(SEARCH_URL)
    await page.fill('input[name*="txtEntityName"]', search_name)
    await page.click('input[name*="btnSearch"]')
    grid = "table#MainContent_SearchControl_grdSearchResultsEntity"
    try:
        await page.wait_for_selector(grid, timeout=TIMEOUT_MS)
    except Exception:
        return "no search results"

    # The result whose name matches, not just the first one
    want = process.llc_key(search_name)
    links = page.locator(f"{grid} tr a")
    for i in range(await links.count()):
        link = links.nth(i)
        if process.llc_key(await link.inner_text()) == want:
            await link.click()
            break
    else:
        return "no result with this exact name"

    await page.wait_for_selector("#MainContent_lblEntityName", timeout=TIMEOUT_MS)
    await page.emulate_media(media="print")
    await page.pdf(path=os.path.join(PDF_DIR, pdf_name(search_name)), format="A4", print_background=True)
    return None


async def main():
    names = llcs_to_fetch("--all" in sys.argv)
    if "--list" in sys.argv:
        print("\n".join(names))
        print(f"\n{len(names)} LLCs")
        return
    if not names:
        print("Every LLC owner already has a saved filing.")
        return

    from playwright.async_api import async_playwright

    os.makedirs(PDF_DIR, exist_ok=True)
    failed = []
    async with async_playwright() as p:
        browser = await p.chromium.launch()  # page.pdf() needs headless Chromium
        page = await (await browser.new_context(user_agent=USER_AGENT)).new_page()
        for i, name in enumerate(names, 1):
            print(f"[{i}/{len(names)}] {name}")
            try:
                reason = await fetch(page, name)
            except Exception as e:
                reason = f"error: {e}"
            if reason:
                failed.append(f"{name}: {reason}")
            await asyncio.sleep(random.uniform(*PAUSE_SECONDS))
        await browser.close()

    print(f"\nSaved {len(names) - len(failed)} of {len(names)} filings to {os.path.relpath(PDF_DIR)}")
    if failed:
        print("Look these up by hand (see the note at the top of this script):")
        for f in failed:
            print("  " + f)
    print("Next: .venv/bin/python scripts/parse_llc_filings.py && python3 scripts/process.py")


if __name__ == "__main__":
    asyncio.run(main())
