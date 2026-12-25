import { useMatch, type Ball } from "./useMatch";
import "./live.css";

function score(balls: Ball[]) {
  const runs = balls.reduce((s, b) => s + b.runs + b.extraRuns, 0);
  const wickets = balls.filter((b) => b.wicket).length;
  const legal = balls.filter((b) => !b.extra).length;
  return {
    runs, wickets,
    overs: `${Math.floor(legal / 6)}.${legal % 6}`,
    rate: legal ? ((runs * 6) / legal).toFixed(2) : "0.00",
  };
}

const label = (b: Ball) =>
  b.wicket ? "W" : b.extra === "wide" ? "Wd" : b.extra ? "Nb" : String(b.runs);

export default function App() {
  const { balls, lines, online } = useMatch();
  const game = balls.filter((b) => b.game === balls.at(-1)?.game);
  const innings = [1, 2].filter((n) => game.some((b) => b.innings === n));

  return (
    <main>
      <h1>Krikbuzz Live</h1>
      <p role="status">{online ? "🟢 Live" : "🟠 Reconnecting…"}</p>
      {!balls.length && <p>Waiting for the first ball…</p>}

      {innings.map((n) => {
        const s = score(game.filter((b) => b.innings === n));
        return (
          <section className="card" key={n}>
            <h2>{n === 1 ? "Bengaluru Blasters" : "Mumbai Mavericks"}</h2>
            <p className="score">{s.runs}/{s.wickets}</p>
            <p>{s.overs} overs, run rate {s.rate}</p>
          </section>
        );
      })}

      <h2>Ball by ball</h2>
      <ol className="feed" aria-live="polite" aria-relevant="additions">
        {game.slice(-30).reverse().map((b) => (
          <li key={b.seq}>
            <span className={`dot r${label(b)}`}>{label(b)}</span>
            <div>
              <strong>{b.over}.{b.ball}</strong> {b.bowler} to {b.batter}
              <p>{lines[b.seq] ?? b.commentary}</p>
            </div>
          </li>
        ))}
      </ol>
    </main>
  );
}