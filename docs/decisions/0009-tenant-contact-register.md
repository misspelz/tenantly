# 0009: Tenant contact register

## Context

Week 5 needs tenant records, while unit occupancy, lease terms and rent belong to later workflow slices. Recording an occupant directly on a unit now would make it harder to represent lease history and future changes.

## Decision

Create tenant contacts under a property with a required full name and optional phone number. Owners and assigned property managers can add contacts; accountants have read-only access. Contacts are not treated as current occupants. The later lease model will link tenants to units and represent occupancy dates.

## Alternatives

- **Assign a tenant directly to a unit now:** enables an immediate occupancy view but risks duplicating or conflicting with lease history.
- **Require an email address:** useful for invitations and notices, but not necessary for a basic contact record and may exclude tenants without email.
- **Store contacts at account level:** allows reuse across properties but introduces global identity and deduplication decisions before they are needed.

## Consequences

Tenant data can be recorded now without inventing lease or occupancy facts. A tenant may have separate property-level contact entries until a later identity and lease workflow defines how to share tenants across properties.
