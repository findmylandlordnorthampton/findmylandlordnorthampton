// Candidate fonts for the /theme type playground. Loaded only on this page — the
// site itself uses Work Sans + IBM Plex Mono from app/layout.js. To adopt one,
// swap it into layout.js under the same --font-body / --font-display variables.
import {
  Arimo,
  Special_Elite,
  Public_Sans,
  Atkinson_Hyperlegible_Next,
  IBM_Plex_Sans,
  Source_Sans_3,
  Courier_Prime,
  Space_Mono,
  Cutive_Mono,
} from 'next/font/google'

const arimo = Arimo({ subsets: ['latin'], variable: '--font-try-arimo' })
const specialElite = Special_Elite({ subsets: ['latin'], weight: '400', variable: '--font-try-special-elite' })
const publicSans = Public_Sans({ subsets: ['latin'], variable: '--font-try-public-sans' })
const atkinson = Atkinson_Hyperlegible_Next({ subsets: ['latin'], variable: '--font-try-atkinson', adjustFontFallback: false }) // next/font has no fallback metrics for it
const plexSans = IBM_Plex_Sans({ subsets: ['latin'], variable: '--font-try-plex-sans' })
const sourceSans = Source_Sans_3({ subsets: ['latin'], variable: '--font-try-source-sans' })
const courierPrime = Courier_Prime({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-try-courier-prime' })
const spaceMono = Space_Mono({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-try-space-mono' })
const cutiveMono = Cutive_Mono({ subsets: ['latin'], weight: '400', variable: '--font-try-cutive-mono' })

// cssVar: null means "the site's current font" — leave the variable untouched.
export const BODY_FONTS = [
  { id: 'work-sans', label: 'Work Sans (current)', cssVar: null },
  { id: 'arimo', label: 'Arimo (previous)', cssVar: '--font-try-arimo' },
  { id: 'public-sans', label: 'Public Sans', cssVar: '--font-try-public-sans' },
  { id: 'atkinson', label: 'Atkinson Hyperlegible Next', cssVar: '--font-try-atkinson' },
  { id: 'plex-sans', label: 'IBM Plex Sans', cssVar: '--font-try-plex-sans' },
  { id: 'source-sans', label: 'Source Sans 3', cssVar: '--font-try-source-sans' },
]

export const HEADING_FONTS = [
  { id: 'plex-mono', label: 'IBM Plex Mono (current)', cssVar: null },
  { id: 'special-elite', label: 'Special Elite', cssVar: '--font-try-special-elite' },
  { id: 'courier-prime', label: 'Courier Prime', cssVar: '--font-try-courier-prime' },
  { id: 'space-mono', label: 'Space Mono', cssVar: '--font-try-space-mono' },
  { id: 'cutive-mono', label: 'Cutive Mono', cssVar: '--font-try-cutive-mono' },
]

// Applied to the playground wrapper so every --font-try-* variable is defined there.
export const FONT_VARIABLE_CLASSES = [
  arimo, specialElite, publicSans, atkinson, plexSans, sourceSans,
  courierPrime, spaceMono, cutiveMono,
].map(f => f.variable).join(' ')
