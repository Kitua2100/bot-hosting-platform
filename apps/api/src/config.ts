import { z } from "zod";
const schema = z.object({
  NODE_ENV: z.enum(["development","test","staging","production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(8787),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  TRUST_PROXY: z.enum(["true","false"]).default("false")
});
export const config = schema.parse(process.env);
