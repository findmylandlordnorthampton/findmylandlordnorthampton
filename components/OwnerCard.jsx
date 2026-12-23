'use client'

import { useState, useEffect } from 'react'
import { roleList, ROLE_HELP_ID } from '../lib/roleLabel'
import { HelpLink } from './HelpLink'
import { TEXT, PANEL } from '../lib/textStyles'
import { PropertyAddress } from './PropertyAddress'
import { EntityIcon } from './EntityIcon'
import { propertiesLabel, estimatedUnits } from '../lib/countLabel'

// A labelled fact on a card: uppercase eyebrow label over its value
// (MAILING ADDRESS, UNITS). The OWNER block uses the same eyebrow.
export function Fact({ label, value }) {
  if (value == null || value === '') return null
  return (
    <div>
      <p className={`${TEXT.eyebrow} mb-1`}>{label}</p>
      <p className={TEXT.property}>{value}</p>
    </div>
  )
}

// " (Manager, Resident Agent)" after a person's name. With `linked`, each role links
// to its explainer in the page's help accordion ("What is an LLC?").
function RoleLabels({ person, linked }) {
  const roles = roleList(person)
  if (roles.length === 0) return null
  return (
    <span className={TEXT.secondary}>
      {' ('}
      {roles.map((role, i) => (
        <span key={role}>
          {i > 0 && ', '}
          {linked ? (
            <HelpLink id={ROLE_HELP_ID[role]} className="underline decoration-dotted decoration-1 underline-offset-2 hover:decoration-solid">
              {role}
            </HelpLink>
          ) : role}
        </span>
      ))}
      {')'}
    </span>
  )
}

// roleLinks: role labels link to the help accordion (only where one is on the page).
// showTitle=false when the page H1 already names this owner (LandlordSearch detail view).
// onSelectProperty(address, city, ownerKey) turns every address into a link to that
// property's view; the property this view is about (propertyContext) stays plain.
export function OwnerCard({ owner, onSelectPerson, onSelectOwner, onSelectOwnerByKey, onSelectProperty, propertyContext, showTitle = true, roleLinks = false }) {
  const [agentPerson, setAgentPerson] = useState(null)

  useEffect(() => {
    if (!owner?.residentAgent) {
      setAgentPerson(null)
      return
    }
    fetch(`/api/search?person=${encodeURIComponent(owner.residentAgent)}`)
      .then(r => r.json())
      .then(setAgentPerson)
  }, [owner])

  const currentKey = owner.llcName || owner.owner
  const relatedLlcs = (agentPerson?.llcRoles ?? []).filter(o => (o.llcName || o.owner) !== currentKey)
  const directlyOwned = agentPerson?.directlyOwnedProperties ?? []
  // Individual owners only: people in the LLC filings whose name matches this owner
  // (pre-computed by process.py's attach_linked_persons)
  const linkedPersons = owner.llcName ? [] : (owner.linkedPersons ?? [])

  // Property view (reached from an address): the current property stays in the list,
  // unlinked, so its units sit alongside the rest at a glance
  const currentAddress = propertyContext?.address
  const mailingAddress = owner.ownerAddress &&
    `${owner.ownerAddress}${owner.ownerCity ? `, ${owner.ownerCity}` : ''}${owner.ownerState ? ` ${owner.ownerState}` : ''}`

  const buildingUnits = owner.unitsByAddress?.[currentAddress]

  // "this LLC" when an LLC is the legal owner; "this landlord" for anyone else
  const ownerNoun = owner.llcName ? 'LLC' : 'landlord'

  // unitsByAddress holds known counts only, so fewer keys than properties = a lower bound
  const ownerUnits = estimatedUnits(
    owner.totalUnits,
    Object.keys(owner.unitsByAddress ?? {}).length === owner.properties.length,
  )

  // Link to a property's view, or undefined (plain text) when there's no handler
  const propertyLink = (address, city, ownerKey) =>
    onSelectProperty && (() => onSelectProperty(address, city, ownerKey))

  return (
    <div>
      <div className={`${PANEL} p-6`}>
        {currentAddress ? (
          // Property view: the page H1 is the address and the owner is the answer, so
          // the owner gets the card heading (subtitle size, a step below the H1) — as a
          // link to their own card
          <div className="mb-4">
            <p className={`${TEXT.eyebrow} mb-1 flex items-center gap-1.5`}>
              <EntityIcon kind={owner.llcName ? 'llc' : 'person'} />
              Owner
            </p>
            <h2 className={TEXT.subtitle}>
              {onSelectOwnerByKey ? (
                <button onClick={() => onSelectOwnerByKey(currentKey)} className={TEXT.subtitleLink}>
                  {currentKey}
                </button>
              ) : currentKey}
            </h2>
          </div>
        ) : showTitle && (
          <h2 className={`${TEXT.title} mb-4`}>
            {owner.llcName || owner.owner}
          </h2>
        )}

        <div className="space-y-4">
          <Fact label="Mailing Address" value={mailingAddress} />
        </div>

        {owner.llcName && owner.people?.length > 0 && (
          <div className="mt-6 pt-6 border-t border-line-subtle">
            <p className={`${TEXT.eyebrow} mb-2`}>
              People associated with this LLC
            </p>
            <ul className="space-y-2">
              {owner.people.map(p => (
                <li key={p.name}>
                  <button onClick={() => onSelectPerson?.(p.name)} className={TEXT.entityLink}>
                    {p.name}
                  </button>
                  <RoleLabels person={p} linked={roleLinks} />
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Building page: this building's units, before the owner's other properties.
            Nothing when MassGIS has no count. */}
        {currentAddress && buildingUnits != null && (
          <div className="mt-6 pt-6 border-t border-line-subtle">
            <Fact label="Units in this building" value={String(buildingUnits)} />
          </div>
        )}

        <div className="mt-6 pt-6 border-t border-line-subtle">
          <p className={`${TEXT.eyebrow} mb-2`}>
            Properties owned by this {ownerNoun} ({owner.properties.length})
          </p>
          <ul className="space-y-0.5">
            {owner.properties.map(address => (
              <li key={address} className={TEXT.property}>
                <PropertyAddress
                  address={address}
                  city={owner.city}
                  onSelect={propertyLink(address, owner.city, currentKey)}
                  isCurrent={address === currentAddress}
                />
              </li>
            ))}
          </ul>
        </div>

        {/* The owner's total, at the end of its own sections (before the resident agent's
            other holdings). A building page shows that building's units instead, above. */}
        {!currentAddress && ownerUnits && (
          <div className="mt-6 pt-6 border-t border-line-subtle">
            <Fact label={`Estimated units owned by this ${ownerNoun}`} value={ownerUnits} />
          </div>
        )}

        {relatedLlcs.length > 0 && (
          <div className="mt-6 pt-6 border-t border-line-subtle">
            <p className={`${TEXT.eyebrow} mb-3`}>
              Other LLCs linked to {owner.residentAgent} ({relatedLlcs.length})
            </p>
            <ul className="space-y-4">
              {relatedLlcs.map(o => (
                <li key={o.llcName || o.owner}>
                  <button onClick={() => onSelectOwner?.(o)} className={TEXT.entityLink}>
                    {o.llcName || o.owner}
                  </button>
                  <span className={TEXT.secondary}> ({propertiesLabel(o.properties.length)})</span>
                  <ul className="mt-1 space-y-0.5">
                    {o.properties.map(addr => (
                      <li key={addr} className={TEXT.property}>
                        <PropertyAddress address={addr} city={o.city} onSelect={propertyLink(addr, o.city, o.llcName || o.owner)} />
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        )}

        {directlyOwned.length > 0 && (
          <div className="mt-6 pt-6 border-t border-line-subtle">
            <p className={`${TEXT.eyebrow} mb-3`}>
              {owner.residentAgent} also owns directly ({directlyOwned.length})
            </p>
            <ul className="space-y-0.5">
              {directlyOwned.map(item => (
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

        {linkedPersons.length > 0 && (
          // "Name match" because it's inferred from names, not stated in any filing
          <div className="mt-6 pt-6 border-t border-line-subtle">
            <p className={`${TEXT.eyebrow} mb-3`}>
              Name matches in LLC records ({linkedPersons.length})
            </p>
            <ul className="space-y-4">
              {linkedPersons.map(person => (
                <li key={person.name}>
                  {onSelectPerson ? (
                    <button onClick={() => onSelectPerson(person.name)} className={TEXT.entityLink}>
                      {person.name}
                    </button>
                  ) : (
                    <span className={TEXT.entityName}>{person.name}</span>
                  )}
                  <ul className="mt-1 space-y-1">
                    {person.llcs.map(llc => (
                      <li key={llc.llcName}>
                        {onSelectOwnerByKey ? (
                          <button onClick={() => onSelectOwnerByKey(llc.llcName)} className={TEXT.entityLink}>
                            {llc.llcName}
                          </button>
                        ) : (
                          <span className={TEXT.entityName}>{llc.llcName}</span>
                        )}
                        <span className={TEXT.secondary}> ({propertiesLabel(llc.propertyCount)})</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
