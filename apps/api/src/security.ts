import { SignJWT, jwtVerify } from "jose";
import { randomBytes, createHash } from "node:crypto";
import { config } from "./config.js";
const key = new TextEncoder().encode(config.JWT_SECRET);
export type Principal = { sub: string; email: string };
export async function issueToken(user: Principal): Promise<string> {
 return new SignJWT({ email: user.email }).setProtectedHeader({ alg: "HS256" }).setSubject(user.sub).setIssuedAt().setExpirationTime("15m").setIssuer("botnexa-api").setAudience("botnexa-web").sign(key);
}
export async function verifyToken(token: string): Promise<Principal> {
 const { payload } = await jwtVerify(token,key,{issuer:"botnexa-api",audience:"botnexa-web"});
 if (!payload.sub || typeof payload.email !== "string") throw new Error("Invalid token claims");
 return { sub: payload.sub, email: payload.email };
}
export function newOpaqueToken(): string { return randomBytes(32).toString("base64url"); }
export function hashToken(value: string): string { return createHash("sha256").update(value).digest("hex"); }
