import { useState } from "react";
import Account from "./Account";
import Live from "./Live";
import Predict from "./Predict";
import Chat from "./Chat";
import Ask from "./Ask";
import type { Session } from "./api";
import Summary from "./Summary";

const TABS = [
  ["match", "🏏 Match"],
  ["predict", "🎯 Predict"],
  ["chat", "💬 Chat"],
  ["ask", "🤖 Ask"],
];

export default function App() {
  const [tab, setTab] = useState("match");
  const [session, setSession] = useState<Session | null>(() =>
    JSON.parse(localStorage.getItem("session") ?? "null")
  );

  function change(next: Session | null) {
    setSession(next);
    if (next) localStorage.setItem("session", JSON.stringify(next));
    else localStorage.removeItem("session");
  }

  return (
    <>
      <header>
        <h1>Krikbuzz Live</h1>
        <p>Watch the match, guess the next over, climb the leaderboard.</p>
      </header>
      {session && <Account session={session} onChange={change} />}

      <div hidden={tab !== "match"}>
        <Live />
        <Summary />
        <button className="cta" onClick={() => setTab("predict")}>🎯 Guess the next over and earn points</button>
      </div>

      {!session && tab !== "match" && (
        <>
          <p className="hint">Log in or create a free account to join in.</p>
          <Account session={session} onChange={change} />
        </>
      )}

      <div hidden={tab !== "predict"}>
        <p className="hint">How many runs will the next over bring? Right range: 10 points. One range away: 3 points.</p>
        <Predict session={session} />
      </div>
      <div hidden={tab !== "chat"}><Chat session={session} /></div>
      <div hidden={tab !== "ask"}><Ask session={session} /></div>

      <nav className="tabs">
        {TABS.map(([id, name]) => (
          <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{name}</button>
        ))}
      </nav>
    </>
  );
}