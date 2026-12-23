import { Building, Briefcase, User } from 'lucide-react'

// One icon per kind of record: a building (property/address), a person or individual
// owner, an LLC. Decorative — the surrounding text already says what the record is —
// and drawn in currentColor so it takes the text's ink token. Used on search result
// rows, the detail-view H1 and beside the property card's OWNER label — not on every
// address or link.
const ICONS = { property: Building, person: User, llc: Briefcase }

export function EntityIcon({ kind, size = 'size-4', className = '' }) {
  const Icon = ICONS[kind]
  return <Icon aria-hidden="true" className={`${size} shrink-0 ${className}`} />
}
