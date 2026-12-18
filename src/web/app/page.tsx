"use client";
import { useState } from "react";
import {
  Fingerprint,
  Play,
  Square,
  Activity,
  Hand,
  Radio,
  Move3d,
  Orbit,
  Compass,
  ArrowDownToLine,
  Timer,
} from "lucide-react";
import { useMonitor } from "./monitor";
import { span, stats, plot } from "./signal";
const channels = [
  ["加速度", "m/s²", Activity],
  ["重力込み加速度", "m/s²", Move3d],
  ["角速度", "°/s", Orbit],
  ["端末の姿勢", "°", Compass],
] as const;
const labels: Record<string, string> = {
  down: "開始",
  move: "移動",
  up: "終了",
  cancel: "中断",
};
export default function Home() {
  const { frame: f, phase, access, start, stop, touch } = useMonitor();
  const [scroll, setScroll] = useState(false);
  const live = phase === "計測中";
  const last = f.marks.at(-1);
  const markers = f.marks.filter((m) => m.type !== "move");
  const elapsed = Math.floor((f.now - f.start) / 1000);
  const time = [Math.floor(elapsed / 60), elapsed % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  return (
    <>
      <header>
        <nav>
          <div className="logo">
            <Fingerprint size={24} />
          </div>
          ゆびさきふぃっと{" "}
          {!live && (
            <a className="collectLink" href="/collect">
              データ収集
            </a>
          )}
          <span className="status" data-live={live} role="status">
            {phase}
          </span>
        </nav>
      </header>
      <main>
        {!live && (
          <a href="/demo" className="demoLink">
            片手操作デモ　6つのアプリで試す →
          </a>
        )}
        <section className="title">
          <h1>センサーモニター</h1>
          <div className="controls">
            <Timer size={18} />
            <time>{time}</time>
            <button
              className="primary"
              disabled={phase === "権限確認中"}
              onClick={live ? stop : start}
            >
              {live ? (
                <Square size={15} fill="currentColor" />
              ) : (
                <Play size={16} fill="currentColor" />
              )}
              {live ? "計測停止" : phase === "停止中" ? "再計測" : "計測開始"}
            </button>
          </div>
        </section>
        <div className="layout">
          <aside>
            <section className="card pad">
              <h2>
                <Hand />
                タッチテスト
              </h2>
              <div className="modes">
                {["タップ・スワイプ", "通常スクロール"].map((text, i) => (
                  <button
                    key={text}
                    aria-pressed={scroll === !!i}
                    onClick={() => setScroll(!!i)}
                  >
                    {text}
                  </button>
                ))}
              </div>
              <div
                className="target"
                data-scroll={scroll}
                onPointerDown={touch}
                onPointerUp={touch}
                onPointerCancel={touch}
                onPointerMove={touch}
              >
                <div className="ring">
                  {scroll ? (
                    <ArrowDownToLine size={32} />
                  ) : (
                    <Fingerprint size={40} />
                  )}
                </div>
                <strong>
                  {!live
                    ? "計測開始で有効になります"
                    : scroll
                      ? "上下にスクロール"
                      : "ここをタップ"}
                </strong>
              </div>
              <div className="pair">
                <span>接触 {f.total} 回</span>
                <span>中断 {f.cancel} 回</span>
              </div>
              <div className="pair">
                <b>{last ? labels[last.type] : "座標"}</b>
                <code>
                  X {last?.x ?? "—"}　Y {last?.y ?? "—"} px
                </code>
              </div>
              <p>直近の接触開始から前 200 / 後 300 ms の受信数</p>
              <div className="pair">
                <span>モーション</span>
                <code>{f.windowCounts?.[0].join(" / ") ?? "—"}</code>
                <span>姿勢</span>
                <code>{f.windowCounts?.[3].join(" / ") ?? "—"}</code>
              </div>
            </section>
            <section className="card pad">
              <h2>
                <Radio />
                センサー接続
              </h2>
              {access.map((state, i) => (
                <div key={i} className="pair">
                  <span>{i ? "姿勢" : "モーション"}</span>
                  <b>{state}</b>
                </div>
              ))}
              <p>
                計測値は端末内だけで処理します。再計測すると前回の波形は消えます。
              </p>
            </section>
          </aside>
          <section className="card charts">
            <div className="legend">
              <h2>
                <Activity />
                波形
              </h2>
              <span>直近 5 秒</span>
              {["down", "up", "cancel"].map((k) => (
                <span key={k} className={k}>
                  {labels[k]}
                </span>
              ))}
            </div>
            {channels.map(([name, unit, Icon], i) => {
              const rows = f.rows[i],
                current = rows.at(-1),
                s = stats(rows);
              let scale = i === 3 ? 360 : 0.1;
              for (const row of rows)
                for (const v of row.v)
                  if (v !== null) scale = Math.max(scale, Math.abs(v));
              scale = Math.ceil(scale * 10) / 10;
              const stale = current && f.now - current.t > 1000;
              const missing = current?.v.every((v) => v === null);
              return (
                <article key={name}>
                  <div className="row">
                    <h3>
                      <Icon />
                      {name} <small>{unit}</small>
                    </h3>
                    <code>{s ? s.hz.toFixed(1) : "—"} Hz</code>
                  </div>
                  <div className="readings">
                    {(i < 2 ? ["X", "Y", "Z"] : ["α", "β", "γ"]).map(
                      (axis, j) => (
                        <code key={axis}>
                          {axis} {current?.v[j]?.toFixed(2) ?? "—"}
                        </code>
                      ),
                    )}
                    <small>σ {s ? s.sd.toFixed(1) : "—"} ms</small>
                  </div>
                  <div className="plot">
                    <svg
                      viewBox="0 0 600 90"
                      preserveAspectRatio="none"
                      role="img"
                      aria-label={name + "の波形"}
                    >
                      {[0, 1, 2].map((j) => (
                        <path key={j} d={plot(rows, f.now, j, scale)} />
                      ))}
                      {markers.map((m, j) => {
                        const x = 600 * (1 + (m.t - f.now) / span);
                        return (
                          <line
                            key={j}
                            className={m.type}
                            x1={x}
                            x2={x}
                            y1="0"
                            y2="90"
                          />
                        );
                      })}
                    </svg>
                    <span className="scale">±{scale}</span>
                    {(!current || missing || stale) && (
                      <span className="empty">
                        {!current
                          ? f.start
                            ? "受信なし"
                            : "計測待ち"
                          : stale
                            ? "受信停止"
                            : "全軸欠損"}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
            <div className="ticks">
              {[5, 4, 3, 2, 1, 0].map((n) => (
                <span key={n}>{n ? "-" + n + "s" : "0s"}</span>
              ))}
            </div>
            <p>
              σ
              は受信間隔の標準偏差です。軸の「—」は値が取得できていないことを示します。
            </p>
          </section>
        </div>
      </main>
    </>
  );
}
