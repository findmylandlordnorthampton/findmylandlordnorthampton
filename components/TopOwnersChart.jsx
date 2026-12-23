'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Building, House } from 'lucide-react'
import { TEXT } from '../lib/textStyles'
import { propertiesLabel } from '../lib/countLabel'
import { setReturnTo } from '../lib/backLink'

// Biggest landlords: one horizontal bar per landlord group (people linked through
// shared LLCs, built in process.py). Plain HTML bars rather than a chart library:
// labels sit above each bar so long names wrap instead of truncating, and every
// number is written out (no tooltip-only values). Names link to their card pages.
const METRICS = {
  units: { Icon: House, label: 'Units' },
  properties: { Icon: Building, label: 'Properties' },
}

// Which landlords are listed. "Excluding" leaves out every landlord that owns a
// building the tax records classify as public (970) or affordable (114) housing
// (process.py ownsPublicOrAffordable). Tax codes only, no hand-picked list.
const SCOPES = {
  all: 'All landlords',
  'public-affordable': 'Excluding public & affordable housing',
}

// Filter bar: one bordered box holding both settings for the list, so they read as
// controls rather than headings. "Show" is radio buttons and "Rank by" is segmented
// buttons, so the two don't look like the same control.
function FilterBar({ scope, onScope, metric, onMetric }) {
  return (
    <div className="border border-line-strong bg-surface-raised px-4 py-3 mb-6 space-y-3">
      <fieldset>
        {/* float keeps the legend beside the options (a legend can't be a flex item);
            the options stack on phones and sit in a row from sm up */}
        <legend className="float-left w-20 min-h-11 flex items-center font-sans text-sm text-ink-meta">Show</legend>
        <div className="flex flex-col sm:flex-row sm:gap-x-5">
        {Object.entries(SCOPES).map(([id, label]) => (
          <label key={id} className="inline-flex items-center gap-2 min-h-11 font-sans text-base text-ink-heading cursor-pointer">
            <input
              type="radio"
              name="scope"
              value={id}
              checked={scope === id}
              onChange={() => onScope(id)}
              className="size-4 accent-ink-accent cursor-pointer"
            />
            {label}
          </label>
        ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center">
        <span id="rank-by" className="w-20 font-sans text-sm text-ink-meta">Rank by</span>
        <div role="group" aria-labelledby="rank-by" className="inline-flex border border-line-strong">
          {Object.entries(METRICS).map(([id, m]) => (
            <button
              key={id}
              type="button"
              aria-pressed={metric === id}
              onClick={() => onMetric(id)}
              className={`relative focus-visible:z-10 inline-flex items-center gap-2 px-3 py-1.5 font-sans text-sm cursor-pointer not-first:border-l border-line-strong ${
                metric === id ? 'bg-surface-hover text-ink-hover' : 'bg-surface-raised text-ink-heading hover:underline underline-offset-4'
              }`}
            >
              <m.Icon aria-hidden="true" className="size-4" />
              {m.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// People shown before "+ N others"
const PEOPLE_SHOWN = 2

// Rows in each list, kept short so the page stays simple. The API caps at 10 too.
const ROWS = 10

// "79 units" / "79+ units" (some buildings have no MassGIS count)
function unitTotal(g) {
  return `${g.unitCount}${g.unitCountComplete ? '' : '+'} ${g.unitCount === 1 ? 'unit' : 'units'}`
}

// Link to a card page (/?person= or /?owner=) that tells the card its Back should
// return here, not to the search (lib/backLink.js)
function CardLink({ params, className, children }) {
  return (
    <Link
      href={`/?${new URLSearchParams(params)}`}
      onClick={() => setReturnTo({ label: 'biggest landlords' })}
      className={className}
    >
      {children}
    </Link>
  )
}

function GroupRow({ group, metric, max }) {
  const [expanded, setExpanded] = useState(false)
  const value = metric === 'units' ? group.unitCount : group.propertyCount
  const people = expanded ? group.people : group.people.slice(0, PEOPLE_SHOWN)
  const hidden = group.people.length - people.length

  return (
    <li className="py-3">
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        {/* Owners with no LLC (e.g. Smith College) have no people; link to their owner card */}
        {group.owner && (
          <CardLink params={{ owner: group.owner }} className={TEXT.entityLink}>
            {group.owner}
          </CardLink>
        )}
        {people.map((name, i) => (
          <span key={name}>
            <CardLink params={{ person: name }} className={TEXT.entityLink}>
              {name}
            </CardLink>
            {i < people.length - 1 && <span className={TEXT.secondary}>,</span>}
          </span>
        ))}
        {hidden > 0 && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className={`${TEXT.secondary} underline decoration-dotted decoration-1 underline-offset-2 hover:decoration-solid cursor-pointer`}
          >
            + {hidden} {hidden === 1 ? 'other' : 'others'}
          </button>
        )}
      </p>
      {group.llcs.length > 0 && (
        <p className={`${TEXT.secondary} mt-1`}>
          {group.llcs.map((llc, i) => (
            <span key={llc.llcName}>
              {i > 0 && ' · '}
              <CardLink
                params={{ owner: llc.llcName }}
                className="underline decoration-dotted decoration-1 underline-offset-2 hover:decoration-solid"
              >
                {llc.llcName}
              </CardLink>
            </span>
          ))}
        </p>
      )}
      <div className="mt-2 flex items-center gap-3">
        {/* The value text carries the number; the bar is visual only */}
        <div className="flex-1">
          <div
            aria-hidden="true"
            className="h-3 rounded-r bg-ink-accent"
            style={{ width: `${max ? (value / max) * 100 : 0}%` }}
          />
        </div>
        <span className="font-sans text-sm text-ink-body whitespace-nowrap w-24 shrink-0">
          {metric === 'units' ? unitTotal(group) : propertiesLabel(group.propertyCount)}
        </span>
      </div>
    </li>
  )
}

export function TopOwnersChart() {
  const [metric, setMetric] = useState('units')
  const [scope, setScope] = useState('all')
  const [data, setData] = useState([])

  useEffect(() => {
    const exclude = scope === 'all' ? '' : `&exclude=${scope}`
    fetch(`/api/top-owners?limit=${ROWS}&by=${metric}${exclude}`)
      .then(r => r.json())
      .then(setData)
  }, [metric, scope])

  if (!data.length) return null

  const max = Math.max(...data.map(g => (metric === 'units' ? g.unitCount : g.propertyCount)))

  return (
    <section>
      <p className="font-sans text-sm text-ink-body mb-4">
        Each entry groups LLCs that share a Manager or Authorized signer, plus the buildings those people own in their own name. Owners without an LLC are listed under their own name. These groups are a hypothesis about who owns what, based on public records, not proof of ownership.{' '}
        <Link href="/methodology#biggest-landlords" className="text-ink-accent underline underline-offset-2 decoration-1 hover:decoration-2">
          Learn more about the data →
        </Link>
      </p>
      <FilterBar scope={scope} onScope={setScope} metric={metric} onMetric={setMetric} />
      {/* Keyed by both controls so "+ N others" collapses again when the list changes */}
      <ol key={`${metric}-${scope}`} className="divide-y divide-line-subtle">
        {data.map(group => (
          <GroupRow key={group.id} group={group} metric={metric} max={max} />
        ))}
      </ol>
      <p className="mt-6 font-sans text-sm text-ink-body">
        Showing the {data.length} largest landlords by {metric === 'units' ? 'units' : 'properties'}
        {scope === 'all' ? '' : ', excluding public and affordable housing'}.{' '}
        <Link href="/" className="underline decoration-dotted decoration-1 underline-offset-2 hover:decoration-solid">
          Search for any other landlord
        </Link>
      </p>
    </section>
  )
}
