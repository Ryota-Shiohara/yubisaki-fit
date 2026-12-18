// Same axis order, population SD and signed trapezoids as src/ml/analyze.py.
export type Frame = { t: number; v: (number | null | undefined)[] };
export type Point = { t: number; x: number; y: number };
type Model = {
  features: string[];
  median: number[];
  mean: number[];
  scale: number[];
  weights: number[];
  intercept: number;
};
const motionAxes = [
  "acc_x",
  "acc_y",
  "acc_z",
  "gravity_x",
  "gravity_y",
  "gravity_z",
  "gyro_alpha",
  "gyro_beta",
  "gyro_gamma",
];
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;

export function tapScore(
  model: Model,
  motion: Frame[],
  pose: Frame[],
  path: Point[],
  width: number,
  height: number,
) {
  const first = path[0],
    last = path[path.length - 1];
  const values: Record<string, number> = {
    start_x: first.x / width,
    start_y: first.y / height,
    duration_ms: last.t - first.t,
    dx_px: last.x - first.x,
    dy_px: last.y - first.y,
    path_px: path
      .slice(1)
      .reduce(
        (sum, p, i) => sum + Math.hypot(p.x - path[i].x, p.y - path[i].y),
        0,
      ),
  };
  function describe(frames: Frame[], axes: string[]) {
    const rows = frames.filter(
      (r) => r.t >= first.t - 200 && r.t <= first.t + 300,
    );
    for (const [j, name] of axes.entries()) {
      const valid = rows.filter((r) => Number.isFinite(r.v[j]));
      const y = valid.map((r) => r.v[j]!);
      const pre = valid.filter((r) => r.t < first.t).length;
      if (
        ["gravity_x", "angle_gamma", "angle_beta"].includes(name) &&
        (pre < 2 || y.length - pre < 2)
      )
        return false;
      const avg = mean(y);
      values[name + "_mean"] = avg;
      values[name + "_sd"] = Math.sqrt(mean(y.map((a) => (a - avg) ** 2)));
      values[name + "_min"] = y.length ? Math.min(...y) : NaN;
      values[name + "_max"] = y.length ? Math.max(...y) : NaN;
      values[name + "_delta"] =
        pre >= 2 && y.length - pre >= 2
          ? mean(y.slice(pre)) - mean(y.slice(0, pre))
          : NaN;
      if (name.startsWith("gyro_")) {
        let area = valid.length === rows.length && y.length >= 2 ? 0 : NaN;
        for (let i = 1; i < valid.length; i++) {
          const gap = valid[i].t - valid[i - 1].t;
          area += gap <= 100 ? ((y[i] + y[i - 1]) * gap) / 2000 : NaN;
        }
        values[name + "_deg"] = area;
      }
    }
    return true;
  }
  if (
    !describe(motion, motionAxes) ||
    !describe(pose, ["angle_beta", "angle_gamma"])
  )
    return null;
  let z = model.intercept;
  model.features.forEach((name, i) => {
    const x = Number.isFinite(values[name]) ? values[name] : model.median[i];
    z += (model.weights[i] * (x - model.mean[i])) / model.scale[i];
  });
  return 1 / (1 + Math.exp(-z));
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
