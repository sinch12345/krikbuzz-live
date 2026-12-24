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

    await db.query(`
    CREATE TABLE IF NOT EXISTS balls (
      match_id TEXT NOT NULL,
      seq INTEGER NOT NULL,
      game INTEGER NOT NULL,
      innings INTEGER NOT NULL,
      over_no INTEGER NOT NULL,
      ball_no INTEGER NOT NULL,
      batter TEXT NOT NULL,
      bowler TEXT NOT NULL,
      runs INTEGER NOT NULL,
      extra_runs INTEGER NOT NULL,
      extra TEXT,
      wicket BOOLEAN NOT NULL,
      PRIMARY KEY (match_id, seq)
    )
  `);

    await db.query(`
    CREATE TABLE IF NOT EXISTS predictions (
      user_id INTEGER NOT NULL REFERENCES users(id),
      match_id TEXT NOT NULL,
      game INTEGER NOT NULL,
      innings INTEGER NOT NULL,
      over_no INTEGER NOT NULL,
      bucket TEXT NOT NULL,
      points INTEGER,
      UNIQUE (user_id, match_id, game, innings, over_no)
    )
  `);

    await db.query("ALTER TABLE balls ADD COLUMN IF NOT EXISTS commentary TEXT");
  await db.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id SERIAL PRIMARY KEY,
      match_id TEXT NOT NULL,
      user_id INTEGER NOT NULL REFERENCES users(id),
      text TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
}