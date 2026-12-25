import { db } from "./db.js";
import { llm } from "./ai.js";
import { matchRouter } from "./matches.js";
import { inningsOver } from "./predictions.js";
import { MATCH_ID, TEAMS, events } from "./simulator.js";
import { scorecard, type Ball } from "./scorecard.js";

await db.query(`CREATE TABLE IF NOT EXISTS summaries (
  match_id TEXT, game INTEGER, innings INTEGER, data JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(), PRIMARY KEY (match_id, game, innings))`);

function best(balls: Ball[], key: "batter" | "bowler", value: (b: Ball) => number) {
  const totals = new Map<string, number>();
  for (const b of balls) totals.set(b[key], (totals.get(b[key]) ?? 0) + value(b));
  return [...totals].sort((a, b) => b[1] - a[1])[0];
}

events.on("ball", async (ball: Ball, all: Ball[]) => {
  if (!inningsOver(all, ball.innings)) return;
  const balls = all.filter((b) => b.innings === ball.innings);
  try {
    const s = scorecard(balls);
    const [batter, runs] = best(balls, "batter", (b) => b.runs);
    const [bowler, wickets] = best(balls, "bowler", (b) => (b.wicket ? 1 : 0));
    const fours = balls.filter((b) => b.runs === 4).length;
    const sixes = balls.filter((b) => b.runs === 6).length;
    const title = `${TEAMS[ball.innings - 1].name}: ${s.runs}/${s.wickets} in ${s.overs} overs`;
    const highlights = [
      `${batter} top scored with ${runs} runs`,
      wickets ? `${bowler} took the most wickets: ${wickets}` : "No wickets fell",
      `Boundaries: ${fours} fours and ${sixes} sixes`,
    ];

    const facts = [title, ...highlights].join(". ");
    const ai = await llm(
      "Write a lively two-sentence cricket innings summary using only these facts. Write numbers as digits and add no new ones.",
      facts
    );
    const known: string[] = facts.match(/\d+/g) ?? [];
    const safe = ai && (ai.match(/\d+/g) ?? []).every((n) => known.includes(n));
    const data = { title, highlights, text: safe ? ai : facts };

    await db.query(
      "INSERT INTO summaries (match_id, game, innings, data) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING",
      [MATCH_ID, ball.game, ball.innings, data]
    );
  } catch (err) {
    console.error("Summary failed:", err);
  }
});

matchRouter.get("/:id/summary", async (_req, res) => {
  const { rows } = await db.query(
    "SELECT data FROM summaries WHERE match_id = $1 ORDER BY created_at DESC LIMIT 1",
    [MATCH_ID]
  );
  res.json({ summary: rows[0]?.data ?? null });
});