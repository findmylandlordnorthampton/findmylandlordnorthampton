'use client'

import { BackToTop, FloatingBackToTop } from './BackToTop'
import { SOURCES } from './Prose'

export function SiteFooter() {
  return (
    <footer className="mt-auto w-full bg-surface-page">
      {/* GitHub link on the left; Back to top on the right, the same side as the mobile
          floating button it takes over from, so that control never jumps sides. (The theme
          toggle is in the header.) */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex items-center justify-between gap-6">
        <a
          href={SOURCES.github}
          target="_blank"
          rel="noopener noreferrer"
          className="font-sans text-sm text-ink-meta underline decoration-dotted decoration-1 underline-offset-2 hover:decoration-solid"
        >
          Code and data on GitHub
        </a>
        <BackToTop />
      </div>
      <FloatingBackToTop />
    </footer>
  )
}
