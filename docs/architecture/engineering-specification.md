# Engineering Specification

## 1. Product scope

Build an independent multi-tenant SaaS platform for hosting WhatsApp bots. Customers can use individual accounts or business/team organizations. The catalogue includes first-party bots and third-party bots that pass review. Revenue supports subscriptions and wallet/pay-as-you-go billing. Provisioning is automated.

The platform is independent of Vectra-XMD and Jamrose. Integrations must use documented adapters and APIs rather than coupling deployment infrastructure or secrets.

## 2. Control plane and data plane

### Control plane

Owns identity, organizations, roles, catalogue, bot versions, plans, billing, payments, provisioning requests, node scheduling, audit records, support, and administration.

### Data plane

Consists of independently managed hosting nodes running customer workloads in restricted containers. Each node runs an authenticated agent that accepts a narrow, validated command set: provision, start, stop, restart, health, metrics, and controlled removal after retention checks.

Node agents must not expose Docker sockets or unrestricted shell access to the API or customers. Prefer outbound authenticated node connections; use mutual TLS or equivalent strong workload identity.

## 3. Initial technology

- Customer and admin web: Next.js + TypeScript
- API and services: Node.js + TypeScript
- Database: PostgreSQL
- Queue/cache: Redis + BullMQ
- Workload isolation: Docker
- Ingress: Nginx
- Monitoring: Prometheus + Grafana
- CI: GitHub Actions

Use a workspace monorepo. Select and pin package-manager/runtime versions in the first implementation PR.

## 4. Tenant and identity model

Support individual users and organizations. Organizations own deployments and billing resources; memberships grant roles such as owner, administrator, operator, billing manager, and viewer. Enforce authorization in the API and database access layer. PostgreSQL row-level security may provide defense in depth, but must not replace application authorization tests.

## 5. Core domain records

Initial entities:

- users, identities, sessions
- organizations, memberships, invitations
- bots, bot_versions, developer_submissions, approvals
- plans, deployments, deployment_events
- hosting_nodes, node_allocations, node_agent_credentials
- encrypted_session_references
- wallets, immutable_ledger_entries, payment_intents, payment_events
- subscriptions, invoices, refunds
- resellers, referrals, commissions
- audit_logs, support_cases

Store references to encrypted session material, not raw credentials in ordinary application records or logs.

## 6. Deployment lifecycle

Model deployment states explicitly:

`Pending → PaymentVerified → Provisioning → AwaitingWhatsApp → Running`

Additional states: `Stopped`, `Suspended`, `Failed`, `Recovering`, and `Expired`.

1. Authenticate the customer and verify tenant ownership.
2. Validate bot version, plan, quotas, and deployment requirements.
3. Reserve funds or verify an active subscription.
4. Select a healthy node using capacity and policy constraints.
5. Issue an authenticated, idempotent provisioning job.
6. Pull a signed/verified image and create a restricted workload.
7. Persist pairing/session material through the encrypted session workflow.
8. Verify health and report status to the control plane.
9. On failure, clean up safely and release the reservation or create a traceable refund.

Subscription expiry must not automatically erase WhatsApp session data. Apply a documented grace period and retention policy.

## 7. Financial integrity

Use an append-only ledger. Balances are derived from ledger entries, not mutable balance fields alone. Every payment-provider event must be authenticated, deduplicated, and reconciled. M-Pesa Daraja is the initial payment integration; keep provider interfaces abstract so other payment methods can be added later.

Reservation, capture, release, refund, renewal, and commission operations must be idempotent and auditable. Never credit a wallet solely because a browser redirect reports success.

## 8. Third-party bot marketplace

Third-party publishing is reviewed-only:

1. Developer registration and ownership/provenance declaration.
2. Source and manifest submission with pinned version.
3. Automated dependency, secret, malware, and container checks.
4. Build in an isolated environment with no production secrets.
5. Permission and network-access review.
6. Isolated functional testing and maintainer approval.
7. Signed immutable release and catalogue publication.

A submitted bot is untrusted code. It receives no host privileges, platform secrets, or cross-tenant access. Private developer deployments may be supported under the same isolation and safety rules; they do not imply public approval.

## 9. Node scheduling and isolation

Schedule against CPU, RAM, disk, network, node health, region, bot requirements, and plan limits. Apply per-container CPU/memory/PID limits, filesystem restrictions, non-root execution where practical, dropped capabilities, read-only base filesystems where possible, and explicit egress policy. Avoid privileged containers and host namespace sharing.

## 10. Observability and operations

Collect structured logs, metrics, deployment events, node health, queue depth, payment reconciliation status, and security audit events. Redact secrets and personal data. Define backup, restore, incident response, and retention procedures before production.

## 11. WhatsApp compatibility and customer disclosure

Clearly distinguish official WhatsApp Business Platform integrations from linked-device libraries such as Baileys. Do not describe unofficial linked-device automation as an official WhatsApp API. Explain applicable platform terms, account restrictions, and operational risks before customers deploy.

## 12. Environment boundaries

Begin in isolated staging with separate credentials, database, queues, storage, nodes, domains, and monitoring. Do not reuse or modify existing Vectra-XMD production infrastructure. Production promotion requires reviewed changes, successful staging validation, backups, rollback procedures, and an explicit release decision.
