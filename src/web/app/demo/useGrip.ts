import { useState, useRef, useEffect } from "react";
import { apis, permit } from "../permissions";
import model from "./grip-model.json";
import {
  inspectWindow,
  MAX_AGE,
  score,
  STEP,
  WINDOW,
  vote,
  type Contact,
  type Motion,
  type Side,
} from "./grip";

type Layout = Side | "fixed";
const label = { left: "左手", right: "右手", fixed: "固定" };

function listen(update: (text: string) => void, apply: (side: Layout) => void) {
  const controller = new AbortController();
  const options = { signal: controller.signal, passive: true, capture: true };
  const motion: Motion[] = [],
    touch: Contact[] = [];
  const fingers = new Set<number>();
  let active: number | null = null;
  let lastActivity = 0,
    changed = -Infinity,
    lastScore = -Infinity;
  let current: Layout = "fixed";
  let candidate: ReturnType<typeof vote> = null;
  let started = performance.now();
  function prune(now: number) {
    while (motion.length && motion[0].t <= now - WINDOW) motion.shift();
    while (touch.length && touch[0].t <= now - WINDOW) touch.shift();
  }
  window.addEventListener(
    "devicemotion",
    (e) => {
      if (document.hidden) return;
      const t = performance.now(),
        a = e.acceleration,
        g = e.accelerationIncludingGravity,
        r = e.rotationRate;
      motion.push({
        t,
        acceleration: [a?.x ?? null, a?.y ?? null, a?.z ?? null],
        gravity: [g?.x ?? null, g?.y ?? null, g?.z ?? null],
        rotation: [r?.alpha ?? null, r?.beta ?? null, r?.gamma ?? null],
      });
      prune(t);
    },
    options,
  );
  function record(e: PointerEvent, type: string, id = e.pointerId) {
    touch.push({
      t: performance.now(),
      x: e.clientX,
      y: e.clientY,
      type,
      pointerId: id,
    });
  }
  window.addEventListener(
    "pointerdown",
    (e) => {
      fingers.add(e.pointerId);
      lastActivity = performance.now();
      if (active !== null) {
        record(e, "pointercancel", active);
        active = null;
      }
      if (
        fingers.size === 1 &&
        e.pointerType === "touch" &&
        e.target instanceof Element &&
        e.target.closest(".device .screen")
      ) {
        active = e.pointerId;
        record(e, e.type);
      }
    },
    options,
  );
  function end(e: PointerEvent) {
    fingers.delete(e.pointerId);
    if (active === e.pointerId) {
      record(e, e.type);
      active = null;
    }
    lastActivity = performance.now();
  }
  window.addEventListener("pointerup", end, options);
  window.addEventListener("pointercancel", end, options);
  window.addEventListener(
    "scroll",
    () => {
      lastActivity = performance.now();
    },
    options,
  );
  function reset() {
    started = performance.now();
    fingers.clear();
    active = null;
    touch.length = motion.length = 0;
    candidate = null;
    lastScore = -Infinity;
    update("センサーを確認中…");
  }
  document.addEventListener("visibilitychange", reset, options);
  window.addEventListener("orientationchange", reset, options);
  reset();
  function tick() {
    if (document.hidden) return;
    const now = performance.now();
    prune(now);
    if (now - started < WINDOW) return;
    if (now - lastScore >= STEP) {
      if (now - lastScore > STEP * 2) candidate = null;
      lastScore = now;
      const result = inspectWindow(motion, touch, now);
      const p = typeof result === "string" ? null : score(model, result);
      candidate = vote(candidate, p);
      if (p === null)
        update(
          typeof result === "string"
            ? result
            : "モデル読込エラー · 再読み込みしてください",
        );
      else {
        const pct = Math.round(Math.max(p, 1 - p) * 100);
        update(
          candidate
            ? label[candidate.side] +
                " " +
                pct +
                "% · " +
                candidate.count +
                "/3"
            : "判定保留 " + pct + "%",
        );
      }
    }
    if (
      candidate?.count === 3 &&
      candidate.side !== current &&
      !fingers.size &&
      now - lastActivity >= 300 &&
      now - changed >= 2000 &&
      motion.length &&
      now - motion.at(-1)!.t <= MAX_AGE
    ) {
      current = candidate.side;
      apply(current);
      changed = now;
    }
  }
  const timer = window.setInterval(tick, 50);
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
    const result = await Promise.all(apis().slice(0, 1).map(permit));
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
