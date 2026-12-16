import { useEffect, useRef, useState } from "react";
import { type Sample, type Mark, sample, trim, counts } from "./signal";
import { apis, permit, availability } from "./permissions";
function blank() {
  return {
    rows: [[], [], [], []] as Sample[][],
    marks: [] as Mark[],
    last: null as Mark | null,
    total: 0,
    cancel: 0,
    windowCounts: null as number[][] | null,
    start: 0,
    now: 0,
  };
}
export function useMonitor() {
  const data = useRef(blank());
  const [frame, setFrame] = useState(blank);
  const [phase, setPhase] = useState("待機中");
  const [access, setAccess] = useState(["確認中", "確認中"]);
  const active = useRef(false);
  const dispose = useRef(() => {});
  const generation = useRef(0);
  useEffect(() => {
    setAccess(apis().map(availability));
    return () => {
      generation.current++;
      dispose.current();
    };
  }, []);
  async function start() {
    const id = ++generation.current;
    setPhase("権限確認中");
    const auth = await Promise.all(apis().map(permit));
    if (id !== generation.current) return;
    setAccess(auth);
    const d = (data.current = blank());
    d.start = performance.now();
    const ctrl = new AbortController();
    const options = { signal: ctrl.signal };
    if (["許可", "許可要求なし"].includes(auth[0]))
      window.addEventListener(
        "devicemotion",
        (e) => {
          const t = performance.now();
          const a = e.acceleration,
            g = e.accelerationIncludingGravity,
            r = e.rotationRate;
          d.rows[0].push(sample(t, a?.x, a?.y, a?.z));
          d.rows[1].push(sample(t, g?.x, g?.y, g?.z));
          d.rows[2].push(sample(t, r?.alpha, r?.beta, r?.gamma));
        },
        options,
      );
    if (["許可", "許可要求なし"].includes(auth[1]))
      window.addEventListener(
        "deviceorientation",
        (e) => {
          d.rows[3].push(sample(performance.now(), e.alpha, e.beta, e.gamma));
        },
        options,
      );
    function tick() {
      d.now = performance.now();
      for (const row of d.rows) trim(row, d.now);
      trim(d.marks, d.now);
      if (
        d.last &&
        !d.windowCounts &&
        d.now >= d.last.t + 300 &&
        d.last.t - d.start >= 200 &&
        d.now - d.last.t < 4800
      ) {
        const t = d.last.t;
        d.windowCounts = d.rows.map((row) => counts(row, t));
      }
      setFrame({
        ...d,
        rows: d.rows.map((row) => row.slice()),
        marks: d.marks.slice(),
      });
    }
    active.current = true;
    setPhase("計測中");
    tick();
    const timer = window.setInterval(tick, 80);
    dispose.current = () => {
      active.current = false;
      ctrl.abort();
      clearInterval(timer);
    };
    function stop() {
      dispose.current();
      tick();
      setPhase("停止中");
    }
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden) stop();
      },
      options,
    );
    window.addEventListener("pagehide", stop, options);
    stopRef.current = stop;
  }
  const stopRef = useRef(() => {});
  function touch(e: React.PointerEvent<HTMLDivElement>) {
    if (!active.current) return;
    const d = data.current;
    const mark = {
      type: e.type.slice(7),
      id: e.pointerId,
      t: performance.now(),
      x: Math.round(e.clientX),
      y: Math.round(e.clientY),
    };
    if (mark.type === "down") {
      e.currentTarget.setPointerCapture(e.pointerId);
      d.total++;
      d.last = mark;
      d.windowCounts = null;
    }
    if (mark.type === "cancel") d.cancel++;
    d.marks.push(mark);
  }
  return { frame, phase, access, start, stop: () => stopRef.current(), touch };
}
