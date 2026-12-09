"""showcase-back.py: the showcase turned (facing b) with its MOSKE logo reading the right way round.

    python tools/cut-showcase.py && python tools/showcase-back.py

b is a mirrored, which turns the painted logo backwards. Here the mirrored mark is taken off its face (filled along
the face's own lines, which climb to the right at the floor's slope) and the real logo (Rooms/references/moske-logo.png)
is put back in its place, sheared to lie on the face.
"""
import numpy as np, cv2
from PIL import Image
import os
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
APP=os.path.join(ROOT,'..')+'/'
lg=np.asarray(Image.open(APP+'MOSKE APP/Rooms/references/moske-logo.png').convert('RGB')).astype(int)
la=((lg[...,2]-lg[...,0])>60).astype(np.uint8)*255
ys,xs=np.nonzero(la); la=la[ys.min():ys.max()+1, xs.min():xs.max()+1]
ROI={1:(380,330,580,500),2:(400,265,535,370),3:(235,195,325,260)}
M=0.487
out=[]
for n,(x0,y0,x1,y1) in ROI.items():
    im=np.array(Image.open(os.path.join(ROOT,f'icons/Items/showcase-lv{n}-a.webp')).convert('RGBA').transpose(Image.FLIP_LEFT_RIGHT))
    rgb=im[...,:3].astype(int); r,g,b=rgb[...,0],rgb[...,1],rgb[...,2]
    bright=((r>150)&(g>150)&(b>150)&(np.abs(r-b)<45)).astype(np.uint8)
    roi=np.zeros_like(bright); roi[y0:y1,x0:x1]=1; bright&=roi
    k,lab,st,cen=cv2.connectedComponentsWithStats(bright)
    keep=np.zeros_like(bright)
    navy=((b>r+20)&(r<150)).astype(np.uint8)
    for i in range(1,k):
        if st[i][4]<=8: continue
        c=(lab==i).astype(np.uint8); ring=cv2.dilate(c,np.ones((7,7),np.uint8))-c
        if navy[ring>0].mean()>0.6: keep[c>0]=1
    ys,xs=np.nonzero(keep); bx0,bx1,by0,by1=xs.min(),xs.max(),ys.min(),ys.max()
    col=rgb[keep>0].mean(0)
    hull=cv2.convexHull(np.column_stack(np.nonzero(keep)[::-1]).astype(np.int32))
    mask=np.zeros_like(keep); cv2.fillConvexPoly(mask,hull,1)
    if n==3:   # on the thin rail: only the mark and its light edge, never the glass under it
        lite=((r+g+b)/3>95).astype(np.uint8); box=np.zeros_like(lite); box[by0-3:by1+4,bx0-4:bx1+5]=1
        mask=cv2.dilate(keep,np.ones((3,3),np.uint8)) | (lite & box & (cv2.dilate(keep,np.ones((9,9),np.uint8))))
    mask=cv2.dilate(mask,np.ones((9,9),np.uint8))*255
    # fill from the paint round it (normalized convolution: a smooth blend of the navy nearby)
    src=im[...,:3].astype(float); ok=(mask==0).astype(float)
    # fill along the face's own lines (they climb to the right at the floor's slope): shear them level, fill each
    # row's gap from its two ends, shear back. The grooves and the glass carry on through.
    Hh,Ww=mask.shape; pad=int(M*Ww)+2
    Sh=np.float32([[1,0,0],[M,1,0]])
    sh_src=cv2.warpAffine(src.astype(np.float32),Sh,(Ww,Hh+pad),flags=cv2.INTER_LINEAR)
    sh_m=cv2.warpAffine(mask,Sh,(Ww,Hh+pad),flags=cv2.INTER_NEAREST)>0
    f=sh_src.copy()
    for y in range(Hh+pad):
        row=sh_m[y]
        if not row.any(): continue
        xs_=np.nonzero(row)[0]; runs=np.split(xs_,np.nonzero(np.diff(xs_)>1)[0]+1)
        for rr in runs:
            l,r_=rr[0]-1,rr[-1]+1
            if l<0 or r_>=Ww: continue
            L_=sh_src[y,max(0,l-2):l+1].mean(0); R_=sh_src[y,r_:r_+3].mean(0)
            t=(rr-l)/(r_-l); f[y,rr]=L_[None]*(1-t[:,None])+R_[None]*t[:,None]
    Ib=np.float32([[1,0,0],[-M,1,0]])
    fill=cv2.warpAffine(f,Ib,(Ww,Hh),flags=cv2.INTER_LINEAR)
    if n==3:   # the rail is one flat navy: paint it so
        ring=(cv2.dilate(mask,np.ones((9,9),np.uint8))>0)&(mask==0)&(navy>0)
        fill=np.broadcast_to(np.median(src[ring],axis=0),src.shape)
    fixed=np.where(mask[...,None]>0, fill, src).astype(np.uint8)
    # the logo, as wide as the painted one, sheared up to the right like the face
    w=bx1-bx0+1; h_box=by1-by0+1
    lw=int(w*1.0); lh=int(la.shape[0]*lw/la.shape[1])
    L=cv2.resize(la,(lw,lh),interpolation=cv2.INTER_AREA)
    H=lh+int(M*lw)+2
    A=np.float32([[1,0,0],[-M,1,M*lw]])
    S=cv2.warpAffine(L,A,(lw,H))
    cx=(bx0+bx1)/2; cy=(by0+by1)/2
    ox=int(cx-lw/2); oy=int(cy-H/2)
    al=S.astype(float)/255
    reg=fixed[oy:oy+H, ox:ox+lw].astype(float)
    reg=reg*(1-al[...,None])+col*al[...,None]
    fixed[oy:oy+H, ox:ox+lw]=reg.astype(np.uint8)
    res=np.dstack([fixed,im[...,3]])
    Image.fromarray(res,'RGBA').save(os.path.join(ROOT,f'icons/Items/showcase-lv{n}-b.webp'),quality=90); print(n,'b')
