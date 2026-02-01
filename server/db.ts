import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@shared/schema";

// Clean up URL - remove any leading/trailing whitespace, newlines, or escaped newlines
const rawUrl = process.env.SUPABASE_DATABASE_URL || process.env.DATABASE_URL;
const databaseUrl = rawUrl?.replace(/^[\s\\n]+/, '').replace(/[\s\\n]+$/, '').trim();

// Log which database is being used (masked for security)
const dbSource = process.env.SUPABASE_DATABASE_URL ? "SUPABASE_DATABASE_URL" : "DATABASE_URL";
console.log(`Using database from: ${dbSource}`);
console.log(`Database host: ${databaseUrl?.match(/@([^:\/]+)/)?.[1] || "unknown"}`);

if (!databaseUrl) {
  throw new Error("SUPABASE_DATABASE_URL or DATABASE_URL environment variable is required");
}

const pool = new Pool({
  connectionString: databaseUrl,
});

export const db = drizzle(pool, { schema });
