import { EventEmitter } from "node:events";
import { db } from "./db.js";
import { scorecard, type Ball } from "./scorecard.js";

export const MATCH_ID = "demo";
export const events = new EventEmitter();
export const MAX_OVERS = 20;
const INTERVAL_MS = 2500;

export const TEAMS = [
  { name: "Bengaluru Blasters", players: ["Arjun", "Kiran", "Rohit", "Dev", "Sameer", "Nikhil", "Varun", "Imran", "Joel", "Tarun", "Manav"] },
  { name: "Mumbai Mavericks", players: ["Aditya", "Rahul", "Vivek", "Karan", "Yash", "Farhan", "Pranav", "Suresh", "Anil", "Deepak", "Harsh"] },
];

const COLUMNS = `seq, game, innings, over_no AS "over", ball_no AS "ball",
  batter, bowler, runs, extra_runs AS "extraRuns", extra, wicket,commentary`;

export async function ballsSince(since: number): Promise<Ball[]> {
  const { rows } = await db.query(
    `SELECT ${COLUMNS} FROM balls WHERE match_id = $1 AND seq > $2 ORDER BY seq`,
    [MATCH_ID, since]
  );
  return rows;
}

export async function currentGameBalls(): Promise<Ball[]> {
  const { rows } = await db.query(
    `SELECT ${COLUMNS} FROM balls WHERE match_id = $1
     AND game = (SELECT MAX(game) FROM balls WHERE match_id = $1) ORDER BY seq`,
    [MATCH_ID]
  );
  return rows;
}

export function matchState(balls: Ball[]) {
  const innings = TEAMS.map((team, i) => ({
    team: team.name,
    ...scorecard(balls.filter((b) => b.innings === i + 1)),
  }));
  const chasing = balls.some((b) => b.innings === 2);
  return { innings, target: chasing ? innings[0].runs + 1 : null };
}

function makeBall(gameBalls: Ball[], seq: number): Ball {
  const last = gameBalls.at(-1);
  let game = last?.game ?? 1;
  let innings = last?.innings ?? 1;
  let played = gameBalls.filter((b) => b.innings === innings);

  const s = scorecard(played);
  const chased = innings === 2 && s.runs >= matchState(gameBalls).target!;
  if (s.wickets >= 10 || s.legalBalls >= MAX_OVERS * 6 || chased) {
    if (innings === 1) innings = 2;
    else { game++; innings = 1; }
    played = [];
  }

  // Work out who is on strike
  let striker = 0, other = 1, next = 2, legal = 0;
  for (const b of played) {
    if (b.wicket) striker = next++;
    if (b.runs % 2 === 1) [striker, other] = [other, striker];
    if (!b.extra && ++legal % 6 === 0) [striker, other] = [other, striker];
  }

  const over = Math.floor(legal / 6);
  const r = Math.random();
  const extra = r < 0.04 ? "wide" : r < 0.05 ? "noball" : null;
  const wicket = r >= 0.05 && r < 0.1;
  const options = [0, 0, 0, 1, 1, 1, 1, 2, 4, 6];
  const runs = extra || wicket ? 0 : options[Math.floor(Math.random() * options.length)];

  return {
    seq, game, innings, over, ball: (legal % 6) + 1,
    batter: TEAMS[innings - 1].players[striker],
    bowler: TEAMS[2 - innings].players[6 + (over % 5)],
    runs, extraRuns: extra ? 1 : 0, extra, wicket,
  };
}

let current: Ball[] | null = null;
let queue: Promise<unknown> = Promise.resolve();

async function bowl(): Promise<Ball> {
  current ??= await currentGameBalls(); // resume after a restart
  const b = makeBall(current, (current.at(-1)?.seq ?? 0) + 1);
  try {
    await db.query(
      `INSERT INTO balls (match_id, seq, game, innings, over_no, ball_no,
        batter, bowler, runs, extra_runs, extra, wicket)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [MATCH_ID, b.seq, b.game, b.innings, b.over, b.ball,
       b.batter, b.bowler, b.runs, b.extraRuns, b.extra, b.wicket]
    );
  } catch (err) {
    current = null; // reload from the database next time
    throw err;
  }
  const newGame = current.length > 0 && current[0].game !== b.game;
  if (newGame) current = [];
  current.push(b);
  events.emit("ball", b, current); // Step 4 listens to this
  if (newGame) {
    await db.query("DELETE FROM balls WHERE match_id = $1 AND game < $2", [MATCH_ID, b.game - 2]);
  }
  return b;
}

// One ball at a time, so the timer and admin can't clash
export function bowlNext(): Promise<Ball> {
  const result = queue.then(bowl);
  queue = result.catch(() => {});
  return result;
}

export function startSimulator() {
  const loop = async () => {
    const start = Date.now();
    try { await bowlNext(); } catch (err) { console.error("Simulator:", err); }
    setTimeout(loop, Math.max(0, INTERVAL_MS - (Date.now() - start)));
  };
  loop();
}

export function withMatch<T>(fn: (balls: Ball[]) => Promise<T>): Promise<T> {
  const result = queue.then(async () => fn((current ??= await currentGameBalls())));
  queue = result.catch(() => {});
  return result;
}