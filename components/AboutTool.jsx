// "About this tool" — below the search on the landing page. Copy adapted from the
// "Who is my landlord??" tenant flyer.

'use client'

import Link from 'next/link'
import { Accordion, AccordionItem } from './Accordion'
import { HelpLink } from './HelpLink'
import { PROSE, SOURCES, ExternalLink } from './Prose'

const { H3, BODY, LINK } = PROSE

// Accordion (components/Accordion.jsx): items open independently (`multiple`),
// eased height animation. These classes set this page's type and spacing on top of it.
function Section({ id, title, children }) {
  return (
    <AccordionItem
      id={id}
      title={title}
      className="not-last:border-b border-line-subtle"
      triggerClassName="py-4 font-sans font-bold text-xl text-ink-heading"
      contentClassName="pb-6"
    >
      {children}
    </AccordionItem>
  )
}

// A term and its one-line definition. The id is a help-link target: role labels on
// cards open the accordion item and scroll here.
function Term({ id, label, children }) {
  return (
    <div id={id} className="scroll-mt-4">
      <dt className="font-sans font-bold text-base text-ink-heading">{label}</dt>
      <dd className={BODY}>{children}</dd>
    </div>
  )
}

const OTHER_WAYS = [
  {
    title: 'Check your lease',
    body: 'Your lease may list the company that owns your building, the person who owns it, or both.',
  },
  {
    title: 'Massachusetts Corporations Division — Business Entity Search',
    body: 'If you know a company name, you can look up the people registered to it.',
    href: SOURCES.corporations,
    linkLabel: 'Search business entities',
  },
  {
    title: 'City of Northampton GIS',
    body: 'Search by address or owner name to find properties on the city’s map.',
    href: SOURCES.cityGis,
    linkLabel: 'Open the city map',
  },
  {
    title: 'Hampshire County Registry of Deeds',
    body: 'Find the deed to your building and other historical records. Tip: the grantor is the seller of the property, and the grantee is the buyer.',
    href: SOURCES.deeds,
    linkLabel: 'Search the registry',
  },
]

// detailView: a card is showing — everything starts closed so the help sits quietly
// below the card. The parent remounts this (key) when the view changes.
export function AboutTool({ detailView = false }) {
  return (
    // Spacing rhythm for the landing page: H1 → input 16px (mb-4 in LandlordSearch),
    // search → this accordion 48px (mt-12), accordion rows 16px, open content 24px.
    <section aria-label="About this tool and other resources" className="mt-12">
      {/* About is open by default on the landing page: it's the intro a first-time visitor needs */}
      <Accordion multiple defaultOpen={detailView ? [] : ['about']}>
        <Section id="about" title="About">
          <p className={BODY}>
            Sometimes the buildings we live in are owned by companies called{' '}
            <HelpLink id="what-is-an-llc" className={LINK}>LLCs</HelpLink>. This search tool connects
            Northampton rental properties to the companies that own them and the people
            registered behind those companies. Use it to find out who your landlord is and what other properties they may own.
          </p>
          <p className="mt-4 font-sans text-base text-ink-heading">
            Get to know tenants who share your landlord! We are stronger together.
          </p>
        </Section>

        <Section id="what-is-an-llc" title="What is an LLC?">
          <p className={BODY}>
            An LLC (limited liability company) is a business that can own property but is legally
            separate from the people behind it. Massachusetts doesn’t require LLCs to publicly list
            their owners, so this tool shows the people each LLC has registered with the state:
          </p>
          <dl className="mt-4 space-y-3">
            <Term id="llc-manager" label="Manager">
              Runs the LLC, usually the closest public link to who’s behind it.
            </Term>
            <Term id="llc-authorized-signer" label="Authorized signer">
              Allowed to sign documents for the LLC, such as its state filings or deeds, but not
              listed as a Manager. Some LLCs name no one else, so this can be the only person shown.
            </Term>
            <Term id="llc-resident-agent" label="Resident Agent">
              Receives lawsuits and other official legal papers for the LLC. It’s often a lawyer
              or filing service, so a Resident Agent isn’t necessarily an owner.
            </Term>
          </dl>
        </Section>

        <Section id="sources" title="Where the data comes from">
          <ul className={`${BODY} list-disc pl-5 space-y-2`}>
            <li>
              Property owners and unit counts come from{' '}
              <ExternalLink href={SOURCES.massgis}>MassGIS Property Tax Parcels</ExternalLink>,
              the state’s standardized copy of each city’s assessor records.
            </li>
            <li>
              The people behind each LLC (managers, authorized signers and resident agents) come from
              filings with the{' '}
              <ExternalLink href={SOURCES.corporations}>Massachusetts Corporations Division</ExternalLink>.
            </li>
            <li>
              Homes where the owner appears to live there (their mailing address matches the
              property) and condominium units are not included.
            </li>
          </ul>
          <p className={`${BODY} mt-4`}>
            Ownership changes, and these records can be out of date. For the most current
            owner of a property, check the{' '}
            <ExternalLink href={SOURCES.deeds}>Hampshire County Registry of Deeds</ExternalLink>.
          </p>
          <p className={`${BODY} mt-4`}>
            <Link href="/methodology" className={LINK}>Learn more about the data →</Link>
          </p>
        </Section>

        <Section id="other-ways" title="Other ways to find out who owns your building">
          <ol className="space-y-6">
            {OTHER_WAYS.map((way, i) => (
              <li key={way.title}>
                <h3 className={H3}>{i + 1}. {way.title}</h3>
                <p className={BODY}>{way.body}</p>
                {way.href && (
                  <p className={`${BODY} mt-1`}>
                    <ExternalLink href={way.href}>{way.linkLabel}</ExternalLink>
                  </p>
                )}
              </li>
            ))}
          </ol>
        </Section>
      </Accordion>
    </section>
  )
}
