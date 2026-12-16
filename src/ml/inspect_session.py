"""収集JSONのラベル、受信状況、試行数を確認する。"""
import argparse
import json
from pathlib import Path


def inspect_session(path: Path) -> None:
    data = json.loads(path.read_text(encoding="utf-8"))
    meta = data["metadata"]
    if meta["schemaVersion"] != 1:
        raise ValueError("未対応のスキーマです")
    trials = data["trials"]
    for stream in ("motion", "orientation", "touch", "actions"):
        last = 0
        for event in data[stream]:
            if not last <= event["t"] <= meta["duration"]:
                raise ValueError(f"{stream} の受信時刻が不正です")
            last = event["t"]
    for i, trial in enumerate(trials, 1):
        if trial["trialId"] != i or not 0 <= trial["start"] <= trial["end"] <= meta["duration"]:
            raise ValueError(f"試行 {i} のIDまたは時刻が不正です")
        expected = None if meta["task"] == "change" else meta["hand"]
        if trial["hand"] != expected:
            raise ValueError(f"試行 {i} の操作手が一致しません")
    success = sum(t["success"] is True for t in trials)
    print(meta["sessionId"], meta["task"], meta["hand"], meta["status"])
    print(f"成功 {success}/{len(trials)} 試行、タッチイベント {len(data['touch'])} 件")
    for name, key in (("motion", "validMotion"), ("orientation", "validOrientation")):
        print(f"{name} 有効 {meta[key]}/{len(data[name])} 件")
        if not meta[key]:
            print(f"注意: {name} の有効データがありません")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", type=Path)
    inspect_session(parser.parse_args().file)
