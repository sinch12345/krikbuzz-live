import { useEffect, useState } from "react";

export type Ball = {
  seq: number; game: number; innings: number; over: number; ball: number;
  batter: string; bowler: string; runs: number; extraRuns: number;
  extra: string | null; wicket: boolean; commentary?: string | null;
};

export function useMatch() {
  const [balls, setBalls] = useState<Ball[]>([]);
  const [lines, setLines] = useState<Record<number, string>>({});
  const [online, setOnline] = useState(false);

  useEffect(() => {
    let ws: WebSocket;
    let last = 0;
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
        if (msg.type === "commentary") setLines((old) => ({ ...old, [msg.seq]: msg.text }));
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