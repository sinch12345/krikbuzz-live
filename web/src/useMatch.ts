import { useEffect, useState } from "react";

export type Ball = {
  seq: number; game: number; innings: number; over: number; ball: number;
  batter: string; bowler: string; runs: number; extraRuns: number;
  extra: string | null; wicket: boolean; commentary?: string | null;
};

function saved(): Ball[] {
  try {
    return JSON.parse(localStorage.getItem("balls") ?? "[]");
  } catch {
    return [];
  }
}

export function useMatch() {
  const [balls, setBalls] = useState<Ball[]>(saved);
  const [online, setOnline] = useState(false);
  const lines: Record<number, string> = {};

  useEffect(() => {
    try { localStorage.setItem("balls", JSON.stringify(balls)); } catch { /* storage full */ }
  }, [balls]);

  useEffect(() => {
    let ws: WebSocket;
    let last = saved().at(-1)?.seq ?? 0;
    let stopped = false;
    let retry: number;

    const connect = () => {
      const scheme = location.protocol === "https:" ? "wss" : "ws";
      ws = new WebSocket(`${scheme}://${location.host}/ws?matchId=demo&since=${last}`);
      ws.onopen = () => setOnline(true);
      ws.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.type === "ball" && msg.seq > last) {
          last = msg.seq;
          setBalls((old) => [...old, msg].slice(-800));
        }
        if (msg.type === "commentary") {
          setBalls((old) => old.map((b) => (b.seq === msg.seq ? { ...b, commentary: msg.text } : b)));
        }
      };
      ws.onclose = () => {
        setOnline(false);
        if (!stopped) retry = window.setTimeout(connect, 1000);
      };
    };

    connect();
    return () => { stopped = true; clearTimeout(retry); ws.close(); };
  }, []);

  return { balls, lines, online };
}