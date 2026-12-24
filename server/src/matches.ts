import { Router } from "express";
import { requireAuth, requireAdmin } from "./auth.js";
import { MATCH_ID, TEAMS, ballsSince, bowlNext, currentGameBalls, matchState } from "./simulator.js";

export const matchRouter = Router();

matchRouter.param("id", (_req, res, next, id) => {
  if (id !== MATCH_ID) {
    res.status(404).json({ error: "Match not found" });
    return;
  }
  next();
});

matchRouter.get("/", async (_req, res) => {
  res.json({
    matches: [{
      id: MATCH_ID,
      teams: TEAMS.map((t) => t.name),
      status: "live",
      score: matchState(await currentGameBalls()),
    }],
  });
});

matchRouter.get("/:id/balls", async (req, res) => {
  const since = Number(req.query.since ?? 0);
  if (!Number.isInteger(since) || since < 0) {
    res.status(400).json({ error: "since must be a whole number" });
    return;
  }
  res.json({ balls: await ballsSince(since) });
});

matchRouter.get("/:id/score", async (_req, res) => {
  res.json(matchState(await currentGameBalls()));
});

matchRouter.post("/:id/simulate", requireAuth, requireAdmin, async (_req, res) => {
  res.json({ ball: await bowlNext() });
});