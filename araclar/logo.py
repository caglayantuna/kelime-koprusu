"""Logoyu üretir: simge.svg, logo.svg, logo-koyu.svg.  Kullanım: python3 araclar/logo.py
Harfler yazı tipinden değil, oyundaki köprüler gibi yuvarlak uçlu çizgilerden çizilir."""
import pathlib
KOK = pathlib.Path(__file__).resolve().parent.parent
H = {  # genişlik, çizgi yolu, nokta x konumları
 'K': (56, 'M0,0V100M54,0L2,56M24,36L56,100', []), 'E': (48, 'M48,0H0V100H48M0,50H40', []), 'L': (44, 'M0,0V100H44', []),
 'İ': (0, 'M0,0V100', [0]), 'M': (74, 'M0,100V0L37,54L74,0V100', []),
 'Ö': (72, 'M36,0A36,36 0 0 1 72,36V64A36,36 0 0 1 0,64V36A36,36 0 0 1 36,0Z', [20, 52]),
 'P': (54, 'M0,100V0H26A28,28 0 0 1 26,56H0', []), 'R': (56, 'M0,100V0H26A28,28 0 0 1 26,56H0M28,56L56,100', []),
 'Ü': (66, 'M0,0V67A33,33 0 0 0 66,67V0', [17, 49]),
 'S': (56, 'M54,18C49,6 40,0 28,0C12,0 2,10 2,25C2,57 56,42 56,75C56,90 45,100 28,100C14,100 4,93 0,81', []),
}
def yaz(metin, renk):
    x, o = 0, []
    for c in metin:
        g, yol, nokta = H[c]
        o.append(f'<g transform="translate({x})"><path d="{yol}"/>' + ''.join(f'<path d="M{n},-31v.01"/>' for n in nokta) + '</g>')
        x += g + 38
    return f'<g fill="none" stroke="{renk}" stroke-width="19" stroke-linecap="round" stroke-linejoin="round">{"".join(o)}</g>', x - 38

# Simge: tahtadan bir kesit. Ortada K taşı, kenarlara uzanan köprüler. 128 birimlik kare.
KOPRULER = '<path d="M-8,64H136M-12,140L140,-12" fill="none" stroke="{}" stroke-width="21"/>'
TAS = '<circle cx="64" cy="64" r="42" fill="#fff"/><path d="M51,42V86M77.5,42L52,66.5M61.5,58L78.5,86" fill="none" stroke="#123845" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>'
def isaret(zemin, yuvarlak=28):
    return (f'<clipPath id="k"><rect width="128" height="128" rx="{yuvarlak}"/></clipPath>'
            f'<g clip-path="url(#k)"><rect width="128" height="128" fill="{zemin}"/>{KOPRULER.format("#e8593f")}{TAS}</g>')
(KOK / 'simge.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">{isaret("#123845")}</svg>\n', 'utf8')
def logo(zemin, yazi):
    a, g1 = yaz('KELİME', yazi); b, g2 = yaz('KÖPRÜSÜ', yazi)
    ic = f'<g transform="scale(2.53)">{isaret(zemin)}</g><g transform="translate(388 46)">{a}</g><g transform="translate(388 214)">{b}</g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {388 + max(g1, g2) + 12:.0f} 324" role="img" aria-label="Kelime Köprüsü">{ic}</svg>\n'
(KOK / 'logo.svg').write_text(logo('#123845', '#123845'), 'utf8')
(KOK / 'logo-koyu.svg').write_text(logo('#28566a', '#eaf4f5'), 'utf8')
