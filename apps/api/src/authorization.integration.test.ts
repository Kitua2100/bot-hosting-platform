import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { beforeAll, afterAll, describe, expect, it } from "vitest";

let app: typeof import("./app.js").app;
let db: typeof import("./db.js").db;

beforeAll(async () => {
  process.env.NODE_ENV ??= "test";
  process.env.DATABASE_URL ??= "postgresql://botnexa:botnexa@127.0.0.1:5432/botnexa_test";
  process.env.JWT_SECRET ??= "integration-test-secret-with-more-than-32-characters";

  const modules = await Promise.all([import("./app.js"), import("./db.js")]);
  app = modules[0].app;
  db = modules[1].db;

  const migration = await readFile(
    new URL("../../../packages/db/migrations/0001_initial.sql", import.meta.url),
    "utf8",
  );
  await db.query(migration);
  await db.query(
    "TRUNCATE audit_logs, deployments, hosting_nodes, memberships, organizations, users RESTART IDENTITY CASCADE",
  );
  await app.ready();
}, 30_000);

afterAll(async () => {
  if (app) await app.close();
  if (db) await db.end();
});

describe("organization authorization and tenant isolation", () => {
  it("restricts organization actions by membership role and tenant", async () => {
    const suffix = randomUUID();
    const ownerResponse = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        email: `owner-${suffix}@example.test`,
        password: "correct-horse-battery-staple",
        displayName: "Workspace Owner",
      },
    });
    expect(ownerResponse.statusCode).toBe(201);
    const owner = ownerResponse.json();

    const memberResponse = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        email: `member-${suffix}@example.test`,
        password: "correct-horse-battery-staple",
        displayName: "Workspace Member",
      },
    });
    expect(memberResponse.statusCode).toBe(201);
    const member = memberResponse.json();

    const outsiderResponse = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        email: `outsider-${suffix}@example.test`,
        password: "correct-horse-battery-staple",
        displayName: "Unrelated User",
      },
    });
    expect(outsiderResponse.statusCode).toBe(201);
    const outsider = outsiderResponse.json();

    const organizationId = owner.organization.id;
    const ownerHeaders = { authorization: `Bearer ${owner.accessToken}` };
    const memberHeaders = { authorization: `Bearer ${member.accessToken}` };
    const outsiderHeaders = { authorization: `Bearer ${outsider.accessToken}` };

    const addMember = await app.inject({
      method: "POST",
      url: `/v1/organizations/${organizationId}/members`,
      headers: ownerHeaders,
      payload: { email: member.user.email, role: "viewer" },
    });
    expect(addMember.statusCode).toBe(201);

    const outsiderRead = await app.inject({
      method: "GET",
      url: `/v1/organizations/${organizationId}/members`,
      headers: outsiderHeaders,
    });
    expect(outsiderRead.statusCode).toBe(403);

    const viewerCreate = await app.inject({
      method: "POST",
      url: `/v1/organizations/${organizationId}/deployments`,
      headers: memberHeaders,
      payload: {
        botSlug: "first-party-demo",
        idempotencyKey: `viewer-${suffix}-key`,
      },
    });
    expect(viewerCreate.statusCode).toBe(403);

    const ownerCreate = await app.inject({
      method: "POST",
      url: `/v1/organizations/${organizationId}/deployments`,
      headers: ownerHeaders,
      payload: {
        botSlug: "first-party-demo",
        idempotencyKey: `owner-${suffix}-key`,
      },
    });
    expect(ownerCreate.statusCode).toBe(202);
    expect(ownerCreate.json().deployment.status).toBe("pending");

    const memberRead = await app.inject({
      method: "GET",
      url: `/v1/organizations/${organizationId}/deployments`,
      headers: memberHeaders,
    });
    expect(memberRead.statusCode).toBe(200);
    expect(memberRead.json().deployments).toHaveLength(1);
  });
  it("rate limits repeated authentication attempts", async () => {
    const attempts = await Promise.all(
      Array.from({ length: 6 }, () =>
        app.inject({
          method: "POST",
          url: "/v1/auth/login",
          payload: { email: "missing@example.test", password: "not-the-password" },
        }),
      ),
    );
    expect(attempts.slice(0, 5).every((response) => response.statusCode === 401)).toBe(true);
    expect(attempts[5].statusCode).toBe(429);
  });

});
