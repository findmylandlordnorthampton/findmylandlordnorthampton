'use client'

import { useEffect, useState } from 'react'
import { PANEL, TEXT } from '../../lib/textStyles'

// Tailwind v4 utilities read these variables (`.font-sans { font-family:
// var(--font-body) }`, `.text-sm { font-size: var(--text-sm) }`), so overriding
// them on a wrapper restyles everything inside it — and nothing outside it.
const SIZE_SCALES = [
  { id: 'current', label: 'Current (12 / 14 / 16 / 18px)', sizes: null },
  { id: 'plus1', label: '+1px (13 / 15 / 17 / 19px)', sizes: { xs: 13, sm: 15, base: 17, lg: 19 } },
  { id: 'plus2', label: '+2px (14 / 16 / 18 / 20px)', sizes: { xs: 14, sm: 16, base: 18, lg: 20 } },
]

// Light-mode page background. Every option keeps all ink tokens ≥ 8:1.
const PAGE_COLORS = [
  { id: 'paper', label: 'Paper #f5f2e8 (current)', value: null },
  { id: 'cream', label: 'Cream #e6e1cb (previous)', value: '#e6e1cb' },
  { id: 'soft-cream', label: 'Soft cream #efebdc', value: '#efebdc' },
  { id: 'off-white', label: 'Off-white #fafaf7', value: '#fafaf7' },
  { id: 'white', label: 'White #ffffff', value: '#ffffff' },
]

// Header treatments, expressed as overrides of the header tokens. The page option
// points at page tokens, so it follows light/dark automatically.
const HEADERS = [
  { id: 'raised', label: 'White / raised, rule below (current)', vars: null },
  {
    id: 'page',
    label: 'Same as page, rule below',
    vars: { 'surface-header': 'var(--surface-page)', 'ink-header': 'var(--ink-heading)', 'ink-header-meta': 'var(--ink-meta)' },
  },
  {
    id: 'black',
    label: 'Black bar (previous)',
    vars: { 'surface-header': '#111111', 'ink-header': '#ffffff', 'ink-header-meta': '#c8c8c8' },
  },
]

// The header and page background sit outside the preview wrapper, so these two
// are applied as a <style> tag on the document — it unmounts when you leave /theme.
function surfaceCss(pageColor, header) {
  let css = ''
  if (pageColor.value) css += `:root:not(.dark) { --surface-page: ${pageColor.value}; }\n`
  if (header.vars) {
    const decls = Object.entries(header.vars).map(([k, v]) => `--${k}: ${v};`).join(' ')
    css += `:root, :root.dark { ${decls} }\n`
  }
  return css
}

const STORAGE_KEY = 'theme-type-playground'

function loadSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}
  } catch {
    return {}
  }
}

function Select({ label, value, options, onChange }) {
  return (
    <label className="block">
      <span className={`${TEXT.eyebrow} block mb-1`}>{label}</span>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className={`${PANEL} w-full px-3 py-2 font-sans text-base text-ink-heading cursor-pointer`}
      >
        {options.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
    </label>
  )
}

export function TypePlayground({ bodyFonts, headingFonts, fontVariableClasses, children }) {
  const [bodyId, setBodyId] = useState(bodyFonts[0].id)
  const [headingId, setHeadingId] = useState(headingFonts[0].id)
  const [scaleId, setScaleId] = useState(SIZE_SCALES[0].id)
  const [pageColorId, setPageColorId] = useState(PAGE_COLORS[0].id)
  const [headerId, setHeaderId] = useState(HEADERS[0].id)

  // Restore the last choice after mount (localStorage isn't available during SSR)
  useEffect(() => {
    const saved = loadSaved()
    /* eslint-disable react-hooks/set-state-in-effect */
    if (bodyFonts.some(f => f.id === saved.body)) setBodyId(saved.body)
    if (headingFonts.some(f => f.id === saved.heading)) setHeadingId(saved.heading)
    if (SIZE_SCALES.some(s => s.id === saved.scale)) setScaleId(saved.scale)
    if (PAGE_COLORS.some(c => c.id === saved.pageColor)) setPageColorId(saved.pageColor)
    if (HEADERS.some(h => h.id === saved.header)) setHeaderId(saved.header)
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [bodyFonts, headingFonts])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        body: bodyId, heading: headingId, scale: scaleId, pageColor: pageColorId, header: headerId,
      }))
    } catch {
      // private window / blocked storage — the choice just won't persist
    }
  }, [bodyId, headingId, scaleId, pageColorId, headerId])

  const body = bodyFonts.find(f => f.id === bodyId)
  const heading = headingFonts.find(f => f.id === headingId)
  const scale = SIZE_SCALES.find(s => s.id === scaleId)
  const pageColor = PAGE_COLORS.find(c => c.id === pageColorId)
  const header = HEADERS.find(h => h.id === headerId)

  const style = {}
  if (body.cssVar) style['--font-body'] = `var(${body.cssVar})`
  if (heading.cssVar) style['--font-display'] = `var(${heading.cssVar})`
  if (scale.sizes) {
    for (const [name, px] of Object.entries(scale.sizes)) style[`--text-${name}`] = `${px / 16}rem`
  }

  const changed = body.cssVar || heading.cssVar || scale.sizes || pageColor.value || header.vars

  return (
    <div>
      <style>{surfaceCss(pageColor, header)}</style>
      <div className="sticky top-0 z-10 -mx-8 px-8 py-4 mb-10 bg-surface-page border-b-2 border-line-strong">
        <div className="grid gap-4 sm:grid-cols-3">
          <Select label="Body font" value={bodyId} options={bodyFonts} onChange={setBodyId} />
          <Select label="Heading font" value={headingId} options={headingFonts} onChange={setHeadingId} />
          <Select label="Text size" value={scaleId} options={SIZE_SCALES} onChange={setScaleId} />
          <Select label="Page color (light mode)" value={pageColorId} options={PAGE_COLORS} onChange={setPageColorId} />
          <Select label="Header" value={headerId} options={HEADERS} onChange={setHeaderId} />
        </div>
        <p className={`${TEXT.secondary} mt-3`}>
          {changed
            ? 'Preview only: this page (including the header) uses these settings; the rest of the site is unchanged.'
            : 'Showing the site’s current type. Pick a font or size to preview it below.'}
        </p>
      </div>
      {/* font-sans here so inherited text re-resolves --font-body inside the wrapper */}
      <div className={`${fontVariableClasses} font-sans`} style={style}>
        {children}
      </div>
    </div>
  )
}
