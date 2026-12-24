"""Refresh scores, metadata and interest data for every film in ids_full.json.

Run:  python3 -I refresh_sources.py

Needs network access to query.wikidata.org and datasets.imdbws.com. Optional steps:
- TMDB (posters, genres, budgets): set TMDB_READ_TOKEN (the API read access token) in the environment.
  Needs api.themoviedb.org. Never commit the token; in GitHub it lives in an Actions secret.
Each optional step is skipped, keeping the last saved file, if it can't run.
Two things guard against a film being tied to the wrong record: when Wikidata has several items
under one IMDb id, the one whose title and year fit films.txt is used, and any film that shares
its title and year with a more-voted IMDb entry is listed in data2/match_warnings.json, which
check.py treats as an error.
Pass step names to run only some steps, e.g.  python3 -I refresh_sources.py tmdb
"""
import json, csv, io, os, sys, gzip, time, urllib.request, urllib.parse, urllib.error, datetime

os.chdir(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.getcwd())  # python3 -I leaves the script's folder off the path
from matching import norm, year_ok
UA = {'User-Agent': 'FilmCharts/1.0 (https://github.com/hyphae-splice/film-charts)'}
STEPS = set(sys.argv[1:]) or {'wikidata', 'imdb', 'tmdb'}


def get(url, data=None, headers={}, timeout=120):
    r = urllib.request.Request(url, data=data, headers={**UA, **headers})
    return urllib.request.urlopen(r, timeout=timeout).read()


ids = json.load(open('ids_full.json'))
imdbs = sorted({v['imdb'] for v in ids.values() if v.get('imdb')})


def wikidata():

    # 1. Wikidata: ids, links, critic scores and reported cost (budget, USD only)
    q = '''SELECT ?imdb ?film ?label (YEAR(?date) AS ?year) ?tmdb ?rtid ?wiki ?rt ?mc ?cost WHERE { VALUES ?imdb { %s } ?film wdt:P345 ?imdb.
     OPTIONAL{?film rdfs:label ?label. FILTER(LANG(?label)="en")} OPTIONAL{?film wdt:P577 ?date}
     OPTIONAL{?film wdt:P4947 ?tmdb} OPTIONAL{?film wdt:P1258 ?rtid}
     OPTIONAL{?wiki schema:about ?film; schema:isPartOf <https://en.wikipedia.org/>}
     OPTIONAL{?film p:P444 ?s1. ?s1 ps:P444 ?rt; pq:P447 wd:Q105584. FILTER(STRENDS(?rt,"%%"))}
     OPTIONAL{?film p:P444 ?s2. ?s2 ps:P444 ?mc; pq:P447 wd:Q150248.}
     OPTIONAL{?film p:P2130 ?c. ?c psv:P2130 [wikibase:quantityAmount ?cost; wikibase:quantityUnit wd:Q4917]} }''' % ' '.join('"%s"' % i for i in imdbs)
    rows = list(csv.DictReader(io.StringIO(get('https://query.wikidata.org/sparql', urllib.parse.urlencode({'query': q}).encode(), {'Accept': 'text/csv'}, 180).decode())))
    want = {v['imdb']: k.rsplit('|', 1) for k, v in ids.items() if v.get('imdb')}
    items = {}
    for x in rows:
        items.setdefault(x['imdb'], {}).setdefault(x['film'], []).append(x)
    by = {}
    for imdb_id, films in items.items():
        title, year = want[imdb_id]

        def fit(rs):  # a re-release or fan edit can carry the original's IMDb id
            return (norm(rs[0]['label']) == norm(title), any(year_ok(x['year'], year) for x in rs), len(rs))
        best = max(films.values(), key=fit)
        d = by[imdb_id] = {}
        for x in best:
            for k in ('tmdb', 'rtid', 'wiki', 'rt', 'mc'):
                if x[k] and not d.get(k):
                    d[k] = x[k]
            if x['cost']:
                d.setdefault('costs', set()).add(round(float(x['cost'])))
    for k, v in ids.items():
        d = by.get(v.get('imdb'), {})
        for kk in ('tmdb', 'rtid', 'wiki', 'rt', 'mc'):
            if d.get(kk):
                v[kk] = d[kk]
        v['wdcost'] = sorted(d['costs']) if d.get('costs') else None
        if v.get('mc') and not v['mc'][0].isdigit():
            v['mc'] = None
    ids.get('Toy Story 5|2026', {}).update(rt=None, mc=None)  # Wikidata copied Zootopia 2's scores; recheck before removing
    json.dump(ids, open('ids_full.json', 'w'), indent=0)
    print('wikidata: refreshed', len(ids), 'films')



def imdb():
    # 2. IMDb ratings, and genres and runtimes from title.basics (only our films are kept)
    open('data2/ratings.tsv.gz', 'wb').write(get('https://datasets.imdbws.com/title.ratings.tsv.gz'))
    want = set(imdbs)
    votes = {}
    with gzip.open('data2/ratings.tsv.gz', 'rt') as g:
        next(g)
        for line in g:
            a, _, c = line.rstrip('\n').split('\t')
            votes[a] = int(c)
    mine = {}
    for k, v in ids.items():
        mine.setdefault(norm(k.rsplit('|', 1)[0]), []).append((k, v.get('imdb')))
    rivals = []
    resp = urllib.request.urlopen(urllib.request.Request('https://datasets.imdbws.com/title.basics.tsv.gz', headers=UA), timeout=600)
    with gzip.GzipFile(fileobj=resp) as g, open('data2/basics_subset.tsv', 'w') as out:
        out.write('tconst\truntime\tgenres\ttype\ttitle\toriginal\tyear\n')
        next(g)
        for line in g:
            p = line.decode('utf-8').rstrip('\n').split('\t')
            if p[0] in want:
                out.write(f'{p[0]}\t{p[7]}\t{p[8]}\t{p[1]}\t{p[2]}\t{p[3]}\t{p[5]}\n')
            if p[1] == 'movie':
                for name in {norm(p[2]), norm(p[3])}:
                    for k, own in mine.get(name, []):
                        if p[0] != own and year_ok(p[5], k.rsplit('|', 1)[1]) and votes.get(p[0], 0) > votes.get(own, 0):
                            rivals.append({'film': k, 'imdb': own, 'votes': votes.get(own, 0), 'other': p[0], 'other_votes': votes[p[0]]})
    json.dump(rivals, open('data2/match_warnings.json', 'w'), indent=1, ensure_ascii=False)
    for x in rivals:
        print(f"imdb: WARNING {x['film']} is matched to {x['imdb']} but {x['other']} has the same title and more votes")
    print('imdb: ratings and basics updated')



def tmdb():
    # 3. TMDB (optional)
    tok = os.environ.get('TMDB_READ_TOKEN')
    if tok:
        try:
            old = json.load(open('data2/tmdb.json')) if os.path.exists('data2/tmdb.json') else {}
            out = {}
            for k, v in ids.items():
                tid = v.get('tmdb')
                if not tid:
                    fr = json.loads(get(f'https://api.themoviedb.org/3/find/{v["imdb"]}?external_source=imdb_id', headers={'Authorization': 'Bearer ' + tok, 'accept': 'application/json'}))
                    if fr.get('movie_results'):
                        tid = str(fr['movie_results'][0]['id'])
                if not tid:
                    continue
                m = json.loads(get(f'https://api.themoviedb.org/3/movie/{tid}', headers={'Authorization': 'Bearer ' + tok, 'accept': 'application/json'}))
                out[v['imdb']] = {'tmdb': tid, 'poster': m.get('poster_path'), 'budget': m.get('budget') or None, 'revenue': m.get('revenue') or None,
                                  'runtime': m.get('runtime') or None, 'genres': [x['name'] for x in m.get('genres', [])], 'release': m.get('release_date')}
                time.sleep(0.03)
            json.dump(out, open('data2/tmdb.json', 'w'), indent=0, ensure_ascii=False)
            print('tmdb:', len(out), 'films')
        except Exception as e:
            print('tmdb: skipped,', e)
    else:
        print('tmdb: skipped, no TMDB_READ_TOKEN')



# a step that fails (a source down, a 502) keeps last week's data and the
# other steps still run; three tries, a minute apart
for step in ('wikidata', 'imdb', 'tmdb'):
    if step not in STEPS:
        continue
    for attempt in range(3):
        try:
            globals()[step]()
            break
        except Exception as e:
            print(f'{step}: attempt {attempt + 1} failed: {e}')
            if attempt < 2:
                time.sleep(60)
    else:
        print(f'{step}: skipped, keeping earlier data')
