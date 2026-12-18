import { useState } from "react";
import { Share, Download } from "lucide-react";
import { strToU8, zipSync } from "fflate";
import type { capture } from "./capture";
import { tasks } from "./protocol";

type RecordData = ReturnType<typeof capture>["data"];
export function pack(data: RecordData) {
  const m = data.metadata;
  const name = "session-" + m.sessionId + ".json";
  const text = JSON.stringify(data);
  return {
    name,
    text,
    participant: m.participantId,
    complete: m.status === "completed",
    label: [
      m.hand === "LEFT" ? "左手" : "右手",
      tasks[m.task],
      m.status === "completed" ? "" : "（中断）",
    ].join(" "),
  };
}
export type Entry = ReturnType<typeof pack>;
function jsonFile(item: Entry) {
  return new File([item.text], item.name, { type: "application/json" });
}
function archive(items: Entry[]) {
  const bytes = zipSync(
    Object.fromEntries(items.map((item) => [item.name, strToU8(item.text)])),
    { level: 0 },
  );
  return new File(
    [new Uint8Array(bytes)],
    items[0].name.replace(".json", ".zip"),
    { type: "application/zip" },
  );
}
function save(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export function SharePanel({
  items,
  clear,
}: {
  items: Entry[];
  clear?: () => void;
}) {
  const [excluded, setExcluded] = useState(() =>
    items
      .filter((i) => !i.complete && items.some((x) => x.complete))
      .map((i) => i.name),
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const selected = items.filter((i) => !excluded.includes(i.name));
  async function share() {
    setBusy(true);
    setMessage("");
    try {
      if (!navigator.share || !navigator.canShare) {
        setMessage(
          "この環境では共有メニューを開けません。下の保存ボタンをご利用ください。",
        );
        return;
      }
      let files = selected.map(jsonFile);
      if (!navigator.canShare({ files })) files = [archive(selected)];
      if (!navigator.canShare({ files })) {
        setMessage(
          "ファイル共有に非対応です。保存後にファイルアプリから共有してください。",
        );
        return;
      }
      await navigator.share({ files });
      setMessage(
        "共有先でファイルをご確認ください。記録はこのページに残っています。",
      );
    } catch (error) {
      setMessage(
        error instanceof Error && error.name === "AbortError"
          ? "共有をキャンセルしました。"
          : "共有できませんでした。選択数を減らすか、保存してください。",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="sharePanel">
      <p>
        {items[0].participant} の記録　{items.length}件
      </p>
      {items.map((item, i) => (
        <label key={item.name}>
          <input
            type="checkbox"
            disabled={busy}
            checked={!excluded.includes(item.name)}
            onChange={(e) => {
              setMessage("");
              setExcluded(
                e.target.checked
                  ? excluded.filter((n) => n !== item.name)
                  : [...excluded, item.name],
              );
            }}
          />
          {i + 1}. {item.label}
        </label>
      ))}
      <button
        type="button"
        className="primary"
        disabled={busy || !selected.length}
        onClick={share}
      >
        <Share size={18} />
        選択した{selected.length}件を共有
      </button>
      <div role="status">{message}</div>
      <button
        type="button"
        disabled={busy || !selected.length}
        onClick={() =>
          save(
            selected.length === 1 ? jsonFile(selected[0]) : archive(selected),
          )
        }
      >
        <Download size={18} />
        {selected.length > 1 ? "ZIPを保存" : "JSONを保存"}
      </button>
      <p>
        次の収集にも記録を引き継ぎます。ページを閉じる・更新する前に共有または保存してください。
      </p>
      {clear && (
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            if (confirm("このページに残っている全記録を削除しますか？"))
              clear();
          }}
        >
          記録をクリア
        </button>
      )}
    </div>
  );
}
