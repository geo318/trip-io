import { neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { migrate } from "drizzle-orm/neon-serverless/migrator";

// Over the WebSocket driver, unlike the app's reads (src/dal/client.ts): this
// migrator runs every pending migration in one transaction, so one that fails
// part-way leaves the database as it was. The HTTP driver has no transactions
// and its migrator records nothing until the end, so a failure there left half
// a migration applied and none of it written down, and the next run could not
// start over.
//
// The price is that nothing in a migration may need to run outside a
// transaction (CREATE INDEX CONCURRENTLY, or using an enum value the same run
// adds).
//
// PostGIS is created here rather than inside a generated migration: drizzle-kit
// doesn't manage extensions, so a hand-edited CREATE EXTENSION would be lost the
// next time the migration is regenerated.

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set");
}

// Node has had a global WebSocket since 22; the driver needs one named.
neonConfig.webSocketConstructor ??= globalThis.WebSocket;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
try {
  await pool.query("CREATE EXTENSION IF NOT EXISTS postgis");
  await migrate(drizzle(pool), { migrationsFolder: "./src/dal/migrations" });
} finally {
  await pool.end();
}
