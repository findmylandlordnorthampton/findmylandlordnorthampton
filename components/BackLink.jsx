'use client'

import Link from 'next/link'
import { TEXT } from '../lib/textStyles'

// "← Back" above a standalone page's H1 (Methodology). Acts like the browser's back
// button when there's somewhere to go back to; opened fresh in a new tab (history
// length 1), it falls through to the link and goes to the search page.
export function BackLink() {
  return (
    <Link
      href="/"
      onClick={e => {
        if (window.history.length > 1) {
          e.preventDefault()
          window.history.back()
        }
      }}
      className={`${TEXT.back} inline-block mb-3`}
    >
      ← Back
    </Link>
  )
}
