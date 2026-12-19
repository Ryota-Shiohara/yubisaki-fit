import { readFileSync } from "node:fs";
import { features, score, WINDOW, STEP } from "./app/demo/grip.ts";
const files = JSON.parse(readFileSync(0, "utf8"));
const model = process.argv[2]
  ? JSON.parse(readFileSync(process.argv[2], "utf8"))
  : null;
const rows = [];
for (const file of files) {
  const {
    metadata: m,
    motion,
    touch,
    trials,
  } = JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
  if (m.schemaVersion !== 1 || m.timeUnit !== "ms")
    throw Error("Expected session v1 in ms");
  if (
    m.status !== "completed" ||
    !["tap", "swipe", "still", "free"].includes(m.task) ||
    !["LEFT", "RIGHT"].includes(m.hand)
  )
    continue;
  const valid = trials.filter((t) => t.hand === m.hand && t.success === true);
  if (!valid.length) continue;
  const start = valid[0].start,
    last = valid.at(-1).end;
  for (let t = start + WINDOW; t <= last; t += STEP) {
    const row = features(motion, touch, t);
    if (!row) continue;
    rows.push({
      session: m.sessionId,
      task: m.task,
      hand: m.hand,
      person: m.participantId,
      end: t,
      row,
      probability: model ? score(model, row) : null,
    });
  }
}
console.log(JSON.stringify({ window: WINDOW, step: STEP, rows }));
