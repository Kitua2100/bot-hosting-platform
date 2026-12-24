# Implementation Roadmap

## Phase 0 — repository foundation

- Establish monorepo conventions, TypeScript configuration, package manager, linting, formatting, and CI.
- Add architecture, security, contribution, and operations documentation.
- Configure branch protection and required checks when repository settings are available.
- No customer workloads or production infrastructure.

## Phase 1 — platform core

- PostgreSQL schema and migrations.
- Redis and background-job conventions.
- Authentication, session management, organization membership, RBAC.
- Tenant isolation tests, audit events, API validation and rate limits.

**Exit criteria:** automated tests prove users cannot read or mutate another tenant's records; migrations work from an empty staging database.

## Phase 2 — dashboards and catalogue

- Individual and organization onboarding.
- Customer dashboard and admin dashboard.
- Bot catalogue, version metadata, plan catalogue.
- Deployment request and event history.

**Exit criteria:** catalogue and account flows work in staging with authorization checks.

## Phase 3 — hosting control plane

- Node registration and authenticated node agent.
- Capacity reporting and scheduler.
- Restricted Docker provisioning, lifecycle operations, quotas, health checks.
- Idempotent jobs, retries, cleanup and failure handling.

**Exit criteria:** repeatable isolated test deployments; no public Docker socket; tenant isolation and resource-limit tests pass.

## Phase 4 — first-party bot adapter

- Stable bot SDK and adapter contract.
- Vectra-XMD adapter in its own integration boundary.
- Pairing, encrypted session persistence, reconnect, health and log redaction.

**Exit criteria:** test sessions survive controlled restarts and upgrades without exposing credentials.

## Phase 5 — billing

- Immutable wallet ledger and reservation workflow.
- M-Pesa Daraja integration, verified callbacks, reconciliation.
- Plans, subscriptions, renewal, grace period, expiry, refunds.
- Reseller commissions after core ledger correctness is established.

**Exit criteria:** duplicate, delayed, invalid, and failed payment callbacks cannot double-credit or mischarge customers.

## Phase 6 — reviewed marketplace

- Developer submissions and version provenance.
- Isolated build/test pipeline and security scanning.
- Maintainer approval, signed releases, publication and rollback.

**Exit criteria:** unapproved third-party versions cannot become customer-deployable.

## Phase 7 — reseller capabilities

- Reseller onboarding, referral tracking, API keys and scoped access.
- Commission calculation, reporting, and payout controls.

## Phase 8 — production readiness

- Multi-node failover and capacity planning.
- Encrypted backups and tested restoration.
- Incident response, penetration testing, monitoring and disaster recovery.
- Explicit production launch approval.

## Required cross-cutting tests

Authentication and authorization; cross-tenant isolation; deployment idempotency; container isolation; node compromise boundaries; session persistence; payment replay and reconciliation; refunds; subscription expiry; marketplace approval gates; backup restoration; rate limits; and load behavior.

## Branch strategy

Use `main` for reviewed stable work and short-lived branches such as `feat/*`, `fix/*`, `security/*`, and `docs/*`. Add `develop` only if the team adopts a long-lived integration branch. Require CI and review before merging sensitive changes.
