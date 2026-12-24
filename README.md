# Independent WhatsApp Bot Hosting Platform

An independent, multi-tenant platform for discovering, deploying, managing, and paying for hosted WhatsApp bots.

## Product decisions

- **Bot catalogue:** first-party and approved third-party bots.
- **Third-party publishing:** review required before public listing or customer deployment.
- **Customer access:** individual accounts and business/team organizations.
- **Commercial model:** wallet/pay-as-you-go and subscriptions.
- **Deployment:** automated provisioning on managed hosting nodes.
- **Initial environment:** isolated staging.
- **Branding and infrastructure:** independent from Vectra-XMD and Jamrose.

## Core architecture

The platform separates its **control plane** (identity, catalogue, billing, scheduling, administration) from its **data plane** (isolated customer workloads on hosting nodes). Node agents expose narrow authenticated operations; they must never expose a public Docker socket or unrestricted host shell.

## Planned technology

- TypeScript / Node.js API and services
- Next.js customer and admin applications
- PostgreSQL for durable application and financial records
- Redis + BullMQ for asynchronous jobs
- Docker for workload isolation
- Nginx for ingress
- GitHub Actions for CI and security checks

Technology choices are initial defaults and will be validated during implementation.

## Repository layout

```text
apps/                 Customer web, admin web, API
services/             Billing, deployment, scheduler, monitoring, notifications
packages/             Shared auth, database, SDKs, validation and utilities
node-agent/           Authenticated hosting-node agent
bot-templates/        First-party and reviewed third-party adapters
infrastructure/       Staging, Docker, proxy, database and monitoring
docs/                 Architecture, security, API and operations
tests/                Cross-service and platform integration tests
.github/workflows/    Continuous integration and security automation
```

## Safety boundaries

- This repository and its staging environment are separate from existing Vectra-XMD production.
- Never store credentials, WhatsApp session material, payment secrets, or customer data in Git.
- Third-party bot code is untrusted until reviewed, scanned, and tested in isolation.
- Wallet accounting uses an append-only ledger; payment notifications must be authenticated and idempotent.
- Deployment failures must release reservations or issue a traceable refund.
- Subscription expiry must not silently destroy a customer's WhatsApp session.
- Never promise unlimited resources; enforce plan quotas and node capacity.

## Development status

**Phase 0 — repository foundation.** Architecture and security baselines are being established. No customer workloads or production deployments are enabled.

See [the engineering specification](docs/architecture/engineering-specification.md) and [the implementation roadmap](docs/operations/implementation-roadmap.md).
