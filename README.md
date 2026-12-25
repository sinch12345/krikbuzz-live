# Krikbuzz Live 🏏
A real-time cricket match centre with predictions, fan chat and AI.

**Live:** https://krikbuzz-live-br1s.onrender.com
(free hosting: the first load after idle time can take about a minute)

## Features
Live scoreboard and ball feed, over predictions, leaderboard, moderated chat,
AI commentary and "Ask the match".
Installable app with an offline scorecard.

## Stack
TypeScript, Express, ws, PostgreSQL (Neon), React + Vite, Groq, Render.

## How it works
Simulator -> database -> event -> WebSocket hub -> fans.
Commentary is generated after the ball is sent, so it never delays the feed.

## Run locally
Create `server/.env` using `server/.env.example`.

    cd server && npm install && npm run dev
    cd web && npm install && npm run dev

## Tests
With the server running: `cd server && npm test` (10 passing).

Load test against the live site (`node load-test.mjs`, Wi-Fi):
50 clients, 70 balls, 0 missed. Spread between first and last client:
typical 6 ms, p95 18 ms, worst 513 ms. An earlier short run had a worst
of 2081 ms. This measures spread, not full server-to-client delay.

## Design decisions
- **Reconnect:** the client sends its last `seq`. The server holds new balls
  aside, replays missed ones from the database, then sends the held ones.
- **No invented stats:** in "Ask the match", the AI only picks the question
  type. Code calculates every number.
- **Predictions:** overs are numbered from 0 in the API. Saving and bowling
  share one queue, so a late prediction cannot slip in.
  Exact range: 10 points. Neighbouring range: 3.

## Limitations
- One server instance (no Redis yet).
- AI commentary is capped per day, with template lines as fallback.
- If the AI is unavailable, chat moderation uses only a word list.
- Old demo matches are deleted to save storage.
- To stay within free AI limits, only some balls get AI commentary.

## At 100,000 fans
1. Polling breaks first: every open app asks for predictions every 3 seconds,
   about 66,000 requests per second. Fix: push updates over WebSocket.
2. Each app opens two WebSockets. Fix: share one.
3. One Node server cannot hold all connections. Fix: more hub instances with
   Redis pub/sub, and one separate simulator.