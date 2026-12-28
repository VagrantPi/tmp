#!/bin/sh
# 依頁面實際用到的字做字型小檔：fonts.sh <放 IBMPlexSansTC-Bold.ttf、IBMPlexSansTC-Medium.ttf 的資料夾（SIL OFL）> <有 fonttools、brotli 的 python>
set -e; cd "$(dirname "$0")/.."; F=$1; P=$2
"$P" - "$F" <<'PY'
import sys,glob; from fontTools.ttLib import TTFont; from fontTools import subset
t=''.join(open(f,encoding='utf-8').read() for f in ['index.html','content.js',*glob.glob('js/*.js')]); t=''.join(sorted(set(c for c in t if c.isprintable())|set(map(chr,range(32,127)))))
for w,n in (('Bold','bold'),('Medium','text')):
    f=TTFont(f'{sys.argv[1]}/IBMPlexSansTC-{w}.ttf'); miss=[c for c in t if ord(c)>0x2e80 and ord(c) not in f.getBestCmap()]; print(n,len(t),'字；缺',''.join(miss) or '無')
    o=subset.Options(); o.flavor='woff2'; o.layout_features=['kern','tnum']; o.hinting=False; s=subset.Subsetter(o); s.populate(text=t); s.subset(f); f.flavor='woff2'; f.save(f'fonts/{n}.woff2')
PY
ls -la fonts
