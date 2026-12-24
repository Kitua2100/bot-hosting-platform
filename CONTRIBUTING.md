# Contributing

## Workflow

1. Create a focused branch: `feat/<topic>`, `fix/<topic>`, `docs/<topic>`, or `security/<topic>`.
2. Keep changes scoped and include tests for behavior changes.
3. Open a pull request against the agreed integration branch.
4. Resolve review feedback and required CI checks before merge.

Do not commit directly to a protected release branch once branch protection is configured.

## Required checks

The CI baseline will grow to include formatting, linting, TypeScript checks, unit and integration tests, dependency auditing, secret scanning, and container scanning.

## Security-sensitive changes

Changes to authentication, tenant isolation, node execution, session encryption, payments, wallet accounting, or third-party publishing require explicit security-focused review and tests.

## Third-party bots

A developer submission is not permission to publish or deploy. Public catalogue publication and customer availability require maintainer review and approval.
