'use client'

import { openHelp } from '../lib/pageEvents'

// A link to an explainer in the page's help accordion ("What is an LLC?", or a role
// inside it). On click it opens the accordion item and scrolls to the target; the
// URL is never changed (see openHelp).
export function HelpLink({ id, className = '', children }) {
  return (
    <a
      href={`#${id}`}
      onClick={e => {
        e.preventDefault()
        openHelp(id)
      }}
      className={className}
    >
      {children}
    </a>
  )
}
