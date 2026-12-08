"""Small architectural models in the atlas's shared stone palette."""
import math


class Model:
    def __init__(self):
        self.faces = []

    def face(self, vertices, tone):
        self.faces.append((vertices, min(255, round(tone))))

    def box(self, x, y, z, w, h, d, tone=247):
        a, b = x-w/2, x+w/2
        e, f = z-d/2, z+d/2
        t = y+h
        self.face([(a,y,f),(b,y,f),(b,t,f),(a,t,f)], tone*.89)
        self.face([(b,y,e),(b,t,e),(b,t,f),(b,y,f)], tone*.76)
        self.face([(a,t,e),(b,t,e),(b,t,f),(a,t,f)], tone*1.04)

    def drum(self, x, y, z, base, top, h, sides=20, fluted=False):
        angles = [math.tau*i/sides for i in range(sides)]
        low = [(x+base*math.cos(a), y, z+base*math.sin(a)) for a in angles]
        high = [(x+top*math.cos(a), y+h, z+top*math.sin(a)) for a in angles]
        for i, a in enumerate(angles):
            j = (i+1) % sides
            a += math.pi/sides
            if math.cos(a)+math.sin(a) > 0:
                light = 217-29*math.cos(a)+18*math.sin(a)
                self.face([low[i],low[j],high[j],high[i]], light-(i%2)*12*fluted)
        if top:
            self.face(high, 253)

    def roof(self, x, y, z, w, d, h):
        a, b = x-w/2, x+w/2
        e, f = z-d/2, z+d/2
        self.face([(a,y,e),(x,y+h,e),(x,y+h,f),(a,y,f)], 252)
        self.face([(x,y+h,e),(b,y,e),(b,y,f),(x,y+h,f)], 211)
        self.face([(a,y,f),(b,y,f),(x,y+h,f)], 235)

    def steps(self, w, d):
        for i in range(3):
            self.box(0, .13*i, 0, w-.28*i, .13, d-.28*i, 252)

    def column(self, x, y, z, h, r):
        self.box(x, y, z, 2.9*r, .085*h, 2.9*r, 253)
        self.drum(x, y+.085*h, z, 1.25*r, r, .045*h)
        self.drum(x, y+.13*h, z, r, .81*r, .75*h, fluted=True)
        self.drum(x, y+.88*h, z, .81*r, 1.34*r, .063*h)
        self.box(x, y+.943*h, z, 2.78*r, .057*h, 2.78*r, 253)

    def arcade(self, x, w, d, radius, spring, top):
        """The soffit, front and piers enclose a genuinely open passage."""
        pier = w/2-radius
        for side in (-1, 1):
            self.box(x+side*(radius+pier/2), 0, 0, pier, top, d)
        def arc(r, a, z):
            return (x+r*math.cos(a), spring+r*math.sin(a), z)

        for i in range(16):
            a, b = math.pi*i/16, math.pi*(i+1)/16
            front, back = d/2, -d/2
            q, r = arc(radius,a,front), arc(radius,b,front)
            u, v = arc(radius+.14,a,front), arc(radius+.14,b,front)
            self.face([q,r,arc(radius,b,back),arc(radius,a,back)], 174)
            self.face([q,r,v,u], 235-7*(i%2))
            self.face([u,v,(v[0],top,front),(u[0],top,front)], 220)

    def house(self, x, z, w, d, h):
        self.box(x, 0, z, w, h, d, 245)
        self.roof(x, h, z, w+.16, d+.20, .33*w)
        self.box(x-.18*w, 0, z+d/2, .22, .56*h, .035, 157)
        self.box(x+.23*w, .45*h, z+d/2, .18, .22*h, .032, 176)
        self.box(x+w/2, .46*h, z-.21*d, .03, .22*h, .20, 174)


def acropolis(m):
    m.steps(5.80, 6.95)
    m.box(0,.39,0,3.15,2.46,4.32,232)
    for i in range(6):
        for j in range(8):
            if i in (0,5) or j in (0,7):
                m.column((i-2.5)*.93,.39,(j-3.5)*.79,2.46,.175)
    m.box(0,2.85,0,5.18,.24,6.17)
    for i in range(17):
        m.box((i-8)*.296,2.89,3.09,.105,.15,.028,224)
    m.box(0,3.09,0,5.50,.13,6.49)
    m.roof(0,3.22,0,5.48,6.46,.98)
    m.face([(-2.20,3.31,3.234),(2.20,3.31,3.234),(0,4.04,3.234)], 205)


def aqueduct(m):
    for i in range(-2,3):
        m.arcade(i*2.18,2.18,.88,.78,1.61,2.72)
    for i in range(6):
        x=(i-2.5)*2.18
        w=.40 if i in (0,5) else .67
        m.box(x,0,0,w,.24,1.19)
        m.box(x,1.53,0,w,.13,.97)
    m.box(0,2.72,0,11.32,.17,1.16)
    m.box(0,2.89,0,11.20,.12,.94,207)
    for z in (-.43,.43):
        m.box(0,3.01,z,11.20,.20,.19)


def triumph(m):
    m.arcade(0,3.86,1.44,1.02,1.90,3.10)
    for x in (-1.50,1.50):
        m.box(x,0,0,.93,.24,1.70)
        m.column(x,.24,.73,2.83,.19)
    m.box(0,3.10,0,4.08,.19,1.65)
    m.box(0,3.29,0,3.64,.58,1.44)
    m.box(0,3.43,.73,1.84,.26,.025,220)
    m.box(0,3.87,0,3.98,.15,1.62)


def gothic(m):
    m.steps(3.30,3.30)
    m.box(0,.39,0,2.52,4.43,2.52)
    for x in (-1.16,1.16):
        for z in (-1.16,1.16):
            m.box(x,.39,z,.58,2.81,.58)
            m.box(x,3.20,z,.43,1.82,.43)
            m.drum(x,5.02,z,.23,.23,.64,8)
            m.drum(x,5.66,z,.27,0,.75,8)
    for h in (1.96,3.24,4.80):
        m.box(0,h,0,2.74,.14,2.74)
    for h, w in ((.53,.82),(2.20,.56),(3.48,.42)):
        for t in ((0,) if w>.6 else (-.48,.48)):
            x, y = t, h
            profile=[(x-w/2,y),(x+w/2,y),(x+w/2,y+.71),(x+w*.36,y+.89),
                     (x,y+1.15),(x-w*.36,y+.89),(x-w/2,y+.71)]
            m.face([(p,q,1.267) for p,q in profile], 152)
            m.face([(1.267,q,p) for p,q in profile], 128)
            m.box(x,y,1.27,w+.13,.06,.15)
            m.box(1.27,y,x,.15,.06,w+.13)
    m.drum(0,4.94,0,1.17,1.11,.67,8)
    m.drum(0,5.61,0,1.14,.12,2.85,8)
    m.drum(0,8.46,0,.16,0,.39,8)


def columns(m):
    for x, height in ((-.98, 4.45), (.98, 5.35)):
        m.box(x,0,0,1.29,.16,1.49)
        m.column(x,.16,0,height,.25)


def stoa(m):
    m.steps(5.18,2.70)
    for x in (-1.96,-.98,0,.98,1.96):
        for z in (-.77,.77):
            m.column(x,.39,z,2.26,.155)
    m.box(0,2.65,0,4.57,.21,2.12)
    m.roof(0,2.86,0,4.68,2.24,.60)


def peristyle(m):
    m.steps(4.32,3.91)
    m.box(0,.39,0,1.72,.24,1.32,224)
    m.box(0,.63,0,1.42,.025,.99,199)
    for x in (-1.48,1.48):
        for z in (-1.26,0,1.26):
            m.column(x,.39,z,1.96,.146)
        m.box(x,2.35,0,.58,.19,3.11)
    for x in (-.50,.50):
        m.column(x,.39,-1.26,1.96,.146)
    m.box(0,2.35,-1.26,2.96,.19,.58)
    m.roof(0,2.54,-1.26,3.68,.78,.43)


def workshop(m):
    m.house(-.84,0,1.50,2.16,1.5)
    m.house(.84,-.28,1.35,1.60,1.74)
    m.box(.84,0,.69,1.48,.16,.61)
    for x in (.30,1.38):
        m.column(x,.16,.88,1.40,.10)
    m.box(.84,1.56,.67,1.57,.16,.89)


def library(m):
    m.steps(3.69,3.01)
    m.box(0,.39,0,3.16,2.19,2.43)
    m.box(0,2.58,0,3.32,.14,2.62)
    m.roof(0,2.72,0,3.31,2.66,.70)
    for x in (-1.02,0,1.02):
        m.box(x,1.50,1.217,.24,.44,.024,156)
    for x in (-.72,.72):
        m.column(x,.39,1.29,1.02,.089)
    m.box(0,1.41,1.25,1.76,.16,.39)


def row(m):
    m.house(-.84,.04,1.49,1.85,1.41)
    m.house(.77,-.16,1.42,1.64,1.15)


def lane(m):
    m.house(-.18,-.86,1.54,1.48,1.38)
    m.house(.12,.80,1.41,1.46,1.23)


def cottage(m):
    m.house(0,0,1.61,1.81,1.50)
