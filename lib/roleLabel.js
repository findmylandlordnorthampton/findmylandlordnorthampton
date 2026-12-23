// Labels only claim what the filing says. "Manager" only for listed Managers. Anyone
// else allowed to sign for the LLC (a Signatory, or listed under Real Property
// Authorizations) is an "Authorized signer", so nobody on a card is left without a
// label. Resident Agent is often just a lawyer or filing service. Manager / Signatory /
// RE Authorization all still count as ownership roles for grouping (process.py
// is_ownership_role); only the label differs.
export function roleList({ isManager, isSignatory, isReAuthorization, isResidentAgent }) {
  const roles = []
  if (isManager) roles.push('Manager')
  else if (isSignatory || isReAuthorization) roles.push('Authorized signer')
  if (isResidentAgent) roles.push('Resident Agent')
  return roles
}

export function roleLabel(flags) {
  return roleList(flags).join(', ') || null
}

// Help-accordion target for each role's explainer (components/AboutTool.jsx)
export const ROLE_HELP_ID = {
  'Manager': 'llc-manager',
  'Authorized signer': 'llc-authorized-signer',
  'Resident Agent': 'llc-resident-agent',
}
