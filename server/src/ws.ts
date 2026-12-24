import type { Server } from "node:http";
import { WebSocketServer, WebSocket } from "ws";
import { MATCH_ID, events, ballsSince } from "./simulator.js";
import type { Ball } from "./scorecard.js";
import { viewers } from "./ai.js";

// buffer holds live balls while a client is still catching up
type Client = { ws: WebSocket; buffer: Ball[] | null; alive: boolean };

function send(ws: WebSocket, message: string) {
  if (ws.readyState !== WebSocket.OPEN) return;
  if (ws.bufferedAmount > 1_000_000) return ws.terminate(); // too slow, let it reconnect
  ws.send(message);
}

const toMessage = (b: Ball) => JSON.stringify({ type: "ball", ...b });

export function attachWebSocket(server: Server) {
  const wss = new WebSocketServer({ server, path: "/ws", maxPayload: 4096 });
  const clients = new Set<Client>();

  // One listener for everyone: build the message once, send to all
  events.on("ball", (ball: Ball) => {
    const message = toMessage(ball);
    for (const c of clients) {
      if (c.buffer) c.buffer.push(ball);
      else send(c.ws, message);
    }
  });

    events.on("leaderboard", (leaderboard) => {
    const message = JSON.stringify({ type: "leaderboard", leaderboard });
    for (const c of clients) send(c.ws, message);
  });

    for (const type of ["commentary", "chat"]) {
    events.on(type, (data) => {
      const message = JSON.stringify({ type, ...data });
      for (const c of clients) send(c.ws, message);
    });
  }

  wss.on("connection", async (ws, req) => {
    const url = new URL(req.url!, "http://localhost");
    if (url.searchParams.get("matchId") !== MATCH_ID) {
      ws.close(1008, "Match not found");
      return;
    }
    const param = url.searchParams.get("since");
    const since = Math.max(0, Math.floor(Number(param) || 0));

    // Join BEFORE reading the database, so no ball slips through the gap
    const client: Client = { ws, buffer: param === null ? null : [], alive: true };
    clients.add(client);
        viewers.count++;
    ws.on("close", () => { clients.delete(client); viewers.count--; });
    ws.on("error", () => ws.terminate());
    ws.on("pong", () => (client.alive = true));

    if (param === null) return; // new fan, live balls only

    try {
      const missed = await ballsSince(since);
      let last = since;
      for (const ball of [...missed, ...client.buffer!]) {
        if (ball.seq <= last) continue; // skip duplicates
        send(ws, toMessage(ball));
        last = ball.seq;
      }
      client.buffer = null; // now fully live
    } catch (err) {
      console.error("Replay failed:", err);
      ws.close(1011, "Try again");
    }
  });

  // Remove dead connections
  setInterval(() => {
    for (const c of clients) {
      if (!c.alive) {
        c.ws.terminate();
        continue;
      }
      c.alive = false;
      c.ws.ping();
    }
  }, 30_000);
}