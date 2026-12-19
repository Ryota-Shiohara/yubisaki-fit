import test from "node:test";
import assert from "node:assert/strict";
import { inspectWindow, features, score, vote } from "../app/demo/grip.ts";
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

test("36Hzで短い中断後は再開し、古い値や繰り返す中断は使わない", () => {
  const frames = sample(1)
    .slice(0, 54)
    .map((r, i) => ({ ...r, t: 10 + (i * 1000) / 36 }));
  const pause = frames.filter((r) => r.t < 300 || r.t > 500);
  assert.ok(features(pause, [], 1500));
  assert.equal(
    features(
      frames.filter((r) => r.t < 1300),
      [],
      1500,
    ),
    null,
  );
  assert.equal(
    features(
      pause.filter((r) => r.t < 900 || r.t > 1120),
      [],
      1500,
    ),
    null,
  );
  assert.match(inspectWindow([], [], 1500), /未受信/);
  assert.match(
    inspectWindow(
      frames.map((r) => ({ ...r, rotation: [null, null, null] })),
      [],
      1500,
    ),
    /角速度なし.*36Hz/,
  );
  assert.match(inspectWindow(frames.slice(0, 10), [], 1500), /10\/15件/);
});
