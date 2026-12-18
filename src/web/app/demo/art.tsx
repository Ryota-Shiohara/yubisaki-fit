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
          <path
            d="M6 5h19v16H6zM7 25h14v21H7zM34 6h23v27H34zM38 37h21v9H38z"
            fill="#d6d5d0"
          />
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
