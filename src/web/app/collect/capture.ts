import { sample } from "../signal";
import { apis, permit } from "../permissions";
import { type Hand, type Task, schedule, nextHand, hit } from "./protocol";
export type Setup = {
  participantId: string;
  device: string;
  os: string;
  dominantHand: string;
  hand: Hand;
  task: Task;
  condition: string;
};
type Point = { x: number; y: number };
type Contact = Point & {
  t: number;
  pointerId: number;
  type: string;
  trialId: number;
  contacts: number;
  pointerType: string;
};
type Trial = {
  trialId: number;
  start: number;
  end: number | null;
  hand: Hand | null;
  target: number | null;
  center: Point | null;
  success: boolean | null;
  reason: string | null;
  from?: Hand;
  to?: Hand;
  confirmedAt?: number;
};
type Motion = {
  t: number;
  acceleration: ReturnType<typeof sample>["v"];
  gravity: ReturnType<typeof sample>["v"];
  rotation: ReturnType<typeof sample>["v"];
};
export function prepare() {
  return Promise.all(apis().map(permit));
}
export function capture(setup: Setup, auth: string[], render: () => void) {
  const { task, hand } = setup;
  const order = schedule(task);
  const start = performance.now(),
    now = () => performance.now() - start;
  const ctrl = new AbortController(),
    opts = { signal: ctrl.signal };
  const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
  const data = {
    metadata: {
      ...setup,
      sessionId: id,
      schemaVersion: 1,
      startedAt: new Date().toISOString(),
      timeUnit: "ms",
      viewport: [innerWidth, innerHeight],
      screen: [screen.width, screen.height],
      orientation:
        screen.orientation?.type ??
        (innerWidth > innerHeight ? "landscape" : "portrait"),
      pixelRatio: devicePixelRatio,
      permissions: { motion: auth[0], orientation: auth[1] },
      order,
      duration: 0,
      status: "running",
      validMotion: 0,
      validOrientation: 0,
    },
    motion: [] as Motion[],
    orientation: [] as ReturnType<typeof sample>[],
    touch: [] as Contact[],
    trials: [] as Trial[],
    actions: [] as { t: number; type: string; value: number }[],
  };
  const m = data.metadata;
  const permitted = (status: string) =>
    ["許可", "許可要求なし"].includes(status);
  if (permitted(auth[0]))
    window.addEventListener(
      "devicemotion",
      (e) => {
        const t = now(),
          a = e.acceleration,
          g = e.accelerationIncludingGravity,
          r = e.rotationRate;
        const acceleration = sample(t, a?.x, a?.y, a?.z).v,
          gravity = sample(t, g?.x, g?.y, g?.z).v,
          rotation = sample(t, r?.alpha, r?.beta, r?.gamma).v;
        if ([...acceleration, ...gravity, ...rotation].some((v) => v !== null))
          m.validMotion++;
        data.motion.push({ t, acceleration, gravity, rotation });
      },
      opts,
    );
  if (permitted(auth[1]))
    window.addEventListener(
      "deviceorientation",
      (e) => {
        const row = sample(now(), e.alpha, e.beta, e.gamma);
        if (row.v.some((v) => v !== null)) m.validOrientation++;
        data.orientation.push(row);
      },
      opts,
    );
  let index = 0,
    readyAt = 600,
    trial: Trial | null = null,
    feedback = "準備中",
    maxTravel = 0,
    first: Contact | null = null,
    bad = "";
  const pointers = new Set<number>();
  const limit = task === "free" ? 60000 : task === "still" ? 20000 : 0;
  function begin() {
    trial = {
      trialId: data.trials.length + 1,
      start: now(),
      end: null,
      hand: task === "change" ? null : hand,
      target: task === "tap" || task === "swipe" ? order[index] : null,
      center: null,
      success: null,
      reason: null,
    };
    if (task === "change")
      Object.assign(trial, {
        from: nextHand(hand, index),
        to: nextHand(hand, index + 1),
      });
    data.trials.push(trial);
    bad = "";
    first = null;
    maxTravel = 0;
    feedback = "";
  }
  function finish(reason: string | null) {
    if (!trial) return;
    trial.end = now();
    trial.success = !reason;
    trial.reason = reason;
    if (!reason) index++;
    feedback = reason ? "もう一度" : index === order.length ? "記録中…" : "OK";
    trial = null;
    readyAt = now() + (task === "change" ? 1500 : 450);
    render();
  }
  function dispose() {
    ctrl.abort();
    clearInterval(timer);
  }
  function stop(status = "interrupted") {
    if (m.status !== "running") return;
    if (trial) finish(status);
    m.status = status;
    m.duration = now();
    dispose();
    render();
  }
  function tick() {
    if (!trial && now() >= readyAt && pointers.size === 0) {
      if (index === order.length) {
        stop("completed");
        return;
      }
      begin();
    }
    if (trial && limit && now() - trial.start >= limit) {
      pointers.clear();
      finish(bad || null);
    }
    render();
  }
  const timer = window.setInterval(tick, 100);
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) stop();
    },
    opts,
  );
  window.addEventListener("pagehide", () => stop(), opts);
  window.addEventListener("orientationchange", () => stop("rotated"), opts);
  function touch(e: React.PointerEvent<HTMLDivElement>) {
    if (!trial || m.status !== "running") return;
    const { pointerId, pointerType, type } = e;
    if (type === "pointerdown") {
      pointers.add(pointerId);
      if (task === "tap" || task === "swipe")
        e.currentTarget.setPointerCapture(pointerId);
    } else if (!pointers.has(pointerId)) return;
    const event = {
      t: now(),
      x: e.clientX,
      y: e.clientY,
      pointerId,
      pointerType,
      type,
      contacts: pointers.size,
      trialId: trial.trialId,
    };
    data.touch.push(event);
    const ending = type === "pointercancel" || type === "pointerup";
    if (ending) pointers.delete(pointerId);
    if (task === "still") {
      bad = "contact";
      return;
    }
    if (task === "free" || task === "change") return;
    if (!first) {
      first = event;
      const rect = e.currentTarget
        .querySelector("[data-goal]")!
        .getBoundingClientRect();
      trial.center = {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
    }
    if (event.contacts > 1) bad = "multitouch";
    if (type === "pointercancel") bad = "cancel";
    maxTravel = Math.max(
      maxTravel,
      Math.hypot(event.x - first.x, event.y - first.y),
    );
    if (ending && !pointers.size)
      finish(
        bad ||
          (hit(
            task,
            order[index],
            first,
            event,
            trial.center!,
            maxTravel,
            event.t - first.t,
          )
            ? null
            : "miss"),
      );
  }
  return {
    data,
    dispose,
    stop,
    touch,
    action(type: string, value: number) {
      if (trial) data.actions.push({ t: now(), type, value });
    },
    confirm() {
      if (trial && task === "change") {
        trial.confirmedAt = now();
        finish(null);
      }
    },
    view() {
      return {
        index,
        trial,
        feedback,
        seconds:
          trial && limit
            ? Math.max(0, Math.ceil((limit - now() + trial.start) / 1000))
            : 0,
        elapsed: Math.floor((m.duration || now()) / 1000),
      };
    },
  };
}
