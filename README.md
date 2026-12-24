# BotNexa

**Bot hosting, automation and marketplace — one platform.**

BotNexa is an independent multi-tenant platform for discovering, deploying and managing hosted WhatsApp bots. It supports individual customers and business teams, a first-party and reviewed third-party catalogue, automated hosting, and a combined subscription and wallet business model.

## Brand and domains

- Website: [botnexa.com](https://botnexa.com)
- Customer area: `botnexa.com/dashboard`
- My bots: `botnexa.com/my-bots`
- Catalogue: `botnexa.com/bots`
- Top up: `botnexa.com/top-up`
- Support: `botnexa.com/support`
- API: `api.botnexa.com`
- Staging: `staging.botnexa.com`

These are planned hostnames; domain ownership and DNS activation are separate operational steps.

## Product decisions

- First-party and third-party bot catalogue; third-party publishing requires review and approval.
- Individual accounts and business/team organizations.
- Wallet/pay-as-you-go and subscriptions.
- Automated provisioning on managed hosting nodes.
- Initial environment: isolated staging.
- Independent branding, codebase and infrastructure; no reuse of Vectra-XMD production.

## Monorepo

```text
apps/api/                 Fastify TypeScript API
packages/db/              PostgreSQL schema and migrations
services/                 Background services (planned)
node-agent/                Restricted hosting-node agent (planned)
infra/staging/             Isolated staging Compose template
.github/workflows/         CI and automated checks
```

## Current implementation

- pnpm TypeScript workspace and API service scaffold.
- Argon2id password hashing, short-lived signed access tokens and API/authentication rate limits.
- Registration/login, user profile, organization creation/listing and role-protected membership routes.
- Organization-scoped, idempotent deployment request records.
- Protected node bootstrap registration endpoint; node execution agent is not yet implemented.
- PostgreSQL schema, CI workflow and staging Compose template.

**Important:** deployment requests are stored in PostgreSQL only. Scheduler, Docker provisioning agent, payment processing, customer UI and production ingress are not yet implemented. This is not ready for public production use.

## Quick start

Requires Node.js 22+, pnpm 10+ and PostgreSQL 17+.

1. Run `pnpm install`.
2. Configure `apps/api/.env` from `apps/api/.env.example`.
3. Apply the schema with `DATABASE_URL=... pnpm db:migrate`.
4. Start the API using `pnpm dev:api`.
5. Check `GET /health`.

See the [engineering specification](docs/architecture/engineering-specification.md), [roadmap](docs/operations/implementation-roadmap.md), and [staging instructions](infra/staging/README.md).
