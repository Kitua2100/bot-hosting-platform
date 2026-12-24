# BotNexa Security Policy

## Scope

BotNexa handles customer identities, hosted workloads, linked-device sessions and payment records. Tenant isolation, authentication, node authorization, container boundaries, secrets, billing integrity and customer data are high-priority security areas.

## Reporting

Do not publish exploitable vulnerabilities, credentials, session data or customer information in public issues. Report suspected vulnerabilities privately to the repository owner.

## Baseline controls

- Never commit secrets, WhatsApp session files, payment credentials or customer data.
- Use Argon2id password hashes and short-lived signed access tokens.
- Enforce organization membership and role checks on every tenant-scoped API operation.
- Keep node bootstrap credentials out of source control; store only hashed node agent tokens.
- Do not expose Docker sockets, host shells, PostgreSQL or Redis to customers or the public internet.
- Treat third-party bot images as untrusted and require review before catalogue publication.
- Keep staging credentials and infrastructure separate from every existing production service.

The initial API is a development foundation, not a production security certification. Before public launch add refresh-token rotation, email verification, password reset, MFA, login rate limiting, CSRF protection for cookie sessions, comprehensive audit coverage, node mTLS, and independent security review.
