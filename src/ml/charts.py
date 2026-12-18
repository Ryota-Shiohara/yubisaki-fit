"""Local, offline figures. No CDN or external fonts."""
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager
from matplotlib.lines import Line2D

COLORS = {"LEFT": "#00796b", "RIGHT": "#c84b19"}
LABELS = {"LEFT": "左手", "RIGHT": "右手"}
TASK = {"tap": "タップ", "swipe": "スワイプ", "still": "静止"}
CHANNELS = [("acc", "加速度  m/s²", "xyz"), ("gravity", "重力込み加速度  m/s²", "xyz"),
            ("gyro", "角速度  °/s", ["alpha","beta","gamma"]),
            ("angle", "姿勢  °", ["beta","gamma"])]
for font in ("Yu Gothic", "Meiryo", "Hiragino Sans", "Noto Sans CJK JP", "IPAexGothic"):
    if font in font_manager.get_font_names():
        plt.rcParams["font.family"] = font
        break
plt.rcParams.update({"axes.spines.top": False, "axes.spines.right": False,
                     "axes.edgecolor": "#a6b8ba", "axes.unicode_minus": False,
                     "axes.titlelocation": "left", "text.color": "#132e3a"})


def save(fig, folder, name, title):
    fig.suptitle(title, x=.05, ha="left", weight="bold", fontsize=16)
    handles = [Line2D([], [], color=c, lw=3, label=LABELS[h]) for h,c in COLORS.items()]
    fig.legend(handles=handles, loc="upper right", ncol=2, frameon=False)
    fig.tight_layout(rect=(.01,.01,.99,.96))
    fig.savefig(folder / name, dpi=120)
    plt.close(fig)


def wave_plot(folder, task, waves):
    fig, grid = plt.subplots(4,3,figsize=(13,10))
    scale, offset, label = {"tap": (25,-200,"接触開始からの時間 (ms)"),
                            "swipe": (5,0,"操作の進行率 (%)"),
                            "still": (.1,0,"静止開始からの時間 (秒)")}[task]
    for axes, (group, unit, names) in zip(grid, CHANNELS):
        for ax, name in zip(axes,names):
            ax.set_title(unit+"   /   "+name, fontsize=11)
            ax.grid(alpha=.2)
            if task=="tap":
                ax.axvline(0, color="#556977", ls=":", lw=1)
            found = False
            for hand,color in COLORS.items():
                values = [waves.get((task,group+"_"+name,hand,b),[])
                          for b in range(200 if task=="still" else 20)]
                x = (np.arange(len(values))+.5)*scale+offset
                if not any(values):
                    continue
                found = True
                mean = np.array([np.mean(v) if v else np.nan for v in values])
                sd = np.array([np.std(v) if v else np.nan for v in values])
                ax.plot(x,mean,color=color,marker=".",ms=3,lw=1.5)
                ax.fill_between(x,mean-sd,mean+sd,color=color,alpha=.13)
            if not found:
                ax.text(.5,.5,"有効値なし",ha="center",transform=ax.transAxes)
    grid[-1,-1].axis("off")
    grid[-1,-1].text(.05,.5,label+"\n線：試行平均　帯：±1標準偏差\n空白：有効値なし",transform=grid[-1,-1].transAxes)
    save(fig,folder,task+"_wave.png",TASK[task]+"   /   センサー波形")


def distribution(folder,task,rows):
    metrics = [("gravity_x_mean","重力込み加速度 X (m/s²)"),("angle_gamma_mean","横傾き γ (°)"),
               ("angle_beta_mean","前後傾き β (°)")]
    if task=="swipe":
        metrics += [("speed_px_s","平均速度 (px/s)"),("bend_px","符号付き偏差 (px)"),
                    ("path_ratio","軌跡長 / 直線距離")]
    else:
        suffix = "delta" if task=="tap" else "sd"
        metrics += [("gyro_"+key+"_"+suffix,"角速度 "+key+(" 前後差" if task=="tap" else " 標準偏差")+" (°/s)")
                    for key in ("alpha","beta","gamma")]
    fig,grid=plt.subplots(2,3,figsize=(13,7))
    rng=np.random.default_rng(0)
    for ax,(key,title) in zip(grid.flat,metrics):
        ax.set_title(title,fontsize=11)
        ticks=[]
        for i,(hand,color) in enumerate(COLORS.items()):
            vals=[r[key] for r in rows if r["hand"]==hand and np.isfinite(r[key])]
            ticks.append(f"{LABELS[hand]}  n={len(vals)}")
            if vals:
                ax.scatter(i+rng.uniform(-.12,.12,len(vals)),vals,color=color,alpha=.55,s=16)
                ax.hlines(np.median(vals),i-.23,i+.23,color=color,lw=3)
        ax.set_xticks([0,1],ticks)
        ax.set_xlim(-.5,1.5)
        ax.grid(axis="y",alpha=.2)
    save(fig,folder,task+"_features.png",TASK[task]+"   /   特徴量分布　点は試行、横線は中央値")


def draw(folder,pid,rows,paths,waves,reports):
    sections=[]
    for task,title in TASK.items():
        selected=[r for r in rows if r["task"]==task]
        if not selected:
            continue
        wave_plot(folder,task,waves)
        distribution(folder,task,selected)
        sections.append(f'<h2>{title}</h2><img src="{task}_wave.png"><img src="{task}_features.png">')
    if paths:
        fig,grid=plt.subplots(1,4,figsize=(12,6))
        for i,ax in enumerate(grid):
            ax.set_title(["上","右","下","左"][i])
            for hand,target,path in paths:
                if target==i:
                    ax.plot(*path.T,color=COLORS[hand],alpha=.55)
                    ax.scatter(*path[0],s=14,color=COLORS[hand])
            ax.set(xlim=(0,1),ylim=(1,0))
            ax.set_box_aspect(1.8)
            ax.grid(alpha=.2)
        save(fig,folder,"paths.png","スワイプ   /   画面内の軌跡　点は開始位置")
        sections.append('<img src="paths.png">')
    table=""
    for r in reports:
        def hz(key):
            v=r[key+"_hz"]
            return f"{v:.1f}" if np.isfinite(v) else "—"
        absent=sum(val==0 for key,val in r.items() if key.endswith("_valid"))
        task=TASK.get(r["task"],"対象外")
        hand=LABELS.get(r["hand"],"—")
        table+=f'<tr><td>{task}</td><td>{hand}</td><td>{r["used"]}/{r["trials"]}</td><td>{hz("motion")}</td><td>{hz("orientation")}</td><td>{absent}/12</td></tr>'
    links="　".join(f'<a href="{p.name}">{p.name}</a>' for p in sorted(folder.glob("*.csv")))
    (folder/"index.html").write_text(f"""<!doctype html><html lang="ja"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>左右比較 {pid}</title><style>body{{max-width:1080px;margin:3% auto;padding:0 16px;color:#132e3a;font:16px/1.7 system-ui}}img,table{{width:100%}}td,th{{padding:8px;text-align:left;border-bottom:1px solid #dae7e8}}a{{color:#00796b}}h2{{border-left:6px solid #00796b;padding-left:12px}}section{{overflow:auto}}</style>
<h1>ゆびさきふぃっと　左右比較 / {pid}</h1>{links}
<p>完了した課題の成功試行のみ集計。Hz はイベント受信頻度で、値の欠損とは別です。</p>
<section><table><tr><th>課題</th><th>手</th><th>採用 / 全試行</th><th>動き Hz</th><th>姿勢 Hz</th><th>全欠損軸</th></tr>{table}</table></section>
<p>グラフは同じ参加者の全条件をまとめています。位置・方向を揃えた平均差は comparison.csv を参照してください。左右差には計測条件やセッションの違いも含まれます。</p>
{''.join(sections) or '対象となる成功試行がありません。'}</html>""",encoding="utf-8")
