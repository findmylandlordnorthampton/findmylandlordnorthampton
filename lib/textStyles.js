// Shared text roles (see CLAUDE.md > Branding > Type roles). Colors are semantic
// tokens from app/globals.css that switch with the theme — never add dark:text-*
// pairs here or in components. Hover never changes opacity (it drops contrast);
// links thicken their underline instead.

// Detail cards (OwnerCard, PersonCard):
//   title      — H2 entity name
//   titleLink  — link inside a title-sized H2
//   subtitle   — card heading under a page H1 (owner on a building page)
//   subtitleLink — link inside a subtitle H2
//   eyebrow    — section labels
//   entityLink — clickable person/LLC name, navigates to a different card
//   entityName — same name when it isn't clickable
//   property   — property addresses — the actual answer the tool exists to give,
//                always the most prominent body text
//   secondary  — meta text: inline role, a person's own address-on-file
//   back       — "← Back" navigation
export const TEXT = {
  title: 'font-heading text-3xl text-ink-accent',
  titleLink: 'underline underline-offset-4 decoration-2 hover:decoration-4 cursor-pointer text-left',
  subtitle: 'font-heading text-xl text-ink-accent',
  subtitleLink: 'underline underline-offset-2 decoration-1 hover:decoration-2 cursor-pointer text-left',
  eyebrow: 'font-sans text-xs uppercase text-ink-meta',
  entityLink: 'font-sans text-sm font-bold text-ink-accent underline underline-offset-2 decoration-1 hover:decoration-2 cursor-pointer text-left',
  entityName: 'font-sans text-sm font-bold text-ink-heading',
  property: 'font-sans text-sm text-ink-body',
  secondary: 'font-sans text-sm text-ink-meta',
  back: 'font-sans text-base text-ink-body underline-offset-4 hover:underline cursor-pointer',
}

// Panels: the bordered box behind cards, the search dropdown and the results list.
export const PANEL = 'border-2 border-line-strong bg-surface-raised'
export const DIVIDER = 'divide-y divide-line-subtle'

// Search result rows. The row is the hover `group`; title/meta switch to the
// hover inks so they keep 7:1 on surface-hover (inverted black in light mode).
export const ROW = {
  button: 'group w-full text-left px-4 py-3 hover:bg-surface-hover transition-colors cursor-pointer',
  title: 'font-sans font-bold text-sm text-ink-heading group-hover:text-ink-hover',
  meta: 'font-sans text-sm text-ink-meta mt-0.5 group-hover:text-ink-hover-meta',
  sectionLabel: 'px-4 pt-3 pb-1 font-sans text-xs uppercase text-ink-meta',
  icon: 'text-ink-meta group-hover:text-ink-hover-meta',
}
