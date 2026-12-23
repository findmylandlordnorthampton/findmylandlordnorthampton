'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { RESET_SEARCH_EVENT } from '../lib/pageEvents'
import { ThemeToggle } from './ThemeToggle'

const NAV_LINKS = [
  { label: 'See the biggest landlords', href: '/biggest-landlords' },
]

export function SiteHeader() {
  const pathname = usePathname()
  return (
    <header className="w-full border-b border-line-subtle">
      {/* min-h + py instead of a fixed height, so the title and nav can wrap on phones */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-16 py-3 flex items-center justify-between gap-6">
        {/* Emoji in its own column, so a wrapped second line aligns with the text, not under the emoji */}
        {/* Already on /: same route, so Next.js won't remount the search — tell it to reset */}
        <Link
          href="/"
          onClick={() => { if (pathname === '/') window.dispatchEvent(new Event(RESET_SEARCH_EVENT)) }}
          className="group flex items-start gap-2 min-w-0"
        >
          <span aria-hidden="true" className="shrink-0 text-base sm:text-lg leading-snug">🔍</span>
          <span className="font-sans font-bold text-base sm:text-lg leading-snug text-ink-header underline-offset-4 group-hover:underline">
            Find My Landlord Northampton
          </span>
        </Link>

        <nav className="flex items-center gap-4 font-sans text-sm text-right">
          {NAV_LINKS.map(({ label, href }) => (
            <Link
              key={label}
              href={href}
              aria-current={pathname === href ? 'page' : undefined}
              className="text-ink-header-meta underline decoration-dotted underline-offset-2 hover:text-ink-header hover:decoration-solid transition-colors"
            >
              {label}
            </Link>
          ))}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  )
}
