// Where a card's "← Back" should return to when the card was opened from another page
// of the site (e.g. the Biggest landlords chart), rather than from the search.
//
// Kept in module memory, not the URL: Next.js client navigation keeps modules alive, so
// the card page can read it, while a reload or shared link starts empty and falls back
// to "Back to search".
let returnTo = null

// Call from the link's onClick, e.g. setReturnTo({ label: 'biggest landlords' }). Back
// uses history.back(), so only the label ("← Back to biggest landlords") is needed.
export function setReturnTo(target) {
  returnTo = target
}

export function getReturnTo() {
  return returnTo
}

export function clearReturnTo() {
  returnTo = null
}
