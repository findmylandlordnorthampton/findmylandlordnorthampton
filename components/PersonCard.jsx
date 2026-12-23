'use client'

import { TEXT, PANEL } from '../lib/textStyles'
import { PropertyAddress } from './PropertyAddress'
import { Fact } from './OwnerCard'
import { propertiesLabel, estimatedUnits } from '../lib/countLabel'

// showTitle=false when the page H1 already names this person (LandlordSearch detail view).
// onSelectProperty(address, city, ownerKey) turns every address into a link to that
// property's view.
export function PersonCard({ person, onSelectOwner, onSelectOwnerByKey, onSelectProperty, showTitle = true }) {
  // Link to a property's view, or undefined (plain text) when there's no handler
  const propertyLink = (address, city, ownerKey) =>
    onSelectProperty && (() => onSelectProperty(address, city, ownerKey))

  return (
    <div>
      <div className={`${PANEL} p-6`}>
        {showTitle && (
          <h2 className={`${TEXT.title} mb-4`}>
            {person.name}
          </h2>
        )}

        {person.address && (
          <div className="mb-6">
            <Fact label="Mailing Address" value={person.address} />
          </div>
        )}

        <div>
          <p className={`${TEXT.eyebrow} mb-3`}>
            Linked LLCs ({person.llcRoles?.length ?? 0})
          </p>
          <ul className="space-y-4">
            {(person.llcRoles ?? []).map(llcRole => (
              <li key={llcRole.llcName}>
                <span>
                  {llcRole.llcName && onSelectOwner ? (
                    <button onClick={() => onSelectOwner(llcRole)} className={TEXT.entityLink}>
                      {llcRole.llcName}
                    </button>
                  ) : (
                    <span className={TEXT.entityName}>
                      {llcRole.llcName}
                    </span>
                  )}
                  <span className={TEXT.secondary}> ({propertiesLabel(llcRole.properties.length)})</span>
                </span>
                <ul className="mt-1 space-y-0.5">
                  {llcRole.properties.map(addr => (
                    <li key={addr} className={TEXT.property}>
                      <PropertyAddress address={addr} city={llcRole.city} onSelect={propertyLink(addr, llcRole.city, llcRole.llcName)} />
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>

        {person.directlyOwnedProperties?.length > 0 && (
          <div className="mt-6 pt-6 border-t border-line-subtle">
            <p className={`${TEXT.eyebrow} mb-2`}>
              Also owns directly ({person.directlyOwnedProperties.length})
            </p>
            <ul className="space-y-0.5">
              {person.directlyOwnedProperties.map(item => (
                <li key={item.address} className={TEXT.property}>
                  <PropertyAddress
                    address={item.address}
                    city={item.city}
                    onSelect={propertyLink(item.address, item.city, item.owner) || (onSelectOwnerByKey && (() => onSelectOwnerByKey(item.owner)))}
                  />
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Manager / Authorized-signer LLCs + owned directly; LLCs where they're only the Resident
            Agent aren't counted (process.py linkedUnitCount) */}
        {person.linkedUnitCount > 0 && (
          <div className="mt-6 pt-6 border-t border-line-subtle">
            <Fact
              label="Estimated units linked to this person"
              value={estimatedUnits(person.linkedUnitCount, person.linkedUnitCountComplete)}
            />
          </div>
        )}
      </div>
    </div>
  )
}
