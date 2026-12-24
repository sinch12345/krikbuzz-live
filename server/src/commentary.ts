import { db } from "./db.js";
import { llm, viewers } from "./ai.js";
import { MATCH_ID, events } from "./simulator.js";
import type { Ball } from "./scorecard.js";

const LIMIT = Number(process.env.AI_DAILY_LIMIT) || 500;
let day = "", used = 0;

function template(b: Ball) {
  const who = `${b.bowler} to ${b.batter}`;
  if (b.wicket) return `${who}, OUT! Big moment!`;
  if (b.extra) return `${who}, ${b.extra === "wide" ? "wide" : "no-ball"}.`;
  if (b.runs === 6) return `${who}, SIX! Into the crowd!`;
  if (b.runs === 4) return `${who}, FOUR! Cracking shot.`;
  if (b.runs === 0) return `${who}, no run.`;
  return `${who}, ${b.runs} run${b.runs > 1 ? "s" : ""}.`;
}

async function aiLine(b: Ball) {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; used = 0; }
  if (!viewers.count || used >= LIMIT) return null; // save quota
  used++;
  const { batter, bowler, runs, extra, wicket } = b;
  const line = await llm(
    "Write one short, lively cricket commentary line using only this ball's data. Invent no scores, statistics, shot direction or fielders.",
    JSON.stringify({ batter, bowler, runs, extra, wicket })
  );
  // Reject any number that isn't this ball's runs
  const safe = line && line.length < 200 && (line.match(/\d+/g) ?? []).every((n) => Number(n) === runs);
  return safe ? line : null;
}

// Runs after the ball is emitted, so the live feed never waits
events.on("ball", async (b: Ball) => {
  try {
    const text = (await aiLine(b)) ?? template(b);
    b.commentary = text;
    await db.query("UPDATE balls SET commentary = $1 WHERE match_id = $2 AND seq = $3",
      [text, MATCH_ID, b.seq]);
    events.emit("commentary", { seq: b.seq, text });
  } catch (err) {
    console.error("Commentary failed:", err);
  }
});