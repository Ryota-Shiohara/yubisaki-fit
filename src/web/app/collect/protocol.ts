export const tasks = {
  tap: "タップ",
  swipe: "スワイプ",
  free: "自由操作",
  still: "静止",
  change: "持ち替え",
};
export type Task = keyof typeof tasks;
export type Hand = "LEFT" | "RIGHT";
export const directions = ["上", "右", "下", "左"];
export function schedule(task: Task) {
  const [size, repeats] =
    task === "tap"
      ? [12, 5]
      : task === "swipe"
        ? [4, 10]
        : task === "change"
          ? [1, 4]
          : [1, 1];
  return Array.from({ length: repeats }, () => {
    const a = Array.from({ length: size }, (_, i) => i);
    for (let i = size - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }).flat();
}
type Point = { x: number; y: number };
export function hit(
  task: Task,
  target: number,
  from: Point,
  to: Point,
  center: Point,
  maxTravel: number,
  duration: number,
) {
  const dx = to.x - from.x,
    dy = to.y - from.y;
  if (task === "swipe") {
    const along = [-dy, dx, dy, -dx][target];
    return along >= 60 && along > Math.abs(target % 2 ? dy : dx);
  }
  return (
    maxTravel <= 20 &&
    duration <= 700 &&
    [from, to].every((p) => Math.hypot(p.x - center.x, p.y - center.y) <= 28)
  );
}
export function nextHand(first: Hand, index: number): Hand {
  return index % 2 === 0 ? first : first === "LEFT" ? "RIGHT" : "LEFT";
}
