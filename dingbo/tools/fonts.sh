#!/bin/sh
# 依頁面實際用到的字重做字型小檔：fonts.sh <NotoSansTC 可變字型> <有 fonttools、brotli 的 python>
set -e; cd "$(dirname "$0")/.."; F=$1; P=$2
cat index.html kitchen.html content.js js/*.js > /dev/null
"$P" - "$F" <<'PY'
import sys,glob; from fontTools.ttLib import TTFont; from fontTools.varLib.instancer import instantiateVariableFont; from fontTools import subset
t=''.join(open(f,encoding='utf-8').read() for f in ['index.html','kitchen.html','content.js',*glob.glob('js/*.js')]); t=''.join(sorted(set(c for c in t if c.isprintable())|set(map(chr,range(32,127)))))
for w,n in ((900,'heavy'),(500,'text')):
    f=instantiateVariableFont(TTFont(sys.argv[1]),{'wght':w}); o=subset.Options(); o.flavor='woff2'; o.layout_features=['kern','palt']; s=subset.Subsetter(o); s.populate(text=t); s.subset(f); f.flavor='woff2'; f.save(f'fonts/{n}.woff2')
PY
ls -la fonts
