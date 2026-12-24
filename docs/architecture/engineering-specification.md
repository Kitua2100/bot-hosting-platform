# BotNexa Engineering Specification

## Product scope

BotNexa is an independent multi-tenant SaaS platform for hosting WhatsApp bots. Customers use individual accounts or business/team organizations. The catalogue includes first-party and reviewed third-party bots. Revenue supports subscriptions and wallet/pay-as-you-go billing. Provisioning is intended to be automated.

BotNexa is independent of Vectra-XMD and Jamrose. Integrations use documented adapters and do not share deployment infrastructure or secrets.

## Control plane and data plane

The control plane owns identity, organizations, roles, catalogue, bot versions, plans, billing, provisioning requests, node scheduling, audit records, support and administration. The data plane consists of isolated customer workloads on managed hosting nodes. Node agents must expose only narrow authenticated lifecycle operations; never expose Docker sockets or unrestricted host shells.

## Technology baseline

- API/services: Node.js + TypeScript + Fastify
- Database: PostgreSQL
- Queue/cache: Redis + BullMQ (planned)
- Customer/admin web: Next.js + TypeScript (planned)
- Workload isolation: Docker
- Ingress: Nginx with TLS
- CI: GitHub Actions

## Tenant and identity model

Individual users may create organizations. Organizations own deployments; memberships grant owner, admin, operator, billing or viewer permissions. Every tenant-scoped operation must verify membership and role in the API. PostgreSQL row-level security may provide defense in depth, not replace application authorization.

The initial API includes registration, login, user profile, organization creation/listing, member listing/addition for existing users, and role-gated deployment requests. Email verification, password reset, refresh-token rotation, MFA, login throttling, invitation acceptance and comprehensive tenant-isolation tests remain required.

## Deployment lifecycle

Target lifecycle: Pending → PaymentVerified → Provisioning → AwaitingWhatsApp → Running. Additional states: Stopped, Suspended, Failed, Recovering and Expired.

The current API records an idempotent deployment request only. Scheduler, node capacity reservation, signed image verification, restricted container creation, encrypted WhatsApp session persistence and health reporting are future stages. No customer workload is launched by the current API.

## Financial integrity

Use an append-only ledger. Balances are derived from ledger entries. Payment-provider events must be authenticated, deduplicated and reconciled. M-Pesa Daraja is a proposed initial provider; never credit a wallet solely because a browser redirect reports success.

## Marketplace and node security

Third-party submissions are untrusted code. Require provenance, dependency and secret scanning, isolated builds/tests, permission/network review, maintainer approval, immutable signed releases and rollback before public publication. Enforce CPU, RAM, disk and PID limits; non-root execution where practical; dropped capabilities; restricted filesystems; explicit egress policy; no privileged containers or host namespace sharing.

## WhatsApp compatibility

Distinguish official WhatsApp Business Platform integrations from linked-device libraries. Do not describe unofficial linked-device automation as an official WhatsApp API. Disclose applicable platform terms and operational risks.

## Environment boundaries

Begin in isolated staging with separate credentials, database, queues, storage, nodes, domains and monitoring. Do not reuse or modify existing Vectra-XMD production infrastructure. Production promotion requires reviewed changes, staging validation, backups, rollback procedures and explicit release approval.
