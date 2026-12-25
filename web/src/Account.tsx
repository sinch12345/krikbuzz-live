import { useState, type FormEvent } from "react";
import { api, type Session } from "./api";

type Props = { session: Session | null; onChange: (s: Session | null) => void };

export default function Account({ session, onChange }: Props) {
  const [signup, setSignup] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    try {
      onChange(await api(`/auth/${signup ? "signup" : "login"}`, form));
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }

  if (session) {
    return (
      <div className="account">
        <p>Hi, <strong>{session.user.name}</strong> 👋</p>
        <button onClick={() => onChange(null)}>Log out</button>
      </div>
    );
  }

  return (
    <form className="account" onSubmit={submit}>
      {signup && <label>Name<input name="name" required /></label>}
      <label>Email<input name="email" type="email" required /></label>
      <label>Password<input name="password" type="password" minLength={6} required /></label>
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>{busy ? "Please wait…" : signup ? "Sign up" : "Log in"}</button>
      <button type="button" className="link" onClick={() => { setSignup(!signup); setError(""); }}>
        {signup ? "I already have an account" : "Create an account"}
      </button>
    </form>
  );
}