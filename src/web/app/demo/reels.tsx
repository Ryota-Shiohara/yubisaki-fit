import { useState } from "react";
import {
  Bookmark,
  Clapperboard,
  Ellipsis,
  Heart,
  House,
  MessageCircle,
  Music2,
  Play,
  Repeat2,
  Search,
  Send,
  X,
} from "lucide-react";
import "./reels.css";

const clips = [
  {
    author: "umi.log",
    title: "水平線がオレンジに染まるまで。",
    sound: "Golden Hour",
    sky: ["#38326a", "#fa7461", "#ffca71"],
    sea: "#402753",
    count: 1832,
  },
  {
    author: "sora_k",
    title: "風に乗って、どこまでも。",
    sound: "Blue Drift",
    sky: ["#075ba6", "#52c8ed", "#fff6cd"],
    sea: "#063c66",
    count: 908,
  },
  {
    author: "natsu.88",
    title: "月の道を追いかけて。",
    sound: "After Midnight",
    sky: ["#070b2b", "#413b95", "#df91bb"],
    sea: "#090d32",
    count: 2410,
  },
];
function Scene({ id }: { id: number }) {
  const { sky, sea } = clips[id];
  return (
    <svg
      className="landscape"
      viewBox="0 0 390 740"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      <defs>
        <linearGradient id={"sky" + id} x2="0" y2="1">
          {sky.map((color, i) => (
            <stop key={color} offset={[0, 0.68, 1][i]} stopColor={color} />
          ))}
        </linearGradient>
        <linearGradient id={"water" + id} x2="0" y2="1">
          <stop stopColor={sky[1]} />
          <stop offset=".75" stopColor={sea} />
        </linearGradient>
      </defs>
      <rect width="390" height="440" fill={"url(#sky" + id + ")"} />
      {id === 2 &&
        Array.from({ length: 85 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 79) % 390}
            cy={190 + Math.sin(i * 17) * 175}
            r={0.45 + (i % 3) * 0.35}
            fill="white"
            opacity=".8"
          />
        ))}
      <circle
        cx="174"
        cy={[367, 204, 235][id]}
        r="88"
        fill="#ffebac"
        opacity=".13"
      />
      <circle cx="174" cy={[367, 204, 235][id]} r="62" fill="#fff2bf" />
      <g className="clouds" fill="white" opacity=".25">
        {[0, 1, 2, 3, 4].map((i) => (
          <path
            key={i}
            transform={
              "translate(" +
              (i * 168 - 320) +
              " " +
              (143 + ((i * 91) % 180)) +
              ") scale(" +
              (1 + (i % 2) * 0.4) +
              ")"
            }
            d="M0 0 Q45 -6 55 -13 Q80 -40 114 -9 L180 0Z"
          />
        ))}
      </g>
      <path
        fill={sea}
        opacity=".6"
        d="M0 300L90 388 139 363 222 428 352 317 390 340V450H0Z"
      />
      <path fill={sea} d="M0 336L96 402 125 396 215 440 390 365V451H0Z" />
      <rect y="440" width="390" height="300" fill={"url(#water" + id + ")"} />
      {Array.from({ length: 90 }, (_, i) => (
        <path
          className="glint"
          key={i}
          style={{ animationDelay: -i * 0.39 + "s" }}
          d={
            "M" +
            (172 + Math.cos(i * 17) * (14 + i * 0.8)) +
            " " +
            (442 + i * 2.8) +
            "h" +
            (4 + (i % 21))
          }
          stroke="#fff2b3"
          strokeWidth={1 + (i % 3)}
        />
      ))}
      {id === 1 ? (
        <g className="balloon">
          <path d="M228 257C110 119 343 114 253 257Z" fill="#fa5f2c" />
          <path d="M236 257C175 129 284 129 246 257Z" fill="#ffdd8a" />
          <path d="M230 262h20l-4 13h-12Z" fill="#733421" />
        </g>
      ) : (
        <g className="boat">
          <path d="M156 511h78l-15 13h-46Z" fill="#17152b" />
          <path d="M197 418V507H163ZM203 444L230 507H203Z" fill="#fff2db" />
        </g>
      )}
      <path
        fill={sea}
        d="M0 565L32 581L86 606L125 610L218 674L390 572V740H0Z"
      />
    </svg>
  );
}
function Reel({ id }: { id: number }) {
  const clip = clips[id];
  const [paused, pause] = useState(false),
    [liked, like] = useState(false),
    [saved, save] = useState(false),
    [reposted, repost] = useState(false),
    [following, follow] = useState(false);
  const [sheet, open] = useState(""),
    [comments, add] = useState(["ずっと見ていたい景色！"]);

  return (
    <article className="reel" data-paused={paused || !!sheet}>
      <button
        className="filmTap"
        aria-label={paused ? "再生" : "一時停止"}
        onClick={() => pause(!paused)}
      >
        <Scene id={id} />
        {paused && <Play fill="white" size={42} />}
      </button>
      <div className="reelInfo">
        <div>
          <i className="avatar">
            <div className={"pic p" + id} />
          </i>
          <b>{clip.author}</b>
          <button onClick={() => follow(!following)}>
            {following ? "フォロー中" : "フォロー"}
          </button>
        </div>
        <p>{clip.title}</p>
        <div>
          <Music2 size={14} />
          {clip.author} · {clip.sound}
        </div>
      </div>
      <div className="rail">
        <button
          aria-label="いいね"
          aria-pressed={liked}
          onClick={() => like(!liked)}
        >
          <Heart
            fill={liked ? "#ff3154" : "none"}
            stroke={liked ? "#ff3154" : "currentColor"}
          />
          {(clip.count + Number(liked)).toLocaleString("ja-JP")}
        </button>
        <button aria-label="コメント" onClick={() => open("コメント")}>
          <MessageCircle />
          {comments.length}
        </button>
        <button
          aria-label="再投稿"
          aria-pressed={reposted}
          onClick={() => repost(!reposted)}
        >
          <Repeat2 color={reposted ? "#9fffb3" : "white"} />
          {25 + Number(reposted)}
        </button>
        <button aria-label="シェア" onClick={() => open("シェア")}>
          <Send />
          83
        </button>
        <button aria-label="その他" onClick={() => open("その他")}>
          <Ellipsis />
        </button>
        <button
          aria-label="保存"
          aria-pressed={saved}
          onClick={() => save(!saved)}
        >
          <Bookmark fill={saved ? "white" : "none"} />
        </button>
      </div>
      {sheet && (
        <div className="sheet" role="dialog" aria-label={sheet}>
          <button aria-label="閉じる" onClick={() => open("")}>
            <X />
          </button>
          <b>{sheet}</b>
          {sheet === "コメント" ? (
            <>
              <div>
                {comments.map((text, i) => (
                  <p key={i}>{text}</p>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = e.currentTarget;
                  const text = String(new FormData(f).get("text")).trim();
                  if (text) add([...comments, text]);
                  f.reset();
                }}
              >
                <input name="text" placeholder="コメントを追加" />
                <button>投稿</button>
              </form>
            </>
          ) : sheet === "その他" ? (
            <button
              onClick={() => {
                save(!saved);
                open("");
              }}
            >
              {saved ? "保存を解除" : "保存する"}
            </button>
          ) : (
            <p>デモ用の投稿です。外部への送信は行いません。</p>
          )}
        </div>
      )}
    </article>
  );
}
export function Reels({ home }: { home: () => void }) {
  return (
    <div className="screen reels">
      <div className="reelTitle">
        リール　<span>友達</span>
      </div>
      <div className="shorts">
        {clips.map((clip, id) => (
          <Reel key={clip.author} id={id} />
        ))}
      </div>
      <div className="tabs">
        <button aria-label="フィードに戻る" onClick={home}>
          <House />
        </button>
        <Clapperboard fill="white" stroke="black" size={28} />
        <Send />
        <Search />
        <i className="avatar">
          <div className="pic p2" />
        </i>
      </div>
    </div>
  );
}
