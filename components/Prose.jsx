// Shared styles and links for long-form text: the About accordion and the
// Methodology page. No 'use client', so server pages can import it too.

export const PROSE = {
  h2: 'font-sans font-bold text-xl text-ink-heading',
  H3: 'font-sans font-bold text-lg text-ink-heading',
  BODY: 'font-sans text-base leading-relaxed text-ink-body',
  LINK: 'text-ink-accent underline underline-offset-2 decoration-1 hover:decoration-2 break-words',
}

export const SOURCES = {
  massgis: 'https://www.mass.gov/info-details/massgis-data-property-tax-parcels',
  corporations: 'https://corp.sec.state.ma.us/corpweb/CorpSearch/CorpSearch.aspx',
  cityGis: 'https://hosting.tighebond.com/northamptonma_public',
  deeds: 'https://www.masslandrecords.com/Hampshire/D/Default.aspx',
  // This site's code and saved records
  github: 'https://github.com/findmylandlordnorthampton/findmylandlordnorthampton',
}

export function ExternalLink({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={PROSE.LINK}>
      {children}
    </a>
  )
}
