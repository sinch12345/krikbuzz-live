import { Router, type RequestHandler } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { db } from "./db.js";

const SECRET = process.env.JWT_SECRET!;
if (!SECRET) throw new Error("JWT_SECRET is missing");

export const authRouter = Router();

function session(u: { id: number; email: string; name: string; role: string }) {
  const user = { id: u.id, email: u.email, name: u.name, role: u.role };
  const token = jwt.sign({ id: u.id, role: u.role }, SECRET, { expiresIn: "7d" });
  return { token, user };
}

authRouter.post("/signup", async (req, res) => {
  const { email, password, name } = req.body ?? {};
  if (
    typeof email !== "string" || !email.includes("@") ||
    typeof password !== "string" || password.length < 6 ||
    typeof name !== "string" || !name.trim()
  ) {
    res.status(400).json({ error: "Valid email, name and 6+ character password required" });
    return;
  }
  try {
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await db.query(
      "INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3) RETURNING *",
      [email.toLowerCase().trim(), hash, name.trim()]
    );
    res.status(201).json(session(rows[0]));
  } catch (err: any) {
    if (err.code !== "23505") throw err;
    res.status(409).json({ error: "Email already registered" });
  }
});

authRouter.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};
  const { rows } = await db.query("SELECT * FROM users WHERE email = $1", [
    String(email ?? "").toLowerCase().trim(),
  ]);
  const ok = rows[0] && (await bcrypt.compare(String(password ?? ""), rows[0].password_hash));
  if (!ok) {
    res.status(401).json({ error: "Wrong email or password" });
    return;
  }
  res.json(session(rows[0]));
});

export const requireAuth: RequestHandler = (req, res, next) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  try {
    res.locals.user = jwt.verify(token ?? "", SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Login required" });
  }
};

export const requireAdmin: RequestHandler = (_req, res, next) => {
  if (res.locals.user?.role !== "admin") {
    res.status(403).json({ error: "Admins only" });
    return;
  }
  next();
};