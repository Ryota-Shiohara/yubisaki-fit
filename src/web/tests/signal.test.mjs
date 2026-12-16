import test from "node:test";
import assert from "node:assert/strict";
import { sample, counts, trim, plot, stats } from "../app/signal.ts";
test("欠損と実測値ゼロを分け、欠損区間を結ばない", () => {
  const rows = [sample(0, 0), sample(20, null), sample(40, 1)];
  assert.deepEqual(sample(0, undefined, NaN, 0).v, [null, null, 0]);
  assert.equal(plot(rows, 40, 0, 1).match(/M/g).length, 2);
  assert.deepEqual(stats(rows), { hz: 50, sd: 0 });
  assert.equal(stats([sample(0), sample(10), sample(30)]).sd, 5);
  assert.equal(stats([]), null);
});
test("タップ前後の境界と5秒バッファ", () => {
  const rows = [0, 1, 200, 201, 501, 502].map((t) => sample(t));
  assert.deepEqual(counts(rows, 201), [2, 2]);
  trim(rows, 5201);
  assert.deepEqual(
    rows.map((r) => r.t),
    [201, 501, 502],
  );
});
