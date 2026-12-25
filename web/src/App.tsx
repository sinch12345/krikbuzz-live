import { useState } from "react";
import Account from "./Account";
import Live from "./Live";
import type { Session } from "./api";
import Predict from "./Predict";

export default function App() {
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
      <Predict session={session} />
      <Live />
    </>
  );
}