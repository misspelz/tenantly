# Docs

Living docs, one per flow. Each explains how something works in this repo and why it was set up that way.

**Rule:** when a PR changes a flow, it updates that flow's doc in the same PR. A new flow gets a new file here and a row in the table.

| Flow                                                        | Covers                                                                                | Last updated |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------ |
| [Git and GitHub](flows/git-and-github.md)                   | Repo dotfiles, branches, protection rules, merge methods, commits, issues and PRs     | Week 1       |
| [Workspace and tooling](flows/workspace.md)                 | pnpm workspace and catalog, Turborepo tasks, shared configs, UI foundation, contracts | Week 3       |
| [API and database](flows/api-and-database.md)               | Hono API, PostgreSQL, Drizzle migrations, property assignments, units and tenants     | Week 5       |
| [Authentication and RBAC](flows/authentication-and-rbac.md) | Email/password sessions, role permissions, API enforcement and admin sign-in          | Week 4       |
| [Dashboard and UI](flows/dashboard-and-ui.md)               | Shared UI components, Storybook, property register UX and API-enforced property scope | Week 5       |

Planned as we reach them: payments ledger, deploy.

Decision records (why we chose X over Y) live in [`decisions/`](decisions/).

| Decision                                                                     | Summary                                                          |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| [0001: Monorepo shell](decisions/0001-monorepo-shell.md)                     | Workspace, task runner, app and package boundaries               |
| [0002: TypeScript version](decisions/0002-typescript-version.md)             | TypeScript 6 compatibility with typescript-eslint                |
| [0003: UI theme tokens](decisions/0003-ui-theme-tokens.md)                   | Semantic slate and emerald tokens with `data-mode` themes        |
| [0004: Database foundation](decisions/0004-database-foundation.md)           | PostgreSQL, Drizzle ORM and local development setup              |
| [0005: Authentication and RBAC](decisions/0005-authentication-and-rbac.md)   | Password hashing, database sessions and role enforcement         |
| [0006: Dashboard UI foundation](decisions/0006-dashboard-ui-foundation.md)   | shadcn/ui component ownership and the property-journal direction |
| [0007: Property access scope](decisions/0007-property-access-scope.md)       | Owner visibility, assigned staff access and creation permissions |
| [0008: Unit register foundation](decisions/0008-unit-register-foundation.md) | Scoped unit labels and role-based write access                   |
| [0009: Tenant contact register](decisions/0009-tenant-contact-register.md)   | Property-level contacts before lease and occupancy records       |
