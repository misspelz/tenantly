# 0007: Property access scope

## Context

The property list endpoint returned every property to any authenticated owner, manager or accountant. The database did not record ownership or assignments, so role checks alone could not enforce the agreed visibility rules.

## Decision

Every property belongs to one owner. Owners can list only their own properties. Property managers and accountants can list only properties explicitly assigned to their user accounts. The API scopes both records and pagination counts, and the dashboard mirrors the rule by allowing only owners to create properties.

Owners can assign and remove existing property-manager and accountant accounts from properties they own. Account invitations are not included. The migration backfills existing properties only when exactly one owner exists. If ownership cannot be inferred safely, the migration fails and requires an explicit mapping instead of guessing.

## Alternatives

- **Filter only in the dashboard:** easy to add, but does not protect API responses or pagination metadata.
- **Allow managers to own newly created properties:** preserves their current create control but confuses their role with property ownership.
- **Expose every property to accountants:** simpler, but grants access beyond the user's assigned work.

## Consequences

Unassigned managers and accountants receive no property data. Property creation is owner-only until creating a property on an owner's behalf has a defined ownership flow. The API tests verify owner and staff visibility scopes and validate assignment input roles.
