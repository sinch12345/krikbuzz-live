import { db } from "./db.js";
import { requireAuth } from "./auth.js";
import { matchRouter } from "./matches.js";
import { MATCH_ID, MAX_OVERS, events, withMatch } from "./simulator.js";
import { scorecard, type Ball } from "./scorecard.js";

const BUCKETS = ["0-5", "6-10", "11+"];

export function inningsOver(balls: Ball[], innings: number) {
  const s = scorecard(balls.filter((b) => b.innings === innings));
  const first = scorecard(balls.filter((b) => b.innings === 1));
  return s.wickets >= 10 || s.legalBalls >= MAX_OVERS * 6 ||
    (innings === 2 && s.runs > first.runs);
}

// The only over fans can predict right now
export function upcomingOver(balls: Ball[]) {
  const last = balls.at(-1);
  if (!last) return { game: 1, innings: 1, over: 0 };
  const { game, innings, over } = last;
  if (!inningsOver(balls, innings) && over + 1 < MAX_OVERS) return { game, innings, over: over + 1 };
  return innings === 1 ? { game, innings: 2, over: 0 } : { game: game + 1, innings: 1, over: 0 };
}

async function leaderboard() {
  const { rows } = await db.query(
    `SELECT u.id, u.name, COALESCE(SUM(p.points), 0)::int AS points
     FROM predictions p JOIN users u ON u.id = p.user_id
     WHERE p.match_id = $1
     GROUP BY u.id ORDER BY points DESC, u.name LIMIT 20`,
    [MATCH_ID]
  );
  return rows;
}

// Score an over as soon as it ends
events.on("ball", async (ball: Ball, balls: Ball[]) => {
  const overBalls = balls.filter((b) => b.innings === ball.innings && b.over === ball.over);
  const finished = overBalls.filter((b) => !b.extra).length === 6 || inningsOver(balls, ball.innings);
  if (!finished) return;

  const { runs } = scorecard(overBalls);
  const actual = runs <= 5 ? 0 : runs <= 10 ? 1 : 2;
  try {
    const result = await db.query(
      `UPDATE predictions SET points =
         CASE ABS(array_position(ARRAY['0-5','6-10','11+'], bucket) - 1 - $5::int)
           WHEN 0 THEN 10 WHEN 1 THEN 3 ELSE 0 END
       WHERE match_id = $1 AND game = $2 AND innings = $3 AND over_no = $4 AND points IS NULL`,
      [MATCH_ID, ball.game, ball.innings, ball.over, actual]
    );
    if (result.rowCount) events.emit("leaderboard", await leaderboard());
  } catch (err) {
    console.error("Scoring failed:", err);
  }
});

matchRouter.get("/:id/next-over", async (_req, res) => {
  res.json(await withMatch(async (balls) => upcomingOver(balls)));
});

matchRouter.get("/:id/leaderboard", async (_req, res) => {
  res.json({ leaderboard: await leaderboard() });
});

matchRouter.post("/:id/predictions", requireAuth, async (req, res) => {
  const { innings, over, bucket } = req.body ?? {};
  if (!Number.isInteger(innings) || !Number.isInteger(over) || !BUCKETS.includes(bucket)) {
    res.status(400).json({ error: "Send innings, over and bucket (0-5, 6-10 or 11+)" });
    return;
  }
  // Runs in the same queue as bowling, so a ball can't slip in between check and save
  const [status, body] = await withMatch(async (balls): Promise<[number, object]> => {
    const next = upcomingOver(balls);
    if (innings !== next.innings || over !== next.over) {
      return [409, { error: "Predictions are closed for that over", next }];
    }
    const result = await db.query(
      `INSERT INTO predictions (user_id, match_id, game, innings, over_no, bucket)
       VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING`,
      [res.locals.user.id, MATCH_ID, next.game, innings, over, bucket]
    );
    return result.rowCount
      ? [201, { saved: true }]
      : [409, { error: "You already predicted this over" }];
  });
  res.status(status).json(body);
});