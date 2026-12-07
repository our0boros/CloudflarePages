"""Bake fixed-camera 3D models into depth-sorted sprites. Run with Pillow; not part of deployment."""
import json, math, random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageChops

OUT=Path(__file__).resolve().parents[1]/'public/assets/atlas/city'
OUT.mkdir(exist_ok=True)
R=random.Random(437); W,H=1600,860; S=1.41421356; T=math.tau
def project(p):
    x,y,z=p; return (round(800+30*(x-z)/S),round(435+18.7*(x+z)/S-23.45*y))
def at(u,v):return ((u+v)/S,(v-u)/S)
def tint(c,m):return tuple(min(255,round(int(c[i:i+2],16)*m)) for i in (0,2,4))
stone='f8f8f8'; white='ffffff'; roof='f4f4f4'; brick='eaeaea'; shade='999999'
placement=(0,0,0,1)
def face(points,c,m=1):
    X,Y,Z,s=placement; points=[(X+s*x,Y+s*y,Z+s*z) for x,y,z in points];polys.append((sum(x+.96*y+z for x,y,z in points)/len(points),[project(p) for p in points],tint(c,m)))
def render(draw):
    for _,p,c in sorted(polys,key=lambda k:k[0]):draw.polygon(p,fill=c)
    polys.clear()
def box(x,y,z,w,h,d,c=stone):
    a,b=x-w/2,x+w/2;e,f=z-d/2,z+d/2;t=y+h
    face([(a,y,f),(b,y,f),(b,t,f),(a,t,f)],c,.90);face([(b,y,e),(b,t,e),(b,t,f),(b,y,f)],c,.68)
    face([(a,t,e),(b,t,e),(b,t,f),(a,t,f)],c,1.08)
def ring(x,y,z,r,n):return [(x+r*math.cos(T*i/n),y,z+r*math.sin(T*i/n)) for i in range(n)]
def drum(x,y,z,a,b,h,c,n=18):
    lo,hi=ring(x,y,z,a,n),ring(x,y+h,z,b,n)
    for i in range(n):
        j=(i+1)%n; ang=T*(i+.5)/n
        if math.cos(ang)+math.sin(ang)>-.01:face([lo[i],lo[j],hi[j],hi[i]],c,.85-.18*math.cos(ang)+.10*math.sin(ang))
    face(hi,c,1.06)
def pediment(x,y,z,w,d,h,c=roof):
    a,b=x-w/2,x+w/2;e,f=z-d/2,z+d/2
    face([(a,y,e),(x,y+h,e),(x,y+h,f),(a,y,f)],c,1.04);face([(x,y+h,e),(b,y,e),(b,y,f),(x,y+h,f)],c,.84);face([(a,y,f),(b,y,f),(x,y+h,f)],stone,.98)
    for j in range(1,max(2,int(d*2))):
        zz=e+j*.50
        if zz<f:face([(x,y+h+.015,zz),(b,y+.015,zz),(b,y+.015,zz+.035),(x,y+h+.015,zz+.035)],c,.68)
def tier(x,z,w,d):
    for i in range(3):box(x,.15+i*.15,z,w-i*.25,.15,d-i*.25,white)
def temple(x,z,w,d):
    tier(x,z,w+.9,d+.9);box(x,.60,z,w*.71,1.85,d*.67,stone)
    for i in range(5):
        for j in range(6):
            if i not in (0,4) and j not in (0,5):continue
            X=x+(i/4-.5)*(w-.3);Z=z+(j/5-.5)*(d-.3)
            drum(X,.6,Z,.14,.12,2.1,white,8);box(X,2.62,Z,.36,.15,.36,white)
    box(x,2.76,z,w+.3,.28,d+.3,white);pediment(x,3.04,z,w+.52,d+.58,1)
def house(x,z,w,d,h,c=stone):
    box(x,.15,z,w,h,d,c);pediment(x,h+.16,z,w+.24,d+.25,w*.23,roof)
    cols=max(1,int(w));
    for i in range(cols):box(x+(i+.5-cols/2)*w/cols,h*.55,z+d/2+.011,.23,.49,.035,shade)
    for j in range(max(1,int(d))):box(x+w/2+.011,h*.56,z+(j+.5-int(d)/2)*.82,.035,.43,.24,shade)
def tower(x,z,h=3):
    box(x,.15,z,1.3,h,1.3,brick);box(x,h+.12,z,1.52,.32,1.52,white);pediment(x,h+.45,z,1.58,1.6,.65)
def arch(x,z,h):
    rad=.83; cz=h-1.10
    for t in [-1,1]:box(x+t*.95,.15,z,.34,cz,.75,stone)
    for i in range(10):
        a,b=i*math.pi/10,(i+1)*math.pi/10
        def q(r,k,side):return (x+r*math.cos(k),cz+r*math.sin(k),z+side)
        face([q(rad,a,.38),q(1.13,a,.38),q(1.13,b,.38),q(rad,b,.38)],white,.87+(i%3)*.035)
        face([q(rad,a,-.38),q(rad,b,-.38),q(rad,b,.38),q(rad,a,.38)],stone,.61)
    box(x,h,z,2.18,.34,.92,stone);box(x,h+.34,z,2.18,.16,1.05,white)
def scene(kind,x,z):
    if kind=='sanctuary':temple(x,z,3.5,4.7)
    elif kind=='basilica':temple(x,z,4.4,6.0)
    elif kind=='rotunda':
        r=2.3;drum(x,.15,z,r+.33,r+.33,.34,white);drum(x,.49,z,r,r,2.45,stone,36)
        for i in range(18):
            a=T*i/18;drum(x+math.cos(a)*r,.55,z+math.sin(a)*r,.12,.10,2.37,white,8)
        drum(x,2.94,z,r+.14,r+.14,.3,white,36)
        for i in range(7):
            a,b=i*math.pi/16,(i+1)*math.pi/16;drum(x,3.24+1.5*math.sin(a),z,r*math.cos(a),r*math.cos(b),1.5*(math.sin(b)-math.sin(a)),roof,36)
        drum(x,4.71,z,.50,.40,.12,brick);drum(x,4.83,z,.28,.28,.02,shade)
    elif kind=='aqueduct':
        for i in range(-2,3):arch(x+i*2.18,z,3.3)
    elif kind=='theatre':
        for i in range(24):
            a,b=(i/24*1.50-.88)*math.pi,((i+1)/24*1.50-.88)*math.pi
            for j in range(6):
                r=1+j*.35;h=.23+j*.20
                def v(r,k,y):return (x+r*math.cos(k),y,z+r*math.sin(k))
                face([v(r,a,h),v(r,b,h),v(r+.35,b,h),v(r+.35,a,h)],white,1-(j%2)*.08)
                face([v(r,a,h-.22),v(r,b,h-.22),v(r,b,h),v(r,a,h)],brick,.82)
                if j==5:face([v(r+.35,a,.15),v(r+.35,b,.15),v(r+.35,b,h),v(r+.35,a,h)],stone,.83)
    elif kind=='gate':
        arch(x,z,2.5);tower(x-1.8,z);tower(x+1.8,z)
    elif kind=='baths':
        tier(x,z,4.2,3.2);box(x,.61,z,3.5,.04,2.4,'dddddd')
        for dx in [-1.7,1.7]:
            for dz in [-1,0,1]:drum(x+dx,.65,z+dz,.17,.14,1.4,white,10)
            box(x+dx,2.04,z,.53,.26,2.8,white)
    elif kind=='stoa':
        tier(x,z,5.3,1.8)
        for i in range(-2,3):
            for j in [-.52,.52]:drum(x+i,.58,z+j,.16,.13,2.9,white,12)
        box(x,3.46,z,5,.30,1.55,white);pediment(x,3.76,z,5.2,1.8,.52)
    elif kind=='library':
        tier(x,z,3.6,3);house(x,z,3.1,2.4,2.7);house(x+1.1,z+.8,1.1,1.1,3.1)
    elif kind=='beacon':
        drum(x,.15,z,1.42,1.26,.60,white,8);drum(x,.75,z,1,.66,3.4,stone,8);drum(x,4.15,z,.9,.9,.3,white,8);drum(x,4.45,z,.57,.57,.9,shade,8);drum(x,5.35,z,.88,.05,.80,roof,8)
    else:
        for dx,dz,w,d,h in [(-1.25,-1,1.8,2.1,1.8),(1.05,-.65,1.85,2.3,1.4),(-.65,1.35,2.03,1.55,1.22)]:house(x+dx,z+dz,w,d,h)
        drum(x+1.5,.15,z+1.3,.52,.45,.82,white,12)

# Ground and perpendicular street grid, on a terraced island cut out of the sea.
base=Image.new('RGBA',(W,H)); draw=ImageDraw.Draw(base);polys=[]
edge=[]
for i in range(76):
    a=T*i/76;r=1+.040*math.cos(5*a)+.027*math.sin(7*a)+R.uniform(-.014,.014);edge.append(at(24.4*r*math.cos(a),18.6*r*math.sin(a)))
def coastline(scale,y):return [project((x*scale,y,z*scale)) for x,z in edge]
for scale,col in [(1.055,'#dcdcdc'),(1.052,'#fafafa'),(1.027,'#e1e1e1'),(1.023,'#f5f5f5')]:draw.polygon(coastline(scale,-.6),fill=col)
for i,(x,z) in enumerate(edge):
    X,Z=edge[(i+1)%len(edge)];face([(x,0,z),(X,0,Z),(X*1.015,-.8,Z*1.015),(x*1.015,-.8,z*1.015)],brick,.7+R.random()*.38)
render(draw);draw.polygon(coastline(1,0),fill='#fdfdfd');mask=Image.new('L',(W,H));ImageDraw.Draw(mask).polygon(coastline(.98,0),fill=255)
yard=Image.new('RGBA',(W,H));d=ImageDraw.Draw(yard)
for i in range(-7,8):
    for j in range(-7,8):
        x,z=i*4.8,j*4.8; c=R.choice(['#f8f8f8','#fbfbfb','#f4f4f4','#f2f2f2']);d.polygon([project((x+a,0,z+b)) for a,b in [(-2,-2),(2,-2),(2,2),(-2,2)]],fill=c)
for k in range(-8,9):
    for a,b in [((k*4.8+2.4,0,-38),(k*4.8+2.4,0,38)),((-38,0,k*4.8+2.4),(38,0,k*4.8+2.4))]:d.line((project(a),project(b)),fill='#c9c9c9',width=1)
for i in range(6400):
    x=R.randrange(W);y=R.randrange(H);d.point((x,y),fill=R.choice(['#dedede','#ffffff']))
yard.putalpha(Image.composite(yard.getchannel('A'),Image.new('L',(W,H)),mask));base.alpha_composite(yard);draw=ImageDraw.Draw(base)
for r in [5,4.7,4.4]:draw.line([project(p) for p in ring(0,.1,0,r,80)+ring(0,.1,0,r,80)[:1]],fill='#bababa',width=2)
# A little masonry survives at the beginning, so the island reads as a ruin in the fog.
for u,v in [(-18,1),(-9,-12),(13,-9),(16,7),(-8,12)]:
    x,z=at(u,v);tier(x,z,2.4,1.6);drum(x,.60,z,.30,.27,R.uniform(.7,1.3),white,10)
render(draw)
# Stepped foundations: each block and its roof share one elevation. The centre
# stays level for the puzzle; two off-axis hills create opposing skylines.
hills=[(R.uniform(-16,-9),R.uniform(-8,-3),2.3),(R.uniform(8,15),R.uniform(2,8),1.8)]
def height(u,v):
    rim=max(0,min(1,4*(1-(u/23)**2-(v/17)**2)))
    plaza=max(0,min(1,(math.hypot(u,v)-4.5)/3))
    return sum(h*math.exp(-((u-a)**2+(v-b)**2)/54) for a,b,h in hills)*rim*plaza
# Survey contours also exist on the empty plate, before any district is restored.
def projected(u,v):
    x,z=at(u,v);return project((x,height(u,v),z))
for v in range(-17,18):
    strip=[]
    for i in range(-88,89):
        u=i/4
        if height(u,v)>.18:strip.append(projected(u,v))
        else:
            if len(strip)>1:draw.line(strip,fill='#d4d4d9' if v%4==0 else '#e3e3e7')
            strip=[]
    if len(strip)>1:draw.line(strip,fill='#e3e3e7')
sites=[(-12,4,'library'),(-2,5.4,'stoa'),(3.2,5.1,'gate'),(6,-6,'rotunda'),(-10,-8,'aqueduct')]
kinds=['houses','stoa','baths','gate','theatre','library','sanctuary','houses','beacon','basilica','rotunda']
while len(sites)<66:
    u,v=R.uniform(-22,22),R.uniform(-17,17)
    if (u/22.4)**2+(v/17)**2>1 or abs(u)<5 and abs(v)<5 or any(math.hypot(u-a,v-b)<3.05 for a,b,_ in sites):continue
    sites.append((u,v,R.choice(kinds)))
items=[]
for idx,(u,v,k) in enumerate(sites):
    x,z=at(u,v);s=R.uniform(.49,.69) if idx not in (1,2) else .83;h=height(u,v)
    if h>.20:box(x,.05,z,3.5*s,h,3.4*s,'f8f8f8')
    placement=(x,h,z,s);im=Image.new('RGBA',(W,H));d=ImageDraw.Draw(im);scene(k,0,0);placement=(0,0,0,1)
    # Each structure's shadow is baked into the same sprite so it fades with the building.
    ground=[project((x+s*(a+.65),.12,z+s*(b+.80))) for a,b in [(-2.2,-1.7),(1.9,-1.7),(2.3,2),(-1.9,2)]];d.polygon(ground,fill=(50,50,50,55));render(d)
    l,t,r,b=im.getbbox();im.crop((l,t,r,b)).save(OUT/f'{idx}.webp',quality=92,method=6);items.append(dict(n=idx,x=l,y=t,w=r-l,h=b-t,depth=round(v,2),pin=project((x,h+1.9*s,z))))
(OUT/'map.json').write_text(json.dumps(sorted(items,key=lambda i:i['depth']),separators=(',',':')))
# The first impression is a graphite working drawing of the *same* buildings.
# As the opaque marble impressions register over it, edges stay aligned at every stage.
for item in sorted(items,key=lambda i:i['depth']):
    sprite=Image.open(OUT/f"{item['n']}.webp").convert('RGBA');gray=Image.new('L',sprite.size,255);gray.paste(sprite.convert('L'),mask=sprite.getchannel('A'))
    line=ImageChops.subtract(gray.filter(ImageFilter.MaxFilter(3)),gray.filter(ImageFilter.MinFilter(3)))
    ink=Image.new('RGBA',gray.size,(65,66,79));ink.putalpha(line.point(lambda x:min(125,int(x*.98))))
    base.alpha_composite(ink,(item['x'],item['y']))
base.save(OUT/'island.webp',quality=92,method=6)
