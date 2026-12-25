import { useEffect, useState, type FormEvent } from "react";
import { api, type Session } from "./api";

type Message = { id: number; name: string; text: string };

export default function Chat({ session }: { session: Session | null }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let ws: WebSocket;
    let stopped = false;
    let retry: number;

    const add = (list: Message[]) =>
      setMessages((old) => {
        const all = new Map([...old, ...list].map((m) => [m.id, m]));
        return [...all.values()].sort((a, b) => a.id - b.id).slice(-50);
      });

    const connect = () => {
      const scheme = location.protocol === "https:" ? "wss" : "ws";
      ws = new WebSocket(`${scheme}://${location.host}/ws?matchId=demo`);
      // Reload history after each connect, so nothing is missed
      ws.onopen = () => api("/matches/demo/chat").then((d) => add(d.messages)).catch(() => {});
      ws.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.type === "chat") add([msg]);
      };
      ws.onclose = () => {
        if (!stopped) retry = window.setTimeout(connect, 1000);
      };
    };

    connect();
    return () => { stopped = true; clearTimeout(retry); ws.close(); };
  }, []);

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!session || !text.trim()) return;
    try {
      await api("/matches/demo/chat", { text }, session.token);
      setText("");
      setError("");
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="panel">
      <h2>Fan chat</h2>
      {session ? (
        <form className="row" onSubmit={send}>
          <input aria-label="Message" value={text} maxLength={300} onChange={(e) => setText(e.target.value)} />
          <button>Send</button>
        </form>
      ) : (
        <p>Log in to chat.</p>
      )}
      {error && <p role="alert">{error}</p>}
      {!messages.length && <p>No messages yet. Say hello.</p>}
      <ul className="feed" aria-live="polite">
        {[...messages].reverse().map((m) => (
          <li key={m.id}><strong>{m.name}</strong> {m.text}</li>
        ))}
      </ul>
    </div>
  );
}