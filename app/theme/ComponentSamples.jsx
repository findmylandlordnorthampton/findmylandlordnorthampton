'use client'

import { ResultsList } from '../../components/LandlordSearch'
import { OwnerCard } from '../../components/OwnerCard'
import { PersonCard } from '../../components/PersonCard'
import { PANEL, DIVIDER } from '../../lib/textStyles'
import { MOCK_SEARCH_RESULTS, MOCK_OWNER, MOCK_OWNER_CONTEXT, MOCK_PERSON, MOCK_INDIVIDUAL_OWNER } from './mockData'

// The real search components, fed fictional data. Clicks are no-ops here.
const noop = () => {}

function Sample({ title, children }) {
  return (
    <div className="mb-12">
      <h3 className="font-sans font-bold text-2xl mb-4 text-ink-heading">{title}</h3>
      {children}
    </div>
  )
}

export function ComponentSamples() {
  return (
    <section className="mb-16">
      <h2 className="font-sans font-bold text-3xl mb-6 text-ink-heading">Components</h2>

      <Sample title="Search results (dropdown and Enter view)">
        <div className={`${PANEL} ${DIVIDER}`}>
          <ResultsList
            results={MOCK_SEARCH_RESULTS}
            onSelectAddress={noop}
            onSelectOwner={noop}
            onSelectPerson={noop}
          />
        </div>
      </Sample>

      <Sample title="Owner card (LLC, reached from an address)">
        <OwnerCard
          owner={MOCK_OWNER}
          propertyContext={MOCK_OWNER_CONTEXT}
          onSelectPerson={noop}
          onSelectProperty={noop}
          onSelectOwner={noop}
          onSelectOwnerByKey={noop}
        />
      </Sample>

      <Sample title="Owner card (individual, with name matches in LLC records)">
        <OwnerCard
          owner={MOCK_INDIVIDUAL_OWNER}
          onSelectPerson={noop}
          onSelectProperty={noop}
          onSelectOwner={noop}
          onSelectOwnerByKey={noop}
        />
      </Sample>

      <Sample title="Person card">
        <PersonCard
          person={MOCK_PERSON}
          onSelectOwner={noop}
          onSelectProperty={noop}
          onSelectOwnerByKey={noop}
        />
      </Sample>
    </section>
  )
}
