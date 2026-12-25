import { useState, type FormEvent } from "react";
import { api, type Session } from "./api";

export default function Ask({ session }: { session: Session | null }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);

  async function ask(e: FormEvent) {
    e.preventDefault();
    if (!session || !question.trim()) return;
    setBusy(true);
    try {
      setAnswer((await api("/matches/demo/ask", { question }, session.token)).answer);
    } catch (err) {
      setAnswer((err as Error).message);
    }
    setBusy(false);
  }

  return (
    <div className="panel">
      <h2>Ask the match</h2>
      {session ? (
        <form className="row" onSubmit={ask}>
          <input aria-label="Question" placeholder="Who is the top scorer?" value={question} maxLength={200} onChange={(e) => setQuestion(e.target.value)} />
          <button disabled={busy}>Ask</button>
        </form>
      ) : (
        <p>Log in to ask a question.</p>
      )}
      <p role="status">{busy ? "Checking the scorecard…" : answer}</p>
    </div>
  );
}