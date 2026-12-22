"""Link previews for each film.

Social sites and chat apps don't run JavaScript and never see the #film-... part
of a link, so a shared film link would show the same preview as the home page.
This writes, for every film in data.json:

  f/<imdb>.html      a tiny page with its own title, description and preview image,
                     which sends people straight on to the film's card on the site
  f/img/<imdb>.png   a 1200x630 preview card

Run after build2.py:  python3 -I pipeline/previews.py
Needs Pillow for the images (pip install pillow); without it only the pages are written.
"""
import json, os, html, math

os.chdir(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://hyphae-splice.github.io/film-charts/'
NAME = 'Film Gains'
films = json.load(open('../data.json'))
os.makedirs('../f/img', exist_ok=True)


def money(v):
    if v >= 1e9:
        return f'${v / 1e9:.2f}B'
    if v >= 1e6:
        return f'${v / 1e6:.0f}M'
    return f'${v:,.0f}'


tix = {f['imdb']: sum(t[2] for t in f['tr']) for f in films if f.get('imdb')}
order = sorted(tix, key=lambda k: -tix[k])
rank = {k: i + 1 for i, k in enumerate(order)}

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:
    Image = None
    print('previews: Pillow not installed, writing pages without images')

if Image:
    ANTON = 'fonts/Anton-Regular.ttf'
    ARCH = 'fonts/Archivo-VF.ttf'

    def font(path, size, weight=None):
        f = ImageFont.truetype(path, size)
        if weight:
            try:
                f.set_variation_by_axes([weight, 100])
            except Exception:
                pass
        return f

    BG, BAND, GOLD, INK, MUTE = (40, 6, 10), (92, 15, 27), (255, 204, 77), (251, 238, 228), (214, 190, 186)

    def card(f, path):
        W, H = 1200, 630
        im = Image.new('RGB', (W, H), BG)
        d = ImageDraw.Draw(im)
        d.rectangle([0, 0, W, 96], fill=BAND)
        d.rectangle([0, 96, W, 102], fill=GOLD)
        d.text((60, 26), NAME.upper(), font=font(ANTON, 40), fill=GOLD)
        d.text((W - 60, 36), 'the most successful films of all time', font=font(ARCH, 26, 500), fill=MUTE, anchor='ra')
        # title: up to two lines, shrinking to fit
        title = f['t'].upper()
        for size in (96, 84, 72, 62, 54, 46):
            fnt = font(ANTON, size)
            words, lines, cur = title.split(), [], ''
            for w in words:
                t = (cur + ' ' + w).strip()
                if d.textlength(t, font=fnt) <= 760:
                    cur = t
                else:
                    lines.append(cur)
                    cur = w
            lines.append(cur)
            if len(lines) <= 2 and all(d.textlength(l, font=fnt) <= 760 for l in lines):
                break
        y = 140
        for l in lines:
            d.text((60, y), l, font=fnt, fill=INK)
            y += int(size * 1.08)
        d.text((60, y + 18), f"{f['y']} · {f['d']}", font=font(ARCH, 30, 500), fill=MUTE)
        # marquee bulbs
        for i in range(14):
            d.ellipse([60 + i * 22, y + 76, 68 + i * 22, y + 84], fill=GOLD)
        # stats
        k = f['imdb']
        stats = [(money(tix[k]), 'in 2026 ticket prices'), (f'#{rank[k]}', f'of {len(films)} films'),
                 (('≈ ' if f.get('src') == 'est' else '') + money(f['ww']), 'reported gross')]
        x = 60
        for big, small in stats:
            d.text((x, 452), big, font=font(ANTON, 64), fill=GOLD)
            d.text((x, 548), small, font=font(ARCH, 24, 500), fill=MUTE)
            x += 250
        # pie: US & Canada (solid) vs international (pale)
        cx, cy, r = 1010, 300, 130
        share = f['dom'] / f['ww'] if f['ww'] else 0
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(122, 86, 48))
        if share > 0:
            d.pieslice([cx - r, cy - r, cx + r, cy + r], -90, -90 + 360 * share, fill=GOLD)
        d.text((cx, cy + r + 22), f'{round(share * 100)}% US & Canada', font=font(ARCH, 24, 600), fill=INK, anchor='ma')
        d.text((cx, cy + r + 54), f'{100 - round(share * 100)}% rest of world', font=font(ARCH, 22, 500), fill=MUTE, anchor='ma')
        im.quantize(48).save(path, optimize=False)  # flat colours: a palette keeps files small


n = 0
for f in films:
    k = f.get('imdb')
    if not k:
        continue
    title = f"{f['t']} ({f['y']})"
    desc = (f"{money(tix[k])} in today's money by ticket prices, #{rank[k]} of {len(films)}. "
            f"Reported worldwide gross {money(f['ww'])}{' (approximate)' if f.get('src') == 'est' else ''}. "
            f"Directed by {f['d']}.")
    target = f'../#film-{k}'
    e = html.escape
    page = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>{e(title)} · {NAME}</title>
<meta name="description" content="{e(desc)}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="canonical" href="{SITE}#film-{k}">
<meta property="og:site_name" content="{NAME}">
<meta property="og:type" content="website">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{SITE}f/{k}.html">
<meta property="og:image" content="{SITE}f/img/{k}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{e(title)}: {e(desc)}">
<meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0; url={target}">
<script>location.replace({json.dumps(target)})</script>
</head><body><p><a href="{target}">Open {e(f['t'])} on {NAME}</a></p></body></html>
'''
    open(f'../f/{k}.html', 'w').write(page)
    if Image:
        card(f, f'../f/img/{k}.png')
    n += 1
print('previews:', n, 'films' + ('' if Image else ' (pages only)'))
