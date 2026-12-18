export function Coast({
  scene = 0,
  progress = 0,
}: {
  scene?: number;
  progress?: number;
}) {
  const [sky, haze, sun, sea, deep] = [
    ["#5c9ad4", "#ffe8b3", "#fff7cc", "#39a5af", "#074456"],
    ["#865887", "#ffc392", "#ffebac", "#af6b82", "#382c51"],
    ["#052651", "#4278ac", "#ffeac3", "#235487", "#0a1a36"],
  ][scene % 3];
  return (
    <svg
      viewBox="0 0 400 360"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="海辺の灯台とヨット"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor={sky} />
          <stop offset="1" stopColor={haze} />
        </linearGradient>
        <linearGradient id="sea" x2="0" y2="1">
          <stop stopColor={sea} />
          <stop offset="1" stopColor={deep} />
        </linearGradient>
      </defs>
      <path fill="url(#sky)" d="M0 0H400V220H0Z" />
      <circle cx="122" cy={115 + progress * 65} r="42" fill={sun} />
      <path
        fill={deep}
        opacity=".32"
        d="M0 165L46 140L92 176L113 169L175 198L250 160L290 167L400 94V230H0Z"
      />
      <path fill={deep} opacity=".6" d="M0 158L64 181L83 178L154 213H0Z" />
      <path fill="url(#sea)" d="M0 206H400V360H0Z" />
      {Array.from({ length: 80 }, (_, i) => (
        <path
          key={i}
          stroke={sun}
          strokeOpacity={i % 3 ? ".56" : ".18"}
          strokeWidth={(i % 3) + 1}
          d={
            "M" +
            (i % 3 ? 122 + Math.sin(i) * i * 0.67 : (i * 47) % 400) +
            " " +
            (207 + i * 1.96) +
            "h" +
            (7 + (i % 23))
          }
        />
      ))}
      <path
        fill={deep}
        d="M400 158L354 165L335 184L288 185L257 198L225 210L281 222L310 250L400 263Z"
      />
      <path fill="#fcf3da" d="M302 119H323L329 186H296Z" />
      <path
        fill="#e45037"
        d="M300 143H325L327 160H298ZM295 111L312 99L330 111ZM295 118H330V124H295Z"
      />
      <path
        stroke={deep}
        strokeWidth="3"
        d="M303 110V120M322 110V120M312 100V92M311 129V136M311 171V185"
      />
      <g transform={"translate(" + (progress * 245 - 12) + " 0)"}>
        <path fill="#fff6de" d="M76 209V265H47ZM80 223L99 263H80Z" />
        <path fill={deep} d="M42 268H104L94 276H53Z" />
      </g>
      <path
        fill={deep}
        d="M400 246Q337 281 308 267L239 316L204 316L161 360H400Z"
      />
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          transform={
            "translate(" + (170 + i * 25) + " " + (100 - (i % 2) * 13) + ")"
          }
          d="M0 0q6 0 10 5q4 -6 10 -6"
          fill="none"
          stroke={deep}
          strokeWidth="2"
        />
      ))}
    </svg>
  );
}
export function Headset({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 360 270" role="img" aria-label="ワイヤレスヘッドホン">
      <defs>
        <linearGradient id="metal">
          <stop stopColor="#111827" />
          <stop offset=".25" stopColor={color} />
          <stop offset=".76" stopColor={color} />
          <stop offset="1" stopColor="#111827" />
        </linearGradient>
      </defs>
      <ellipse cx="180" cy="246" rx="115" ry="9" fill="#112233" opacity=".09" />
      <g transform="rotate(-18 180 135)">
        <path
          d="M76 153C45 -12 314 -12 284 153"
          fill="none"
          stroke="url(#metal)"
          strokeWidth="27"
          strokeLinecap="round"
        />
        {[0, 1].map((i) => (
          <g key={i} transform={i ? "translate(360 0) scale(-1 1)" : ""}>
            <rect
              x="55"
              y="131"
              width="75"
              height="102"
              rx="34"
              fill="url(#metal)"
            />
            <rect
              x="98"
              y="120"
              width="43"
              height="119"
              rx="20"
              fill="#262933"
            />
            <rect x="65" y="113" width="22" height="76" rx="11" fill={color} />
            <circle cx="76" cy="177" r="5" fill="#ffffff88" />
          </g>
        ))}
      </g>
    </svg>
  );
}
export function City({ zoom, route }: { zoom: number; route: boolean }) {
  return (
    <svg
      viewBox="0 0 360 410"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="海岸公園周辺の架空の地図"
    >
      <defs>
        <pattern
          id="blocks"
          patternUnits="userSpaceOnUse"
          width="66"
          height="54"
          patternTransform="rotate(-20)"
        >
          <rect width="66" height="54" fill="#fff" />
          <rect x="3" y="3" width="60" height="48" rx="4" fill="#e6e4df" />
          <path d="M30 0V54" stroke="white" strokeWidth="3" />
        </pattern>
      </defs>
      <g
        transform={
          "translate(180 205) scale(" + zoom + ") translate(-180 -205)"
        }
      >
        <rect
          x="-400"
          y="-400"
          width="1200"
          height="1200"
          fill="url(#blocks)"
        />
        <path d="M-300 580Q55 227 182 314T580 139V800H-300Z" fill="#92d4fa" />
        <path fill="#a6dfb0" d="M108 109L248 61L276 165L147 203Z" />
        <path
          stroke="#fff"
          strokeWidth="14"
          fill="none"
          d="M-200 358L600 68M-80 -300L226 542"
        />
        <path
          d="M66 284L47 232L175 186L159 143"
          stroke={route ? "#245fe9" : "white"}
          strokeWidth="7"
          fill="none"
          strokeLinejoin="round"
        />
        <circle
          cx="66"
          cy="284"
          r="10"
          fill="#2a71fa"
          stroke="white"
          strokeWidth="4"
        />
        <path d="M159 148Q126 111 159 106Q192 111 159 148" fill="#d73342" />
        <circle cx="159" cy="120" r="6" fill="white" />
        <g fill="#324f5d" fontSize="13" fontWeight="700">
          <text x="180" y="135">
            海岸公園
          </text>
          <text x="54" y="91">
            港町駅
          </text>
          <text x="220" y="255">
            美術館
          </text>
          <text x="86" y="290">
            現在地
          </text>
        </g>
      </g>
    </svg>
  );
}
