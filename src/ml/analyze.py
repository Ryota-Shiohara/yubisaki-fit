"""Explore Yubisaki Fit v1 sessions without uploading participant data."""
import argparse
import csv
import json
import re
from collections import defaultdict
from datetime import datetime
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
HANDS = ("LEFT", "RIGHT")
TASKS = {"tap": "タップ", "swipe": "スワイプ", "still": "静止"}
AXES = ["acc_" + x for x in "xyz"] + ["gravity_" + x for x in "xyz"] + [
    group + "_" + axis for group in ("gyro", "angle") for axis in ("alpha", "beta", "gamma")
]
NAN = float("nan")


def write_table(path, rows):
    if not rows:
        return
    with path.open("w", encoding="utf-8-sig", newline="") as out:
        writer = csv.DictWriter(out, fieldnames=list(dict.fromkeys(k for row in rows for k in row)))
        writer.writeheader()
        for row in rows:
            writer.writerow({k: "" if isinstance(v, float) and not np.isfinite(v) else v
                             for k, v in row.items()})


def streams(data):
    motion = np.asarray([[e["t"], *e["acceleration"], *e["gravity"], *e["rotation"]]
                         for e in data["motion"]], float).reshape(-1, 10)
    pose = np.asarray([[e["t"], *e["v"]] for e in data["orientation"]], float).reshape(-1, 4)
    for array in (motion, pose):
        if not np.isfinite(array[:, 0]).all() or (np.diff(array[:, 0]) < 0).any():
            raise ValueError("受信時刻が不正です")
    return {"motion": (motion, AXES[:9]), "orientation": (pose, AXES[9:])}


def quality(data, signals):
    m = data["metadata"]
    row = {key: m.get(key) for key in ("participantId", "sessionId", "startedAt", "task", "hand",
                                       "device", "os", "condition", "viewport", "status")}
    row.update(trials=len(data["trials"]), used=0)
    for name, (a, axes) in signals.items():
        dt = np.diff(a[:, 0])
        row[name + "_events"] = len(a)
        row[name + "_hz"] = 1000 / dt.mean() if dt.size and dt.mean() > 0 else NAN
        row[name + "_max_gap_ms"] = dt.max() if dt.size else NAN
        row[name + "_interval_sd_ms"] = dt.std() if dt.size else NAN
        for key, values in zip(axes, a[:, 1:].T):
            row[key + "_valid"] = int(np.isfinite(values).sum())
    return row


def gesture(events, viewport):
    times = np.array([e["t"] for e in events])
    xy = np.array([[e["x"], e["y"]] for e in events], float)
    delta = xy[-1] - xy[0]
    distance = np.linalg.norm(delta)
    duration = times[-1] - times[0]
    length = np.linalg.norm(np.diff(xy, axis=0), axis=1).sum()
    # Signed displacement from the start-end line, in screen coordinates.
    rel = xy - xy[0]
    deviation = (delta[0]*rel[:, 1] - delta[1]*rel[:, 0]) / distance if distance else None
    features = dict(start_x=xy[0, 0]/viewport[0], start_y=xy[0, 1]/viewport[1],
                    dx_px=delta[0], dy_px=delta[1], duration_ms=duration, path_px=length,
                    speed_px_s=1000*length/duration if duration > 0 else NAN,
                    path_ratio=length/distance if distance else NAN,
                    bend_px=deviation[1:-1].mean() if distance and len(xy) > 2 else NAN)
    return features, xy / viewport


def describe(row, name, t, y, tap):
    valid = np.isfinite(y)
    row[name + "_n"] = int(valid.sum())
    # Heading wraps at 360 degrees. Do not use absolute compass direction as a feature.
    if name == "angle_alpha":
        return
    for suffix, fn in (("mean", np.mean), ("sd", np.std), ("min", np.min), ("max", np.max)):
        row[name + "_" + suffix] = fn(y[valid]) if valid.any() else NAN
    if tap:
        pre, post = y[valid & (t < 0)], y[valid & (t >= 0)]
        row[name + "_delta"] = post.mean()-pre.mean() if min(len(pre), len(post)) >= 2 else NAN
    if name.startswith("gyro_"):
        # Do not bridge missing values or long gaps. Report only contiguous windows.
        ok = len(t) >= 2 and valid.all() and np.diff(t).max() <= 100
        row[name + "_deg"] = np.trapezoid(y, t/1000) if ok else NAN


def extract(data, features, waves, paths):
    m = data["metadata"]
    task, hand = m["task"], m["hand"]
    signals = streams(data)
    report = quality(data, signals)
    if task not in TASKS or hand not in HANDS or m["status"] != "completed":
        return report
    touches = defaultdict(list)
    for e in data["touch"]:
        touches[e["trialId"]].append(e)
    for tr in data["trials"]:
        if tr["success"] is not True or tr["hand"] != hand:
            continue
        row = {key: m[key] for key in ("participantId", "sessionId", "task", "hand")}
        row.update(trialId=tr["trialId"], target=tr["target"])
        if task == "still":
            anchor, start, end = tr["start"], 0, tr["end"]-tr["start"]
        else:
            events = touches[tr["trialId"]]
            if (len(events) < 2 or events[0]["type"] != "pointerdown"
                    or events[-1]["type"] != "pointerup"
                    or any(e["type"] != "pointermove" for e in events[1:-1])
                    or len({e["pointerId"] for e in events}) != 1):
                continue
            anchor = events[0]["t"]
            values, path = gesture(events, m["viewport"])
            row.update(values)
            if task == "swipe":
                paths.append((hand, tr["target"], path))
            start, end = (-200, 300) if task == "tap" else (0, values["duration_ms"])
        row.update(anchor_ms=anchor, window_ms=end-start)
        for stream, (a, axes) in signals.items():
            rel = a[:, 0]-anchor
            mask = (rel >= start) & (rel <= end)
            t = rel[mask]
            if task == "tap":
                row[stream + "_before"] = int((t < 0).sum())
                row[stream + "_after"] = int((t >= 0).sum())
            for axis, y in zip(axes, a[mask, 1:].T):
                describe(row, axis, t, y, task == "tap")
                # 25 ms bins for taps, 100 ms for still, 20 phase bins for swipes.
                if task == "swipe" and end <= 0:
                    continue
                width = {"tap": 25, "still": 100, "swipe": end/20}[task]
                bins = np.floor((t-start)/width).astype(int)
                if task != "still":
                    bins = np.minimum(bins, 19)
                for b in np.unique(bins):
                    valid = y[(bins == b) & np.isfinite(y)]
                    if valid.size:
                        waves[task, axis, hand, int(b)].append(float(valid.mean()))
        features.append(row)
        report["used"] += 1
    return report


def compare(rows, details=None):
    """Compare only shared targets. Weight each common target equally."""
    results = []
    for task in TASKS:
        subset = [r for r in rows if r["task"] == task]
        if not subset:
            continue
        for key in subset[0]:
            if key in {"participantId","sessionId","task","hand","trialId","target",
                       "anchor_ms","window_ms"} or key.endswith(("_n","_before","_after")):
                continue
            groups = {h: defaultdict(list) for h in HANDS}
            for r in subset:
                if np.isfinite(r[key]):
                    groups[r["hand"]][r["target"]].append(r[key])
            common = groups["LEFT"].keys() & groups["RIGHT"].keys()
            if not common:
                continue
            if details is not None:
                for target in sorted(common):
                    left, right = [groups[h][target] for h in HANDS]
                    details.append(dict(task=task, target=target, feature=key,
                                        left_n=len(left), right_n=len(right),
                                        left=np.mean(left), right=np.mean(right),
                                        right_minus_left=np.mean(right)-np.mean(left)))
            means = {}
            for h in HANDS:
                means[h] = np.mean([np.mean(groups[h][i]) for i in common])
            results.append(dict(task=task, feature=key, common_targets=len(common),
                                left=means["LEFT"], right=means["RIGHT"],
                                right_minus_left=means["RIGHT"]-means["LEFT"]))
    return results


def run(source, output):
    from charts import draw
    sessions = defaultdict(list)
    seen = set()
    for file in sorted(source.rglob("*.json")):
        try:
            data = json.loads(file.read_text(encoding="utf-8-sig"))
            m = data["metadata"]
            pid, sid = m["participantId"], m["sessionId"]
            if not re.fullmatch(r"[a-zA-Z0-9_]{1,32}", pid) or m["schemaVersion"] != 1 or m["timeUnit"] != "ms":
                raise ValueError("JSON v1、ms、匿名IDを確認してください")
            if sid in seen:
                print("重複を除外:", file.name)
                continue
            sessions[pid].append(data)
            seen.add(sid)
        except (ValueError, KeyError, TypeError) as exc:
            print("読み込み対象外:", file.name, exc)
    if not sessions:
        raise SystemExit(f"{source} に収集JSONがありません")
    for pid, datasets in sessions.items():
        folder = output / ("participant_" + pid)
        folder.mkdir(parents=True, exist_ok=False)
        rows, paths, waves = [], [], defaultdict(list)
        reports = [extract(d, rows, waves, paths) for d in datasets]
        write_table(folder / "quality.csv", reports)
        write_table(folder / "features.csv", rows)
        details = []
        write_table(folder / "comparison.csv", compare(rows, details))
        write_table(folder / "by_target.csv", details)
        draw(folder, pid, rows, paths, waves, reports)
        print(f"{pid}: {len(rows)} 試行 / {len(reports)} セッション → {folder / 'index.html'}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", nargs="?", type=Path, default=ROOT / "data/raw")
    parser.add_argument("--out", type=Path, default=ROOT / "data/processed")
    args = parser.parse_args()
    run(args.source, args.out / datetime.now().strftime("%Y%m%d_%H%M%S_%f"))
