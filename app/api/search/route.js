import { NextResponse } from 'next/server'
import { readFileSync } from 'fs'
import { join } from 'path'

const STREET_ABBREVS = {
  st: 'street', ave: 'avenue', rd: 'road', dr: 'drive',
  blvd: 'boulevard', ln: 'lane', ct: 'court', pl: 'place',
  ter: 'terrace', terr: 'terrace', cir: 'circle', sq: 'square',
  hwy: 'highway', pkwy: 'parkway', expy: 'expressway', rte: 'route',
}

function normalizeForSearch(text) {
  if (!text) return ''
  return text.toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .map(w => STREET_ABBREVS[w] || w)
    .join(' ')
}

let cachedData = null
let cachedPersons = null

function getData() {
  if (!cachedData) {
    const file = join(process.cwd(), 'data/processed/landlords.json')
    cachedData = JSON.parse(readFileSync(file, 'utf-8'))
  }
  return cachedData
}

function getPersonsData() {
  if (!cachedPersons) {
    const file = join(process.cwd(), 'data/processed/persons.json')
    cachedPersons = JSON.parse(readFileSync(file, 'utf-8'))
  }
  return cachedPersons
}

function groupByOwner(properties) {
  const groups = {}
  for (const p of properties) {
    const key = p.llcName || p.owner
    if (!groups[key]) groups[key] = { ...p, properties: [], unitsByAddress: {}, totalUnits: 0 }
    groups[key].properties.push(p.address)
    // units is null when MassGIS had no unambiguous match — left out of both, not counted as 0
    if (p.units != null) {
      groups[key].unitsByAddress[p.address] = p.units
      groups[key].totalUnits += p.units
    }
  }
  return Object.values(groups)
}

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const q = (searchParams.get('q') || '').toLowerCase().trim()
  const ownerKey = searchParams.get('owner') || ''
  const personName = searchParams.get('person') || ''

  const data = getData()

  // Exact owner lookup — returns single grouped owner profile
  if (ownerKey) {
    const matches = data.filter(p => (p.llcName || p.owner) === ownerKey)
    const grouped = groupByOwner(matches)
    return NextResponse.json(grouped[0] || null)
  }

  // Person lookup — returns full person profile from persons.json, with each
  // linked LLC enriched with its full owner profile from landlords.json
  if (personName) {
    const persons = getPersonsData()
    const person = persons.find(p => p.name === personName)
    if (!person) return NextResponse.json(null)
    const llcRoles = person.llcRoles.map(llcRole => {
      const grouped = groupByOwner(data.filter(p => p.llcName === llcRole.llcName))[0]
      return { ...llcRole, ...grouped }
    })
    return NextResponse.json({ ...person, llcRoles })
  }

  // Search — returns address matches (flat) + owner/LLC/person matches separately
  if (q.length < 4) return NextResponse.json({ addresses: [], individuals: [], persons: [], llcs: [] })

  const normalizedQ = normalizeForSearch(q)
  const queryTokens = normalizedQ.split(' ').filter(Boolean)
  const matchesTokens = (field) => field && queryTokens.every(t => field.includes(t))

  const addressMatches = data.filter(p =>
    p.addressSearch && p.addressSearch.includes(normalizedQ)
  )

  // Individual property owners (OWNER1 match, no LLC)
  const individualMatches = data.filter(p =>
    !p.llcName &&
    !(p.addressSearch && p.addressSearch.includes(normalizedQ)) &&
    matchesTokens(p.ownerSearch)
  )

  // LLC-affiliated people from persons.json
  const persons = getPersonsData()
  const personMatches = persons
    .filter(p => matchesTokens(p.nameSearch))
    .slice(0, 10)
    .map(p => ({ name: p.name, totalPropertyCount: p.totalPropertyCount, totalUnitCount: p.totalUnitCount, totalUnitCountComplete: p.totalUnitCountComplete, llcCount: p.llcCount, hasOwnershipRole: p.hasOwnershipRole }))

  // LLC name matches only
  const llcMatches = data.filter(p =>
    p.llcName && matchesTokens(p.llcSearch)
  )

  return NextResponse.json({
    addresses: addressMatches.slice(0, 30),
    individuals: groupByOwner(individualMatches).slice(0, 10),
    persons: personMatches,
    llcs: groupByOwner(llcMatches).slice(0, 10),
  })
}
