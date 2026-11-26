import sys,glob,os
from PIL import Image,ImageDraw
files=sorted(glob.glob(sys.argv[1]+'/t*.png')); cols=int(sys.argv[3]) if len(sys.argv)>3 else 4
tw=480; th=270
rows=(len(files)+cols-1)//cols
sh=Image.new('RGB',(cols*tw,rows*(th+22)),'white'); d=ImageDraw.Draw(sh)
for i,f in enumerate(files):
  im=Image.open(f).convert('RGB').resize((tw,th)); x=(i%cols)*tw; y=(i//cols)*(th+22)
  sh.paste(im,(x,y+22)); d.text((x+4,y+4),os.path.basename(f)[1:-4]+'s',fill='black')
sh.save(sys.argv[2])
