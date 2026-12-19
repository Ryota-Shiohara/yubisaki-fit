"use client";
import { useState, useRef, useEffect, type ReactNode } from "react";
import {
  MapPin,
  ArrowLeft,
  Bookmark,
  Camera,
  Check,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Heart,
  MessageCircle,
  Navigation,
  Pause,
  Play,
  Plus,
  Send,
  ShoppingCart,
  SkipForward,
  SkipBack,
  ThumbsUp,
  ThumbsDown,
  House,
  Search,
  Clapperboard,
  Repeat2,
  Ellipsis,
  Share,
  Share2,
  Settings,
  Maximize,
  Minimize,
  PictureInPicture2,
  Captions,
  Phone,
  Menu,
  Image as Photo,
  Smile,
  Mic,
  Shuffle,
  Repeat,
  CirclePlus,
  CircleCheck,
  ListMusic,
  MonitorSpeaker,
  Layers,
  LocateFixed,
  X,
  UserRound,
  ScanLine,
  CornerUpRight,
  type LucideIcon,
} from "lucide-react";
import { useGrip } from "./useGrip";
import { Reels } from "./reels";
import { City } from "./art";
import { CameraDemo } from "./camera";
import "./demo.css";
import "./camera.css";
const apps = [
  "Instagram",
  "YouTube",
  "LINE",
  "Spotify",
  "Google マップ",
  "Amazon",
  "リール",
  "カメラ",
];
const posts = [
  "湘南の夏、海の見える踏切。",
  "夕暮れの京都を歩く。",
  "夏の終わりに。",
];
const titles = [
  "江ノ電と海。鎌倉で過ごす夏の一日｜鎌倉散歩 vlog",
  "夕暮れの京都、鴨川を歩く｜Kyoto walk",
  "海辺のマジックアワー｜Sunset",
];
const tracks = ["Tidal Loop", "Apricot Sky", "Midnight Walk"];
function Art({ n = 0 }: { n?: number }) {
  return <div aria-hidden className={"pic p" + n} />;
}
function Avatar({ n = 2 }: { n?: number }) {
  return (
    <i className="avatar">
      <Art n={n} />
    </i>
  );
}
function Btn({
  icon: Icon,
  label,
  click,
  active,
  children,
  cls = "",
  size = 24,
}: {
  icon: LucideIcon;
  label: string;
  click: () => void;
  active?: boolean;
  children?: ReactNode;
  cls?: string;
  size?: number;
}) {
  return (
    <button
      type="button"
      className={cls}
      aria-label={label}
      aria-pressed={active}
      onClick={click}
    >
      <Icon
        size={size}
        strokeWidth={1.9}
        fill={active ? "currentColor" : "none"}
      />
      {children}
    </button>
  );
}
function Photos({ reels }: { reels: () => void }) {
  const [post, next] = useState(0),
    [likes, like] = useState<number[]>([]),
    [marks, mark] = useState<number[]>([]);
  const [comments, write] = useState<string[]>([]),
    [open, show] = useState(false);
  const toggle = (list: number[]) =>
    list.includes(post) ? list.filter((x) => x !== post) : [...list, post];
  return (
    <div className="ig screen">
      <div className="bar igHeader">
        <Plus />
        <em>Instagram</em>
        <Heart />
      </div>
      <div className="scroll" key={post}>
        <div className="stories">
          {[
            "ストーリーズ",
            "haru_21",
            "natsu.88",
            "sora_k",
            "ao.photo",
            "ren_5",
          ].map((name, i) => (
            <div key={name}>
              <Avatar n={(i + 2) % 3} />
              {name}
            </div>
          ))}
        </div>
        <div className="bar account">
          <Avatar n={post} />
          <div>
            <b>umi.log</b>
            <small>{["鎌倉高校前駅", "京都・鴨川", "江の島"][post]}</small>
          </div>
          <Ellipsis />
        </div>
        <div
          className="instaPhoto"
          onDoubleClick={() => {
            if (!likes.includes(post)) like(toggle(likes));
          }}
        >
          <Art n={post} />
          <span>{post + 1}/3</span>
          <button aria-label="次の投稿" onClick={() => next((post + 1) % 3)}>
            <ChevronRight />
          </button>
        </div>
        <div className="dots">
          {posts.map((p, i) => (
            <i key={p} className={i === post ? "on" : ""} />
          ))}
        </div>
        <div className="igActions actions">
          <Btn
            icon={Heart}
            cls="favorite"
            label="いいね"
            click={() => like(toggle(likes))}
            active={likes.includes(post)}
          >
            {428 + Number(likes.includes(post))}
          </Btn>
          <Btn icon={MessageCircle} label="コメント" click={() => show(true)}>
            {12 + comments.length}
          </Btn>
          <Repeat2 />
          <Send />
          <Btn
            icon={Bookmark}
            label="保存"
            click={() => mark(toggle(marks))}
            active={marks.includes(post)}
          />
        </div>
        <div className="caption">
          <b>umi.log</b>　{posts[post]}
          <small>2時間前</small>
        </div>
        <div className="bar account">
          <Avatar n={(post + 1) % 3} />
          <b>haru_21</b>
          <Ellipsis />
        </div>
        <Art n={(post + 1) % 3} />
      </div>
      <div className="tabs">
        <House fill="currentColor" />
        <button aria-label="リールを開く" onClick={reels}>
          <Clapperboard />
        </button>
        <Send />
        <Search />
        <Avatar />
      </div>
      {open && (
        <div className="sheet">
          <button onClick={() => show(false)}>閉じる</button>
          <b>コメント</b>
          <p>いい景色ですね！</p>
          {comments.map((x, i) => (
            <p key={i}>{x}</p>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = e.currentTarget;
              const v = String(new FormData(f).get("comment")).trim();
              if (v) write([...comments, v]);
              f.reset();
            }}
          >
            <input name="comment" placeholder="コメントを追加" />
            <button>投稿</button>
          </form>
        </div>
      )}
    </div>
  );
}
function Chat() {
  const [input, set] = useState("いいね！"),
    [messages, add] = useState<string[]>([]),
    [panel, toggle] = useState(false);
  const feed = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [messages, panel]);
  function send() {
    if (!input.trim()) return;
    add([...messages, input]);
    set("");
    toggle(false);
  }
  return (
    <div className="screen chat">
      <div className="bar">
        <ChevronLeft />
        <b>はるか</b>
        <Search size={21} />
        <Phone size={21} />
        <Menu />
      </div>
      <div ref={feed} className="scroll">
        <center>今日</center>
        <div>
          <Avatar />
          <span>今日、海に行かない？</span>
          <small>13:28</small>
        </div>
        <div className="mine">
          <span>行きたい！どこにする？</span>
          <small>
            既読
            <br />
            13:29
          </small>
        </div>
        <div>
          <Avatar />
          <section>
            <Art />
          </section>
          <small>13:30</small>
        </div>
        <div>
          <Avatar />
          <span>
            ここの踏切から海が見えるよ
            <br />
            15時に駅でどう？
          </span>
          <small>13:31</small>
        </div>
        {messages.map((v, i) => (
          <div className="mine" key={i}>
            <span>{v}</span>
            <small>
              既読
              <br />
              13:32
            </small>
          </div>
        ))}
      </div>
      <div className="compose actions">
        <Btn icon={Plus} label="定型文" click={() => toggle(!panel)} />
        <Camera />
        <Photo />
        <label>
          <input
            aria-label="メッセージ"
            value={input}
            onChange={(e) => set(e.target.value)}
            placeholder="メッセージを入力"
          />
          <Btn icon={Smile} label="絵文字" click={() => toggle(!panel)} />
        </label>
        {input.trim() ? (
          <Btn icon={Send} label="送信" cls="send" click={send} />
        ) : (
          <Btn icon={Mic} label="返信候補" click={() => toggle(true)} />
        )}
      </div>
      {panel && (
        <div className="replies">
          {["いいね！", "今向かってるよ", "了解！", "❤️", "👍"].map((t) => (
            <button
              key={t}
              onClick={() => {
                set(t);
                toggle(false);
              }}
            >
              {t}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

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
      () => seek((t) => Math.min(60, t + 0.25)),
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

  const [mix, shuffle] = useState(false),
    [loop, repeat] = useState(false),
    [queue, list] = useState(false);
  const [wide, expand] = useState(false),
    [sub, subscribe] = useState(false),
    [saved, save] = useState(false);
  useEffect(() => {
    if (time >= 60) {
      seek(0);
      if (!loop) skip(1);
    }
  }, [time, loop]);
  const stamp = "0:" + String(Math.floor(time)).padStart(2, "0");
  const scrub = (
    <input
      type="range"
      aria-label="再生位置"
      min={0}
      max={60}
      step={0.25}
      value={time}
      onChange={(e) => seek(+e.target.value)}
      style={{
        background:
          "linear-gradient(to right,currentColor " +
          (time / 60) * 100 +
          "%,#ffffff55 0)",
      }}
    />
  );
  const transport = (
    <div className="transport actions">
      {music && (
        <Btn
          icon={Shuffle}
          label="シャッフル"
          cls={mix ? "green" : ""}
          click={() => shuffle(!mix)}
        />
      )}
      <Btn icon={SkipBack} label="前の曲" click={() => skip(-1)} />
      <Btn
        icon={playing ? Pause : Play}
        label={playing ? "一時停止" : "再生"}
        cls="play"
        size={30}
        click={toggle}
      />
      <Btn
        icon={SkipForward}
        label={music ? "次の曲" : "次の動画"}
        click={() => skip(mix && Math.random() > 0.5 ? 2 : 1)}
      />
      {music && (
        <Btn
          icon={Repeat}
          label="リピート"
          cls={loop ? "green" : ""}
          click={() => repeat(!loop)}
        />
      )}
    </div>
  );
  if (music)
    return (
      <div className={"screen music theme" + track}>
        <div className="bar">
          <ChevronDown />
          <b>海辺のプレイリスト</b>
          <Ellipsis />
        </div>
        <div className="album">
          <Art n={[2, 1, 0][track]} />
        </div>
        <div className="bar song">
          <div>
            <strong>{tracks[track]}</strong>
            <small>Harbor Club</small>
          </div>
          <Btn
            icon={liked ? CircleCheck : CirclePlus}
            label="お気に入り"
            cls={liked ? "green" : ""}
            click={() => like(!liked)}
            size={29}
          />
        </div>
        {scrub}
        <div className="timing">
          {stamp}
          <span>
            −
            {time < 1
              ? "1:00"
              : "0:" + String(60 - Math.floor(time)).padStart(2, "0")}
          </span>
        </div>
        {transport}
        <div className="bar extras">
          <MonitorSpeaker size={20} />
          <Share size={20} />
          <Btn icon={ListMusic} label="再生待ち" click={() => list(true)} />
        </div>
        {queue && (
          <div className="sheet">
            <button onClick={() => list(false)}>閉じる</button>
            <strong>次に再生</strong>
            {tracks.map((t, i) => (
              <button
                key={t}
                onClick={() => {
                  skip(i - track);
                  list(false);
                }}
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  return (
    <div className={"screen yt " + (wide ? "wide" : "")}>
      <div className="film">
        <div
          className="frame"
          style={{
            transform:
              "scale(" + (1 + time / 190) + ") translateX(" + time / 10 + "%)",
          }}
        >
          <Art n={track} />
        </div>
        <div className="seekzones">
          {[-10, 10].map((v) => (
            <button
              aria-label={v < 0 ? "10秒戻る" : "10秒先"}
              key={v}
              onDoubleClick={() =>
                seek((t) => Math.min(59, Math.max(0, t + v)))
              }
            />
          ))}
        </div>
        <div className="bar">
          <ChevronDown />
          <PictureInPicture2 />
          <Captions />
          <Settings />
        </div>
        {transport}
        <div className="bar">
          {stamp} / 1:00
          <Btn
            icon={wide ? Minimize : Maximize}
            label="全画面"
            click={() => expand(!wide)}
          />
        </div>
        {scrub}
      </div>
      <div className="scroll">
        <section>
          <strong>{titles[track]}</strong>
          <small>12万 回視聴　3 日前　…もっと見る</small>
          <div className="bar">
            <Avatar />
            <b>Seaside Films</b>
            <small>8.2万</small>
            <button onClick={() => subscribe(!sub)}>
              {sub ? "登録済み" : "チャンネル登録"}
            </button>
          </div>
          <div className="ytActions actions">
            <Btn
              icon={ThumbsUp}
              size={19}
              label="高評価"
              active={liked}
              click={() => like(!liked)}
            >
              {3456 + Number(liked)}　| <ThumbsDown size={17} />
            </Btn>
            <Btn
              icon={Share2}
              size={17}
              label="共有"
              click={() => list(!queue)}
            >
              共有
            </Btn>
            <Btn
              icon={Bookmark}
              size={17}
              label="保存"
              active={saved}
              click={() => save(!saved)}
            >
              保存
            </Btn>
          </div>
          {queue && <p>デモ用動画のため外部共有はできません。</p>}
          <div className="comments">
            <b>コメント</b> 128
            <div className="bar">
              <Avatar n={1} />
              こんな景色を見ながら旅したい。
            </div>
          </div>
        </section>
        <button className="recommend" onClick={() => skip(1)}>
          <Art n={(track + 1) % 3} />
          <b>{titles[(track + 1) % 3]}</b>
        </button>
      </div>
    </div>
  );
}
function MapView() {
  const [zoom, set] = useState(1),
    [route, show] = useState(false),
    [saved, save] = useState(false);
  const point = useRef<number | null>(null);
  function distance(e: React.TouchEvent) {
    return Math.hypot(
      e.touches[0].clientX - e.touches[1].clientX,
      e.touches[0].clientY - e.touches[1].clientY,
    );
  }
  return (
    <div className="screen maps">
      <div
        className="mapCanvas"
        onDoubleClick={() => set(Math.min(zoom + 0.25, 2))}
        onTouchStart={(e) => {
          if (e.touches.length === 2) point.current = distance(e) / zoom;
        }}
        onTouchMove={(e) => {
          if (point.current && e.touches.length === 2)
            set(Math.max(0.75, Math.min(2, distance(e) / point.current)));
        }}
        onTouchEnd={() => (point.current = null)}
      >
        <City zoom={zoom} route={route} />
        <div className="mapSearch">
          <ArrowLeft />
          海岸公園
          <X />
        </div>
        <div className="floating">
          <Btn
            icon={Layers}
            label="拡大"
            click={() => set(zoom >= 2 ? 1 : zoom + 0.25)}
          />
          <Btn icon={LocateFixed} label="現在地" click={() => set(1)} />
        </div>
      </div>
      <div className="place">
        <div className="handle" />
        <div className="bar">
          <strong>海岸公園</strong>
          <Share />
          <X />
        </div>
        <div>
          {route
            ? "徒歩 8 分（600 m） · 海沿い通り経由"
            : "4.5　★★★★☆　(1,248)　·　公園"}
        </div>
        <small>営業中　·　24 時間営業</small>
        <div className="mapActions actions">
          <Btn
            icon={CornerUpRight}
            label="経路"
            size={19}
            click={() => show(!route)}
          >
            {route ? "終了" : "経路"}
          </Btn>
          <Btn
            icon={Navigation}
            label="ナビ開始"
            size={18}
            click={() => {
              show(true);
              set(1.2);
            }}
          >
            ナビ開始
          </Btn>
          <Btn
            icon={Bookmark}
            active={saved}
            label="保存"
            size={17}
            click={() => save(!saved)}
          >
            保存
          </Btn>
        </div>
        <div className="places">
          <Art />
          <Art n={1} />
        </div>
      </div>
    </div>
  );
}
function Store() {
  const [color, pick] = useState(0),
    [cart, update] = useState<number[]>([]),
    [open, list] = useState(false),
    [buy, confirm] = useState(false),
    [like, heart] = useState(false);
  const names = ["ネイビー", "ブラック", "ベージュ"];
  return (
    <div className="screen store">
      <div className="bar search">
        <ArrowLeft />
        <span>
          <Search size={19} />
          Amazon.co.jp を検索
          <ScanLine />
          <Mic size={20} />
        </span>
      </div>
      <div className="delivery">
        <MapPin size={16} /> お届け先を選択　⌄
      </div>
      <div className="scroll">
        {open ? (
          <section>
            <strong>カート　{cart.length}点</strong>
            {!cart.length && <p>カートは空です</p>}
            {cart.map((value, i) => (
              <div className="bar" key={i}>
                {names[value]}　￥12,800
                <button onClick={() => update(cart.filter((_, j) => j !== i))}>
                  削除
                </button>
              </div>
            ))}
            <button onClick={() => list(false)}>商品に戻る</button>
          </section>
        ) : (
          <>
            <div className="brand">
              Airwave のストアを表示
              <span>
                4.5 <b>★★★★☆</b> 326
              </span>
            </div>
            <div>
              Airwave 02 ワイヤレスヘッドホン ノイズキャンセリング
              最大40時間再生 マイク付き
            </div>
            <div className={"product color" + color}>
              <Art n={3} />
            </div>
            <div className="bar gallery">
              <Btn
                icon={Heart}
                label="お気に入り"
                active={like}
                click={() => heart(!like)}
              />
              <span>● ○ ○ ○</span>
              <Share />
            </div>
            <div>
              色：<b>{names[color]}</b>
            </div>
            <div className="variants actions">
              {names.map((v, i) => (
                <button
                  key={v}
                  aria-pressed={color === i}
                  onClick={() => pick(i)}
                >
                  {v}
                </button>
              ))}
            </div>
            <strong>
              <sup>￥</sup>12,800
            </strong>{" "}
            税込　<b style={{ color: "#087dbc" }}>✓prime</b>
            <div>
              無料配送　<b>明日 お届け</b>
            </div>
            <p>在庫あり</p>
            <div className="purchase actions">
              <button onClick={() => update([...cart, color])}>
                カートに入れる
              </button>
              <button onClick={() => confirm(true)}>今すぐ買う</button>
            </div>
            {buy && <p>デモのため注文は行われません。</p>}
          </>
        )}
      </div>
      <div className="tabs">
        <Btn icon={House} label="商品" click={() => list(false)} />
        <UserRound />
        <Btn
          icon={ShoppingCart}
          label={"カート " + cart.length}
          click={() => list(!open)}
        >
          <b>{cart.length}</b>
        </Btn>
        <Menu />
      </div>
    </div>
  );
}
function VideoDemo() {
  return <Player music={false} />;
}
function MusicDemo() {
  return <Player music />;
}
const views = [
  Photos,
  VideoDemo,
  Chat,
  MusicDemo,
  MapView,
  Store,
  Reels,
  CameraDemo,
];
export default function Demo() {
  const [app, select] = useState(0),
    [hand, set] = useState(0);
  const View = views[app];
  const auto = useGrip();
  return (
    <div className="lab">
      <div
        className="device"
        data-side={hand === 3 ? auto.side : ["fixed", "left", "right"][hand]}
      >
        <div className="controlsDemo">
          <a href="/" aria-label="モニターに戻る">
            <ArrowLeft size={17} />
          </a>
          <label>
            <select
              aria-label="アプリを選択"
              value={app}
              onChange={(e) => select(Number(e.target.value))}
            >
              {apps.map((t, i) => (
                <option key={t} value={i}>
                  {t}
                </option>
              ))}
            </select>
            <ChevronDown size={14} />
          </label>
          <div role="group" aria-label="配置を選択" className="switcher">
            {["固定", "左手", "右手", "自動"].map((text, i) => (
              <button
                key={text}
                aria-pressed={hand === i}
                onClick={() => {
                  set(i);
                  if (i === 3) void auto.enable();
                  else auto.stop();
                }}
              >
                {text}
              </button>
            ))}
          </div>
        </div>
        {hand === 3 && (
          <div role="status" className="autoStatus">
            <b>配置 {auto.layout}</b>
            <span>{auto.message}</span>
          </div>
        )}
        <View reels={() => select(6)} home={() => select(0)} />
      </div>
    </div>
  );
}
