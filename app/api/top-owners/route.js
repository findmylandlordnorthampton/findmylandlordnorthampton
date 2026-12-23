import { NextResponse } from 'next/server'
import { readFileSync } from 'fs'
import { join } from 'path'

let cachedData = null

function getData() {
  if (!cachedData) {
    const file = join(process.cwd(), 'data/processed/top-owners.json')
    cachedData = JSON.parse(readFileSync(file, 'utf-8'))
  }
  return cachedData
}

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const limit = Math.min(parseInt(searchParams.get('limit') || '10', 10), 10)
  // Landlord groups (people linked through shared LLCs, see process.py). Ranked by
  // total units by default, or ?by=properties; ties fall back to the other count.
  const [first, second] = searchParams.get('by') === 'properties'
    ? ['propertyCount', 'unitCount']
    : ['unitCount', 'propertyCount']
  // ?exclude=public-affordable leaves out every group that owns a building the tax
  // records classify as public (970) or affordable (114) housing
  const groups = searchParams.get('exclude') === 'public-affordable'
    ? getData().filter(g => !g.ownsPublicOrAffordable)
    : getData()
  const ranked = [...groups].sort((a, b) => b[first] - a[first] || b[second] - a[second])
  return NextResponse.json(ranked.slice(0, limit))
}
