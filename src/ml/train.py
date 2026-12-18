"""Exploratory grip classification. Hold out entire targets, not random trials."""
import argparse
from collections import defaultdict
from datetime import datetime
import json
from pathlib import Path

import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, precision_recall_fscore_support
from sklearn.model_selection import LeaveOneGroupOut
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

from analyze import ROOT, extract, write_table


def read_sessions(folder):
    datasets = defaultdict(list)
    seen = set()
    for path in sorted(folder.rglob("*.json")):
        data = json.loads(path.read_text(encoding="utf-8-sig"))
        meta = data["metadata"]
        task = meta["task"]
        if task not in ("tap", "swipe") or meta["sessionId"] in seen:
            continue
        if meta["schemaVersion"] != 1 or meta["timeUnit"] != "ms":
            raise ValueError(f"Unsupported schema: {path.name}")
        seen.add(meta["sessionId"])
        extract(data, datasets[task], defaultdict(list), [])
    return datasets


def feature_sets(task):
    # Whitelist only quantities observable during inference.
    def signals(prefix, axes):
        return [f"{prefix}_{axis}_{stat}" for axis in axes
                for stat in (["mean", "sd", "min", "max"] +
                             (["delta"] if task == "tap" else []))]

    pose = ["angle_gamma_mean", "angle_beta_mean", "angle_gamma_sd", "angle_beta_sd"]
    accel = signals("acc", "xyz")
    gyro = signals("gyro", ("alpha", "beta", "gamma")) + [
        f"gyro_{axis}_deg" for axis in ("alpha", "beta", "gamma")]
    touch = ["start_x", "start_y", "duration_ms", "dx_px", "dy_px", "path_px"]
    if task == "swipe":
        touch += ["speed_px_s", "path_ratio", "bend_px"]
    sensors = pose + signals("gravity", "xyz") + accel + gyro
    return {"pose": pose, "touch": touch, "accel": accel, "gyro": gyro,
            "sensors": sensors, "all": sensors + touch}


def estimator(name):
    classifiers = {
        "LR": LogisticRegression(max_iter=2000),
        "SVM": SVC(kernel="rbf"),
        "RF": RandomForestClassifier(n_estimators=100, min_samples_leaf=2, random_state=42),
    }
    return make_pipeline(SimpleImputer(strategy="median", keep_empty_features=True),
                         StandardScaler(), classifiers[name])


def metrics(y, pred):
    p, r, f, _ = precision_recall_fscore_support(y, pred, labels=[0, 1], zero_division=0)
    ll, lr, rl, rr = confusion_matrix(y, pred, labels=[0, 1]).ravel()
    return dict(accuracy=accuracy_score(y, pred), macro_f1=f.mean(),
                precision_left=p[0], recall_left=r[0], f1_left=f[0],
                precision_right=p[1], recall_right=r[1], f1_right=f[1],
                left_left=ll, left_right=lr, right_left=rl, right_right=rr)


def export_model(folder, task, keys, x, y):
    # Fixed choice before comparing metrics. Refit on all data for future sessions.
    model = estimator("LR").fit(x, y)
    impute, scale, clf = model.steps[0][1], model.steps[1][1], model.steps[2][1]
    payload = dict(version=1, task=task, features=keys, classes=["LEFT", "RIGHT"],
                   median=impute.statistics_.tolist(), mean=scale.mean_.tolist(),
                   scale=scale.scale_.tolist(), weights=clf.coef_[0].tolist(),
                   intercept=float(clf.intercept_[0]), training_rows=len(y))
    path = folder / f"{task}_lr.json"
    path.write_text(json.dumps(payload, indent=2, allow_nan=False), encoding="utf-8")
    loaded = json.loads(path.read_text(encoding="utf-8"))
    probabilities = np.array([predict_right(loaded, dict(zip(keys, row))) for row in x])
    np.testing.assert_allclose(probabilities, model.predict_proba(x)[:, 1], atol=1e-10)


def predict_right(model, row):
    values = np.array([row[k] for k in model["features"]], dtype=float)
    values = np.where(np.isnan(values), model["median"], values)
    z = (values - model["mean"]) / model["scale"]
    score = z @ model["weights"] + model["intercept"]
    return float(np.exp(-np.logaddexp(0, -score)))


def run(source, folder):
    datasets = read_sessions(source)
    folder.mkdir(parents=True, exist_ok=False)
    scores, predictions, per_target = [], [], []
    for task, rows in datasets.items():
        if not rows:
            continue
        y = np.array([int(row["hand"] == "RIGHT") for row in rows])
        targets = np.array([row["target"] for row in rows])
        if len(set(targets)) < 2 or any(len(set(y[targets == t])) < 2 for t in set(targets)):
            raise ValueError(f"{task}: 各目標に左右の成功試行が必要です")
        splits = list(LeaveOneGroupOut().split(targets, y, targets))
        print(task, "trials", len(rows), "folds", len(splits))
        for group, keys in feature_sets(task).items():
            x = np.array([[row[k] for k in keys] for row in rows], float)
            if not np.isfinite(x).any(axis=1).all():
                raise ValueError(f"{task}/{group}: 特徴量がすべて欠損した試行があります")
            for name in ("LR", "SVM", "RF"):
                pred = np.full(len(rows), -1)
                for train, test in splits:
                    pred[test] = estimator(name).fit(x[train], y[train]).predict(x[test])
                    if group == "all":
                        per_target.append(dict(task=task, model=name, target=targets[test[0]],
                                               n=len(test), **metrics(y[test], pred[test])))
                result = metrics(y, pred)
                scores.append(dict(task=task, inputs=group, model=name, n=len(y), **result))
                if group == "all":
                    for row, guess in zip(rows, pred):
                        predictions.append(dict(task=task, model=name, session=row["sessionId"],
                                                trial=row["trialId"], target=row["target"],
                                                actual=row["hand"], predicted=["LEFT","RIGHT"][guess]))
            print(group, *(f"{s['accuracy']:.1%}" for s in scores[-3:]))
            if group == "all":
                export_model(folder, task, keys, x, y)
    if not scores:
        raise ValueError("完了したタップまたはスワイプの左右データが必要です")
    write_table(folder / "scores.csv", scores)
    write_table(folder / "predictions.csv", predictions)
    write_table(folder / "targets.csv", per_target)
    print(folder)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, nargs="?", default=ROOT / "data/raw/round01")
    args = parser.parse_args()
    run(args.source, ROOT / "data/processed" / datetime.now().strftime("models_%Y%m%d_%H%M%S"))
