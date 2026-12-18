import json
import tempfile
import unittest
from pathlib import Path

import numpy as np

from collections import defaultdict
from analyze import run, extract, compare


def synthetic(task, hand):
    sign = 1 if hand == "RIGHT" else -1
    count = {"tap":60, "swipe":40, "still":1}[task]
    trials, events = [], []
    for i in range(count):
        t = 1000 + 1100*i
        end = t + {"tap":120,"swipe":350,"still":20000}[task]
        target = None if task=="still" else i % (12 if task=="tap" else 4)
        trials.append(dict(trialId=i+1,start=t-100 if task!="still" else t,end=end,
                           target=target,hand=hand,success=True))
        if task=="still":
            continue
        dx,dy = [(0,-110),(110,0),(0,110),(-110,0)][i%4] if task=="swipe" else (0,0)
        for j in range(11):
            p = j/10
            events.append(dict(trialId=i+1,t=t+p*(end-t),pointerId=1,
                               type="pointerdown" if j==0 else "pointerup" if j==10 else "pointermove",
                               x=180+p*dx+sign*12*np.sin(p*np.pi),y=390+p*dy))
    motion,orientation=[],[]
    for t in np.arange(0,end+500,1000/36.3):
        x=sign*np.sin(t/60)
        motion.append(dict(t=t,acceleration=[x,0,None],gravity=[sign*3,x,9],
                           rotation=[x,x*2,x*3]))
        orientation.append(dict(t=t,v=[0,25,sign*10+x]))
    return dict(metadata=dict(schemaVersion=1,timeUnit="ms",hand=hand,task=task,viewport=[375,812],
                              participantId="SYNTHETIC",sessionId=hand+task,status="completed"),
                touch=events,trials=trials,motion=motion,orientation=orientation)


class Tests(unittest.TestCase):
    def test_extract(self):
        rows=[]
        for hand in ("LEFT","RIGHT"):
            d=synthetic("tap",hand)
            d["trials"][0]["success"]=False
            report=extract(d,rows,defaultdict(list),[])
            self.assertAlmostEqual(report["motion_hz"],36.3)
            self.assertEqual(report["used"],59)
            self.assertTrue(np.isnan(rows[-1]["acc_z_mean"]))
            self.assertIn(rows[-1]["motion_before"],(7,8))
            self.assertIn(rows[-1]["motion_after"],(10,11))
        result=next(r for r in compare(rows) if r["feature"]=="gravity_x_mean")
        self.assertAlmostEqual(result["right_minus_left"],6)
        self.assertEqual(result["common_targets"],12)

    def test_partial(self):
        d=synthetic("swipe","LEFT")
        d["orientation"]=[]
        rows=[]
        extract(d,rows,defaultdict(list),[])
        self.assertEqual(compare(rows),[])
        self.assertTrue(np.isnan(rows[0]["angle_beta_mean"]))
        d["metadata"]["status"]="interrupted"
        self.assertEqual(extract(d,rows,defaultdict(list),[])["used"],0)

    def test_html(self):
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory)
            for hand in ("LEFT","RIGHT"):
                for task in ("tap","swipe","still"):
                    (root/(hand+task+".json")).write_text(json.dumps(synthetic(task,hand)))
            run(root,root/"out")
            folder=root/"out/participant_SYNTHETIC"
            self.assertEqual(len(list(folder.glob("*.png"))),7)
            self.assertEqual(len((folder/"features.csv").read_text().splitlines()),203)
            self.assertTrue((folder/"index.html").exists())


if __name__=="__main__":
    unittest.main()
