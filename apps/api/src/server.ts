import { app } from "./app.js";
import { config } from "./config.js";
import { db } from "./db.js";

const close = async () => {
  await app.close();
  await db.end();
};

process.once("SIGTERM", () => void close());
process.once("SIGINT", () => void close());

await app.listen({ host: "0.0.0.0", port: config.PORT });
