# 產生「光字」遮罩：python make_name.py <思源宋體可變字型.ttf> <輸出.png> [文字]
# 白字黑底再模糊，網頁用門檻值切出邊緣，離窗越遠切得越柔。
import sys; from PIL import Image, ImageDraw, ImageFont, ImageFilter
font,out=sys.argv[1],sys.argv[2]; text=sys.argv[3] if len(sys.argv)>3 else '斜光'; W,H=1024,512
f=ImageFont.truetype(font,400); f.set_variation_by_axes([900]); im=Image.new('L',(W,H),0); d=ImageDraw.Draw(im); n=len(text); cw=W/n
for i,c in enumerate(text):
    b=d.textbbox((0,0),c,font=f); d.text((cw*i+(cw-(b[2]-b[0]))/2-b[0],(H-(b[3]-b[1]))/2-b[1]),c,font=f,fill=255)
im.filter(ImageFilter.GaussianBlur(9)).save(out,optimize=True)
