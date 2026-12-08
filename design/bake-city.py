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

# The street winds between the raised districts and skirts the sunken square.
base=Image.new('RGBA',(W,H)); draw=ImageDraw.Draw(base); polys=[]
levels=Image.new('L',(W,H)); level_draw=ImageDraw.Draw(levels)
def ground(u,v,y=0):
    x,z=at(u,v)
    return project((x,y,z))

def plate(plan, top, bottom, paper, cliff, index):
    upper=[ground(u,v,top) for u,v in plan]
    lower=[ground(u,v,bottom) for u,v in plan]
    for (a,b),(c,d) in zip(zip(upper,upper[1:]+upper[:1]),zip(lower,lower[1:]+lower[:1])):
        if a[0]<=b[0]: continue
        draw.polygon((a,b,d,c),fill=cliff)
        for y in range(5,c[1]-a[1],8):
            draw.line((a[0],a[1]+y,b[0],b[1]+y),fill=tint(cliff[1:],1.20))
        for x in range(8,a[0]-b[0],10):
            t=x/(a[0]-b[0]); sx=a[0]-x; sy=a[1]+(b[1]-a[1])*t
            draw.line((sx,sy+2,sx-4,sy+(c[1]-a[1])-2),fill=tint(cliff[1:],1.12))
    draw.polygon(upper,fill=paper)
    mask=Image.new('L',(W,H)); ImageDraw.Draw(mask).polygon(upper,fill=255)
    grid=Image.new('RGBA',(W,H)); lines=ImageDraw.Draw(grid)
    for i in range(-9,10):
        k=i*2.4
        for p,q in [((k,top,-36),(k,top,36)),((-36,top,k),(36,top,k))]:
            lines.line((project(p),project(q)),fill=('#d2d2d5' if i%2==0 else '#e5e5e7'))
    grid.putalpha(ImageChops.multiply(grid.getchannel('A'),mask)); base.alpha_composite(grid)
    draw.line(upper+[upper[0]],fill='#b5b5b9',width=2)
    level_draw.polygon([ground(u,v) for u,v in plan],fill=index)

shore=[(-24,-4),(-19,-10),(-10,-15),(-4,-17.5),(5,-17.5),(14,-14),(21,-9),
       (24,-5),(24,2),(20,6),(20,9),(12,14),(5,17),(-3,18.5),(-10,18.5),
       (-15,14),(-21,12),(-24,6),(-25,1)]
terraces=[(0,shore,-1.65,'#f5f5f5','#9d9da3'),
          (1.40,[(-20,-6),(-14,-11),(-8,-13),(-3,-12),(-1,-8),(-5,-4),(-10,-4),(-15,1),(-19,-1)],0,'#e9e9eb','#a0a0a6'),
          (2.80,[(-16.7,-7),(-12,-11),(-7,-11.5),(-4.5,-8),(-8.8,-6),(-13,-4.5)],1.40,'#f3f3f4','#8a8a91'),
          (1.15,[(8.5,2.5),(14,-3),(19,-2),(21,2.5),(16.5,8.2),(12.5,10.5),(9.3,8),(7.5,5.8)],0,'#ededee','#98989f')]
for i,(top,plan,bottom,paper,cliff) in enumerate(terraces,1):
    plate(plan,top,bottom,paper,cliff,i)

# The square socket lines up with a 12cqw cube on the 1600-unit plate.
def square(r):
    return [project((x,.02,z)) for x,z in [(-r,-r),(r,-r),(r,r),(-r,r)]]
draw.polygon(square(4.08),fill='#9c9ca2')
draw.polygon(square(3.88),fill='#d5d5d9')
draw.polygon(square(3.22),fill='#e6e6e8',outline='#98989d',width=2)
for v in [-3.2,-1.07,1.07,3.2]:
    for s in [-1,1]:
        draw.line((project((v,.03,s*3.22)),project((v,.03,s*4.08))),fill='#82828b',width=2)
        draw.line((project((s*3.22,.03,v)),project((s*4.08,.03,v))),fill='#82828b',width=2)

street=[(-25.5,12.5),(-12.45,-.55),(-5.7,6.2),(-2.85,3.35),(.20,6.40),
        (14.35,-7.75),(16,-6.1),(4.55,5.35),(12.8,13.6),(25.25,1.15)]
route=[ground(*point) for point in street]
segments=list(zip(route,route[1:]))
lengths=[math.dist(a,b) for a,b in segments]

def street_position(u,v):
    """Projected setback in pixels and distance along the nearest street segment."""
    x,y=ground(u,v)
    positions=[]
    distance=0
    for ((ax,ay),(bx,by)),length in zip(segments,lengths):
        dx,dy=bx-ax,by-ay
        t=max(0,min(1,((x-ax)*dx+(y-ay)*dy)/length**2))
        positions.append((math.hypot(x-ax-t*dx,y-ay-t*dy),distance+t*length))
        distance+=length
    return min(positions)

road=Image.new('RGBA',(W,H)); road_draw=ImageDraw.Draw(road)
road_draw.line(route,fill='#d3d3d7',width=16,joint='curve')
road_draw.line(route,fill='#fbfbfb',width=12,joint='curve')
road.putalpha(ImageChops.multiply(road.getchannel('A'),levels.point(lambda i:255 if i==1 else 0)))
base.alpha_composite(road)

# The four research sites, front portico and gate have fixed places on the plate.
sites=[(-10.75,-1.7,'stoa',.98),(11.6,-4.25,'sanctuary',.80),(-8.9,8.3,'baths',.86),
       (17.8,4.9,'library',.95),(-2.4,5.15,'stoa',.80),(3.5,5.95,'gate',.72),
       (-13.7,-5.1,'aqueduct',.76),(6.4,-10.6,'rotunda',.90),(-19.6,4.2,'theatre',.86),
       (15.3,-10.9,'theatre',.78),(-6.5,14.7,'gate',.76),(8.25,10.9,'baths',.80)]
kinds=['houses','houses','houses','houses','gate','theatre','sanctuary','houses','beacon','rotunda']
for _ in range(5000):
    if len(sites)>=66:break
    u,v=R.uniform(-23.5,23.5),R.uniform(-16.5,17.3)
    x,z=at(u,v); px,py=ground(u,v)
    level=levels.getpixel((px,py))
    if not level or max(abs(x),abs(z))<4.9:continue
    if street_position(u,v)[0]<27:continue
    if any(math.hypot(u-a,v-b)<(3.0 if i<12 else 2.55) for i,(a,b,_,_) in enumerate(sites)):continue
    # Leave a margin at either side of a terrace edge for each building's footing.
    if any(levels.getpixel(ground(u+a,v+b))!=level for a,b in ((.85,0),(-.85,0),(0,1),(0,-1))):continue
    sites.append((u,v,R.choice(kinds),R.uniform(.47,.71)))
assert len(sites)==66

items=[]
for idx,(u,v,kind,s) in enumerate(sites):
    x,z=at(u,v)
    h=terraces[levels.getpixel(ground(u,v))-1][0]
    placement=(x,h,z,s)
    sprite=Image.new('RGBA',(W,H)); d=ImageDraw.Draw(sprite)
    scene(kind,0,0); placement=(0,0,0,1)
    shadow=[project((x+s*(a+.65),h+.05,z+s*(b+.80))) for a,b in [(-2.2,-1.7),(1.9,-1.7),(2.3,2),(-1.9,2)]]
    d.polygon(shadow,fill=(45,45,50,46)); render(d)
    l,t,r,b=sprite.getbbox(); sprite.crop((l,t,r,b)).save(OUT/f'{idx}.webp',quality=92,method=6)
    items.append(dict(n=idx,x=l,y=t,w=r-l,h=b-t,depth=round(v,2),
                      order=round(street_position(u,v)[1]),pin=project((x,h+2*s,z))))
    cx,cy=project((x,h+.03,z))
    draw.line((cx-8,cy,cx+8,cy),fill='#adadb3')
    draw.line((cx,cy-5,cx,cy+5),fill='#adadb3')

# The grey impression is visible before the solid sprites register.
for item in sorted(items,key=lambda i:i['depth']):
    sprite=Image.open(OUT/f"{item['n']}.webp").convert('RGBA')
    gray=Image.new('L',sprite.size,255); gray.paste(sprite.convert('L'),mask=sprite.getchannel('A'))
    line=ImageChops.subtract(gray.filter(ImageFilter.MaxFilter(3)),gray.filter(ImageFilter.MinFilter(3)))
    ink=Image.new('RGBA',gray.size,(72,72,81)); ink.putalpha(line.point(lambda x:min(91,round(.57*x))))
    base.alpha_composite(ink,(item['x'],item['y']))
(OUT/'map.json').write_text(json.dumps(dict(route=route,joint=4,parcels=sorted(items,key=lambda i:i['depth'])),separators=(',',':')))
base.save(OUT/'island.webp',quality=92,method=6)
