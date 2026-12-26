# Elevation, albedo, night lights for lon 60-101, lat 2-40. Output: one 2048x1900-ish set on an equirectangular grid.
import numpy as np, zipfile, struct, math
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, map_coordinates
W,Hh=1536,1424; L0,L1,B0,B1=60,101,2,40
lon=np.linspace(L0,L1,W); lat=np.linspace(B1,B0,Hh)
Z=6; n=2**Z; big=np.zeros((9*256,9*256),np.float32)
for x in range(42,51):
    for y in range(24,33):
        a=np.asarray(Image.open(f't/{x}-{y}.png').convert('RGB')).astype(np.float32)
        big[(y-24)*256:(y-23)*256,(x-42)*256:(x-41)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
px=(lon+180)/360*n*256-42*256
r=np.radians(lat); py=(1-np.log(np.tan(r)+1/np.cos(r))/math.pi)/2*n*256-24*256
PY,PX=np.meshgrid(py,px,indexing='ij'); print(px.min(),px.max(),py.min(),py.max())
e=map_coordinates(big,[PY,PX],order=1,mode='nearest')
def shapes(zf,name):
    d=zipfile.ZipFile(zf).read(name+'.shp');p=100
    while p<len(d):
        ln=struct.unpack('>i',d[p+4:p+8])[0]*2;q=d[p+8:p+8+ln];p+=8+ln
        if struct.unpack('<i',q[:4])[0]==0: continue
        k,m=struct.unpack('<2i',q[36:44]);parts=list(struct.unpack(f'<{k}i',q[44:44+4*k]))+[m]
        pts=np.frombuffer(q[44+4*k:44+4*k+16*m],'<f8').reshape(-1,2)
        for i in range(k): yield pts[parts[i]:parts[i+1]]
S=2
xy=lambda P:[((a-L0)/(L1-L0)*W*S,(B1-b)/(B1-B0)*Hh*S) for a,b in P]
m=Image.new('L',(W*S,Hh*S));dr=ImageDraw.Draw(m)
for P in shapes('land.zip','ne_50m_land'):
    a=((P[1:,0]-P[:-1,0])*(P[1:,1]+P[:-1,1])).sum()
    if P[:,0].max()>L0-60 and P[:,0].min()<L1+60: dr.polygon(xy(P),fill=255 if a>0 else 0)
land=np.asarray(m.resize((W,Hh),Image.LANCZOS)).astype(np.float32)/255
bl=Image.new('L',(W,Hh));db=ImageDraw.Draw(bl);S=1
for P in shapes('bl.zip','ne_50m_admin_0_boundary_lines_land'):
    if P[:,0].max()>L0 and P[:,0].min()<L1: db.line(xy(P),fill=255,width=9)
border=gaussian_filter(np.asarray(bl).astype(np.float32)/255,2.0)
h=np.clip(e,0,8800)*np.clip(land*1.6-.3,0,1); h=gaussian_filter(h,.7)*.45+gaussian_filter(h,2.6)*.55
v=np.sqrt(h/8800); v16=(v*65535).astype(np.uint16)
rgb=np.zeros((Hh,W,3),np.uint8);rgb[...,0]=v16>>8;rgb[...,1]=v16&255;rgb[...,2]=(land*255).astype(np.uint8)
Image.fromarray(rgb).save('height.png',optimize=True)
day=Image.open('day.jpg').convert('RGB').resize((W,Hh),Image.LANCZOS)
ngt=np.asarray(Image.open('night.png').convert('RGB').resize((W,Hh),Image.LANCZOS)).astype(np.float32)
lum=np.clip((ngt[...,0]*.6+ngt[...,1]*.4-38)/200,0,1)   # Only the yellow of lamps, not the blue base map.
warm=np.clip((ngt[...,0]-ngt[...,2]+6)/40,0,1); lum=lum*warm*np.clip(land*2,0,1)
lum=lum*(1-np.clip(border*1.5,0,1)*np.clip(1.4-0*lum,0,1))
lum=np.clip(lum,0,1)**.9
d=np.asarray(day).copy(); Image.fromarray(d).save('albedo.jpg',quality=86)
Image.fromarray((lum*255).astype(np.uint8)).save('lights.jpg',quality=88)
