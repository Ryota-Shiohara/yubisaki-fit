"""Evaluate a frozen prototype on separate collection sessions."""
import argparse
import csv
import json
from datetime import datetime
from pathlib import Path

from analyze import write_table
from train import metrics, predict_right, read_sessions


def evaluate(folder, source):
    with (folder / "predictions.csv").open(encoding="utf-8-sig") as stream:
        seen = {r["session"] for r in csv.DictReader(stream)}
    results = []
    for task, rows in read_sessions(source).items():
        if not rows:
            continue
        if any(r["sessionId"] in seen for r in rows):
            raise ValueError("学習済みセッションが含まれています。新しい収集回だけを指定してください")
        model = json.loads((folder / f"{task}_lr.json").read_text(encoding="utf-8"))
        y = [int(r["hand"] == "RIGHT") for r in rows]
        if len(set(y)) < 2:
            raise ValueError(f"{task}: 左右両方のデータが必要です")
        if any(not r["gravity_x_n"] or not r["angle_gamma_n"] for r in rows):
            raise ValueError(f"{task}: 重力込み加速度Xまたは姿勢γの欠損を確認してください")
        pred = [int(predict_right(model, r) > 0.5) for r in rows]
        results.append(dict(task=task, n=len(y), **metrics(y, pred)))
    if not results:
        raise ValueError("新しい完了セッションがありません")
    for row in results:
        print(row["task"], row["n"], f'{row["accuracy"]:.1%}')
    write_table(folder / datetime.now().strftime("holdout_%Y%m%d_%H%M%S.csv"), results)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("source", type=Path)
    args = parser.parse_args()
    evaluate(args.folder, args.source)
