#!/bin/sh
# 依頁面實際用到的字重做字型小檔：fonts.sh <NotoSerifTC 可變字型> <AbrilFatface-Regular.ttf> <NotoSansTC 可變字型> <有 fonttools、brotli 的 python>（三套都是 SIL OFL，在 Google Fonts）
# 註解裡的字不收。粗明體是標題，胖數字是日期和金額，黑體是內文；自己新增的商品名稱若有小檔裡沒有的字，就用系統字型
set -e; cd "$(dirname "$0")/.."; mkdir -p fonts
"$4" - "$1" "$2" "$3" <<'PY'
import sys,glob,re; from fontTools.ttLib import TTFont; from fontTools.varLib.instancer import instantiateVariableFont; from fontTools import subset
used=sorted({c for f in [*glob.glob('*.html'),'content.js',*glob.glob('js/*.js')] for c in re.sub(r'/\*.*?\*/|^\s*//[^\n]*','',open(f,encoding='utf-8').read(),flags=re.S|re.M) if c.isprintable()}|set(map(chr,range(32,127))))
def save(src,name,text,weight=None):
    o=subset.Options(); o.flavor='woff2'; o.layout_features=['kern','palt','tnum']; f=TTFont(src); s=subset.Subsetter(o); s.populate(text=''.join(text)); s.subset(f)
    if weight: f=instantiateVariableFont(f,{'wght':weight})   # 先挑字再定粗細，快很多
    f.flavor='woff2'; f.save(f'fonts/{name}.woff2')
save(sys.argv[1],'song',used,900); save(sys.argv[2],'fat','0123456789+,-.−'); save(sys.argv[3],'text',used,400); save(sys.argv[3],'bold',used,700)
PY
ls -la fonts
