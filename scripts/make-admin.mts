// Promote an existing account to admin.
// Usage: npm run make-admin -- someone@example.com
import { config } from "dotenv";
import postgres from "postgres";

config({ path: ".env.local" });

const email = process.argv[2]?.toLowerCase();
if (!email) {
  console.error("Usage: npm run make-admin -- <email>");
  process.exit(1);
}

const sql = postgres(process.env.DATABASE_URL!, { prepare: false });
const rows = await sql`update "user" set role = 'admin' where lower(email) = ${email} returning email`;
await sql.end();

if (rows.length === 0) {
  console.error(`No user with email ${email}. Sign up first, then run this again.`);
  process.exit(1);
}
console.log(`${rows[0].email} is now an admin.`);
