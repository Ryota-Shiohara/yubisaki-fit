import { useState } from "react";
import {
  Aperture,
  Grid3X3,
  Images,
  RefreshCw,
  Sun,
  X,
  ZoomIn,
} from "lucide-react";

const zooms = [1, 1.5, 2];
type Shot = { scene: number; zoom: number; mono: boolean; bright: boolean };

function Preview({ shot }: { shot: Shot }) {
  return (
    <div
      className="finderImage"
      style={{
        transform: "scale(" + shot.zoom + ")",
        filter:
          "grayscale(" +
          Number(shot.mono) +
          ") brightness(" +
          (shot.bright ? 1.25 : 1) +
          ")",
      }}
    >
      <div className={"pic p" + shot.scene} />
    </div>
  );
}

export function CameraDemo() {
  const [shot, setShot] = useState<Shot>({
    scene: 0,
    zoom: 1,
    mono: false,
    bright: false,
  });
  const [grid, setGrid] = useState(false);
  const [last, save] = useState<Shot | null>(null);
  const [count, setCount] = useState(0);
  const [review, show] = useState(false);
  const nextZoom = zooms[(zooms.indexOf(shot.zoom) + 1) % zooms.length];
  return (
    <div className="screen cameraDemo">
      <div className="finder">
        <Preview shot={review && last ? last : shot} />
        {grid && !review && <div className="thirds" />}
        {count > 0 && !review && <div key={count} className="blink" />}
        {!review && (
          <>
            <span className="lensInfo">{shot.zoom}×</span>
            <div className="lensTools" role="group" aria-label="撮影設定">
              <button
                aria-label="グリッド"
                aria-pressed={grid}
                onClick={() => setGrid(!grid)}
              >
                <Grid3X3 />
              </button>
              <button
                aria-label="モノクロ"
                aria-pressed={shot.mono}
                onClick={() => setShot({ ...shot, mono: !shot.mono })}
              >
                <Aperture />
              </button>
              <button
                aria-label="明るくする"
                aria-pressed={shot.bright}
                onClick={() => setShot({ ...shot, bright: !shot.bright })}
              >
                <Sun />
              </button>
              <button
                aria-label={nextZoom + "倍にズーム"}
                onClick={() => setShot({ ...shot, zoom: nextZoom })}
              >
                <ZoomIn />
              </button>
            </div>
          </>
        )}
      </div>
      <div className="cameraBase">
        {review ? (
          <button onClick={() => show(false)}>
            <X size={18} />
            撮影に戻る
          </button>
        ) : (
          <>
            <button
              className="capture"
              aria-label="シャッター"
              onClick={() => {
                save(shot);
                setCount(count + 1);
              }}
            />
            <button
              className="scenes"
              aria-label="風景を切り替える"
              onClick={() => setShot({ ...shot, scene: (shot.scene + 1) % 3 })}
            >
              <RefreshCw />
            </button>
            <button
              className="lastShot"
              disabled={!last}
              aria-label="最後の写真を見る"
              onClick={() => show(true)}
            >
              {last ? <Preview shot={last} /> : <Images />}
            </button>
          </>
        )}
      </div>
      <div className="cameraCaption" aria-live="polite">
        {review ? "最後の写真" : "撮影デモ"}　·　{count}枚
      </div>
    </div>
  );
}
