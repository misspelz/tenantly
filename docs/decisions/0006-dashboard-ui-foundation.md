# 0006: Dashboard UI foundation

## Context

The UI package had theme tokens and a Storybook preview, but the admin dashboard used unstyled, page-local markup. Week 5 needs a coherent property-management experience and reusable components that can be inspected before they are used in product screens.

## Decision

Use the shadcn/ui open-code approach: keep component source in `packages/ui`, style it with Tailwind CSS v4, and document component states in Storybook. The dashboard's visual direction is a property journal, using warm paper surfaces, forest-green structure, restrained clay accents and editorial display typography.

Build shared components only as feature slices need them. Keep data truthful and interactions accessible; do not add decorative metrics or visual effects that make routine tasks harder to scan.

## Alternatives

- **A prebuilt component package:** quicker to start, but its visual system and component behaviour are less directly owned by the project.
- **Page-local components:** avoids shared setup initially, but duplicates form and data-display patterns across properties, units and tenants.

## Consequences

The project owns the component source and can shape it around Nigerian property-management workflows. It also owns accessibility, responsive behaviour and maintenance of those components. Storybook provides a place to review variants and themes independently from the authenticated dashboard.
