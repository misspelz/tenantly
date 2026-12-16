# 0008: Unit register foundation

## Context

Properties need a place to record their apartments or other rentable spaces before tenants and leases can be linked. Rent belongs to the later money slice, and the role rules need to distinguish property operations from accounting access.

## Decision

A unit belongs to one property and has a label unique within that property. The first slice lists units with pagination and lets owners and assigned property managers add them. Accountants can view units but cannot create them. Unit access is checked through the parent property's owner or assignment scope in the API.

Rent, bedroom counts, editing and deletion are deferred until the relevant workflows are designed.

## Alternatives

- **Add rent and unit characteristics now:** provides a richer inventory, but overlaps later rent and lease decisions before those workflows exist.
- **Allow accountants to add units:** gives accounting users write access to property inventory beyond their read-oriented role.
- **Load every unit at once:** simpler for the UI, but scales poorly for larger properties.

## Consequences

The unit register is useful as a property inventory without implying rent or occupancy data. Pagination supports larger buildings. Duplicate labels return a conflict response, while owners and assigned managers can create units; only owners control staff assignments.
