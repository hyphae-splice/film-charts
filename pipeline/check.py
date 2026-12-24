"""Checks that every film is tied to the right record and that its figures add up.

build2.py runs these before it writes data.json, so a bad match stops the build (and the weekly
refresh) instead of reaching the site. Run it alone on the built file with:  python3 -I check.py
"""
import csv, json, os, re, sys, urllib.parse

os.chdir(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.getcwd())
from matching import norm, year_ok

# IMDb lists these under another title or year; each was checked by hand
OTHER_TITLE = {
    'tt2488496': 'Star Wars: Episode VII - The Force Awakens',
    'tt2527336': 'Star Wars: Episode VIII - The Last Jedi',
    'tt2527338': 'Star Wars: Episode IX - The Rise of Skywalker',
    'tt0080684': 'Star Wars: Episode V - The Empire Strikes Back',
    'tt0086190': 'Star Wars: Episode VI - Return of the Jedi',
    'tt0241527': "Harry Potter and the Sorcerer's Stone",
    'tt0120755': 'Mission: Impossible II',
    'tt32820897': 'Demon Slayer: Kimetsu No Yaiba Infinity Castle',
    'tt1555149': 'Elite Squad 2: The Enemy Within',
    'tt13539646': 'The Wandering Earth II',
    'tt16539454': 'Pushpa: The Rule - Part 2',
}
OTHER_YEAR = {'tt1179904': '2007'}  # Paranormal Activity: festival premiere, released 2009
WIKI_TITLE = {'tt4520988': ['Frozen 2'], 'tt6806448': ['Hobbs & Shaw']}  # shorter article titles
MIN_VOTES = 20000  # any Hollywood film with a $300M gross has far more than this


def matches(films):
    """Is each film tied to its own IMDb, Wikipedia and TMDB record?"""
    bad = []
    imdb = {x['tconst']: x for x in csv.DictReader(open('data2/basics_subset.tsv'), delimiter='\t', quoting=csv.QUOTE_NONE)}
    tmdb = json.load(open('data2/tmdb.json'))
    seen = {}
    for f in films:
        k, i = f"{f['t']} ({f['y']})", f.get('imdb')
        if not i:
            bad.append(f'{k}: no IMDb id')
            continue
        if i in seen:
            bad.append(f'{k}: shares {i} with {seen[i]}')
        seen[i] = k
        x = imdb.get(i)
        if not x:
            bad.append(f'{k}: {i} is not in data2/basics_subset.tsv (run refresh_sources.py imdb)')
            continue
        if x['type'] != 'movie':
            bad.append(f"{k}: {i} is a {x['type']}, not a film")
        if norm(OTHER_TITLE.get(i, f['t'])) not in (norm(x['title']), norm(x['original'])):
            bad.append(f"{k}: {i} is titled {x['title']!r}")
        if not year_ok(x['year'], OTHER_YEAR.get(i, f['y'])):
            bad.append(f"{k}: {i} is dated {x['year']}")
        if f['c'] == 'USA' and f['ww'] >= 3e8 and f.get('iv', 0) < MIN_VOTES:
            bad.append(f"{k}: only {f.get('iv', 0)} IMDb votes for a ${f['ww'] / 1e6:.0f}M film")
        rt = (tmdb.get(i) or {}).get('runtime')
        if rt and x['runtime'].isdigit() and abs(rt - int(x['runtime'])) > 30:
            bad.append(f"{k}: runs {x['runtime']} min on IMDb but {rt} on TMDB")
        if f.get('wiki'):
            page = urllib.parse.unquote(f['wiki'].split('/wiki/')[-1]).replace('_', ' ')
            years = re.findall(r'\((\d{4}) ', page)
            if years and not year_ok(years[0], f['y']):
                bad.append(f'{k}: Wikipedia link is to {page!r}')
            if f['c'] == 'USA' and norm(re.sub(r' \(.*?\)$', '', page)) not in {norm(n) for n in (f['t'], x['title'], x['original'], *WIKI_TITLE.get(i, ()))}:
                bad.append(f'{k}: Wikipedia link is to {page!r}')
    for w in json.load(open('data2/match_warnings.json')):
        bad.append(f"{w['film']}: {w['other']} has the same title and year as {w['imdb']} and more votes ({w['other_votes']} against {w['votes']})")
    return bad


def figures(films):
    """Do the money figures hang together?"""
    bad = []
    for f in films:
        k = f"{f['t']} ({f['y']})"
        if not 0 <= f['dom'] <= f['ww']:
            bad.append(f'{k}: domestic gross is more than worldwide')
        if abs(sum(t[1] for t in f['tr']) - f['ww']) > 10:
            bad.append(f'{k}: yearly takings do not add up to the total')
        if any(t[1] < 0 or t[3] < 0 for t in f['tr']) or [t[0] for t in f['tr']] != sorted({t[0] for t in f['tr']}):
            bad.append(f'{k}: yearly takings are negative or out of order')
        if f['tr'][0][0] != f['y']:
            bad.append(f"{k}: takings start in {f['tr'][0][0]}")
        for key, v in (('wr', f['ww']), ('br', f['b'])):
            if f.get(key) and not f[key][0] <= v <= f[key][1]:
                bad.append(f'{k}: {key} range does not include the figure used')
    return bad


def check(films):
    return matches(films) + figures(films)


if __name__ == '__main__':
    problems = check(json.load(open('../data.json')))
    print('\n'.join(problems) or 'All films pass')
    sys.exit(bool(problems))
