import { test } from "node:test";
import assert from "node:assert/strict";
import { scorecard, type Ball } from "../src/scorecard.js";

const ball = (extra: Partial<Ball> = {}): Ball => ({
  seq: 1, game: 1, innings: 1, over: 0, ball: 1, batter: "A", bowler: "B",
  runs: 0, extraRuns: 0, extra: null, wicket: false, ...extra,
});

test("wides and no-balls add runs but not overs", () => {
  const s = scorecard([ball({ runs: 4 }), ball({ extra: "wide", extraRuns: 1 }), ball({ extra: "noball", extraRuns: 1 })]);
  assert.equal(s.runs, 6);
  assert.equal(s.overs, "0.1");
});

test("six legal balls make one over", () => {
  const s = scorecard(Array.from({ length: 6 }, () => ball({ runs: 2 })));
  assert.equal(s.overs, "1.0");
  assert.equal(s.runRate, 12);
});

test("wickets are counted", () => {
  assert.equal(scorecard([ball({ wicket: true })]).wickets, 1);
});