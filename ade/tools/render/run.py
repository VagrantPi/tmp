"""算圖：python run.py <輸出資料夾> [寬 高 取樣] [只算哪些，用逗號分開]
檔名是 牆磚-地磚-洗澡區-洗手台.png；另有翻修前和施工階段。已經有的會跳過，中斷後重跑會接續。需要 bpy 5.3（Python 3.13）。"""
import itertools, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import room
out = sys.argv[1]; w, h, spp = (list(map(int, sys.argv[2:5])) + [1440, 1152, 40][len(sys.argv[2:5]):]); only = sys.argv[5].split(',') if len(sys.argv) > 5 else None
jobs = {'-'.join(k): dict(zip(('wall', 'floor', 'bath_', 'basin_'), k)) for k in itertools.product(room.WALL, room.FLOOR, ('glass', 'tub', 'flat'), ('white', 'wood', 'wall'))}
jobs.update({f'stage-{s}': {'stage': s, 'wall': 'green', 'floor': 'grey'} for s in ('old', 'strip', 'pipe', 'coat')})
jobs.update({f'stage-tile-{w}-{f}': {'stage': 'tile', 'wall': w, 'floor': f} for w in room.WALL for f in room.FLOOR})   # 貼好磚、還沒裝設備
os.makedirs(out, exist_ok=True)
for k, a in jobs.items():
    f = os.path.join(out, k + '.png')
    if (only and k not in only) or os.path.exists(f): continue
    t = time.time(); room.build(**a); room.shoot(f[:-4] + '.part.png', w, h, spp); os.replace(f[:-4] + '.part.png', f); print(k, round(time.time() - t, 1), '秒', flush=True)
