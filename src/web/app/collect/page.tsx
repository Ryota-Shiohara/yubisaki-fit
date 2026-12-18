"use client";
import { useEffect, useReducer, useRef, useState } from "react";
import { ArrowLeft, Heart, Check, Play, Database } from "lucide-react";
import { capture, prepare, type Setup } from "./capture";
import { tasks, directions, type Task, type Hand } from "./protocol";

import { pack, SharePanel, type Entry } from "./share";
type Session = ReturnType<typeof capture>;
const hands = { LEFT: "左手", RIGHT: "右手" };
const info = {
  tap: "12地点 × 5回",
  swipe: "4方向 × 10回",
  free: "60秒",
  still: "20秒",
  change: "4回",
};
const tips = {
  tap: "色のついた丸を親指でタップします。",
  swipe: "矢印の方向へ中央から60px以上動かします。",
  free: "リストをスクロールして気になる場所にハートをつけます。",
  still: "画面に触れず、普段の姿勢で端末を持ちます。",
  change: "指定の手から始め、持ち替えたら完了を押します。",
};
function Feed({ s }: { s: Session }) {
  const [likes, set] = useState<number[]>([]);
  return (
    <div
      className="feed"
      onScroll={(e) => s.action("scroll", e.currentTarget.scrollTop)}
    >
      {[
        "海沿いの遊歩道",
        "古い図書館",
        "川辺のカフェ",
        "丘の上の公園",
        "駅前の花屋",
        "森のキャンプ場",
        "朝の市場",
        "小さな美術館",
        "夕暮れの港",
        "山の展望台",
        "路地裏の本屋",
        "湖畔のベンチ",
      ].map((place, i) => (
        <button
          key={i}
          aria-pressed={likes.includes(i)}
          onClick={() => {
            const remove = likes.includes(i);
            s.action(remove ? "unlike" : "like", i);
            set(remove ? likes.filter((x) => x !== i) : [...likes, i]);
          }}
        >
          {place}
          <Heart fill={likes.includes(i) ? "currentColor" : "none"} />
        </button>
      ))}
    </div>
  );
}
function Result({
  s,
  previous,
  reset,
}: {
  s: Session;
  previous: Entry[];
  reset: (items: Entry[]) => void;
}) {
  const [items] = useState(() => [...previous, pack(s.data)]);
  return (
    <>
      <SharePanel items={items} />
      <button onClick={() => reset(items)}>次の収集へ</button>
    </>
  );
}
function Run({
  s,
  previous,
  reset,
}: {
  s: Session;
  previous: Entry[];
  reset: (items: Entry[]) => void;
}) {
  const { metadata: m, trials, touch } = s.data;
  const { index, trial, feedback, seconds, elapsed } = s.view();
  const task = m.task,
    total = m.order.length;
  const done = m.status !== "running";
  const counts = (
    <div className="counts">
      有効イベント　動き {m.validMotion}　姿勢 {m.validOrientation}
      　タッチイベント {touch.length}
    </div>
  );
  const label = hands[m.hand] + " " + tasks[task];
  if (done)
    return (
      <main className="collection">
        <section className="card pad">
          <h1>
            {m.status === "completed" ? "収集完了" : "途中で停止しました"}
          </h1>
          <p>
            {m.participantId} · {label} · {elapsed}秒
          </p>
          <h2>
            成功 {index} / {total}　失敗・中断 {trials.length - index}
          </h2>
          {counts}
          <p>
            モーション：{m.permissions.motion}　姿勢：
            {m.permissions.orientation}
          </p>
          {(!m.validMotion || !m.validOrientation) && (
            <p className="caution">
              一部または全てのセンサー値がありません。分析時に取得状況を確認してください。
            </p>
          )}
          <Result s={s} previous={previous} reset={reset} />
        </section>
      </main>
    );
  return (
    <main className="experiment">
      <div className="pair">
        <b>
          {task === "change" ? "持ち替え" : label}　{index} / {total}
        </b>
        <button onClick={() => s.stop()}>中止・保存へ</button>
      </div>
      <progress max={total} value={index} />
      <h2 aria-live="polite">
        {feedback ||
          (task === "tap"
            ? "丸をタップ"
            : task === "swipe"
              ? directions[trial!.target!] + "へスワイプ"
              : task === "change"
                ? hands[trial!.to!] + "に持ち替える"
                : (task === "free" ? "自由に操作" : "そのまま静止") +
                  "　" +
                  seconds +
                  " 秒")}
      </h2>
      <div
        className={"arena " + task}
        onPointerDown={s.touch}
        onPointerUp={s.touch}
        onPointerMove={s.touch}
        onPointerCancel={s.touch}
      >
        {task === "tap" &&
          Array.from({ length: 12 }, (_, i) => (
            <div key={i} data-goal={trial?.target === i ? "tap" : undefined} />
          ))}
        {task === "swipe" && trial && (
          <div data-goal="swipe">{["↑", "→", "↓", "←"][trial.target!]}</div>
        )}
        {task === "still" && trial && <strong>{seconds}</strong>}
        {task === "free" && trial && <Feed s={s} />}
        {task === "change" && trial && (
          <button className="primary" onClick={s.confirm}>
            <Check />
            持ち替え完了
          </button>
        )}
      </div>
      {counts}
      <small>
        {elapsed >= 2 && (!m.validMotion || !m.validOrientation) && (
          <>
            未受信・欠損あり　動き：{m.permissions.motion} / 姿勢：
            {m.permissions.orientation}
          </>
        )}
      </small>
    </main>
  );
}
export default function Collect() {
  const [form, set] = useState<Setup>({
    participantId: "",
    hand: "LEFT",
    task: "tap",
    dominantHand: "RIGHT",
    device: "",
    os: "",
    condition: "縦持ち・着席",
  });
  const [busy, setBusy] = useState(false);
  const [previous, setPrevious] = useState<Entry[]>([]);
  const current = useRef<Session | null>(null);
  const [, render] = useReducer((x) => x + 1, 0);
  const epoch = useRef(0);
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      if (current.current || previous.length) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", warn);
    return () => {
      epoch.current++;
      current.current?.dispose();
      window.removeEventListener("beforeunload", warn);
    };
  }, [previous]);
  if (current.current)
    return (
      <Run
        s={current.current}
        previous={previous}
        reset={(items) => {
          setPrevious(items);
          window.scrollTo(0, 0);
          current.current = null;
          render();
        }}
      />
    );
  async function start(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (previous.length && previous[0].participant !== form.participantId) {
      alert(
        "参加者を変更する前に前の記録を共有・保存し、記録をクリアしてください。",
      );
      return;
    }
    const id = ++epoch.current;
    setBusy(true);
    const auth = await prepare();
    if (id !== epoch.current) return;
    current.current = capture(form, auth, render);
    window.scrollTo(0, 0);
    setBusy(false);
  }
  return (
    <main className="collection">
      <a href="/">
        <ArrowLeft size={17} />
        モニター
      </a>
      <h1>教師データ収集</h1>
      <p>左右で同じ参加者IDを使うと、複数の課題をまとめて共有できます。</p>
      {previous.length > 0 && !busy && (
        <section className="card pad">
          <SharePanel items={previous} clear={() => setPrevious([])} />
        </section>
      )}
      <form onSubmit={start}>
        <fieldset className="card pad" disabled={busy}>
          <h2>
            <Database />
            計測条件
          </h2>
          {(
            [
              ["participantId", "参加者ID（匿名）", "P01"],
              ["device", "機種", "iPhone 15"],
              ["os", "OS", "iOS 18"],
              ["condition", "姿勢・条件", "縦持ち・着席"],
            ] as const
          ).map(([key, text, hint]) => (
            <label key={key}>
              {text}
              <input
                required
                maxLength={60}
                placeholder={hint}
                pattern={
                  key === "participantId" ? "[A-Za-z0-9_]{1,32}" : ".*\\S.*"
                }
                value={form[key]}
                onChange={(e) => set({ ...form, [key]: e.target.value })}
              />
            </label>
          ))}
          <label>
            利き手
            <select
              value={form.dominantHand}
              onChange={(e) => set({ ...form, dominantHand: e.target.value })}
            >
              <option value="RIGHT">右手</option>
              <option value="LEFT">左手</option>
              <option value="BOTH">両利き</option>
            </select>
          </label>
        </fieldset>
        <fieldset className="card pad" disabled={busy}>
          <h2>{form.task === "change" ? "開始時の手" : "操作する手"}</h2>
          <div className="modes">
            {(Object.keys(hands) as Hand[]).map((hand) => (
              <button
                key={hand}
                type="button"
                aria-pressed={hand === form.hand}
                onClick={() => set({ ...form, hand })}
              >
                {hands[hand]}
              </button>
            ))}
          </div>
          <h2>操作課題</h2>
          {(Object.keys(tasks) as Task[]).map((task) => (
            <button
              key={task}
              className="choice"
              type="button"
              aria-pressed={task === form.task}
              onClick={() => set({ ...form, task })}
            >
              {tasks[task]}
              <span>{info[task]}</span>
            </button>
          ))}
          <p>{tips[form.task]}</p>
          <label className="consent">
            <input type="checkbox" required />
            記録の用途に同意し、操作する手を確認しました
          </label>
          <p>
            端末内のみで記録します。HTTPなどでセンサーが使えない場合はタッチのみ記録します。
          </p>
          <button className="primary">
            <Play size={16} />
            {busy ? "権限確認中" : hands[form.hand] + "で収集開始"}
          </button>
        </fieldset>
      </form>
    </main>
  );
}
