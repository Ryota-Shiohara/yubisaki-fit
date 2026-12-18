import { useState, useRef, useEffect } from "react";
import { apis, permit } from "../permissions";
import model from "./tap-model.json";
import { tapScore, vote, type Frame, type Point, type Side } from "./grip";

type Layout = Side | "fixed";
const label = { left: "左手", right: "右手", fixed: "固定" };
const hint = "画面内を3回タップしてください";

function listen(update: (text: string) => void, apply: (side: Layout) => void) {
  const controller = new AbortController();
  const options = { signal: controller.signal, passive: true, capture: true };
  const motion: Frame[] = [],
    pose: Frame[] = [];
  const fingers = new Set<number>();
  let path: Point[] = [];
  const pending: Point[][] = [];
  let lastActivity = 0,
    changed = -Infinity,
    lastVote = -Infinity;
  let candidate: ReturnType<typeof vote> = null;
  let current: Layout = "fixed";
  let ready = false;
  let started = performance.now();
  let lastMessage = "";
  function status(text: string) {
    if (lastMessage !== text) {
      lastMessage = text;
      update(text);
    }
  }
  const add = (rows: Frame[], v: Frame["v"]) => {
    const t = performance.now();
    rows.push({ t, v });
    while (rows.length && rows[0].t < t - 2000) rows.shift();
  };
  window.addEventListener(
    "devicemotion",
    (e) => {
      const a = e.acceleration,
        g = e.accelerationIncludingGravity,
        r = e.rotationRate;
      add(motion, [
        a?.x,
        a?.y,
        a?.z,
        g?.x,
        g?.y,
        g?.z,
        r?.alpha,
        r?.beta,
        r?.gamma,
      ]);
    },
    options,
  );
  window.addEventListener(
    "deviceorientation",
    (e) => add(pose, [e.beta, e.gamma]),
    options,
  );
  const point = (e: PointerEvent) => ({
    t: performance.now(),
    x: e.clientX,
    y: e.clientY,
  });
  window.addEventListener(
    "pointerdown",
    (e) => {
      fingers.add(e.pointerId);
      lastActivity = performance.now();
      path =
        ready &&
        fingers.size === 1 &&
        e.pointerType === "touch" &&
        e.target instanceof Element &&
        e.target.closest(".device .screen")
          ? [point(e)]
          : [];
    },
    options,
  );
  function move(e: PointerEvent) {
    if (!path.length || !fingers.has(e.pointerId)) return;
    const p = point(e);
    if (
      Math.hypot(p.x - path[0].x, p.y - path[0].y) > 20 ||
      p.t - path[0].t > 700
    )
      path = [];
    else path.push(p);
  }
  window.addEventListener("pointermove", move, options);
  function end(e: PointerEvent) {
    if (!fingers.has(e.pointerId)) return;
    move(e);
    if (path.length >= 2 && e.type === "pointerup") pending.push(path);
    path = [];
    fingers.delete(e.pointerId);
    lastActivity = performance.now();
  }
  window.addEventListener("pointerup", end, options);
  window.addEventListener("pointercancel", end, options);
  window.addEventListener(
    "scroll",
    () => {
      lastActivity = performance.now();
      path = [];
    },
    options,
  );
  function reset() {
    started = performance.now();
    fingers.clear();
    pending.length = motion.length = pose.length = 0;
    path = [];
    candidate = null;
    ready = false;
    status("センサーを確認中…");
  }
  document.addEventListener("visibilitychange", reset, options);
  window.addEventListener("orientationchange", reset, options);
  reset();
  function tick() {
    if (document.hidden) return;
    const now = performance.now();
    const alive = (rows: Frame[], i: number) =>
      rows.some((r) => now - r.t < 500 && Number.isFinite(r.v[i]));
    if (!alive(motion, 3) || !alive(pose, 0) || !alive(pose, 1)) {
      ready = false;
      candidate = null;
      pending.length = 0;
      path = [];
      if (now - started > 1500)
        status("センサー未受信 · iPhoneの縦持ちでお試しください");
      return;
    }
    if (!ready && now - started >= 210) {
      ready = true;
      status(hint);
    }
    if (now - lastVote > 6000 && candidate) {
      candidate = null;
      status(hint);
    }
    while (pending.length && now >= pending[0][0].t + 300) {
      const tap = pending.shift()!;
      const score = tapScore(model, motion, pose, tap, innerWidth, innerHeight);
      lastVote = now;
      candidate = vote(candidate, score);
      if (score === null) {
        status("サンプル不足 · もう一度タップ");
        continue;
      }
      const pct = Math.round(Math.max(score, 1 - score) * 100);
      status(
        candidate
          ? label[candidate.side] + " " + pct + "% · " + candidate.count + "/3"
          : "判定保留 " + pct + "% · もう一度タップ",
      );
    }
    if (
      candidate?.count === 3 &&
      candidate.side !== current &&
      !fingers.size &&
      now - lastActivity >= 300 &&
      now - changed >= 2000
    ) {
      changed = now;
      current = candidate.side;
      apply(current);
      candidate = null;
    }
  }
  const timer = setInterval(tick, 60);
  return () => {
    clearInterval(timer);
    controller.abort();
  };
}

export function useGrip() {
  const [side, apply] = useState<Layout>("fixed");
  const [message, update] = useState("");
  const dispose = useRef(() => {});
  const epoch = useRef(0);
  function stop() {
    epoch.current++;
    dispose.current();
    apply("fixed");
    update("");
  }
  useEffect(
    () => () => {
      epoch.current++;
      dispose.current();
    },
    [],
  );
  async function enable() {
    stop();
    const id = epoch.current;
    update("センサーの許可を確認中…");
    const result = await Promise.all(apis().map(permit));
    if (epoch.current !== id) return;
    const problem = result.find((x) => !["許可", "許可要求なし"].includes(x));
    if (problem) {
      update(
        problem === "拒否"
          ? "センサー拒否 · Safariの設定を確認してください"
          : problem + " · 自動判定を開始できません",
      );
      return;
    }
    dispose.current = listen(update, apply);
  }
  return { enable, stop, side, message, layout: label[side] };
}
