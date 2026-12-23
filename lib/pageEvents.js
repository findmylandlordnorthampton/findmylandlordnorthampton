// Window events that let separate components on the page talk without shared state.

// Header home link → LandlordSearch clears back to a fresh search (same route, so
// Next.js doesn't remount it).
export const RESET_SEARCH_EVENT = 'landlord-search:reset'

// Help links → the accordion opens the item containing the target id and scrolls to
// it. Help targets: 'what-is-an-llc', 'llc-manager', 'llc-authorized-signer',
// 'llc-resident-agent'.
export const HELP_EVENT = 'help:open'

// Only ever fired by a click. It deliberately doesn't touch the URL hash: a hash left
// in the URL would re-open and scroll to the help on every remount or reload.
export function openHelp(id) {
  window.dispatchEvent(new CustomEvent(HELP_EVENT, { detail: { id } }))
}

// Run `fn(id)` on every openHelp. Returns the unsubscribe function, for useEffect.
export function onHelp(fn) {
  const handler = e => fn(e.detail.id)
  window.addEventListener(HELP_EVENT, handler)
  return () => window.removeEventListener(HELP_EVENT, handler)
}
