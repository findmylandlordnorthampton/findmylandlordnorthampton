import { TypePlayground } from './TypePlayground'
import { ComponentSamples } from './ComponentSamples'
import { BODY_FONTS, HEADING_FONTS, FONT_VARIABLE_CLASSES } from './fonts'

// Only the pairs allowed by CLAUDE.md > Branding > Color tokens — the same pairs
// scripts/check_contrast.py verifies at 7:1. Toggle the theme to see both sets.
const SURFACES = [
  { token: 'surface-page', className: 'bg-surface-page border-2 border-line-strong', inks: ['ink-heading', 'ink-accent', 'ink-body', 'ink-meta'] },
  { token: 'surface-raised', className: 'bg-surface-raised border-2 border-line-strong', inks: ['ink-heading', 'ink-accent', 'ink-body', 'ink-meta'] },
  { token: 'surface-hover', className: 'bg-surface-hover', inks: ['ink-hover', 'ink-hover-meta'] },
]

// Static class names so Tailwind can see them
const INK_CLASS = {
  'ink-heading': 'text-ink-heading',
  'ink-accent': 'text-ink-accent',
  'ink-body': 'text-ink-body',
  'ink-meta': 'text-ink-meta',
  'ink-hover': 'text-ink-hover',
  'ink-hover-meta': 'text-ink-hover-meta',
}

function ColorTokens() {
  return (
    <section className="mb-16">
      <h2 className="font-sans font-bold text-3xl mb-4 text-ink-heading">Color tokens</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        {SURFACES.map(surface => (
          <div key={surface.token} className={`${surface.className} p-4`}>
            <p className={`font-mono text-xs mb-3 ${surface.token === 'surface-hover' ? 'text-ink-hover-meta' : 'text-ink-meta'}`}>
              {surface.token}
            </p>
            <ul className="space-y-1">
              {surface.inks.map(ink => (
                <li key={ink} className={`font-sans text-sm ${INK_CLASS[ink]}`}>
                  {ink}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}

export default function ThemePage() {
  return (
    <main id="main" tabIndex={-1} className="flex-1 bg-surface-page px-8 py-12 transition-colors duration-200">
      <div className="max-w-2xl">
        <p className="font-sans text-sm uppercase text-ink-meta mb-10">
          Pattern Library
        </p>
        <TypePlayground bodyFonts={BODY_FONTS} headingFonts={HEADING_FONTS} fontVariableClasses={FONT_VARIABLE_CLASSES}>
          <ComponentSamples />
          <ColorTokens />
        </TypePlayground>
      </div>
    </main>
  )
}
