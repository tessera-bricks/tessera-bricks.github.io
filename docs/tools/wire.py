# Briques en fil de fer (vue isométrique) pour les fonds de la doc. python3 tools/wire.py
import math, pathlib

C = math.cos(math.radians(30))

def brick(ox, oy, u, w, d, h=1.2, op=.3, ink='#8FB0FF'):
    P = lambda x, y, z: (ox + (x - z) * C * u, oy + (x + z) * .5 * u - y * u)
    def path(pts, extra=''):
        s = ' L'.join(f'{a:.1f} {b:.1f}' for a, b in pts)
        return f'<path d="M{s}" {extra}/>'
    out = [f'<g fill="none" stroke="{ink}" stroke-width="1.2" stroke-opacity="{op}" stroke-linejoin="round">']
    # arêtes cachées, en tirets
    hid = 'stroke-dasharray="3 4" stroke-opacity="%.2f"' % (op * .5)
    for a, b in (((0,0,0),(w,0,0)), ((0,0,0),(0,0,d)), ((0,0,0),(0,h,0))):
        out.append(path([P(*a), P(*b)], hid))
    # dessus, puis les deux faces vues
    out.append(path([P(0,h,0), P(w,h,0), P(w,h,d), P(0,h,d), P(0,h,0)]))
    out.append(path([P(0,h,d), P(0,0,d), P(w,0,d), P(w,0,0), P(w,h,0)]))
    out.append(path([P(w,h,d), P(w,0,d)]))
    rx, ry, sh = .3 * u * math.sqrt(1.5), .3 * u * math.sqrt(.5), .2 * u
    for i in range(w):
        for k in range(d):
            x, y = P(i + .5, h, k + .5)
            out.append(f'<ellipse cx="{x:.1f}" cy="{y-sh:.1f}" rx="{rx:.1f}" ry="{ry:.1f}"/>')
            out.append(f'<path d="M{x-rx:.1f} {y-sh:.1f} v{sh:.1f} a{rx:.1f} {ry:.1f} 0 0 0 {2*rx:.1f} 0 v{-sh:.1f}"/>')
    out.append('</g>')
    return ''.join(out)

def mark(x, y):
    return (f'<g fill="none" stroke="#8FB0FF" stroke-opacity=".45"><path d="M{x-11} {y}h22M{x} {y-11}v22"/>'
            f'<circle cx="{x}" cy="{y}" r="5.5"/></g>')

def dimension(x, y, u, w, d, label):
    a = (x - d * C * u, y + d * .5 * u + 14); b = (a[0] + w * C * u, a[1] + w * .5 * u)
    return (f'<path d="M{a[0]:.0f} {a[1]:.0f}L{b[0]:.0f} {b[1]:.0f}" stroke="#8FB0FF" stroke-opacity=".5"/>'
            f'<text x="{(a[0]+b[0])/2-14:.0f}" y="{(a[1]+b[1])/2+20:.0f}" font-family="monospace" font-size="11" '
            f'fill="#8FB0FF" fill-opacity=".7" text-anchor="middle">{label}</text>')

def svg(name, W, H, body):
    pathlib.Path('src/assets', name).write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">{body}</svg>')

# accueil : les briques entourent le titre sans passer dessous
svg('wire-hero.svg', 1440, 800,
    brick(95, 120, 22, 4, 2, op=.45) + dimension(95, 120, 22, 4, 2, '80 LDU') +
    brick(70, 470, 30, 2, 2, op=.3) + brick(235, 640, 26, 6, 1, .4, op=.22) +
    brick(1215, 110, 34, 2, 4, op=.35) + brick(1330, 410, 44, 2, 1, op=.25) +
    brick(1120, 600, 38, 3, 2, op=.4) + brick(1120, 554, 38, 2, 2, op=.4) +
    brick(520, 70, 18, 1, 1, op=.2) + brick(930, 700, 20, 2, 1, .4, op=.2) +
    mark(60, 30) + mark(1380, 30) + mark(60, 770) + mark(1380, 770))

# pages : un petit montage discret en bas à droite
svg('wire-corner.svg', 420, 380,
    brick(200, 200, 34, 4, 2, op=.24) + brick(200, 159, 34, 2, 2, op=.24) +
    brick(330, 70, 22, 2, 1, op=.18) + brick(70, 320, 18, 1, 1, op=.18) + mark(390, 350))
