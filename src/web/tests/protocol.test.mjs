import test from "node:test";
import assert from "node:assert/strict";
import { schedule, hit } from "../app/collect/protocol.ts";
test("各地点5回と各方向10回を均等に出題", () => {
  for (const [task, size, count] of [
    ["tap", 12, 5],
    ["swipe", 4, 10],
  ]) {
    const plan = schedule(task);
    assert.equal(plan.length, size * count);
    for (let i = 0; i < size; i++)
      assert.equal(plan.filter((x) => x === i).length, count);
  }
});
test("スワイプ方向と距離、タップ移動量の判定", () => {
  const p = { x: 0, y: 0 };
  for (const [i, [x, y]] of [
    [0, -60],
    [60, 0],
    [0, 60],
    [-60, 0],
  ].entries()) {
    assert.ok(hit("swipe", i, p, { x, y }, p, 60, 200));
    assert.ok(!hit("swipe", i, p, { x: x / 2, y: y / 2 }, p, 30, 200));
    assert.ok(!hit("swipe", (i + 1) % 4, p, { x, y }, p, 60, 200));
  }
  assert.ok(!hit("tap", 0, p, p, p, 40, 200));
});
