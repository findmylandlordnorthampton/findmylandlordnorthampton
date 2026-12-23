// Fictional data for the /theme pattern library — names, LLCs and addresses are
// made up (not from the assessor data) but shaped exactly like the API responses
// and formatted like the real records (ALL CAPS, verbatim-style).

export const MOCK_SEARCH_RESULTS = {
  addresses: [
    { address: '14 MAPLEWOOD TER', city: 'NORTHAMPTON', llcName: 'HILLSIDE RENTAL HOLDINGS, LLC', owner: 'HILLSIDE RENTAL HOLDINGS LLC' },
    { address: '140 MAPLEWOOD TER', city: 'NORTHAMPTON', llcName: null, owner: 'QUINLAN DORA M &' },
  ],
  persons: [
    { name: 'MARGARET T. OKAFOR', hasOwnershipRole: true, propertyCount: 6 },
    { name: 'DANIEL R. FENWICK', hasOwnershipRole: false, propertyCount: 2 },
  ],
  individuals: [
    { owner: 'QUINLAN DORA M &', properties: ['140 MAPLEWOOD TER'] },
  ],
  llcs: [
    { llcName: 'HILLSIDE RENTAL HOLDINGS, LLC', properties: ['14 MAPLEWOOD TER', '22 ORCHARD BEND', '7 TANNERY LN'] },
  ],
}

export const MOCK_OWNER = {
  llcName: 'HILLSIDE RENTAL HOLDINGS, LLC',
  owner: 'HILLSIDE RENTAL HOLDINGS LLC',
  ownerAddress: 'PO BOX 4471',
  ownerCity: 'FLORENCE',
  ownerState: 'MA',
  city: 'NORTHAMPTON',
  residentAgent: 'DANIEL R. FENWICK',
  people: [
    { name: 'MARGARET T. OKAFOR', isManager: true, isSignatory: true, isReAuthorization: false, isResidentAgent: false },
    { name: 'DANIEL R. FENWICK', isManager: false, isSignatory: false, isReAuthorization: false, isResidentAgent: true },
  ],
  properties: ['14 MAPLEWOOD TER', '22 ORCHARD BEND', '7 TANNERY LN'],
  // 7 TANNERY LN left out on purpose: shows a building with no MassGIS unit count
  unitsByAddress: { '14 MAPLEWOOD TER': 3, '22 ORCHARD BEND': 2 },
  totalUnits: 11,
}

export const MOCK_OWNER_CONTEXT = { address: '14 MAPLEWOOD TER', city: 'NORTHAMPTON' }

export const MOCK_PERSON = {
  name: 'MARGARET T. OKAFOR',
  address: '31 COPPER BEECH RD, FLORENCE, MA 01062 USA',
  propertyCount: 5,
  unitCount: 14,
  unitCountComplete: false,
  llcRoles: [
    {
      llcName: 'HILLSIDE RENTAL HOLDINGS, LLC',
      city: 'NORTHAMPTON',
      properties: ['14 MAPLEWOOD TER', '22 ORCHARD BEND', '7 TANNERY LN'],
      unitsByAddress: { '14 MAPLEWOOD TER': 3, '22 ORCHARD BEND': 2 },
      isManager: true, isSignatory: true, isReAuthorization: false, isResidentAgent: false,
    },
    {
      llcName: 'COPPER BEECH PROPERTIES, LLC',
      city: 'NORTHAMPTON',
      properties: ['5 MILLRACE CT', '88 SUMMIT RIDGE RD'],
      unitsByAddress: { '5 MILLRACE CT': 4, '88 SUMMIT RIDGE RD': 5 },
      isManager: false, isSignatory: false, isReAuthorization: false, isResidentAgent: true,
    },
  ],
  directlyOwnedProperties: [
    { address: '31 COPPER BEECH RD', city: 'FLORENCE', owner: 'OKAFOR MARGARET T &' },
  ],
}

// An individual owner whose name matches a person in the LLC filings
export const MOCK_INDIVIDUAL_OWNER = {
  llcName: null,
  owner: 'OKAFOR MARGARET T & JAMES',
  ownerAddress: '9 BIRCHWOOD LN',
  ownerCity: 'NORTHAMPTON',
  ownerState: 'MA',
  city: 'NORTHAMPTON',
  properties: ['31 ELM KNOLL RD', '6 CIDER MILL WAY'],
  unitsByAddress: { '31 ELM KNOLL RD': 2, '6 CIDER MILL WAY': 3 },
  linkedPersons: [
    {
      name: 'MARGARET T. OKAFOR',
      llcs: [
        { llcName: 'HILLSIDE RENTAL HOLDINGS, LLC', propertyCount: 3, unitCount: 5, unitCountComplete: false },
        { llcName: 'RIVERBEND COMMONS, LLC', propertyCount: 2, unitCount: 7, unitCountComplete: true },
      ],
    },
  ],
}
