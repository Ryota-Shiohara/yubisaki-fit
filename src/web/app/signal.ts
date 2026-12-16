export type Sample = { t: number; v: (number | null)[] };
export type Mark = {
  t: number;
  x: number;
  y: number;
  type: string;
  id: number;
};
export const span = 5000;
export function sample(
  t: number,
  ...values: (number | null | undefined)[]
): Sample {
  return {
    t,
    v: values.map((x) =>
      typeof x === "number" && Number.isFinite(x) ? x : null,
    ),
  };
}
export function trim<T extends { t: number }>(rows: T[], now: number) {
  while (rows.length && rows[0].t < now - span) rows.shift();
}
export function stats(rows: Sample[]) {
  if (rows.length < 2) return null;
  const dt = (rows.at(-1)!.t - rows[0].t) / (rows.length - 1);
  if (dt <= 0) return null;
  let sum = 0;
  for (let i = 1; i < rows.length; i++)
    sum += (rows[i].t - rows[i - 1].t - dt) ** 2;
  return { hz: 1000 / dt, sd: Math.sqrt(sum / (rows.length - 1)) };
}
export function counts(rows: Sample[], tap: number) {
  return [
    rows.filter((r) => r.t >= tap - 200 && r.t < tap).length,
    rows.filter((r) => r.t >= tap && r.t <= tap + 300).length,
  ];
}
export function plot(rows: Sample[], now: number, axis: number, scale: number) {
  let previous: number | undefined;
  let d = "";
  for (const { t, v } of rows) {
    const value = v[axis];
    if (value == null) {
      previous = undefined;
      continue;
    }
    const cmd = previous === undefined || t - previous > 200 ? "M" : "L";
    d +=
      cmd +
      ((1 + (t - now) / span) * 600).toFixed(2) +
      " " +
      (45 - (42 * value) / scale).toFixed(2);
    previous = t;
  }
  return d;
}
