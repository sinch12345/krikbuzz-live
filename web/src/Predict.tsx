import { useEffect, useState } from "react";
import { api, type Session } from "./api";

type Over = { game: number; innings: number; over: number };
type Row = { id: number; name: string; points: number };

export default function Predict({ session }: { session: Session | null }) {
  const [next, setNext] = useState<Over | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [failed, setFailed] = useState(false);
  const [note, setNote] = useState({ key: "", text: "" });

  useEffect(() => {
    const load = async () => {
      try {
        setNext(await api("/matches/demo/next-over"));
        setRows((await api("/matches/demo/leaderboard")).leaderboard);
        setFailed(false);
      } catch {
        setNext(null);
        setFailed(true);
      }
    };
    load();
    const timer = setInterval(load, 3000);
    return () => clearInterval(timer);
  }, []);

  const key = next ? `${session?.user.id}-${next.game}-${next.innings}-${next.over}` : "";

  async function predict(bucket: string) {
    if (!next || !session) return;
    try {
      const { innings, over } = next;
      await api("/matches/demo/predictions", { innings, over, bucket }, session.token);
      setNote({ key, text: `Saved: ${bucket} runs` });
    } catch (err) {
      setNote({ key, text: (err as Error).message });
    }
  }

  return (
    <div className="panel">
      {failed && <p role="alert">Can't load predictions. Trying again.</p>}
      <h2>{next ? `Runs in over ${next.over + 1}, innings ${next.innings}?` : "Loading predictions…"}</h2>
      {session ? (
        <div className="choices">
          {["0-5", "6-10", "11+"].map((b) => (
            <button key={b} disabled={!next} onClick={() => predict(b)}>{b}</button>
          ))}
        </div>
      ) : (
        <p>Log in to make a prediction.</p>
      )}
      <p role="status">{note.key === key ? note.text : ""}</p>

      <h2>Leaderboard</h2>
      {!rows.length && !failed && <p>No predictions yet. Be the first.</p>}
      <ol>
        {rows.map((r) => (
          <li key={r.id}>{r.name}: <strong>{r.points} points</strong></li>
        ))}
      </ol>
    </div>
  );
}