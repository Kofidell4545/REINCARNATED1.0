import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

// Reuse one connection pool across hot reloads in development.
const globalForDb = globalThis as unknown as { pg?: ReturnType<typeof postgres> };

// prepare: false keeps us compatible with pooled connections (Neon / PgBouncer) in production.
const client =
  globalForDb.pg ??
  postgres(url, {
    prepare: false,
    // Serverless: each instance keeps a small pool; Neon's pooler fans in thousands of clients.
    max: process.env.NODE_ENV === "production" ? 5 : 10,
    idle_timeout: 20, // seconds: release idle connections so serverless instances don't hold them
    connect_timeout: 10, // seconds: fail fast instead of hanging a page
    max_lifetime: 60 * 30,
  });
if (process.env.NODE_ENV !== "production") globalForDb.pg = client;

export const db = drizzle(client, { schema });
export type DB = typeof db;
