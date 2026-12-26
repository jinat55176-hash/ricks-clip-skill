import sys,glob,os
from PIL import Image,ImageDraw
d,out,cols=sys.argv[1],sys.argv[2],int(sys.argv[3]); fs=sorted(glob.glob(d+'/*.jpg'))
if len(sys.argv)>4: a,b=map(int,sys.argv[4].split('-')); fs=fs[a:b]
im=[Image.open(f) for f in fs]; w,h=im[0].size; r=-(-len(im)//cols); S=Image.new('RGB',(cols*w,r*h)); D=ImageDraw.Draw(S)
for i,x in enumerate(im): p=((i%cols)*w,(i//cols)*h); S.paste(x,p); D.text((p[0]+4,p[1]+2),os.path.basename(fs[i])[:-4],fill='yellow')
S.save(out,quality=88)
