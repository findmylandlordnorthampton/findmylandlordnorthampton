'use client'

import { useEffect, useState } from 'react'
import { ArrowUp } from 'lucide-react'

function scrollToTop() {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
  // Move keyboard/screen-reader focus to the top too, not just the viewport
  const h1 = document.querySelector('main h1')
  if (h1) {
    h1.setAttribute('tabindex', '-1')
    h1.focus({ preventScroll: true })
  }
}

// "Back to top" text link in SiteFooter (right, under where the mobile floating
// button sits).
// Only shown when the page is long enough to need it; watches the body's size
// because cards load in after the first render.
export function BackToTop() {
  const [needed, setNeeded] = useState(false)

  useEffect(() => {
    const check = () => setNeeded(document.documentElement.scrollHeight > window.innerHeight * 1.5)
    const observer = new ResizeObserver(check)
    observer.observe(document.body)
    window.addEventListener('resize', check)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', check)
    }
  }, [])

  if (!needed) return null

  return (
    <button
      type="button"
      onClick={scrollToTop}
      className="inline-flex items-center gap-2 font-sans text-sm text-ink-meta underline-offset-4 hover:underline hover:text-ink-body cursor-pointer"
    >
      <ArrowUp aria-hidden="true" className="size-4" />
      Back to top
    </button>
  )
}

// Mobile only (hidden from sm up): a floating button, bottom-right, once you've
// scrolled a full screen (the H1 and search box are out of view). It hides whenever the footer is on screen, where
// the footer's own "Back to top" takes over in the same spot.
export function FloatingBackToTop() {
  const [scrolled, setScrolled] = useState(false)
  const [footerVisible, setFooterVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight)
    window.addEventListener('scroll', onScroll, { passive: true })
    const footer = document.querySelector('footer')
    const observer = footer && new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting))
    if (footer) observer.observe(footer)
    return () => {
      window.removeEventListener('scroll', onScroll)
      observer?.disconnect()
    }
  }, [])

  if (!scrolled || footerVisible) return null

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Back to top"
      className="sm:hidden fixed bottom-4 right-4 z-40 size-11 flex items-center justify-center bg-surface-raised border-2 border-line-strong text-ink-accent cursor-pointer"
    >
      <ArrowUp aria-hidden="true" className="size-5" />
    </button>
  )
}
