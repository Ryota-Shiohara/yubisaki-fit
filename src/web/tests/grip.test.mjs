import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { vote, tapScore } from "../app/demo/grip.ts";
const model = JSON.parse(
  readFileSync(new URL("../app/demo/tap-model.json", import.meta.url)),
);
test("判定保留と持ち替えで一致数をリセット", () => {
  const two = vote(vote(null, 0.95), 0.91);
  assert.equal(two.count, 2);
  assert.equal(vote(two, 0.85).count, 3);
  assert.equal(vote(two, 0.84), null);
  assert.equal(vote(two, null), null);
  assert.deepEqual(vote(two, 0.03), { side: "left", count: 1 });
});
test("データ不足は保留し、実測ゼロを補完値に置換しない", () => {
  const a = Array.from({ length: 30 }, (_, i) => ({
    t: i * 16,
    v: [0, 0, 0, 3, -4, 8, 0, 0, 0],
  }));
  const o = a.map((x) => ({ t: x.t, v: [30, 22] }));
  const path = [
    { t: 180, x: 180, y: 420 },
    { t: 235, x: 180, y: 420 },
  ];
  assert.equal(tapScore(model, [], o, path, 390, 844), null);
  assert.equal(tapScore(model, a, [], path, 390, 844), null);
  assert.ok(
    Math.abs(tapScore(model, a, o, path, 390, 844) - 0.9976370002915531) <
      1e-10,
  );
});
