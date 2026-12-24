import WebSocket from "ws";

let last = 0, count = 0;

function connect(label, stopAfter) {
  const ws = new WebSocket(`ws://localhost:3000/ws?matchId=demo&since=${last}`);
  console.log(`\n${label} (since=${last})`);
  ws.on("message", (data) => {
    const { type, seq } = JSON.parse(data);
    if (type !== "ball") return;
    if (last && seq !== last + 1) console.log("GAP!", last, "->", seq);
    last = seq;
    console.log("ball", seq);
    if (++count === stopAfter) ws.close();
  });
  return ws;
}

connect("Connected").on("close", () => {});
setTimeout(() => {
  process.exit(0);
}, 25000);
setTimeout(() => {
  count = 0;
  const first = last;
  console.log(`\nNetwork back after missing balls since ${first}`);
  connect("Reconnected");
}, 12000);
setTimeout(() => {
  console.log("\nNetwork lost");
  for (const handle of process._getActiveHandles()) {
    if (handle.constructor.name.includes("Socket") && handle !== process.stdout && handle !== process.stderr) handle.destroy?.();
  }
}, 5000);