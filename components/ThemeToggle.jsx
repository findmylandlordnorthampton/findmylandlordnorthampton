'use client'
import { useTheme } from 'next-themes'
import { Sun, Moon } from 'lucide-react'

// Icon-only button at the end of SiteHeader. The site follows the device's light/dark
// setting (ThemeProvider enableSystem); this is the override. The icon and the
// screen-reader name ("Switch to dark/light mode") are swapped with dark: classes
// rather than from `theme`, which is unknown during SSR and would cause a hydration
// mismatch. 44px tap target, smaller visible icon.
export function ThemeToggle({ className = '' }) {
  const { resolvedTheme, setTheme } = useTheme()

  return (
    <button
      type="button"
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
      className={`size-11 shrink-0 -mr-2.5 inline-flex items-center justify-center text-ink-header-meta hover:text-ink-header cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-accent ${className}`}
    >
      <Moon aria-hidden="true" className="size-5 dark:hidden" />
      <span className="sr-only dark:hidden">Switch to dark mode</span>
      <Sun aria-hidden="true" className="size-5 hidden dark:block" />
      <span className="sr-only hidden dark:inline">Switch to light mode</span>
    </button>
  )
}
