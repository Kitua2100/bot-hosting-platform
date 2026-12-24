# BotNexa Implementation Roadmap

## Phase 0 — foundation (in progress)

- [x] pnpm TypeScript workspace and API package.
- [x] GitHub Actions CI, type checking and initial tests.
- [x] PostgreSQL schema and staging Compose template.
- [x] Initial authentication, organizations, membership and RBAC endpoints.
- [ ] Branch protection and required checks.

## Phase 1 — identity hardening

Email verification, refresh-token rotation, secure logout/revocation, password reset, MFA, login throttling, session/device management, complete audit coverage, invitation tokens and acceptance workflow. Add PostgreSQL integration tests proving cross-tenant isolation.

## Phase 2 — dashboards and catalogue

Customer and admin web applications, organization switching, bot catalogue, version metadata, plans, deployment history and support.

## Phase 3 — hosting control plane

Node registration and heartbeat, mutual authentication, capacity reports, scheduler, queue, reservation locking, restricted Docker provisioning, lifecycle operations, quotas, health checks, retries, cleanup and failure compensation. Implement a least-privilege node agent; never expose Docker socket or arbitrary shell.

## Phase 4 — first-party bot adapter

Stable bot SDK and adapter contract. Add a Vectra-XMD adapter only through a documented integration boundary. Implement pairing, encrypted session persistence, reconnect, health and log redaction.

## Phase 5 — billing

Immutable wallet ledger, reservations, M-Pesa Daraja integration, authenticated callbacks, reconciliation, plans, subscriptions, renewal, grace periods and refunds. Add reseller commissions only after ledger correctness is proven.

## Phase 6 — reviewed marketplace

Developer submissions, provenance, isolated build/test, security scanning, maintainer approval, signed releases, publication and rollback.

## Phase 7 — staging and production readiness

Deploy to dedicated staging infrastructure, configure DNS/TLS, secrets, backups, monitoring, incident response, penetration testing and disaster recovery. Production requires explicit approval and remains isolated from other products.

## Required tests

Authentication and authorization; cross-tenant isolation; deployment idempotency; container isolation; node compromise boundaries; session persistence; payment replay/reconciliation; refunds; subscription expiry; marketplace approval gates; backup restoration; rate limits; and load behavior.
