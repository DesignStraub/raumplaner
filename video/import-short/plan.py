"""Zeichnet den Vorzeige-Grundriss (11 × 9 m) für das Import-Short → out/import/plan.svg"""
import sys
S, X0, Y0, W, H = 100, 250, 300, 1600, 1500
X = lambda v: X0 + v * S
Y = lambda v: Y0 + v * S
o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="Helvetica Neue,Helvetica,Arial"><rect width="{W}" height="{H}" fill="#fff"/>']
def wall(a, b, c, d, t=.16): o.append(f'<line x1="{X(a)}" y1="{Y(b)}" x2="{X(c)}" y2="{Y(d)}" stroke="#16181c" stroke-width="{t*S}" stroke-linecap="square"/>')
def thin(a, b, c, d, s=1.6, col='#7b8087'): o.append(f'<line x1="{X(a)}" y1="{Y(b)}" x2="{X(c)}" y2="{Y(d)}" stroke="{col}" stroke-width="{s}"/>')
def box(a, b, w, h, r=4): o.append(f'<rect x="{X(a)}" y="{Y(b)}" width="{w*S}" height="{h*S}" rx="{r}" fill="none" stroke="#a9adb3" stroke-width="1.5"/>')
def circ(a, b, r): o.append(f'<circle cx="{X(a)}" cy="{Y(b)}" r="{r*S}" fill="none" stroke="#a9adb3" stroke-width="1.5"/>')
def win(a, b, l, v=False, t=.36):
    w, h = (t, l) if v else (l, t); x, y = (a - t/2, b) if v else (a, b - t/2)
    o.append(f'<rect x="{X(x)}" y="{Y(y)}" width="{w*S}" height="{h*S}" fill="#fff" stroke="#16181c" stroke-width="4"/>'); thin(*((a, b, a, b + l) if v else (a, b, a + l, b)), 4, '#16181c')
def door(a, b, l, v, s, out=False, t=.24):  # Öffnung ab (a,b), Blatt nach Seite s
    x, y, w, h = (a - t/2, b, t, l) if v else (a, b - t/2, l, t)
    o.append(f'<rect x="{X(x)-1}" y="{Y(y)}" width="{w*S+2}" height="{h*S}" fill="#fff"/>')
    if v: o.append(f'<path d="M{X(a)} {Y(b)} h{s*l*S} A{l*S} {l*S} 0 0 {1 if s>0 else 0} {X(a)} {Y(b+l)}" fill="none" stroke="#444" stroke-width="2"/>')
    else: o.append(f'<path d="M{X(a)} {Y(b)} v{s*l*S} A{l*S} {l*S} 0 0 {0 if s>0 else 1} {X(a+l)} {Y(b)}" fill="none" stroke="#444" stroke-width="2"/>')
def label(x, y, n, a): o.append(f'<text x="{X(x)}" y="{Y(y)}" font-size="34" font-weight="500" text-anchor="middle" fill="#16181c">{n}</text><text x="{X(x)}" y="{Y(y)+36}" font-size="26" text-anchor="middle" fill="#333">{a} m²</text>')
for w in [(0,0,11,0),(11,0,11,9),(11,9,0,9),(0,9,0,0)]: wall(*w, t=.36)
for w in [(6,0,6,5),(0,5,11,5),(4.2,5,4.2,9),(4.2,6.6,11,6.6),(7,6.6,7,9)]: wall(*w, t=.14)
door(6,3.6,.95,True,1); door(4.75,5,.95,False,-1); door(4.2,5.35,.9,True,-1); door(5.2,6.6,.85,False,1); door(8.2,6.6,.9,False,1); door(11,5.3,1.0,True,-1,t=.42)
win(1.2,0,3.4); win(7.4,0,2.2); win(0,1.3,2.4,True); win(11,1.4,2.0,True); win(0,6.0,1.8,True); win(1.2,9,1.8); win(5.2,9,.8); win(8,9,1.9)
label(3.1,2.35,'Living','29.1'); label(8.7,2.7,'Kitchen','24.1'); label(8.6,5.85,'Hall','10.1'); label(2.1,6.45,'Bedroom','15.8'); label(5.6,7.95,'Bath','6.3'); label(9.1,7.95,'Child','9.1')
box(.35,3.6,2.4,.9); box(.35,4.2,2.4,.3); box(7,.2,3.6,.62,2); circ(8.7,3.9,.55)
box(.95,7.3,1.8,1.5); box(1.05,8.35,.75,.38); box(1.9,8.35,.75,.38); box(4.45,8.2,.5,.6,20); box(9.7,7.0,1.0,1.7)
for a, b, l in [(0,6,'6.00'),(6,11,'5.00')]:
    thin(a,-.75,b,-.75); thin(a,-.87,a,-.4); thin(b,-.87,b,-.4); o.append(f'<text x="{X((a+b)/2)}" y="{Y(-.84)}" font-size="22" text-anchor="middle" fill="#666">{l}</text>')
o.append(f'<text x="{X(0)}" y="{Y(-1.75)}" font-size="46" font-weight="600" fill="#16181c">Ground floor</text>')
o.append(f'<text x="{X(11)}" y="{Y(10.1)}" font-size="22" text-anchor="end" fill="#777">Scale 1:50</text></svg>')
open(sys.argv[1], 'w').write('\n'.join(x for x in o if x))
