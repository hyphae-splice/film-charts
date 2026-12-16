"""Refresh scores, metadata and interest data for every film in ids_full.json.

Run:  python3 -I refresh_sources.py

Needs network access to query.wikidata.org and datasets.imdbws.com. Optional steps:
- TMDB (posters, genres, budgets): set TMDB_READ_TOKEN (the API read access token) in the environment.
  Needs api.themoviedb.org. Never commit the token; in GitHub it lives in an Actions secret.
- Wikipedia pageviews: needs wikimedia.org.
Each optional step is skipped, keeping the last saved file, if it can't run.
Pass step names to run only some steps, e.g.  python3 -I refresh_sources.py pageviews
"""
import json, csv, io, os, sys, gzip, time, urllib.request, urllib.parse, urllib.error, datetime

os.chdir(os.path.dirname(os.path.abspath(__file__)))
UA = {'User-Agent': 'FilmCharts/1.0 (https://github.com/hyphae-splice/film-charts)'}
STEPS = set(sys.argv[1:]) or {'wikidata', 'imdb', 'tmdb', 'pageviews'}


def get(url, data=None, headers={}, timeout=120):
    r = urllib.request.Request(url, data=data, headers={**UA, **headers})
    return urllib.request.urlopen(r, timeout=timeout).read()


def save_pv(pv):
    with open('data2/pageviews.json.tmp', 'w') as f:
        json.dump(pv, f, indent=0)
    os.replace('data2/pageviews.json.tmp', 'data2/pageviews.json')


ids = json.load(open('ids_full.json'))
imdbs = sorted({v['imdb'] for v in ids.values() if v.get('imdb')})


def wikidata():

    # 1. Wikidata: ids, links, critic scores and reported cost (budget, USD only)
    q = '''SELECT ?imdb ?tmdb ?rtid ?wiki ?rt ?mc ?cost WHERE { VALUES ?imdb { %s } ?film wdt:P345 ?imdb.
     OPTIONAL{?film wdt:P4947 ?tmdb} OPTIONAL{?film wdt:P1258 ?rtid}
     OPTIONAL{?wiki schema:about ?film; schema:isPartOf <https://en.wikipedia.org/>}
     OPTIONAL{?film p:P444 ?s1. ?s1 ps:P444 ?rt; pq:P447 wd:Q105584. FILTER(STRENDS(?rt,"%%"))}
     OPTIONAL{?film p:P444 ?s2. ?s2 ps:P444 ?mc; pq:P447 wd:Q150248.}
     OPTIONAL{?film p:P2130 ?c. ?c psv:P2130 [wikibase:quantityAmount ?cost; wikibase:quantityUnit wd:Q4917]} }''' % ' '.join('"%s"' % i for i in imdbs)
    rows = list(csv.DictReader(io.StringIO(get('https://query.wikidata.org/sparql', urllib.parse.urlencode({'query': q}).encode(), {'Accept': 'text/csv'}, 180).decode())))
    by = {}
    for x in rows:
        d = by.setdefault(x['imdb'], {})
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
    resp = urllib.request.urlopen(urllib.request.Request('https://datasets.imdbws.com/title.basics.tsv.gz', headers=UA), timeout=600)
    with gzip.GzipFile(fileobj=resp) as g, open('data2/basics_subset.tsv', 'w') as out:
        out.write('tconst\truntime\tgenres\n')
        next(g)
        for line in g:
            p = line.decode('utf-8').rstrip('\n').split('\t')
            if p[0] in want:
                out.write(f'{p[0]}\t{p[7]}\t{p[8]}\n')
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



def pageviews():
    # 4. Wikipedia pageviews by year (optional)
    try:
        pv = json.load(open('data2/pageviews.json')) if os.path.exists('data2/pageviews.json') else {}
        end = datetime.date.today().replace(day=1).strftime('%Y%m%d00')
        fails = 0
        # films with no views yet go first, and progress is saved as it goes,
        # so a run cut short by rate limits still keeps what it fetched
        order = sorted(ids.items(), key=lambda kv: kv[1].get('imdb') in pv)
        for n, (k, v) in enumerate(order):
            if n and n % 10 == 0:
                save_pv(pv)
            if not v.get('wiki'):
                continue
            art = urllib.parse.quote(v['wiki'].rsplit('/wiki/', 1)[1], safe='')
            url = f'https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/{art}/monthly/2016010100/{end}'
            items = None
            for wait in (1, 5, 20, 60):
                try:
                    items = json.loads(get(url))['items']
                    break
                except urllib.error.HTTPError as e:
                    if e.code == 404:
                        break
                    time.sleep(wait)
                except Exception:
                    time.sleep(wait)
            if items is None:
                fails += 1
                if fails >= 8:
                    print('pageviews: stopping early after repeated errors; keeping earlier data')
                    break
                continue
            fails = 0
            yr = {}
            for it in items:
                y = it['timestamp'][:4]
                yr[y] = yr.get(y, 0) + it['views']
            pv[v['imdb']] = yr
            time.sleep(2)
        save_pv(pv)
        print('pageviews:', len(pv), 'films')
    except Exception as e:
        print('pageviews: skipped,', e)


for step in ('wikidata', 'imdb', 'tmdb', 'pageviews'):
    if step in STEPS:
        globals()[step]()
