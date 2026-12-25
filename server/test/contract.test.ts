import { test } from "node:test";
import assert from "node:assert/strict";
import WebSocket from "ws";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const M = `${BASE}/api/matches/demo`;

const post = (url: string, body: object, token?: string) =>
  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify(body),
  });

async function newFan() {
  const email = `t${Date.now()}${Math.random().toString(36).slice(2)}@test.com`;
  const res = await post(`${BASE}/api/auth/signup`, { email, password: "secret123", name: "Test" });
  assert.equal(res.status, 201);
  return ((await res.json()) as any).token as string;
}

test("health", async () => {
  assert.deepEqual(await (await fetch(`${BASE}/api/health`)).json(), { status: "ok" });
});

test("fan cannot simulate", async () => {
  assert.equal((await post(`${M}/simulate`, {}, await newFan())).status, 403);
});

test("one prediction per over", async () => {
  const token = await newFan();
  const { innings, over } = (await (await fetch(`${M}/next-over`)).json()) as any;
  const body = { innings, over, bucket: "6-10" };
  assert.equal((await post(`${M}/predictions`, body, token)).status, 201);
  assert.equal((await post(`${M}/predictions`, body, token)).status, 409);
});

test("abuse is blocked", async () => {
  assert.equal((await post(`${M}/chat`, { text: "you are an idiot" }, await newFan())).status, 422);
});

test("chat is rate limited", async () => {
  const token = await newFan();
  const all = await Promise.all([1, 2, 3, 4, 5, 6].map((n) => post(`${M}/chat`, { text: `go ${n}` }, token)));
  assert.equal(all.filter((r) => r.status === 429).length, 1);
});

test("ask refuses predictions", async () => {
  const res = await post(`${M}/ask`, { question: "who will win?" }, await newFan());
  assert.match(((await res.json()) as any).answer, /can't answer/);
});

test("reconnect replays balls in order", { timeout: 20000 }, async () => {
  const { balls } = (await (await fetch(`${M}/balls?since=0`)).json()) as any;
  const since = Math.max(0, balls.length ? balls.at(-1).seq - 3 : 0);
  const ws = new WebSocket(`${BASE.replace("http", "ws")}/ws?matchId=demo&since=${since}`);
  const seqs: number[] = [];
  await new Promise<void>((resolve, reject) => {
    ws.on("error", reject);
    ws.on("message", (data) => {
      const msg = JSON.parse(data.toString());
      if (msg.type === "ball") seqs.push(msg.seq);
      if (seqs.length === 3) resolve();
    });
  });
  ws.close();
  assert.deepEqual(seqs, [since + 1, since + 2, since + 3]);
});