"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  ArrowLeft,
  Bookmark,
  Camera,
  Check,
  ChevronRight,
  ChevronDown,
  Heart,
  MapPin,
  MessageCircle,
  Minus,
  Music2,
  Navigation,
  Pause,
  Play,
  Plus,
  Send,
  ShoppingCart,
  SkipForward,
  SkipBack,
  ThumbsUp,
  Video,
  FastForward,
  RotateCcw,
  type LucideIcon,
} from "lucide-react";
import { City, Coast, Headset } from "./art";
import "./demo.css";

const apps = [
  ["Instagram", Camera, "#be265f", "投稿にいいねして、保存する"],
  ["YouTube", Video, "#d32124", "再生して、10秒先に進める"],
  ["LINE", MessageCircle, "#087c46", "返信を選んで送る"],
  ["Spotify", Music2, "#167b49", "曲を再生し、次の曲に移る"],
  ["Google マップ", MapPin, "#235dce", "経路を表示して、地図を拡大する"],
  ["Amazon", ShoppingCart, "#975009", "色を選んで、カートに入れる"],
] as const;
type Action = [LucideIcon, string, () => void, boolean?];
const scenes = ["午前の海岸線", "夕暮れの港", "月明かりの岬"];
const replies = ["いいね！", "15時に駅でどう？", "今向かってるよ"];
const colors = ["#34405a", "#deb299", "#b6c3af"];
const names = ["ミッドナイト", "サンド", "セージ"];
function Player({ music }: { music: boolean }) {
  const [track, change] = useState(0);
  const [playing, play] = useState(false);
  const [time, seek] = useState(0);
  const [liked, like] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  useEffect(() => {
    if (!playing) return;
    const interval = window.setInterval(
      () => seek((t) => (t + 0.25) % 60),
      250,
    );
    return () => clearInterval(interval);
  }, [playing]);
  useEffect(() => {
    const ctx = audio.current;
    if (!music || !playing || !ctx) return;
    const tone = ctx.createOscillator(),
      gain = ctx.createGain();
    tone.frequency.value =
      [220, 330, 440, 294, 392, 330, 262, 294][Math.floor(time * 4) % 8] *
      [1, 1.25, 0.75][track];
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.045, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.32);
    tone.connect(gain).connect(ctx.destination);
    tone.start();
    tone.stop(ctx.currentTime + 0.35);
  }, [music, time, playing, track]);
  function toggle() {
    if (music && !playing) {
      audio.current ??= new AudioContext();
      void audio.current.resume();
    }
    play(!playing);
  }
  function skip(delta: number) {
    change((track + delta + 3) % 3);
    seek(0);
    like(false);
  }
  const main: Action = [
    playing ? Pause : Play,
    playing ? "停止" : "再生",
    toggle,
    playing,
  ];
  const favorite: Action = [
    music ? Heart : ThumbsUp,
    music ? "お気に入り" : "高評価",
    () => like(!liked),
    liked,
  ];
  return (
    <>
      <div className={"content " + (music ? "music" : "movie")}>
        <div className="media">
          {music ? (
            <div className={"cover disc" + track}>
              <div style={{ transform: "rotate(" + time * 18 + "deg)" }}>✳</div>
            </div>
          ) : (
            <Coast scene={track} progress={time / 60} />
          )}
        </div>
        <strong>
          {music
            ? ["Tidal Loop", "Apricot Sky", "Midnight Walk"][track]
            : scenes[track] + " ｜ 旅の記録"}
        </strong>
        <div className="sub">
          {music
            ? "Harbor Club　·　試聴用ループ"
            : "Seaside Films　·　アニメーション"}
        </div>
        <progress aria-label="再生位置" max={60} value={time} />
        <div className="sub">
          0:{String(Math.floor(time)).padStart(2, "0")}　/　1:00
        </div>
      </div>
      <Dock
        actions={
          music
            ? [
                main,
                [SkipForward, "次の曲", () => skip(1)],
                [SkipBack, "前の曲", () => skip(-1)],
                favorite,
              ]
            : [
                main,
                [FastForward, "10秒先", () => seek((t) => (t + 10) % 60)],
                favorite,
                [SkipForward, "次の動画", () => skip(1)],
              ]
        }
      />
    </>
  );
}
function Dock({ actions }: { actions: Action[] }) {
  return (
    <div className="dock">
      {actions.map(([Icon, text, act, on], i) => (
        <button key={i} aria-pressed={on} onClick={act}>
          <Icon size={22} fill={on ? "currentColor" : "none"} />
          {text}
        </button>
      ))}
    </div>
  );
}
function Photos() {
  const [post, go] = useState(0);
  const [likes, setLikes] = useState<number[]>([]);
  const [saved, setSaved] = useState<number[]>([]);
  const toggle = (list: number[]) =>
    list.includes(post) ? list.filter((i) => i !== post) : [...list, post];
  return (
    <>
      <div className="content photos">
        <div className="author">
          <i />
          umi.log<span>{post + 1} / 3</span>
        </div>
        <div className="media">
          <Coast scene={post} />
        </div>
        <b>いいね！{128 + post * 13 + Number(likes.includes(post))}件</b>
        <div>umi.log　{scenes[post]}。また来たい場所。</div>
      </div>
      <Dock
        actions={[
          [
            Heart,
            "いいね",
            () => setLikes(toggle(likes)),
            likes.includes(post),
          ],
          [
            Bookmark,
            "保存",
            () => setSaved(toggle(saved)),
            saved.includes(post),
          ],
          [ChevronRight, "次の投稿", () => go((post + 1) % 3)],
        ]}
      />
    </>
  );
}
function Chat() {
  const [msg, set] = useState<string[]>([]);
  const [draft, choose] = useState(0);
  const last = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (last.current) last.current.scrollTop = last.current.scrollHeight;
  }, [msg]);
  return (
    <>
      <div className="content chat" ref={last}>
        <b>はるか</b>
        <div>今日、海岸公園行かない？</div>
        <div>夕日がきれいに見えるって！</div>
        {msg.map((text, i) => (
          <div key={i} className="mine">
            {text}
          </div>
        ))}
      </div>
      <div className="draft">{replies[draft]}</div>
      <Dock
        actions={[
          [
            Send,
            "送信",
            () => {
              set([...msg, replies[draft]]);
              choose((draft + 1) % 3);
            },
          ],
          [MessageCircle, "返信切替", () => choose((draft + 1) % 3)],
          [Heart, "ハート", () => set([...msg, "♡"])],
        ]}
      />
    </>
  );
}
function MapView() {
  const [zoom, set] = useState(1);
  const [route, show] = useState(false);
  return (
    <>
      <div className="content mapView">
        <div className="media">
          <City route={route} zoom={zoom} />
        </div>
        <strong>海岸公園　{Math.round(zoom * 100)}%</strong>
        <div>
          {route ? "徒歩 8 分　·　海沿い通り経由" : "公園　·　現在地から 600 m"}
        </div>
      </div>
      <Dock
        actions={[
          [Navigation, "経路", () => show(!route), route],
          [Plus, "拡大", () => set(Math.min(zoom + 0.25, 2))],
          [Minus, "縮小", () => set(Math.max(0.75, zoom - 0.25))],
          [RotateCcw, "全体", () => set(1)],
        ]}
      />
    </>
  );
}
function Store() {
  const [color, pick] = useState(0);
  const [cart, update] = useState<number[]>([]);
  const [show, list] = useState(false);
  return (
    <>
      <div className="content shop">
        {show ? (
          <>
            <strong>カート · {cart.length}点</strong>
            {!cart.length && "カートは空です"}
            {cart.map((item, i) => (
              <button
                key={i}
                onClick={() => update(cart.filter((_, j) => j !== i))}
              >
                {names[item]}　削除
              </button>
            ))}
            <b>合計 ¥{(cart.length * 12800).toLocaleString("ja-JP")}</b>
          </>
        ) : (
          <>
            <div className="media">
              <Headset color={colors[color]} />
            </div>
            <strong>Airwave 02</strong>ワイヤレスヘッドホン<b>¥12,800</b>
            <div className="swatch">
              {names[color]}
              {colors.map((c, i) => (
                <i
                  key={c}
                  style={{
                    background: c,
                    outline: color === i ? "2px solid #192a36" : "",
                  }}
                />
              ))}
            </div>
          </>
        )}
      </div>
      <Dock
        actions={
          show
            ? [[ChevronRight, "商品に戻る", () => list(false)]]
            : [
                [Plus, "追加", () => update([...cart, color])],
                [RotateCcw, "色を変更", () => pick((color + 1) % 3)],
                [ShoppingCart, "カート " + cart.length, () => list(true)],
              ]
        }
      />
    </>
  );
}
function VideoDemo() {
  return <Player music={false} />;
}
function MusicDemo() {
  return <Player music />;
}
const views = [Photos, VideoDemo, Chat, MusicDemo, MapView, Store];
export default function Demo() {
  const [app, select] = useState(0);
  const [hand, set] = useState(0);
  const [name, Icon, color, task] = apps[app];
  const View = views[app];
  return (
    <div className="lab" style={{ "--accent": color } as CSSProperties}>
      <div className="labTop">
        <a href="/" aria-label="モニターに戻る">
          <ArrowLeft size={19} />
        </a>
        <b>ゆびさきふぃっと</b>
        <span>片手操作デモ</span>
      </div>
      <div className="labBody">
        <div className="chooser">
          <div className="intro">
            <h1>親指で、届くかな？</h1>
            固定配置と左右の配置を切り替えて、同じ操作を試してみましょう。
          </div>
          <div className="options">
            {apps.map(([title, Glyph, tint], i) => (
              <button
                key={title}
                onClick={() => select(i)}
                aria-pressed={i === app}
              >
                <Glyph color={tint} />
                {title}
                {i === app && <Check size={18} />}
              </button>
            ))}
          </div>
          <label className="picker">
            <Icon color={color} />
            <select
              aria-label="アプリを選択"
              value={app}
              onChange={(e) => select(Number(e.target.value))}
            >
              {apps.map(([title], i) => (
                <option key={title} value={i}>
                  {title}
                </option>
              ))}
            </select>
            <ChevronDown />
          </label>
          <div className="hint">
            <b>試す操作</b>
            {task}
          </div>
        </div>
        <div className="phone" data-side={["fixed", "left", "right"][hand]}>
          <div className="appName">
            <Icon color={color} />
            {name}
            <small>操作デモ</small>
          </div>
          <View />
          <div className="switcher" role="group" aria-label="配置を選択">
            {["固定", "左手", "右手"].map((label, i) => (
              <button
                key={label}
                aria-pressed={i === hand}
                onClick={() => set(i)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
