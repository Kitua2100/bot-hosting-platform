import type { FastifyRequest, FastifyReply } from "fastify";
import { verifyToken, type Principal } from "./security.js";
declare module "fastify" { interface FastifyRequest { principal: Principal | null } }
export async function authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void> {
 const header = request.headers.authorization;
 if (!header?.startsWith("Bearer ")) { await reply.code(401).send({ error: "unauthorized" }); return; }
 try { request.principal = await verifyToken(header.slice(7)); }
 catch { await reply.code(401).send({ error: "unauthorized" }); }
}
export function requireRole(allowed: string[]) {
 return async (request: FastifyRequest, reply: FastifyReply) => {
  if (!request.principal) return reply.code(401).send({error:"unauthorized"});
  const orgId = (request.params as { organizationId?: string }).organizationId;
  if (!orgId) return reply.code(400).send({error:"organization_required"});
  const { db } = await import("./db.js");
  const result = await db.query("SELECT role FROM memberships WHERE organization_id=$1 AND user_id=$2",[orgId,request.principal.sub]);
  if (!result.rowCount || !allowed.includes(result.rows[0].role)) return reply.code(403).send({error:"forbidden"});
 };
}
