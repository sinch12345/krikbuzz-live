import pg from "pg";

export const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });

db.on("error", (err) => console.error("Database error:", err.message));

export async function initDb() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'fan' CHECK (role IN ('fan', 'admin'))
    )
  `);
}