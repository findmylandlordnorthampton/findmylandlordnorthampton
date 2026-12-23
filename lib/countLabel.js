// Counts, worded the same everywhere (see CLAUDE.md > Counts in the UI). Units appear
// only as one fact at the end of a card; everything else counts properties.

// "3 properties"
export function propertiesLabel(n) {
  return plural(n, 'property', 'properties')
}

// A unit total on a person or LLC card: "79", or "At least 79" when some buildings
// have no MassGIS count. null when nothing is known, so the Fact hides.
export function estimatedUnits(total, complete) {
  if (!total) return null
  return complete ? String(total) : `At least ${total}`
}

function plural(n, one, many) {
  return `${n} ${n === 1 ? one : many}`
}
