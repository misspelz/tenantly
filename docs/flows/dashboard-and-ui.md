# Dashboard and UI

The admin dashboard is built from components in `packages/ui`, styled with Tailwind CSS v4 and previewed in Storybook. The UI package owns its component source so Tenantly can evolve the shadcn/ui starting patterns without tying the product to a prebuilt visual theme.

## Design direction

The dashboard uses a property-journal visual language: warm paper surfaces, forest-green structure, restrained clay accents and editorial display type. Architectural details should remain subtle; contrast, scanability and clear actions take priority over decoration. Do not invent occupancy, rent or tenant metrics when the API has not supplied them.

## Shared components

Components live under `packages/ui/src/components` and are exported from `@tenantly/ui/components`. Add or extend a component when a feature needs it, and include stories for its normal and meaningful edge states. Storybook's theme toolbar previews light and dark tokens, and the accessibility addon checks each story.

The shared stylesheet is `packages/ui/src/styles.css`. Admin imports it from its root layout through `apps/admin/src/app/globals.css`; the app stylesheet also registers the admin and UI source directories with Tailwind so utilities used by shared TSX are included in the build.

## Dashboard experience

The dashboard's first screen is the property register. It supports a clear empty state, property creation, in-page search and API-backed pagination. Search is deliberately labelled as applying to the current page because the API does not yet provide server-side property search.

Properties, units and tenants should be introduced as a connected workflow: create a property, add its units, then associate tenants. Property visibility must be enforced by the API, not only hidden in navigation or filtered in the browser.

Each property card has an expandable unit register. It shows paginated unit labels to every user who can access that property. Owners and assigned property managers can add labels; accountants can view them without write controls. Rent, bedrooms and lease details are intentionally out of this first unit slice.

Each property card also has an expandable tenant-contact register with a required name and optional phone number. Owners and assigned property managers can add contacts; accountants can view them. These are property-level records, not an occupancy assertion; unit assignments and occupancy dates belong to the lease workflow.

## Property access

Each property has one owning user. Owners see only properties they own; property managers and accountants see only properties with an explicit assignment to their user account. The API applies the same scope to both list results and pagination counts. The dashboard hides property creation from non-owners, and the API independently restricts creation to owners.

Owners can assign or remove existing property-manager and accountant accounts from properties they own. Assignments are managed inline from each property card. The API checks ownership before listing or changing assignments, and accepts only an existing user's email and an assignable staff role. Account invitations and user creation are not part of this flow; an account must already exist before it can be assigned.

The ownership migration backfills existing properties only when there is exactly one owner; if ownership is ambiguous, it stops with an error rather than assigning records arbitrarily.

## Checks

From the repository root, run the focused checks for the UI and admin work:

```sh
pnpm --filter @tenantly/ui build
pnpm --filter @tenantly/admin check-types
pnpm --filter @tenantly/admin lint
pnpm --filter @tenantly/admin build
```

The API access rules also have focused SQL-scope tests:

```sh
pnpm --filter @tenantly/api test
```
