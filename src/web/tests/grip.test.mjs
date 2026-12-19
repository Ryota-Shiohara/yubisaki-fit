import test from "node:test";
import assert from "node:assert/strict";
import { features, score, vote } from "../app/demo/grip.ts";
import { readFileSync } from "node:fs";
const model = JSON.parse(
  readFileSync(new URL("../app/demo/grip-model.json", import.meta.url)),
);
function sample(k) {
  return Array.from({ length: 90 }, (_, i) => ({
    t: 10 + i * 16.67,
    gravity: [k * 4, 0, 8],
    acceleration: [k * Math.cos(i), Math.cos(i), 0],
    rotation: [0, 0, 0],
  }));
}
test("タッチなしで同じモデルが左右を判別し、反転時のスコアは相補的", () => {
  const left = score(model, features(sample(-1), [], 1500));
  const right = score(model, features(sample(1), [], 1500));
  assert.ok(left < 0.15 && right > 0.85);
  assert.ok(Math.abs(left + right - 1) < 1e-9);
});
test("未受信・長い欠損・古いデータは保留", () => {
  assert.equal(features([], [], 1500), null);
  assert.equal(features(sample(1), [], 2500), null);
  assert.equal(
    features(
      sample(1).filter((x) => x.t < 300 || x.t > 650),
      [],
      1500,
    ),
    null,
  );
  assert.equal(score(model, null), null);
});
test("軌跡は完了分だけを使い、キャンセルとタップを除外", () => {
  const a = { t: 600, x: 10, y: 120, type: "pointerdown", pointerId: 1 };
  const b = { ...a, t: 800, x: 70, y: 40, type: "pointerup" };
  const drift = (p) => features(sample(1), [a, p], 1500).verticalDrift;
  assert.equal(drift(b), 0.6);
  assert.equal(drift({ ...b, type: "pointercancel" }), 0);
  assert.equal(drift({ ...b, x: 10, y: 125 }), 0);
});
test("保留と反転で連続数をリセット", () => {
  const two = vote(vote(null, 0.95), 0.91);
  assert.equal(vote(two, 0.85).count, 3);
  assert.equal(vote(two, 0.84), null);
  assert.equal(vote(two, null), null);
  assert.deepEqual(vote(two, 0.03), { side: "left", count: 1 });
});
