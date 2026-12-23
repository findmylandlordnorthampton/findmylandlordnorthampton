import { PROSE, SOURCES, ExternalLink } from '../../components/Prose'
import { BackLink } from '../../components/BackLink'

export const metadata = {
  title: 'Methodology — Find My Landlord Northampton',
  description: 'How the Find My Landlord Northampton data was collected and how landlords are connected to their buildings.',
}

// For organizers, researchers and reporters who want the details. Plain, direct
// language; examples use made-up names, never real people from the data.
export default function MethodologyPage() {
  return (
    <main id="main" tabIndex={-1} className="flex-1 bg-surface-page px-6 sm:px-8 py-12 transition-colors duration-200">
      <div className="max-w-3xl mx-auto">
        <BackLink />
        <h1 className="font-heading text-3xl font-bold italic mb-6 text-ink-accent">
          Methodology
        </h1>
        <div className="space-y-8">
          <p className={PROSE.BODY}>
            To show which buildings a landlord is connected to, we combine two kinds of public
            records: Northampton&rsquo;s property tax records and Massachusetts LLC filings.
          </p>

          <div>
            <h2 className={PROSE.h2}>Sources</h2>
            <ul className={`${PROSE.BODY} mt-2 list-disc pl-5 space-y-2`}>
              <li>
                <ExternalLink href={SOURCES.massgis}>MassGIS Property Tax Parcels</ExternalLink>:
                the state&rsquo;s copy of Northampton&rsquo;s property tax records. We use each
                property&rsquo;s owner, mailing address, property type and number of units.{' '}
                <em>Fiscal year 2026.</em>
              </li>
              <li>
                <ExternalLink href={SOURCES.corporations}>Massachusetts Corporations Division</ExternalLink>:
                LLC filings. We use the people each filing lists and their roles.{' '}
                <em>Collected with an automated script in April 2026; one looked up by hand in
                December 2026.</em>
              </li>
            </ul>
            <p className={`${PROSE.BODY} mt-4`}>
              The code and the saved records are on{' '}
              <ExternalLink href={SOURCES.github}>GitHub</ExternalLink>.
            </p>
          </div>

          <div>
            <h2 className={PROSE.h2}>How we connect landlords to their buildings</h2>
            <ol className={`${PROSE.BODY} mt-2 list-decimal pl-5 space-y-2`}>
              <li>
                <strong className="text-ink-heading">Properties.</strong>{' '}We include properties
                whose assessor property type is a single-, two- or three-family house, an apartment
                building, a building with both housing and shops or offices, an affordable-housing
                complex, or Northampton Housing Authority public housing. We leave out condominium
                units, co-housing communities, commercial buildings, vacant land and other tax-exempt
                property, such as college dorms.
              </li>
              <li>
                <strong className="text-ink-heading">Owner-occupied homes.</strong>{' '}If the
                owner&rsquo;s tax bill is mailed to the property itself, we treat it as
                owner-occupied and leave it out. This also leaves out two- and three-family houses
                where the owner lives in one unit and rents the others. We never apply this to LLCs
                or to the Housing Authority.
              </li>
              <li>
                <strong className="text-ink-heading">LLC filings.</strong>{' '}If the owner&rsquo;s name
                includes &ldquo;LLC,&rdquo; we find that LLC&rsquo;s filing with the state and record
                every person it lists. If the tax records misspell the LLC&rsquo;s name, we look it up
                under the correct name. Other owners, such as corporations, partnerships, trusts and
                individuals, are shown under the name in the tax records, with no filing.
              </li>
              <li>
                <strong className="text-ink-heading">Roles.</strong>{' '}A filing can list Managers,
                Signatories, people authorized to sign real-estate documents, and a Resident Agent.
                We show Managers as &ldquo;Manager.&rdquo; We show Signatories and real-estate signers
                who aren&rsquo;t Managers as &ldquo;Authorized signer.&rdquo; A person with more than
                one role is shown with each of them, for example &ldquo;Manager, Resident Agent.&rdquo;
              </li>
              <li>
                <strong className="text-ink-heading">Buildings owned in a person&rsquo;s own name.</strong>{' '}
                We match people on filings to owners in the tax records by name. For example, JANE A
                SMITH on a filing matches an owner listed as SMITH JANE A &amp;. Names that differ only
                in spacing or punctuation are treated as the same person.
              </li>
              <li>
                <strong className="text-ink-heading">Estimated units for a person.</strong>{' '}A
                person&rsquo;s page adds up the units of every LLC where they&rsquo;re a Manager or
                Authorized signer, plus the buildings they own in their own name. LLCs where
                they&rsquo;re only the Resident Agent aren&rsquo;t included, because Resident Agents
                are often lawyers or filing services that work for many unrelated LLCs. Some buildings
                have no unit count in the tax records, so these totals are estimates.
              </li>
            </ol>
          </div>

          <div>
            <h2 id="biggest-landlords" className={PROSE.h2}>How the biggest landlords list works</h2>
            <div className={`${PROSE.BODY} mt-2 space-y-4`}>
              <p>
                Each entry is a group of LLCs that share at least one Manager or Authorized signer. The
                entry lists those people, their LLCs, and any buildings those people own in their own
                name. A Resident Agent does not connect LLCs into one entry. An owner without an LLC,
                such as a college, a trust or an individual, is its own entry. We have not looked
                up filings for corporations or limited partnerships, so their entries show only the
                company name.
              </p>
              <p>
                Each building is counted once per entry. A + symbol after a unit total means that some
                of the entry&rsquo;s buildings have no unit count in the tax records, so the actual
                total may be higher.
              </p>
              <p>
                &ldquo;Excluding public &amp; affordable housing&rdquo; leaves out every landlord that
                owns at least one building the tax records classify as Housing Authority property
                (use code 970) or affordable housing where more than half the units qualify (use code
                114). Tax records do not say how affordable those units are, such as their rents or the incomes they are meant for. The tax records classify the building, not its rents, so some affordable and
                mixed-income housing has an ordinary code (such as apartments or mixed use) and still
                appears.
              </p>
              <p>
                The entries are a hypothesis about ownership based on public records, not proof that
                each person listed owns each building in their entry.
              </p>
            </div>
          </div>

          <div>
            <h2 className={PROSE.h2}>Limits of the data</h2>
            <ul className={`${PROSE.BODY} mt-2 list-disc pl-5 space-y-2`}>
              <li>
                <strong className="text-ink-heading">LLC owners aren&rsquo;t listed.</strong>{' '}An
                LLC&rsquo;s owners are called members, and Massachusetts doesn&rsquo;t require LLCs to
                list their members in state filings (M.G.L. c. 156C &sect;12). We use the people a filing
                does list. They&rsquo;re often the owners, but the filing doesn&rsquo;t prove it.
              </li>
              <li>
                <strong className="text-ink-heading">Name matches can be wrong.</strong> Matching by
                name can occasionally connect two different people who share a name. Names that
                differ only in spacing or punctuation are treated as one person; other spelling
                differences are kept separate.
              </li>
              <li>
                <strong className="text-ink-heading">Some LLCs have no people listed yet.</strong>{' '}
                LLCs that bought property recently, or whose filing we couldn&rsquo;t find, appear
                under their own name until we look them up.
              </li>
              <li>
                <strong className="text-ink-heading">Records can be out of date.</strong> Ownership
                changes. For the current owner of a building, check the{' '}
                <ExternalLink href={SOURCES.deeds}>Hampshire County Registry of Deeds</ExternalLink>.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </main>
  )
}
