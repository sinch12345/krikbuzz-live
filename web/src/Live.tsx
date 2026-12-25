import type { CSSProperties } from "react";
import { useMatch, type Ball } from "./useMatch";

const TEAMS = ["Bengaluru Blasters", "Mumbai Mavericks"];
const runsOf = (l: Ball[]) => l.reduce((s, b) => s + b.runs + b.extraRuns, 0);
const legalOf = (l: Ball[]) => l.filter((b) => !b.extra).length;
const label = (b: Ball) =>
  b.wicket ? "W" : b.extra === "wide" ? "Wd" : b.extra ? "Nb" : String(b.runs);
const Dot = ({ b }: { b: Ball }) => <span className={`dot r${label(b)}`}>{label(b)}</span>;

// Where the ball ends up. The direction is only for show.
function path(b: Ball) {
  const distance = [0, 60, 90, 110, 140, 0, 168][b.runs];
  if (b.wicket) return { "--x": "0px", "--y": "16px" };
  if (!distance) return { "--x": "0px", "--y": "-6px" };
  const angle = b.seq * 2.4;
  return {
    "--x": `${Math.cos(angle) * distance}px`,
    "--y": `${Math.sin(angle) * distance - 40}px`,
  };
}

function Ground({ b }: { b: Ball }) {
  const call = b.wicket ? "OUT!" : b.runs === 6 ? "SIX!" : b.runs === 4 ? "FOUR!" : "";
  return (
    <div className="stadium">
      <svg viewBox="-25 -25 350 350" role="img" aria-label={`Last ball: ${label(b)}`}>
        <circle cx="150" cy="150" r="148" fill="#2f9e44" stroke="#fff" strokeWidth="4" />
        <circle cx="150" cy="150" r="112" fill="#37b24d" />
        <circle cx="150" cy="150" r="80" fill="#2f9e44" stroke="#fff" strokeDasharray="4 7" />
        <rect x="132" y="90" width="36" height="120" rx="3" fill="#e9c893" />
        <path d="M128 106H172 M128 194H172" stroke="#fff" strokeWidth="2" />
        <path d="M143 88v12 M150 88v12 M157 88v12" stroke="#fff8e1" strokeWidth="3" />
        <path d="M143 200v12 M150 200v12 M157 200v12" stroke={b.wicket ? "#e03131" : "#fff8e1"} strokeWidth="3" />
        <text x="150" y="76">{b.bowler}</text>
        <text x="150" y="234">{b.batter} 🏏</text>
        <circle key={b.seq} className="ball" cx="150" cy="190" r="7" style={path(b) as CSSProperties} />
      </svg>
      {call && <strong key={b.seq} className="call">{call}</strong>}
    </div>
  );
}

export default function Live() {
  const { balls, lines, online } = useMatch();
  const last = balls.at(-1);
  if (!last) return <p className="hint">The players are walking out…</p>;

  const game = balls.filter((b) => b.game === last.game);
  const now = game.filter((b) => b.innings === last.innings);
  const runs = runsOf(now);
  const legal = legalOf(now);
  const thisOver = now.filter((b) => b.over === last.over);
  const need = runsOf(game.filter((b) => b.innings === 1)) + 1 - runs;

  return (
    <>
      <section className="board">
        <p role="status">{online ? "🔴 LIVE demo match" : "Reconnecting…"}</p>
        <h2>{TEAMS[last.innings - 1]}</h2>
        <p className="score">{runs}/{now.filter((b) => b.wicket).length}</p>
        <p>{Math.floor(legal / 6)}.{legal % 6} of 20 overs, run rate {legal ? ((runs * 6) / legal).toFixed(2) : "0.00"}</p>        {last.innings === 2 && <p>{need > 0 ? `Need ${need} from ${120 - legal} balls` : "Target chased!"}</p>}
      </section>

      <Ground b={last} />

      <div className="over" aria-label="This over">
        {thisOver.map((b) => <Dot key={b.seq} b={b} />)}
        {Array.from({ length: 6 - legalOf(thisOver) }, (_, i) => <span key={i} className="dot empty" />)}
      </div>
      <p className="now" aria-live="polite">🎙️ {lines[last.seq] ?? last.commentary ?? `${last.bowler} to ${last.batter}`}</p>

      <ol className="feed">
        {game.slice(-20, -1).reverse().map((b) => (
          <li key={b.seq}>
            <Dot b={b} />
            <div>
              <strong>{b.over}.{b.ball}</strong> {b.bowler} to {b.batter}
              <p>{lines[b.seq] ?? b.commentary}</p>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}