import { beforeAll, describe, it, expect } from "vitest";
let hashToken: (value:string)=>string;
let newOpaqueToken: ()=>string;
beforeAll(async()=>{
 process.env.DATABASE_URL ??= "postgresql://test:test@127.0.0.1:5432/test";
 process.env.JWT_SECRET ??= "test-only-secret-with-more-than-32-characters";
 const security=await import("./security.js");
 hashToken=security.hashToken;
 newOpaqueToken=security.newOpaqueToken;
});
describe("node credential helpers",()=>{
 it("generates high-entropy URL-safe bootstrap tokens",()=>{const token=newOpaqueToken();expect(token).toMatch(/^[A-Za-z0-9_-]{40,}$/);});
 it("hashes the same token deterministically without storing its plaintext",()=>{const token="test-secret";expect(hashToken(token)).toBe(hashToken(token));expect(hashToken(token)).not.toBe(token);});
});
