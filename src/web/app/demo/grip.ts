// Shared by the live demo and the offline session replay. All times are in ms.
export const WINDOW = 1500;
export const STEP = 500;
export type Motion = {
  t: number;
  acceleration: (number | null)[];
  gravity: (number | null)[];
  rotation: (number | null)[];
};
export type Contact = {
  t: number;
  x: number;
  y: number;
  type: string;
  pointerId: number;
};
export type Model = {
  features: string[];
  scale: number[];
  weights: number[];
  intercept: number;
  window: number;
  step: number;
};
const mean = (xs: number[]) => xs.reduce((sum, x) => sum + x, 0) / xs.length;
const clamp = (v: number) => Math.min(1, Math.max(-1, v));

// Only signed quantities that reverse under left/right reflection.
// Acceleration is a polar vector. Rotation rate is axial (alpha Z, beta X, gamma Y).
export function features(rows: Motion[], touch: Contact[], end: number) {
  const result = inspectWindow(rows, touch, end);
  return typeof result === "string" ? null : result;
}

export const MAX_AGE = 150;

export function inspectWindow(rows: Motion[], touch: Contact[], end: number) {
  const start = end - WINDOW;
  const recent = rows.filter((r) => r.t > start && r.t <= end);
  if (!recent.length) return "未受信 · Safariで開き直して自動を再選択";
  const frames = recent.filter((r) =>
    [...r.acceleration, ...r.rotation, r.gravity[0]].every(Number.isFinite),
  );
  const hz = Math.round((recent.length * 1000) / WINDOW) + "Hz";
  if (frames.length < 15) {
    const missing = [
      !recent.some((r) => r.acceleration.every(Number.isFinite)) && "加速度",
      !recent.some((r) => r.rotation.every(Number.isFinite)) && "角速度",
      !recent.some((r) => Number.isFinite(r.gravity[0])) && "重力",
    ].filter(Boolean);
    if (missing.length) return missing.join("・") + "なし · " + hz;
    return hz + " · 有効データ " + frames.length + "/15件";
  }
  if (end - frames.at(-1)!.t > MAX_AGE) return "受信待ち · " + hz;
  // Allow brief stalls, but reject long gaps and repeated dropouts.
  let stalls = 0,
    previous = start;
  for (const frame of frames) {
    const gap = frame.t - previous;
    if (gap > MAX_AGE) stalls++;
    if (gap < 0 || gap > 300 || stalls > 1) return "受信が不安定 · " + hz;
    previous = frame.t;
  }
  const columns: Record<string, number[]> = {
    x: frames.map((r) => r.acceleration[0]!),
    y: frames.map((r) => r.acceleration[1]!),
    z: frames.map((r) => r.acceleration[2]!),
    alpha: frames.map((r) => r.rotation[0]!),
    beta: frames.map((r) => r.rotation[1]!),
    gamma: frames.map((r) => r.rotation[2]!),
  };
  const values: Record<string, number> = {
    tilt: clamp(mean(frames.map((r) => r.gravity[0]!)) / 4),
  };
  // Dampen correlations in nearly motionless windows; avoid amplification of sensor noise.
  for (const key in columns) {
    const xs = columns[key],
      avg = mean(xs);
    const noise = key.length === 1 ? 0.06 : 1;
    const scale = Math.sqrt(mean(xs.map((x) => (x - avg) ** 2)) + noise ** 2);
    columns[key] = xs.map((x) => (x - avg) / scale);
  }
  for (const a of ["x", "alpha", "gamma"]) {
    for (const b of ["y", "z", "beta"]) {
      const x = columns[a],
        y = columns[b];
      values[a + "_" + b] = mean(x.map((v, i) => v * y[i]));
    }
  }
  const strokes = new Map<number, Contact>();
  const across: number[] = [],
    bend: number[] = [];
  for (const e of touch) {
    if (e.t <= start || e.t > end) continue;
    if (e.type === "pointerdown") strokes.set(e.pointerId, e);
    if (e.type === "pointercancel") strokes.delete(e.pointerId);
    const p = strokes.get(e.pointerId);
    if (!p || e.type !== "pointerup") continue;
    strokes.delete(e.pointerId);
    const dx = e.x - p.x,
      dy = e.y - p.y,
      length = Math.hypot(dx, dy);
    if (length < 35) continue;
    // Horizontal drift in vertical strokes and signed vertical drift in horizontal ones.
    if (Math.abs(dy) > Math.abs(dx)) across.push(dx / length);
    else bend.push((-Math.sign(dx) * dy) / length);
  }
  values.verticalDrift = across.length ? mean(across) : 0;
  values.horizontalDrift = bend.length ? mean(bend) : 0;
  return values;
}
export function score(model: Model, row: Record<string, number> | null) {
  if (!row || model.window !== WINDOW || model.step !== STEP) return null;
  let z = model.intercept;
  model.features.forEach((k, i) => {
    z += model.weights[i] * clamp(row[k] / (3 * model.scale[i])) * 3;
  });
  return Number.isFinite(z) ? 1 / (1 + Math.exp(-z)) : null;
}
export type Side = "left" | "right";
export function vote(
  previous: { side: Side; count: number } | null,
  score: number | null,
) {
  if (
    score === null ||
    !Number.isFinite(score) ||
    Math.max(score, 1 - score) < 0.85
  )
    return null;
  const side: Side = score > 0.5 ? "right" : "left";
  return {
    side,
    count: previous?.side === side ? Math.min(previous.count + 1, 3) : 1,
  };
}
