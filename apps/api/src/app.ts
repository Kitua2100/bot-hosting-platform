import Fastify from "fastify";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import argon2 from "argon2";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { config } from "./config.js";
import { db } from "./db.js";
import { authenticate, requireRole } from "./auth.js";
import { issueToken, newOpaqueToken, hashToken } from "./security.js";

const app = Fastify({ logger: true, trustProxy: config.TRUST_PROXY === "true", bodyLimit: 1_048_576 });
await app.register(cors, { origin: config.CORS_ORIGIN.split(",").map(v => v.trim()), credentials: true });
await app.register(rateLimit, {
  global: true,
  max: 300,
  timeWindow: "1 minute",
  errorResponseBuilder: () => ({ error: "rate_limit_exceeded" }),
});
app.decorateRequest("principal", null);

app.get("/health", async () => ({ status: "ok", service: "botnexa-api" }));

app.post("/v1/auth/register", { config: { rateLimit: { max: 5, timeWindow: "1 minute" } } }, async (req, reply) => {
  const body = z.object({ email: z.string().email().max(254), password: z.string().min(12).max(128), displayName: z.string().trim().min(2).max(80) }).parse(req.body);
  const email = body.email.toLowerCase();
  const passwordHash = await argon2.hash(body.password, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query("INSERT INTO users(email,password_hash,display_name) VALUES($1,$2,$3) RETURNING id,email,display_name", [email, passwordHash, body.displayName]);
    const user = result.rows[0];
    const org = await client.query("INSERT INTO organizations(name,slug,created_by) VALUES($1,$2,$3) RETURNING id,name,slug", [body.displayName + " workspace", "ws-" + user.id.slice(0, 8), user.id]);
    await client.query("INSERT INTO memberships(organization_id,user_id,role) VALUES($1,$2,'owner')", [org.rows[0].id, user.id]);
    await client.query("COMMIT");
    const token = await issueToken({ sub: user.id, email: user.email });
    return reply.code(201).send({ user, organization: org.rows[0], accessToken: token, tokenType: "Bearer", expiresIn: 900 });
  } catch (error) {
    await client.query("ROLLBACK");
    if ((error as { code?: string }).code === "23505") return reply.code(409).send({ error: "email_already_registered" });
    throw error;
  } finally { client.release(); }
});

app.post("/v1/auth/login", { config: { rateLimit: { max: 5, timeWindow: "1 minute" } } }, async (req, reply) => {
  const body = z.object({ email: z.string().email(), password: z.string().min(1).max(128) }).parse(req.body);
  const result = await db.query("SELECT id,email,password_hash,status FROM users WHERE email=$1", [body.email.toLowerCase()]);
  const user = result.rows[0];
  if (!user || user.status !== "active" || !(await argon2.verify(user.password_hash, body.password))) return reply.code(401).send({ error: "invalid_credentials" });
  return { accessToken: await issueToken({ sub: user.id, email: user.email }), tokenType: "Bearer", expiresIn: 900 };
});

app.get("/v1/me", { preHandler: authenticate }, async (req) => {
  const r = await db.query("SELECT id,email,display_name,created_at FROM users WHERE id=$1 AND status='active'", [req.principal!.sub]);
  return { user: r.rows[0] ?? null };
});

app.post("/v1/organizations", { preHandler: authenticate }, async (req, reply) => {
  const b = z.object({ name: z.string().trim().min(2).max(100), slug: z.string().regex(/^[a-z0-9][a-z0-9-]{1,48}$/) }).parse(req.body);
  const c = await db.connect();
  try {
    await c.query("BEGIN");
    const o = await c.query("INSERT INTO organizations(name,slug,created_by) VALUES($1,$2,$3) RETURNING id,name,slug", [b.name, b.slug, req.principal!.sub]);
    await c.query("INSERT INTO memberships(organization_id,user_id,role) VALUES($1,$2,'owner')", [o.rows[0].id, req.principal!.sub]);
    await c.query("COMMIT");
    return reply.code(201).send({ organization: o.rows[0] });
  } catch (e) {
    await c.query("ROLLBACK");
    if ((e as { code?: string }).code === "23505") return reply.code(409).send({ error: "slug_unavailable" });
    throw e;
  } finally { c.release(); }
});

app.get("/v1/organizations", { preHandler: authenticate }, async (req) => {
  const r = await db.query("SELECT o.id,o.name,o.slug,m.role FROM organizations o JOIN memberships m ON m.organization_id=o.id WHERE m.user_id=$1 ORDER BY o.created_at", [req.principal!.sub]);
  return { organizations: r.rows };
});

app.get("/v1/organizations/:organizationId/members", { preHandler: [authenticate, requireRole(["owner", "admin", "operator", "billing", "viewer"])] }, async (req) => {
  const id = (req.params as { organizationId: string }).organizationId;
  const r = await db.query("SELECT u.id,u.email,u.display_name,m.role,m.created_at AS joined_at FROM memberships m JOIN users u ON u.id=m.user_id WHERE m.organization_id=$1 ORDER BY m.created_at", [id]);
  return { members: r.rows };
});

app.post("/v1/organizations/:organizationId/members", { preHandler: [authenticate, requireRole(["owner", "admin"])] }, async (req, reply) => {
  const id = (req.params as { organizationId: string }).organizationId;
  const b = z.object({ email: z.string().email(), role: z.enum(["admin", "operator", "billing", "viewer"]) }).parse(req.body);
  const u = await db.query("SELECT id FROM users WHERE email=$1 AND status='active'", [b.email.toLowerCase()]);
  if (!u.rowCount) return reply.code(404).send({ error: "user_not_found" });
  await db.query("INSERT INTO memberships(organization_id,user_id,role) VALUES($1,$2,$3) ON CONFLICT(organization_id,user_id) DO UPDATE SET role=EXCLUDED.role", [id, u.rows[0].id, b.role]);
  return reply.code(201).send({ added: true });
});

app.post("/v1/organizations/:organizationId/deployments", { preHandler: [authenticate, requireRole(["owner", "admin", "operator"])] }, async (req, reply) => {
  const organizationId = (req.params as { organizationId: string }).organizationId;
  const b = z.object({ botSlug: z.string().regex(/^[a-z0-9][a-z0-9-]{1,63}$/), cpuUnits: z.number().int().min(1).max(4).default(1), memoryMb: z.number().int().min(128).max(4096).default(512), idempotencyKey: z.string().min(16).max(128) }).parse(req.body);
  const r = await db.query("INSERT INTO deployments(organization_id,requested_by,bot_slug,cpu_units,memory_mb,idempotency_key) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(organization_id,idempotency_key) DO UPDATE SET idempotency_key=EXCLUDED.idempotency_key RETURNING id,bot_slug,status,cpu_units,memory_mb,created_at", [organizationId, req.principal!.sub, b.botSlug, b.cpuUnits, b.memoryMb, b.idempotencyKey]);
  return reply.code(202).send({ deployment: r.rows[0], message: "Request recorded. A registered hosting node must claim it before any workload can start." });
});

app.get("/v1/organizations/:organizationId/deployments", { preHandler: [authenticate, requireRole(["owner", "admin", "operator", "billing", "viewer"])] }, async (req) => {
  const id = (req.params as { organizationId: string }).organizationId;
  const r = await db.query("SELECT id,bot_slug,status,cpu_units,memory_mb,node_id,created_at,updated_at FROM deployments WHERE organization_id=$1 ORDER BY created_at DESC LIMIT 100", [id]);
  return { deployments: r.rows };
});

async function verifyNode(nodeId: string, tokenHeader: string | string[] | undefined): Promise<boolean> {
  if (typeof tokenHeader !== "string" || !tokenHeader) return false;
  const result = await db.query("SELECT agent_token_hash FROM hosting_nodes WHERE id=$1", [nodeId]);
  if (!result.rowCount) return false;
  const expected = Buffer.from(result.rows[0].agent_token_hash, "hex");
  const actual = Buffer.from(hashToken(tokenHeader), "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

app.post("/v1/internal/nodes/register", async (req, reply) => {
  const provided = req.headers["x-botnexa-bootstrap-token"];
  const expected = process.env.NODE_BOOTSTRAP_TOKEN;
  if (typeof provided !== "string" || !expected) return reply.code(401).send({ error: "unauthorized" });
  const providedBytes = Buffer.from(provided);
  const expectedBytes = Buffer.from(expected);
  if (providedBytes.length !== expectedBytes.length || !timingSafeEqual(providedBytes, expectedBytes)) return reply.code(401).send({ error: "unauthorized" });
  const b = z.object({ name: z.string().min(2).max(80), region: z.string().min(2).max(40), capacityCpu: z.number().int().min(1).max(256), capacityMemoryMb: z.number().int().min(512).max(1_048_576) }).parse(req.body);
  const token = newOpaqueToken();
  const r = await db.query("INSERT INTO hosting_nodes(name,region,agent_token_hash,capacity_cpu,capacity_memory_mb) VALUES($1,$2,$3,$4,$5) RETURNING id,name,region,status", [b.name, b.region, hashToken(token), b.capacityCpu, b.capacityMemoryMb]);
  return reply.code(201).send({ node: r.rows[0], agentToken: token });
});

app.post("/v1/internal/nodes/:nodeId/heartbeat", async (req, reply) => {
  const nodeId = (req.params as { nodeId: string }).nodeId;
  if (!(await verifyNode(nodeId, req.headers["x-botnexa-node-token"]))) return reply.code(401).send({ error: "unauthorized" });
  const r = await db.query("UPDATE hosting_nodes SET last_heartbeat_at=now(), status=CASE WHEN status='pending' THEN 'ready' ELSE status END WHERE id=$1 RETURNING id,status,last_heartbeat_at", [nodeId]);
  return { node: r.rows[0] };
});

app.post("/v1/internal/nodes/:nodeId/claim", async (req, reply) => {
  const nodeId = (req.params as { nodeId: string }).nodeId;
  if (!(await verifyNode(nodeId, req.headers["x-botnexa-node-token"]))) return reply.code(401).send({ error: "unauthorized" });
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const nodeResult = await client.query("SELECT id,status,capacity_cpu,capacity_memory_mb,allocated_cpu,allocated_memory_mb FROM hosting_nodes WHERE id=$1 FOR UPDATE", [nodeId]);
    const node = nodeResult.rows[0];
    if (!node || node.status !== "ready") { await client.query("COMMIT"); return reply.code(409).send({ error: "node_not_ready" }); }
    const jobResult = await client.query("SELECT id,bot_slug,cpu_units,memory_mb FROM deployments WHERE status='queued' AND cpu_units <= $1 AND memory_mb <= $2 ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1", [node.capacity_cpu - node.allocated_cpu, node.capacity_memory_mb - node.allocated_memory_mb]);
    const job = jobResult.rows[0];
    if (!job) { await client.query("COMMIT"); return { deployment: null }; }
    await client.query("UPDATE hosting_nodes SET allocated_cpu=allocated_cpu+$1,allocated_memory_mb=allocated_memory_mb+$2 WHERE id=$3", [job.cpu_units, job.memory_mb, nodeId]);
    const updated = await client.query("UPDATE deployments SET status='provisioning',node_id=$1,updated_at=now() WHERE id=$2 RETURNING id,bot_slug,status,cpu_units,memory_mb", [nodeId, job.id]);
    await client.query("COMMIT");
    return { deployment: updated.rows[0] };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally { client.release(); }
});

app.setErrorHandler((error, req, reply) => {
  req.log.error({ err: error }, "request failed");
  const hasValidationErrors = typeof error === "object" && error !== null && "validation" in error && Boolean(error.validation);
  const status = hasValidationErrors ? 400 : 500;
  return reply.code(status).send({ error: status === 400 ? "invalid_request" : "internal_error" });
});


export { app };
