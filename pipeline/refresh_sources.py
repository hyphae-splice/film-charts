"""Refresh scores and economic data. Run: python3 -I refresh_sources.py  (needs query.wikidata.org, api.worldbank.org, datasets.imdbws.com)"""
import json,csv,io,os,urllib.request,urllib.parse
os.chdir(os.path.dirname(os.path.abspath(__file__)))
UA={'User-Agent':'FilmChartsBuilder/1.0'}
def get(url,data=None,headers={}):
    r=urllib.request.Request(url,data=data,headers={**UA,**headers});return urllib.request.urlopen(r,timeout=120).read()
# 1. Wikidata scores/ids for every film already in ids_full.json
ids=json.load(open('ids_full.json'))
imdbs=sorted({v['imdb'] for v in ids.values() if v.get('imdb')})
q='''SELECT ?imdb ?tmdb ?rtid ?wiki ?rt ?mc WHERE { VALUES ?imdb { %s } ?film wdt:P345 ?imdb; wdt:P4947 ?tmdb.
 OPTIONAL{?film wdt:P1258 ?rtid} OPTIONAL{?wiki schema:about ?film; schema:isPartOf <https://en.wikipedia.org/>}
 OPTIONAL{?film p:P444 ?s1. ?s1 ps:P444 ?rt; pq:P447 wd:Q105584. FILTER(STRENDS(?rt,"%%"))}
 OPTIONAL{?film p:P444 ?s2. ?s2 ps:P444 ?mc; pq:P447 wd:Q150248.} }'''%' '.join('"%s"'%i for i in imdbs)
rows=list(csv.DictReader(io.StringIO(get('https://query.wikidata.org/sparql',urllib.parse.urlencode({'query':q}).encode(),{'Accept':'text/csv'}).decode())))
by={}
for x in rows:
    d=by.setdefault(x['imdb'],{})
    for k in ('tmdb','rtid','wiki','rt','mc'):
        if x[k] and not d.get(k): d[k]=x[k]
for k,v in ids.items():
    d=by.get(v.get('imdb'),{})
    for kk in ('tmdb','rtid','wiki','rt','mc'):
        if d.get(kk): v[kk]=d[kk]
    if v.get('mc') and not v['mc'][0].isdigit(): v['mc']=None
ids.get('Toy Story 5|2026',{}).update(rt=None,mc=None)  # Wikidata copied Zootopia 2's scores; recheck before removing
json.dump(ids,open('ids_full.json','w'),indent=0)
# 2. IMDb ratings
open('data2/ratings.tsv.gz','wb').write(get('https://datasets.imdbws.com/title.ratings.tsv.gz'))
# 3. World Bank CPI and FX
C='USA;CHN;JPN;GBR;DEU;FRA;ITA;ESP;KOR;MEX;AUS;BRA;IND;RUS;IRN;ARG;SWE;NZL;HKG;EMU'
open('data2/cpi.json','wb').write(get(f'https://api.worldbank.org/v2/country/{C}/indicator/FP.CPI.TOTL?format=json&per_page=20000&date=1960:2030'))
open('data2/fx.json','wb').write(get(f'https://api.worldbank.org/v2/country/{C}/indicator/PA.NUS.FCRF?format=json&per_page=20000&date=1960:2030'))
print('refreshed',len(ids),'films')
