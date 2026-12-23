'use client'

import { createContext, useContext, useEffect, useId, useRef, useState } from 'react'
import { onHelp } from '../lib/pageEvents'

// Accordion (WAI-ARIA accordion pattern): each header is a heading containing a
// button with aria-expanded; each panel is a labelled region. By default one item
// is open at a time; pass `multiple` to let items open independently. Clicking an
// open item closes it, so all items can be closed.
//
// Height animates via the grid-rows 0fr → 1fr trick, which works in every browser
// (unlike animating <details>). Closed panels stay in the DOM (so the content is
// in the page HTML) but are `inert`, so their links aren't reachable by Tab.
// With the OS "reduce motion" setting on, the height slide and chevron spin are
// dropped but the content still fades (a fade isn't the kind of motion it targets).
//
// Help links (lib/pageEvents.js openHelp) can target an item's id or any element
// inside an item: the item opens and the target scrolls into view once it has.

const TIMING = 'duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'

const AccordionContext = createContext(null)

export function Accordion({ multiple = false, defaultOpen = [], className = '', children }) {
  const [openIds, setOpenIds] = useState(() => [].concat(defaultOpen))
  const rootRef = useRef(null)

  useEffect(() => onHelp(targetId => {
    const target = document.getElementById(targetId)
    const item = target?.closest('[data-accordion-id]')
    if (!item || !rootRef.current?.contains(item)) return
    const itemId = item.dataset.accordionId
    setOpenIds(ids => ids.includes(itemId) ? ids : multiple ? [...ids, itemId] : [itemId])
    // Scroll after the panel has finished opening, so the target's position is final
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setTimeout(() => target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }), reduceMotion ? 0 : 320)
  }), [multiple])

  function toggle(id) {
    setOpenIds(ids => {
      if (ids.includes(id)) return ids.filter(x => x !== id)
      return multiple ? [...ids, id] : [id]
    })
  }

  return (
    <AccordionContext value={{ openIds, toggle }}>
      <div ref={rootRef} className={className}>{children}</div>
    </AccordionContext>
  )
}

export function AccordionItem({ id, title, headingLevel = 2, className = '', triggerClassName = '', contentClassName = '', children }) {
  const { openIds, toggle } = useContext(AccordionContext)
  const open = openIds.includes(id)
  const uid = useId()
  const buttonId = `${uid}-button`
  const panelId = `${uid}-panel`
  const Heading = `h${headingLevel}`

  return (
    <div id={id} data-accordion-id={id} className={`scroll-mt-4 ${className}`}>
      <Heading>
        <button
          id={buttonId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => toggle(id)}
          className={`flex w-full items-center justify-between gap-4 text-left cursor-pointer focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink-accent ${triggerClassName}`}
        >
          {title}
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`size-5 shrink-0 transition-transform motion-reduce:transition-none ${TIMING} ${open ? 'rotate-180' : ''}`}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </Heading>
      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] motion-reduce:transition-opacity ${TIMING} ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
      >
        {/* -mx-1 px-1 keeps link focus outlines from being clipped by overflow-hidden */}
        <div className="overflow-hidden -mx-1 px-1">
          <div className={contentClassName}>{children}</div>
        </div>
      </div>
    </div>
  )
}
