#!/bin/sh
# 依頁面實際用到的字重做字型小檔：fonts.sh <WDXLLubrifontTC-Regular.ttf> <NotoSansTC 可變字型> <有 fonttools、brotli 的 python>（兩套都是 SIL OFL，在 Google Fonts）
# 註解裡的字不收。招牌字只用在大標，不收數字（它的 4 不好認）；客人姓名這類自己打的字，小檔裡沒有就用系統字型
set -e; cd "$(dirname "$0")/.."
"$3" - "$1" "$2" <<'PY'
import sys,glob,re; from fontTools.ttLib import TTFont; from fontTools.varLib.instancer import instantiateVariableFont; from fontTools import subset
used=sorted({c for f in ['index.html','content.js',*glob.glob('js/*.js')] for c in re.sub(r'/\*.*?\*/|^\s*//[^\n]*','',open(f,encoding='utf-8').read(),flags=re.S|re.M) if c.isprintable()}|set(map(chr,range(32,127))))
def save(f,name,text):
    o=subset.Options(); o.flavor='woff2'; o.layout_features=['kern','palt','tnum']; s=subset.Subsetter(o); s.populate(text=''.join(text)); s.subset(f); f.flavor='woff2'; f.save(f'fonts/{name}.woff2')
sign=TTFont(sys.argv[1]); has=sign.getBestCmap(); print('招牌字沒有：',''.join(c for c in used if ord(c) not in has and ord(c)>127)); save(sign,'sign',[c for c in used if not c.isdigit()])
for w,n in ((400,'text'),(700,'bold')): save(instantiateVariableFont(TTFont(sys.argv[2]),{'wght':w}),n,used)
PY
ls -la fonts
