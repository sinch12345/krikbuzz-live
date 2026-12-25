import express, { type ErrorRequestHandler } from "express";
import { fileURLToPath } from "node:url";
import { initDb } from "./db.js";
import { authRouter, requireAuth } from "./auth.js";
import { matchRouter } from "./matches.js";
import { startSimulator } from "./simulator.js";
import { attachWebSocket } from "./ws.js";
import "./predictions.js";
import "./commentary.js";
import "./chat.js";
import "./ask.js";
import "./summary.js";

const app = express();
app.use(express.json());
app.use(express.static(fileURLToPath(new URL("../../web/dist", import.meta.url))));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});
app.use("/api/auth", authRouter);
app.use("/api/matches", matchRouter);
app.get("/api/me", requireAuth, (_req, res) => {
  res.json(res.locals.user);
});

const onError: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err);
  res.status(err.status ?? 500).json({ error: "Request failed" });
};
app.use(onError);

await initDb();
const port = Number(process.env.PORT) || 3000;
const server = app.listen(port, () => console.log(`Server running on port ${port}`));
attachWebSocket(server);
startSimulator();