"""Bake the fixed-camera atlas into terrain and revealable stone parcels (Python + Pillow)."""
from array import array
from itertools import combinations
import json
import math
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

import city_models as models


OUT = Path(__file__).resolve().parents[1] / 'public/assets/atlas/city'
W, H = 1600, 860
FRAME = (0, 0, W, H)
SQRT2 = math.sqrt(2)
EMPTY = -math.inf


def project(x, y, z):
    return 800+30*(x-z)/SQRT2, 435+18.7*(x+z)/SQRT2-23.45*y


def world(u, v):
    return (u+v)/SQRT2, (v-u)/SQRT2


def ground(u, v, y=0):
    x, z = world(u, v)
    return project(x, y, z)


class Raster:
    def __init__(self, bounds=FRAME):
        self.bounds = bounds
        l, t, r, b = bounds
        self.size = (r-l, b-t)
        self.depth = array('f', [EMPTY]) * math.prod(self.size)
        self.tone = bytearray(len(self.depth))

    def face(self, vertices, tone):
        # At the same screen pixel, the higher point is closer to this camera.
        points = [(*project(x,y,z), y) for x,y,z in vertices]
        x0,y0,h0 = points[0]
        for (x1,y1,h1), (x2,y2,h2) in zip(points[1:], points[2:]):
            area = (x1-x0)*(y2-y0)-(y1-y0)*(x2-x0)
            if abs(area) > 1e-7:
                dx = ((h1-h0)*(y2-y0)-(h2-h0)*(y1-y0))/area
                dy = ((x1-x0)*(h2-h0)-(x2-x0)*(h1-h0))/area
                break
        else:
            return

        edges = [(x,y,yy,(xx-x)/(yy-y)) for (x,y,_),(xx,yy,_) in
                 zip(points, points[1:]+points[:1]) if y < yy]
        edges += [(xx,yy,y,(x-xx)/(y-yy)) for (x,y,_),(xx,yy,_) in
                  zip(points, points[1:]+points[:1]) if yy < y]
        l,t,r,b = self.bounds
        width = self.size[0]
        for y in range(max(t,math.ceil(min(p[1] for p in points))),
                       min(b,math.ceil(max(p[1] for p in points)))):
            hits = sorted(x+(y-y1)*slope for x,y1,y2,slope in edges if y1<=y<y2)
            for left,right in zip(hits[::2],hits[1::2]):
                start = max(l, math.ceil(left))
                stop = min(r, math.ceil(right))
                depth = h0+(start-x0)*dx+(y-y0)*dy
                index = (y-t)*width+start-l
                for i in range(index,index+stop-start):
                    if depth >= self.depth[i]-1e-5:
                        self.depth[i] = depth
                        self.tone[i] = tone
                    depth += dx

    def alpha(self):
        return Image.frombytes('L',self.size,bytes(255 if z>EMPTY else 0 for z in self.depth))


SHORE = [(-24,-4),(-19,-10),(-10,-15),(-4,-17.5),(5,-17.5),(14,-14),(21,-9),
         (24,-5),(24,2),(20,6),(20,9),(12,14),(5,17),(-3,18.5),(-10,18.5),
         (-15,14),(-21,12),(-24,6),(-25,1)]
PLATES = [
    (0,-1.42,SHORE,246,167),
    (1.22,0,[(-20,-6),(-14,-12),(-6,-14),(-2,-12),(.1,-8),(-2.5,-5),(-7.1,-3.5),
             (-10.5,-3.2),(-15,0),(-19,-1)],239,178),
    (2.55,1.22,[(-16.6,-8.3),(-12.4,-12.6),(-6.6,-13),(-3.9,-9.8),(-5.1,-6.5),
                (-11.3,-4.8),(-15.2,-6.1)],247,170),
    (1.10,0,[(10.2,3.65),(14.2,-.35),(19.8,-1.05),(21.4,2.50),(17.5,7.35),
             (14.2,9),(10.7,7.1)],242,178),
]
STREET = [(-22,9.35),(-13.7,7.1),(-10,3.8),(-6,7.8),(-2.65,4.45),(.0,7.10),
          (14.60,-7.5),(16.65,-5.45),(6.0,5.2),(13.10,12.40),(19.25,6.25)]
JOINT = 5

# A few landmarks frame courts and rows of low houses. The gate is centered over
# a diagonal leg; its two footings leave the street open down the middle.
SITES = [
    ('stoa',-10.55,.55,1.00), ('peristyle',13.0,-9.75,.88),
    ('workshop',-8.6,10.75,.91), ('library',14.85,6.15,.86),
    ('columns',-1.97,6.90,.72), ('acropolis',-10.35,-8.90,.82),
    ('aqueduct',-18.6,1.68,.88), ('triumph',9.65,-2.55,.99),
    ('gothic',17.0,2.25,1.03),
    ('lane',-17.7,10.66,.81), ('row',-14.55,11.2,.84), ('cottage',-20.3,10.75,.64),
    ('row',-12.0,9.4,.85), ('lane',-11.45,12.55,.85), ('row',-8.2,14.65,.89),
    ('cottage',-5.80,12.0,.80), ('row',-4.54,15.0,.86), ('lane',-.80,13.2,.89),
    ('row',-3.62,10.25,.76),
    ('row',-17.86,-5.25,.66), ('cottage',-13.94,-3.55,.67),
    ('cottage',-6.4,-4.89,.60), ('cottage',-2.65,-9.23,.57),
    ('row',-.10,-12.24,.79), ('lane',2.65,-13.17,.81), ('cottage',4.72,-11.63,.75),
    ('row',2.64,-8.80,.80), ('lane',6.65,-8.0,.76), ('cottage',7.04,-11.63,.69),
    ('row',9.65,-12.2,.69), ('row',10.0,-7.22,.78), ('cottage',16.95,-9.24,.66),
    ('row',19.3,-7.4,.88), ('lane',20.8,-4.85,.82), ('cottage',22.15,-3.1,.71),
    ('cottage',19.6,-2.31,.57), ('cottage',19.48,3.34,.58), ('cottage',14.56,.99,.58),
    ('row',6.65,11.48,.85), ('lane',8.97,13.65,.80), ('row',2.95,10.38,.78),
    ('cottage',4.45,14.45,.75), ('row',8.20,9.42,.68),
]


def ink_polygon(points):
    im = Image.new('L',(W,H))
    ImageDraw.Draw(im).polygon(points,fill=255)
    return im


def paint_steps(terrain, levels):
    top,bottom,plan,_,_ = PLATES[2]
    (u,v),(uu,vv) = plan[4:6]
    left,right = -10.55,-8.82
    run = 1.57
    count = 8

    def step_point(x, offset, height):
        z = v+(vv-v)*(x-u)/(uu-u)+offset
        a,b = world(x,z)
        return a,height,b

    for n in range(count):
        back,front = (count-n-1)*run/count,(count-n)*run/count
        lower,higher = bottom+n*(top-bottom)/count,bottom+(n+1)*(top-bottom)/count
        lip = [step_point(x,front,higher) for x in (left,right)]
        terrain.face(lip+[step_point(x,front,lower) for x in (right,left)], 188)
        terrain.face(lip+[step_point(x,back,higher) for x in (right,left)], 252)

    walkway = [project(*step_point(x,offset,0)) for x,offset in
               [(left,0),(right,0),(right,run),(left,run)]]
    mask = ink_polygon(walkway)
    assert not ImageChops.subtract(mask,levels.point(lambda i:255 if i in (2,3) else 0)).getbbox()
    levels.paste(255,mask=mask)


def paint_terrain():
    terrain = Raster()
    levels = Image.new('L',(W,H))
    plan_draw = ImageDraw.Draw(levels)
    for i,(top,bottom,plan,paper,cliff) in enumerate(PLATES,1):
        for (u,v),(uu,vv) in zip(plan,plan[1:]+plan[:1]):
            if u<=uu:
                continue
            x,z = world(u,v)
            xx,zz = world(uu,vv)

            def band(a,b,lo,hi,tone):
                def corner(t,h):
                    return (x+(xx-x)*t,h,z+(zz-z)*t)
                terrain.face([corner(a,lo),corner(b,lo),corner(b,hi),corner(a,hi)],tone)

            band(0,1,bottom,top,cliff+round((vv-v)/math.hypot(uu-u,vv-v)*10))
            for row in range(1,4):
                y = bottom+(top-bottom)*row/4
                band(0,1,y-.014,y+.014,cliff+22)
            cells = max(1,round(math.hypot(uu-u,vv-v)/.80))
            for row in range(4):
                y = bottom+(top-bottom)*row/4
                for cell in range(1,cells):
                    a = (cell-(row%2)*.5)/cells
                    band(a,a+.054/cells,y,y+(top-bottom)/4,cliff+17)
        terrain.face([(x,top,z) for u,v in plan for x,z in [world(u,v)]],paper)
        plan_draw.polygon([ground(u,v) for u,v in plan],fill=i)

    paint_steps(terrain,levels)
    paper = Image.frombytes('L',terrain.size,bytes(terrain.tone)).convert('RGBA')
    paper.putalpha(terrain.alpha())
    for top,_,plan,_,_ in PLATES:
        tile = Image.frombytes('L',terrain.size,bytes(255 if abs(y-top)<1e-6 else 0 for y in terrain.depth))
        grid = Image.new('RGBA',terrain.size)
        draw = ImageDraw.Draw(grid)
        for i in range(-11,12):
            k = i*2.00
            for p,q in [((k,top,-36),(k,top,36)),((-36,top,k),(36,top,k))]:
                draw.line((project(*p),project(*q)),fill='#dedede' if i%2==0 else '#e9e9e9')
        rim = [ground(u,v,top) for u,v in plan]
        draw.line(rim+[rim[0]],fill='#bdbdbd',width=2)
        grid.putalpha(ImageChops.multiply(grid.getchannel('A'),tile))
        paper.alpha_composite(grid)
    return terrain, levels, paper


def plan_rect(x,z,w,d,y=0):
    return [project(x+a,y,z+b) for a,b in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]]


def street_position(route, point):
    x,y = point
    positions = []
    traveled = 0
    for (ax,ay),(bx,by) in zip(route,route[1:]):
        dx,dy = bx-ax,by-ay
        length = math.hypot(dx,dy)
        t = max(0,min(1,((x-ax)*dx+(y-ay)*dy)/length**2))
        positions.append((math.hypot(x-ax-t*dx,y-ay-t*dy),traveled+t*length))
        traveled += length
    return min(positions)[1]


def build(name,x,y,z,scale):
    model = models.Model()
    getattr(models,name)(model)
    faces = [([(x+scale*a,y+scale*b,z+scale*c) for a,b,c in points],tone)
             for points,tone in model.faces]
    verts = [p for points,_ in faces for p in points]
    return faces,verts


def raster_model(faces,verts,terrain=None,base=0):
    # Include a thin gutter so the two sprite states sample transparent pixels at their join.
    spread = [(x+.55*(y-base),base,z+.15*(y-base)) for x,y,z in verts] if terrain else []
    screen = [project(*v) for v in verts+spread]
    xs,ys = zip(*screen)
    bounds = (math.floor(min(xs))-3,math.floor(min(ys))-3,math.ceil(max(xs))+4,math.ceil(max(ys))+4)
    assert bounds[0]>=0 and bounds[1]>=0 and bounds[2]<=W and bounds[3]<=H, bounds
    raster = Raster(bounds)
    for vertices,tone in faces:
        raster.face(vertices,tone)
    if terrain:
        l,t,r,b = bounds
        for y in range(t,b):
            row = (y-t)*raster.size[0]-l
            for x in range(l,r):
                if raster.depth[row+x] < terrain.depth[y*W+x]-1e-5:
                    raster.depth[row+x] = EMPTY
    return raster


def front_of(a,b):
    l,t,r,bot = a.bounds
    ll,tt,rr,bb = b.bounds
    direction = 0
    for y in range(max(t,tt),min(bot,bb)):
        ra = (y-t)*a.size[0]-l
        rb = (y-tt)*b.size[0]-ll
        for x in range(max(l,ll),min(r,rr)):
            za,zb = a.depth[ra+x],b.depth[rb+x]
            if za==EMPTY or zb==EMPTY:
                continue
            sign = 1 if za>zb else -1
            assert direction in (0,sign), 'Inconsistent depth order between overlapping silhouettes'
            direction = sign
    return direction


def sprite_sheet(raster,faces,terrain,solids,base):
    alpha = raster.alpha()
    tone = Image.frombytes('L',raster.size,bytes(raster.tone))
    l,t,r,b = raster.bounds
    shadow = Image.new('L',raster.size)
    shade = ImageDraw.Draw(shadow)
    for vertices,_ in faces:
        points = [project(x+.55*(y-base),base,z+.15*(y-base)) for x,y,z in vertices]
        shade.polygon([(x-l,y-t) for x,y in points],fill=49)
    floor = Image.frombytes('L',raster.size,bytes(255 if abs(terrain.depth[y*W+x]-base)<1e-6 else 0
                            for y in range(t,b) for x in range(l,r)))
    floor = ImageChops.subtract(floor,solids.crop(raster.bounds))
    solid = Image.new('RGBA',raster.size,(62,62,67))
    solid.putalpha(ImageChops.multiply(shadow.filter(ImageFilter.GaussianBlur(.85)),floor))
    stone = tone.convert('RGBA')
    stone.putalpha(alpha)
    solid.alpha_composite(stone)

    gray = Image.new('L',raster.size,254)
    gray.paste(tone,mask=alpha)
    line = ImageChops.subtract(gray.filter(ImageFilter.MaxFilter(3)),gray.filter(ImageFilter.MinFilter(3)))
    sketch = ImageChops.subtract(gray.point(lambda c:251-round((255-c)*.13)),line.point(lambda c:round(c*.39)))
    sketch = sketch.convert('RGBA')
    sketch.putalpha(alpha)
    sheet = Image.new('RGBA',(raster.size[0],2*raster.size[1]))
    sheet.paste(sketch,(0,0))
    sheet.paste(solid,(0,raster.size[1]))
    return sheet


def bake():
    terrain,levels,paper = paint_terrain()
    route = [tuple(map(round,ground(u,v))) for u,v in STREET]
    corridor = Image.new('L',(W,H))
    ImageDraw.Draw(corridor).line(route,fill=255,width=17,joint='curve')
    ground_only = levels.point(lambda i:255 if i==1 else 0)
    assert not ImageChops.subtract(corridor,ground_only).getbbox(), 'Street leaves the lower terrace'
    visible_ground = Image.frombytes('L',(W,H),bytes(255 if height==0 else 0 for height in terrain.depth))
    assert not ImageChops.subtract(corridor,visible_ground).getbbox(), 'A terrace obscures the street'
    socket = ink_polygon(plan_rect(0,0,8.14,8.14))
    assert not ImageChops.multiply(corridor,socket).getbbox(), 'Street crosses the cube socket'
    draw = ImageDraw.Draw(paper)
    draw.line(route,fill='#cbcbcd',width=15,joint='curve')
    draw.line(route,fill='#fcfcfc',width=11,joint='curve')
    for w,tone in [(8.14,161),(7.77,219),(6.67,193),(6.54,230)]:
        draw.polygon(plan_rect(0,0,w,w),fill=(tone,tone,tone))

    soil = socket.copy()
    opaque = Image.new('L',(W,H))
    rasters, parcels, geometry = [],[],[]
    for n,(name,u,v,s) in enumerate(SITES):
        x,z = world(u,v)
        level = levels.getpixel(tuple(map(round,ground(u,v))))
        assert 1<=level<=len(PLATES), f'{name} at {(u,v)} needs a flat foundation'
        base = PLATES[level-1][0]
        faces,verts = build(name,x,base,z,s)
        xx,_,zz = zip(*verts)
        hull = plan_rect((min(xx)+max(xx))/2,(min(zz)+max(zz))/2,max(xx)-min(xx)+.25,max(zz)-min(zz)+.25)
        foundation = ink_polygon(hull)
        supported = levels.point(lambda i:255 if i==level else 0)
        assert not ImageChops.subtract(foundation,supported).getbbox(), f'{name} at {(u,v)} crosses a terrace edge'
        assert not ImageChops.multiply(foundation,soil).getbbox(), f'{name} at {(u,v)} overlaps a neighbor or the plaza'
        soil = ImageChops.lighter(soil,foundation)
        if name=='triumph':
            foundation = Image.new('L',(W,H))
            footings = ImageDraw.Draw(foundation)
            for side in (-1,1):
                footings.polygon(plan_rect(x+side*1.48*s,z,1.16*s,1.87*s),fill=255)
        assert not ImageChops.multiply(foundation,corridor).getbbox(), f'{name} at {(u,v)} blocks the street'

        raster = raster_model(faces,verts,terrain,base)
        rasters.append(raster)
        geometry.append((base,faces))
        opaque.paste(255,raster.bounds,mask=raster.alpha())
        l,t,r,b = raster.bounds
        pin_height = {'stoa':2.96,'peristyle':2.52,'workshop':1.65,'library':2.83}.get(name,1)
        parcels.append(dict(n=n,x=l,y=t,w=r-l,h=b-t,kind=name,
                            order=round(street_position(route,ground(u,v))),
                            pin=tuple(map(round,project(x,base+pin_height*s,z)))))

    # Place the browser's default 12cqw cube into the same depth order as the parcels.
    proxy = models.Model()
    proxy.box(0,0,0,6.4,6.4,6.4)
    cube = len(rasters)
    rasters.append(raster_model(proxy.faces,[p for points,_ in proxy.faces for p in points]))
    behind = [set() for _ in rasters]
    for a,b in combinations(range(len(rasters)),2):
        try:
            direction = front_of(rasters[a],rasters[b])
        except AssertionError as exc:
            raise AssertionError(f'{exc}: parcels {a}, {b}') from exc
        if direction>0:
            behind[a].add(b)
        elif direction<0:
            behind[b].add(a)
    assert cube in behind[4], 'The foreground columns should occlude the cube'
    opaque.paste(255,rasters[cube].bounds,mask=rasters[cube].alpha())
    order = []
    remaining = set(range(len(rasters)))
    while remaining:
        ready = [i for i in remaining if not behind[i] & remaining]
        assert ready, 'Cyclic depth order'
        i = min(ready,key=lambda i:(SITES[i][2] if i<cube else 0,i))
        order.append(i)
        remaining.remove(i)

    OUT.mkdir(exist_ok=True)
    for n,(base,faces) in enumerate(geometry):
        sprite_sheet(rasters[n],faces,terrain,opaque,base).save(OUT/f'{n}.webp',lossless=True,method=6)
    for i in order[order.index(cube)+1:]:
        parcels[i]['near'] = True
    (OUT/'map.json').write_text(json.dumps(dict(route=route,joint=JOINT,
                                                parcels=[parcels[i] for i in order if i!=cube]),separators=(',',':'))+'\n')
    paper.save(OUT/'island.webp',quality=94,method=6)
    print(f'Baked {len(parcels)} parcels with supported footings, a clear street and a consistent depth order.')


if __name__=='__main__':
    bake()
