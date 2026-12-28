#!/bin/sh
# 依頁面實際用到的字重做字型小檔：fonts.sh <Chiron GoRound TC 可變字型（SIL OFL）> <有 fonttools、brotli 的 python>
set -e; cd "$(dirname "$0")/.."; F=$1; P=$2
"$P" - "$F" <<'PY'
import sys,glob; from fontTools.ttLib import TTFont; from fontTools.varLib.instancer import instantiateVariableFont; from fontTools import subset
# 支付畫面用系統字型，不收；客人頁的字放 heavy、text；只有店家端用到的字放 heavy2、text2，客人不用下載
web=['index.html','content.js','js/main.js','js/book.js','js/cal.js','js/stay.js','js/tiny.js']; read=lambda l:{c for f in l for c in open(f,encoding='utf-8').read() if c.isprintable()}
a=read(web)|set(map(chr,range(32,127))); b=read(['admin.html',*(f for f in glob.glob('js/*.js') if not f.endswith('/pay.js'))])-a
for w,n,t in ((800,'heavy',a),(500,'text',a),(800,'heavy2',b),(500,'text2',b)):
    t=''.join(sorted(t)); f=instantiateVariableFont(TTFont(sys.argv[1]),{'wght':w}); o=subset.Options(); o.flavor='woff2'; o.layout_features=['kern','palt']; s=subset.Subsetter(o); s.populate(text=t); s.subset(f); f.flavor='woff2'; f.save(f'fonts/{n}.woff2')
PY
ls -la fonts
