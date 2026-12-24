import pg from "pg";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2, ssl: process.env.PGSSL === "true" ? { rejectUnauthorized: true } : undefined });
const client = await pool.connect();
try {
  const sql = await readFile(path.join(path.dirname(fileURLToPath(import.meta.url)), "../migrations/0001_initial.sql"), "utf8");
  await client.query("BEGIN");
  await client.query(sql);
  await client.query("COMMIT");
  console.log("BotNexa database migration completed.");
} catch (error) { await client.query("ROLLBACK"); console.error(error); process.exitCode = 1; }
finally { client.release(); await pool.end(); }
