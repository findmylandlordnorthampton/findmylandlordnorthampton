'use client'

// A property address in a card list. Every address links to that property's view
// (its owner card, with the address as the page H1) — except the property the page
// is currently about, which renders as plain text. Without an onSelect handler
// (e.g. cards on the Biggest landlords page) it is always plain text.
//
// Links use a dotted underline in the surrounding text color, so a list of them
// doesn't compete with the solid-underlined accent entity links (see CLAUDE.md).
export function PropertyAddress({ address, city, onSelect, isCurrent = false }) {
  const cityText = city ? `, ${city}` : ''
  if (!onSelect || isCurrent) {
    return <span aria-current={isCurrent ? 'page' : undefined}>{address}{cityText}</span>
  }
  return (
    <>
      <button
        type="button"
        onClick={onSelect}
        className="text-left underline decoration-dotted decoration-1 underline-offset-2 hover:decoration-solid cursor-pointer"
      >
        {address}
      </button>
      {cityText}
    </>
  )
}
