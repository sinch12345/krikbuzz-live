import { useState } from "react";
import Account from "./Account";
import Live from "./Live";
import Predict from "./Predict";
import Chat from "./Chat";
import Ask from "./Ask";
import type { Session } from "./api";

const TABS = ["Live", "Predict", "Chat", "Ask"];

export default function App() {
  const [tab, setTab] = useState("Live");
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
      <Account session={session} onChange={change} />
      <nav className="tabs">
        {TABS.map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>
        ))}
      </nav>
      <div hidden={tab !== "Live"}><Live /></div>
      <div hidden={tab !== "Predict"}><Predict session={session} /></div>
      <div hidden={tab !== "Chat"}><Chat session={session} /></div>
      <div hidden={tab !== "Ask"}><Ask session={session} /></div>
    </>
  );
}