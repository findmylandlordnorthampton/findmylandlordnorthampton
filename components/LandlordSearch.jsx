'use client'
import { useState, useEffect, useRef } from 'react'
import { Input } from './ui/input'
import { OwnerCard } from './OwnerCard'
import { EntityIcon } from './EntityIcon'
import { PersonCard } from './PersonCard'
import { AboutTool } from './AboutTool'
import { RESET_SEARCH_EVENT } from '../lib/pageEvents'
import { getReturnTo, clearReturnTo } from '../lib/backLink'
import { TEXT, PANEL, DIVIDER, ROW } from '../lib/textStyles'
import { propertiesLabel } from '../lib/countLabel'

// URL → the card it names (null on the plain search page). Profiles are cached per
// URL for the session, so Back/Forward don't refetch.
const profileCache = new Map()

function fetchJson(url) {
  if (!profileCache.has(url)) {
    profileCache.set(url, fetch(url).then(r => r.json()).catch(() => null))
  }
  return profileCache.get(url)
}

async function loadView(search) {
  const params = new URLSearchParams(search)
  const person = params.get('person')
  const owner = params.get('owner')
  const property = params.get('property')
  if (person) {
    const data = await fetchJson(`/api/search?person=${encodeURIComponent(person)}`)
    return { _type: 'person', ...(data || { name: person, llcRoles: [] }) }
  }
  if (owner) {
    const data = await fetchJson(`/api/search?owner=${encodeURIComponent(owner)}`)
    const profile = data || { owner, properties: property ? [property] : [] }
    return {
      _type: 'owner',
      ...profile,
      ...(property && { propertyContext: { address: property, city: profile.city } }),
    }
  }
  return null
}

export function LandlordSearch() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState({ addresses: [], individuals: [], persons: [], llcs: [] })
  const [selected, setSelected] = useState(null) // { _type: 'owner'|'person', ...data }
  const [searchResults, setSearchResults] = useState(null) // set when user presses Enter
  const [noResults, setNoResults] = useState(false)
  const debounceRef = useRef(null)

  useEffect(() => {
    if (query.length < 4) {
      setResults({ addresses: [], individuals: [], persons: [], llcs: [] })
      return
    }
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
        const data = await res.json()
        if (data && !Array.isArray(data)) {
          setResults({
            addresses: data.addresses ?? [],
            individuals: data.individuals ?? [],
            persons: data.persons ?? [],
            llcs: data.llcs ?? [],
          })
        }
      } catch {
        // leave results as empty
      }
    }, 200)
    return () => clearTimeout(debounceRef.current)
  }, [query])

  // Each card has its own URL, so the browser/phone back button stays in the tool and
  // any card can be shared: ?owner=KEY, ?person=NAME, ?property=ADDRESS&owner=KEY.
  // Uses the native history API (which Next.js syncs with its router) rather than
  // useSearchParams, so the landing page can still be prerendered without Suspense.
  // inAppSteps counts card views pushed since load: Back uses history.back() when
  // there's somewhere in the tool to go back to, else returns to the search.
  const [inAppSteps, setInAppSteps] = useState(0)
  // Set when a card was opened from another page (the Biggest landlords chart): Back on
  // the first card returns there instead of to the search. Read once, then cleared.
  const [returnTo, setReturnToState] = useState(getReturnTo)
  // Deep link on load, and the browser back/forward buttons
  useEffect(() => {
    clearReturnTo()
    if (window.location.search) loadView(window.location.search).then(setSelected)
    function onPopState() {
      setInAppSteps(n => Math.max(0, n - 1))
      loadView(window.location.search).then(setSelected)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  // Header home link while already on / (same route, so no remount): back to a fresh search
  useEffect(() => {
    function resetSearch() {
      setQuery('')
      setResults({ addresses: [], individuals: [], persons: [], llcs: [] })
      setSelected(null)
      setSearchResults(null)
      setNoResults(false)
      setInAppSteps(0)
      setReturnToState(null)
      window.scrollTo({ top: 0 })
    }
    window.addEventListener(RESET_SEARCH_EVENT, resetSearch)
    return () => window.removeEventListener(RESET_SEARCH_EVENT, resetSearch)
  }, [])

  async function navigateTo(params) {
    const search = `?${new URLSearchParams(params)}`
    window.history.pushState(null, '', search)
    setInAppSteps(n => n + 1)
    setSelected(await loadView(search))
    window.scrollTo({ top: 0 })
  }

  // A property's view: its owner's card, with the address as the page H1.
  // Used by address search results and by every address link inside the cards.
  function selectProperty(address, city, ownerKey) {
    return navigateTo({ property: address, owner: ownerKey })
  }

  function selectAddress(record) {
    return selectProperty(record.address, record.city, record.llcName || record.owner)
  }

  function selectOwner(ownerProfile) {
    return navigateTo({ owner: ownerProfile.llcName || ownerProfile.owner })
  }

  function selectOwnerByKey(key) {
    return navigateTo({ owner: key })
  }

  function selectPerson(personName) {
    return navigateTo({ person: personName })
  }

  async function submitSearch() {
    if (query.length < 4) return
    clearTimeout(debounceRef.current)
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
      const data = await res.json()
      const next = data && !Array.isArray(data)
        ? { addresses: data.addresses ?? [], individuals: data.individuals ?? [], persons: data.persons ?? [], llcs: data.llcs ?? [] }
        : { addresses: [], individuals: [], persons: [], llcs: [] }
      const empty = next.addresses.length === 0 && next.individuals.length === 0 && next.persons.length === 0 && next.llcs.length === 0
      if (empty) {
        setNoResults(true)
        setSearchResults(null)
      } else {
        setSearchResults({ query, ...next })
        setNoResults(false)
      }
    } catch {
      // leave results as-is
    }
  }

  function handleBack() {
    if (inAppSteps > 0 || returnTo) {
      // popstate shows the previous card; on the first card opened from another page,
      // history.back() leaves for that page (e.g. back to the chart, at its scroll spot)
      window.history.back()
    } else {
      // Arrived on a shared card link: "Back to search" starts a fresh search here
      window.history.pushState(null, '', window.location.pathname)
      setInAppSteps(0)
      setSelected(null)
      window.scrollTo({ top: 0 })
    }
  }

  const hasResults = results.addresses.length > 0 || results.individuals.length > 0 || results.persons.length > 0 || results.llcs.length > 0

  // The H1 names the main record on screen: the question on the search view; the
  // property address when a card was reached from an address result (its card then
  // keeps the owner as its own title); otherwise the owner/LLC/person name, and the
  // card drops its duplicate title.
  // Icon for the record the H1 names (none on the search view)
  const headingKind = !selected ? null
    : selected.propertyContext?.address ? 'property'
    : selected._type === 'person' || !selected.llcName ? 'person'
    : 'llc'
  const propertyAddress = selected?.propertyContext?.address
  const heading = !selected
    ? 'Who is my Landlord?'
    : propertyAddress
      ? `${propertyAddress}${selected.propertyContext.city ? `, ${selected.propertyContext.city}` : ''}`
      : selected._type === 'person'
        ? selected.name
        : selected.llcName || selected.owner

  // Tab/history/share title names the card too
  useEffect(() => {
    document.title = selected ? `${heading} — Find My Landlord Northampton` : 'Find My Landlord Northampton'
  }, [selected, heading])

  return (
    <section className="w-full">
      {selected && (
        <button type="button" onClick={handleBack} className={`${TEXT.back} block mb-3`}>
          {inAppSteps > 0 ? '← Back' : returnTo ? `← Back to ${returnTo.label}` : '← Back to search'}
        </button>
      )}
      <h1 className="font-heading text-3xl font-bold italic mb-4 text-ink-accent break-words flex items-start gap-3">
        {headingKind && <EntityIcon kind={headingKind} size="size-7" className="mt-0.5" />}
        <span className="min-w-0">
          {heading}
        </span>
      </h1>
      {!selected ? (
        <>
          {/* Visible label instead of a long placeholder: it wraps on phones (the old
              placeholder was cut off) and doesn't vanish once you type */}
          <label htmlFor="landlord-search" className="block mb-2 font-sans text-base text-ink-body">
            Search for an address, landlord name, or LLC
          </label>
          <div className="relative">
            <Input
              id="landlord-search"
              type="text"
              value={query}
              onChange={e => { setQuery(e.target.value); setNoResults(false); setSearchResults(null) }}
              onKeyDown={e => { if (e.key === 'Enter') submitSearch() }}
              placeholder="e.g. 18 Masonic St"
              aria-controls="search-results"
              aria-autocomplete="list"
              className="w-full bg-surface-raised border border-line-strong rounded-none px-4 py-3 pr-10 h-auto font-sans text-base text-ink-heading placeholder:text-ink-meta placeholder:italic"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-ink-meta hover:text-ink-heading transition-colors cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          {noResults && (
            <p className="mt-3 font-sans text-sm text-ink-body">
              No results found for "{query}"
            </p>
          )}

          {searchResults && (
            <SearchResultsPanel
              results={searchResults}
              onSelectAddress={selectAddress}
              onSelectOwner={selectOwner}
              onSelectPerson={selectPerson}
              onClear={() => { setSearchResults(null); setQuery('') }}
            />
          )}

          {!searchResults && hasResults && (
            <div id="search-results" role="listbox" aria-label="Search results" className={`mt-1 ${PANEL} ${DIVIDER}`}>
              <ResultsList
                results={results}
                onSelectAddress={selectAddress}
                onSelectOwner={selectOwner}
                onSelectPerson={selectPerson}
              />
            </div>
          )}
        </>
      ) : (
        <div className="mt-2">
          {selected._type === 'person' ? (
            <PersonCard
              person={selected}
              onSelectOwner={selectOwner}
              onSelectOwnerByKey={selectOwnerByKey}
              onSelectProperty={selectProperty}
              showTitle={false}
            />
          ) : (
            <OwnerCard
              owner={selected}
              roleLinks
              onSelectPerson={selectPerson}
              onSelectProperty={selectProperty}
              onSelectOwner={selectOwner}
              onSelectOwnerByKey={selectOwnerByKey}
              propertyContext={selected.propertyContext}
              showTitle={Boolean(propertyAddress)}
            />
          )}
        </div>
      )}
      <AboutTool detailView={Boolean(selected)} key={selected ? 'detail' : 'home'} />
    </section>
  )
}

function ResultRow({ kind, title, meta, onClick }) {
  return (
    <button onClick={onClick} className={`${ROW.button} flex items-start gap-3`}>
      <EntityIcon kind={kind} className={`mt-0.5 ${ROW.icon}`} />
      <span className="min-w-0">
        <span className={`block ${ROW.title}`}>{title}</span>
        <span className={`block ${ROW.meta}`}>{meta}</span>
      </span>
    </button>
  )
}

function ResultSection({ label, children }) {
  return (
    <div>
      {label && <p className={ROW.sectionLabel}>{label}</p>}
      <ul className={DIVIDER}>{children}</ul>
    </div>
  )
}

// Shared by the live dropdown and the Enter-key results panel (and /theme samples).
export function ResultsList({ results, onSelectAddress, onSelectOwner, onSelectPerson }) {
  const hasPeople = results.individuals.length > 0 || results.persons.length > 0
  return (
    <>
      {results.addresses.length > 0 && (
        <ResultSection label={results.individuals.length > 0 || results.llcs.length > 0 ? 'Addresses' : null}>
          {results.addresses.map((record, i) => (
            <li key={`addr-${i}`}>
              <ResultRow
                kind="property"
                title={`${record.address}${record.city ? `, ${record.city}` : ''}`}
                meta={record.llcName || record.owner}
                onClick={() => onSelectAddress(record)}
              />
            </li>
          ))}
        </ResultSection>
      )}
      {hasPeople && (
        <ResultSection label="People">
          {results.persons.map((person, i) => (
            <li key={`person-${i}`}>
              <ResultRow
                kind="person"
                title={person.name}
                meta={person.hasOwnershipRole ? propertiesLabel(person.totalPropertyCount ?? person.propertyCount) : 'Resident agent'}
                onClick={() => onSelectPerson(person.name)}
              />
            </li>
          ))}
          {results.individuals.map((owner, i) => (
            <li key={`ind-${i}`}>
              <ResultRow
                kind="person"
                title={owner.owner}
                meta={propertiesLabel(owner.properties.length)}
                onClick={() => onSelectOwner(owner)}
              />
            </li>
          ))}
        </ResultSection>
      )}
      {results.llcs.length > 0 && (
        <ResultSection label="LLCs">
          {results.llcs.map((owner, i) => (
            <li key={`llc-${i}`}>
              <ResultRow
                kind="llc"
                title={owner.llcName}
                meta={propertiesLabel(owner.properties.length)}
                onClick={() => onSelectOwner(owner)}
              />
            </li>
          ))}
        </ResultSection>
      )}
    </>
  )
}

function SearchResultsPanel({ results, onSelectAddress, onSelectOwner, onSelectPerson, onClear }) {
  const total = results.addresses.length + results.individuals.length + results.persons.length + results.llcs.length

  return (
    <div className="mt-3">
      <div className="flex items-center justify-between mb-2">
        <p className="font-sans text-sm text-ink-body">
          {total} result{total !== 1 ? 's' : ''} for &ldquo;{results.query}&rdquo;
        </p>
        <button onClick={onClear} className="font-sans text-sm text-ink-body underline decoration-1 hover:decoration-2 cursor-pointer">
          Clear
        </button>
      </div>
      <div className={`${PANEL} ${DIVIDER}`}>
        <ResultsList
          results={results}
          onSelectAddress={onSelectAddress}
          onSelectOwner={onSelectOwner}
          onSelectPerson={onSelectPerson}
        />
      </div>
    </div>
  )
}
