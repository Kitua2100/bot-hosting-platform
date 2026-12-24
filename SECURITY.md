# Security Policy

## Scope

This project handles customer identities, hosted workloads, WhatsApp linked-device sessions, and payment records. Security issues affecting tenant isolation, authentication, node-agent authorization, container boundaries, secrets, billing integrity, or customer data are high priority.

## Reporting

Please do not publish exploitable vulnerabilities, credentials, session data, or customer information in public issues. Report suspected vulnerabilities privately to the repository maintainers through GitHub's private vulnerability reporting feature when enabled.

Include affected component, impact, reproduction steps, and any safe proof of concept. Do not access or modify other customers' data while investigating.

## Baseline requirements

- Enforce tenant authorization on every customer-scoped API operation.
- Encrypt sensitive session material and secrets at rest; never log them.
- Authenticate and authorize node-agent commands; use narrowly scoped operations.
- Run customer and third-party workloads with least privilege and resource limits.
- Do not mount the host Docker socket into customer workloads.
- Verify payment-provider signatures and make callbacks idempotent.
- Keep immutable audit records for privileged and financial operations.
- Scan dependencies, source, and container images in CI.
