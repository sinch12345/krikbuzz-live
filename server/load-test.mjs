import WebSocket from "ws";

const url = "wss://krikbuzz-live-br1s.onrender.com/ws?matchId=demo";
const CLIENTS = 50;
const arrivals = new Map();
let opened = 0, firstSeq = 0, counting = false;

for (let i = 0; i < CLIENTS; i++) {
  const ws = new WebSocket(url);
  ws.on("open", () => {
    if (++opened === CLIENTS) setTimeout(() => (counting = true), 1000);
  });
  ws.on("message", (data) => {
    const msg = JSON.parse(data);
    if (msg.type !== "ball" || !counting) return;
    firstSeq ||= msg.seq;
    if (!arrivals.has(msg.seq)) arrivals.set(msg.seq, []);
    arrivals.get(msg.seq).push(performance.now());
  });
  ws.on("error", (e) => console.log("Client error:", e.message));
}
setTimeout(() => {
  const list = [...arrivals.values()].slice(0, -1);
  const missed = list.reduce((s, t) => s + CLIENTS - t.length, 0);
  const spreads = list.map((t) => Math.max(...t) - Math.min(...t)).sort((a, b) => a - b);
  const at = (p) => Math.round(spreads[Math.floor((spreads.length - 1) * p)] ?? 0);
  console.log({
    connected: opened, balls: list.length, missed,
    typicalMs: at(0.5), p95Ms: at(0.95), worstMs: at(1),
    ballsOver1s: spreads.filter((s) => s > 1000).length,
  });
  process.exit(0);
}, 180000);