"""Train one task-independent classifier. Requires Node 24 and scikit-learn."""
import json
import subprocess
from collections import Counter
from pathlib import Path

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import balanced_accuracy_score, confusion_matrix

ROOT = Path(__file__).resolve().parents[2]
WEB = ROOT / "src/web"


def replay(files, model=None):
    command = ["node", "--experimental-strip-types", "replay.mjs"]
    if model:
        command.append(str(model))
    return json.loads(subprocess.check_output(
        command, cwd=WEB, input=json.dumps([str(p) for p in files]), text=True))


def matrix(rows, keys):
    return np.array([[r["row"][key] for key in keys] for r in rows])


def fit(rows, keys):
    x = matrix(rows, keys)
    y = np.array([r["hand"] == "RIGHT" for r in rows])
    counts = Counter(r["session"] for r in rows)
    weights = np.array([1 / counts[r["session"]] for r in rows])
    weights /= weights.mean()
    scale = np.maximum(.03, np.sqrt(np.average(x*x, axis=0, weights=weights)))
    x = np.clip(x/scale, -3, 3)
    # Constrain predictions on mirror images to be complementary.
    clf = LogisticRegression(C=.15, fit_intercept=False).fit(x, y, sample_weight=weights)
    return clf, scale


def evaluate(train, test, keys, name):
    if not train or not test:
        return
    assert not {r["session"] for r in train} & {r["session"] for r in test}
    clf, scale = fit(train, keys)
    for task in sorted({r["task"] for r in test}):
        rows = [r for r in test if r["task"] == task]
        y = np.array([r["hand"] == "RIGHT" for r in rows])
        if len(set(y)) != 2:
            continue
        p = clf.predict_proba(np.clip(matrix(rows, keys)/scale,-3,3))[:,1]
        high = np.maximum(p,1-p) >= .85
        print(name, task, len(y), 'balanced', round(balanced_accuracy_score(y,p>.5),3),
              'matrix', confusion_matrix(y,p>.5).tolist(), 'high', round(high.mean(),3),
              'high_correct', round(((p[high]>.5)==y[high]).mean(),3) if high.any() else '-')
        for session in sorted(set(r["session"] for r in rows)):
            pairs = [(r["end"], v) for r, v in zip(rows, p) if r["session"] == session]
            hand = next(r["hand"] for r in rows if r["session"] == session)
            streak, last, first, errors = 0, -1, None, 0
            for end, value in pairs:
                if end - last > 1000:
                    streak = 0
                last = end
                confidence = value if hand == "RIGHT" else 1 - value
                if confidence >= .85:
                    streak = max(streak, 0) + 1
                elif confidence <= .15:
                    streak = min(streak, 0) - 1
                else:
                    streak = 0
                if streak == 3 and first is None:
                    first = (end - pairs[0][0] + 1500) / 1000
                errors += int(streak == -3)
            print(" ", hand, "first_correct_s", first, "wrong_runs", errors)


def main():
    files = sorted((ROOT/'data/raw').rglob('*.json'))
    replayed = replay(files)
    rows = replayed["rows"]
    if not rows:
        raise ValueError("No usable sensor windows")
    keys = list(rows[0]["row"])
    rounds = {}
    for file in files:
        sid = json.loads(file.read_text(encoding='utf-8-sig'))["metadata"]["sessionId"]
        if sid in rounds:
            raise ValueError("Duplicate session")
        rounds[sid] = file.parent.name
    for group in sorted(set(rounds.values())):
        evaluate([r for r in rows if rounds[r["session"]]!=group],
                 [r for r in rows if rounds[r["session"]]==group],keys,'test-'+group)
    for task in sorted({r["task"] for r in rows}):
        evaluate([r for r in rows if r["task"]!=task],
                 [r for r in rows if r["task"]==task],keys,'unseen-task')
    clf, scale = fit(rows, keys)
    model = dict(version=1,window=replayed["window"],step=replayed["step"],features=keys,
                 scale=scale.tolist(), weights=clf.coef_[0].tolist(), intercept=0)
    output = ROOT/'data/processed/grip-model.json'
    output.parent.mkdir(parents=True,exist_ok=True)
    output.write_text(json.dumps(model,indent=2,allow_nan=False)+'\n', encoding='utf-8')
    browser = replay(files,output)["rows"]
    np.testing.assert_allclose([r["probability"] for r in browser],
        clf.predict_proba(np.clip(matrix(rows,keys)/scale,-3,3))[:,1],atol=1e-10)
    print("Verified", len(rows), "windows", len(set(r["session"] for r in rows)), "sessions")
    print(dict(zip(keys,np.round(clf.coef_[0],2).tolist())))


if __name__ == "__main__":
    main()
