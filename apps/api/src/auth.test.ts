import { describe,it,expect } from "vitest";
import { hashToken,newOpaqueToken } from "./security.js";
describe("node credential helpers",()=>{
 it("generates high-entropy URL-safe bootstrap tokens",()=>{const token=newOpaqueToken();expect(token).toMatch(/^[A-Za-z0-9_-]{40,}$/);});
 it("hashes the same token deterministically without storing its plaintext",()=>{const token="test-secret";expect(hashToken(token)).toBe(hashToken(token));expect(hashToken(token)).not.toBe(token);});
});
