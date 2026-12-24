export type Ball = {
  seq: number; game: number; innings: number; over: number; ball: number;
  batter: string; bowler: string; runs: number; extraRuns: number;
  extra: "wide" | "noball" | null; wicket: boolean;
  commentary?: string | null;
};

// Pass the balls of ONE innings
export function scorecard(balls: Ball[]) {
  let runs = 0, wickets = 0, legal = 0;
  for (const b of balls) {
    runs += b.runs + b.extraRuns;
    if (b.wicket) wickets++;
    if (!b.extra) legal++; // wides and no-balls don't count in overs
  }
  return {
    runs, wickets, legalBalls: legal,
    overs: `${Math.floor(legal / 6)}.${legal % 6}`,
    runRate: legal ? Number(((runs * 6) / legal).toFixed(2)) : 0,
  };
}