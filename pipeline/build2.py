import json,csv,gzip,os,re,sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,os.getcwd())  # python3 -I leaves the script's folder off the path
import check
# ---------- base rows
rows=[];sec='top'
for l in open('films.txt').read().splitlines():
  if l.startswith('# the numbers'): sec='top'
  if l.startswith('# classics'): sec='classic'
  if l.startswith('# country') or l.startswith('# more'): sec='country'
  if not l or l.startswith('#'): continue
  t,y,ww,dom,b,st,dr,c=l.split('|'); rows.append(dict(t=t,y=int(y),ww=int(ww),dom=int(dom),b=int(b),st=st.replace('Chinese studios','Asian studios'),d=dr,c=c,src='tn' if sec=='top' else 'est'))
ids=json.load(open('ids_full.json'))
def table(name):  # a reviewed CSV, keyed by title|year
  with open('data2/'+name,encoding='utf-8') as g: return {x['title']+'|'+x['year']:x for x in csv.DictReader(g)}
GROSS=table('grosses.csv')   # films outside The Numbers' chart: every figure found, and the one used
BUDGET=table('budgets.csv')  # budgets where sources disagree: the figure used, the range, and why
keys={r['t']+'|'+str(r['y']) for r in rows}
unknown=[k for k in [*GROSS,*BUDGET] if k not in keys]
if unknown: sys.exit('Not in films.txt: '+', '.join(unknown))
hv={'The Lion King|1994':(48.5,852),'Finding Nemo|2003':(40.6,801.4),'Snow White and the Seven Dwarfs|1937':(36,598),'Aladdin|1992':(34.63,748),'Beauty and the Beast|1991':(34,554),'Titanic|1997':(30.3,655),'Toy Story|1995':(26.65,401),'Avatar|2009':(26.5,400),'Jurassic Park|1993':(26,345),'Spider-Man|2002':(26,727),'The Little Mermaid|1989':(25.87,565),'Cinderella|1950':(25.8,293),'Shrek|2001':(25.3,450),'Independence Day|1996':(24.3,588),'Cars|2006':(23.4,334),'Frozen|2013':(22.4,415.651),'The Dark Knight|2008':(21.8,317),'One Hundred and One Dalmatians|1961':(21.1,264),'How the Grinch Stole Christmas|2000':(20.8,337),'Shrek 2|2004':(20.7,348)}
for r in rows:
  k=r['t']+'|'+str(r['y']); i=ids[k]
  r.update(imdb=i.get('imdb'),tmdb=i.get('tmdb'),rtid=i.get('rtid'),wiki=i.get('wiki'),rt=int(i['rt'].rstrip('%')) if i.get('rt') else None,mc=int(i['mc'].split('/')[0]) if i.get('mc') else None)
  if k in hv: r['hvu'],r['hv']=hv[k][0],round(hv[k][1]*1e6)
  b=BUDGET.get(k)
  if b:
    r['b']=int(b['used']);r['bn']=b['basis']
    if b['low']!=b['high']: r['br']=[int(b['low']),int(b['high'])]
  # budget cross-check against Wikidata (USD figures only); keep the closest figure when it differs by over 20%.
  # Films in budgets.csv have been reviewed, so their card shows the range and the reason instead.
  wc=i.get('wdcost') or []
  if wc and r['b'] and not b:
    c=min(wc,key=lambda x:abs(x-r['b']))
    if abs(c-r['b'])/r['b']>0.2: r['bwd']=c
  # where the figures come from
  g=GROSS.get(k)
  if g:
    r['ww'],r['dom'],r['src']=int(g['used']),int(g['domestic']),g['source']
    if g['low']!=g['high']: r['wr']=[int(g['low']),int(g['high'])]
    if g['note']: r['wn']=g['note']
  r['su']={'tn':'https://www.the-numbers.com/box-office-records/worldwide/all-movies/cumulative/all-time'}.get(r['src']) or (g and g['url']) or r.get('wiki')
# IMDb audience ratings, genres and runtimes
need={r['imdb'] for r in rows}
im={}
with gzip.open('data2/ratings.tsv.gz','rt') as g:
  next(g)
  for l in g:
    t,a,v=l.rstrip('\n').split('\t')
    if t in need: im[t]=(float(a),int(v))
bs={x['tconst']:x for x in csv.DictReader(open('data2/basics_subset.tsv'),delimiter='\t')}
tm=json.load(open('data2/tmdb.json')) if os.path.exists('data2/tmdb.json') else {}
for r in rows:
  if r['imdb'] in im: r['ir'],r['iv']=im[r['imdb']]
  b=bs.get(r['imdb'])
  if b:
    if b['runtime'].isdigit(): r['rn']=int(b['runtime'])
    if b['genres']!='\\N': r['g']=b['genres'].split(',')
  t=tm.get(r['imdb'])
  if t:
    if t.get('poster'): r['po']=t['poster']
    if not r.get('rn') and t.get('runtime'): r['rn']=t['runtime']
    if t.get('genres'): r['tg']=t['genres']
    if t.get('budget') and r['b'] and r['t']+'|'+str(r['y']) not in BUDGET and abs(t['budget']-r['b'])/r['b']>0.2: r['btm']=t['budget']
# opening weekends (domestic): The Numbers' 100 biggest, titles written as in films.txt
for x in csv.DictReader(open('data2/openings.csv')):
  for r in rows:
    if r['t']==x['title'] and str(r['y'])==x['year']: r['op']=int(x['opening'])
# admissions outside the US (national counts) and US streaming minutes (Nielsen year-end lists)
for x in csv.DictReader(open('data2/admissions.csv')):
  for r in rows:
    if r['t']==x['title'] and str(r['y'])==x['year']: r.setdefault('ad',{})[x['country']]=int(x['admissions'])
for x in csv.DictReader(open('data2/streaming.csv')):
  for r in rows:
    if r['t']==x['title'] and str(r['y'])==x['film_year']: r.setdefault('sm',[]).append([int(x['stream_year']),int(x['minutes']),x['source']])
# ---------- franchises
FR=[('Marvel Cinematic Universe',['Avengers','Iron Man','Black Panther','Captain America','Captain Marvel','Guardians of the Galaxy','Doctor Strange','Thor','Ant-Man','Deadpool & Wolverine','The Marvels','Spider-Man: No Way Home','Spider-Man: Far From Home','Spider-Man: Homecoming','Spider-Man: Brand New Day']),
('Star Wars',['Star Wars','Rogue One','The Empire Strikes Back','Return of the Jedi']),('Avatar',['Avatar']),('Jurassic Park',['Jurassic']),('Fast & Furious',['Furious','Fast Five','Fast X','F9']),
('Wizarding World',['Harry Potter','Fantastic Beasts']),('Middle-earth',['The Lord of the Rings','The Hobbit']),('Toy Story',['Toy Story']),('Frozen',['Frozen']),
('Despicable Me',['Despicable Me','Minions']),('Spider-Man (Sony)',['Spider-Man']),('DC',['The Dark Knight','The Batman','Batman v Superman','Superman','Man of Steel','Wonder Woman','Justice League','Suicide Squad','Aquaman','Joker']),
('X-Men',['X-Men','Deadpool','Logan']),('Mission: Impossible',['Mission: Impossible']),('Indiana Jones',['Indiana Jones','Raiders of the Lost Ark']),
('Pirates of the Caribbean',['Pirates of the Caribbean']),('Transformers',['Transformers']),('James Bond',['Skyfall','Spectre','No Time to Die','Casino Royale','Quantum of Solace','Goldfinger']),('Shrek',['Shrek']),
('Ice Age',['Ice Age']),('Super Mario',['Super Mario']),('The Lion King',['The Lion King']),('Zootopia',['Zootopia']),('Inside Out',['Inside Out']),
('Finding Nemo',['Finding']),('Incredibles',['Incredibles']),('Moana',['Moana']),('Ne Zha',['Ne Zha']),('Demon Slayer',['Demon Slayer']),
('The Wandering Earth',['The Wandering Earth']),('Detective Chinatown',['Detective Chinatown']),('Hunger Games',['Hunger Games']),('Jumanji',['Jumanji']),
('Twilight',['Twilight']),('Kung Fu Panda',['Kung Fu Panda']),('Madagascar',['Madagascar']),('How to Train Your Dragon',['How to Train Your Dragon']),
('Planet of the Apes',['Planet of the Apes']),('Men in Black',['Men in Black']),('The Matrix',['The Matrix']),('Narnia',['Chronicles of Narnia']),
('Monsters, Inc.',['Monsters University']),('The Hangover',['The Hangover']),('Top Gun',['Top Gun']),('Dune',['Dune']),('Wicked',['Wicked']),('Sing',['Sing']),
('Ghostbusters',['Ghostbusters']),('Back to the Future',['Back to the Future']),('Terminator',['Terminator']),('Home Alone',['Home Alone']),('The Godfather',['The Godfather']),
('Disney animation & remakes',['Snow White','Cinderella','One Hundred and One','Beauty and the Beast','Aladdin','The Little Mermaid','The Jungle Book','Alice in Wonderland','Lilo & Stitch','Bambi','Peter Pan','Lady and the Tramp','Maleficent']),
('Secret Life of Pets',['Secret Life of Pets']),('Taken',['Taken']),('Paddington',['Paddington'])]
for r in rows:
  for name,keys in FR:
    if any(re.search(r'(^|[\s:])'+re.escape(k)+r'($|[\s:,.\-–])',r['t']) for k in keys): r['fr']=name;break
  else: r['fr']='Standalone'
# ---------- co-production countries
CS={'GBR':['Harry Potter','Skyfall','Spectre','Bohemian Rhapsody','Paddington',"The King's Speech",'Slumdog'],'NZL':['The Lord of the Rings','The Hobbit'],'USA+GBR':['The Dark Knight','Oppenheimer','Barbie','The Odyssey'],'AUS':['Mad Max'],'HKG+CHN':['The Mermaid','Monster Hunt','Operation Red Sea']}
for r in rows:
  cs=[r['c']]
  if r['c'] in ('GBR','NZL','AUS','FRA') and r['st']!='Other' : cs.append('USA')
  if any(r['t'].startswith(k) for k in CS['USA+GBR']): cs=['USA','GBR']
  if any(r['t'].startswith(k) for k in CS['HKG+CHN']): cs=['HKG','CHN'] if r['c']=='HKG' else ['CHN','HKG']
  if r['t'].startswith('Paddington'): cs=['GBR','FRA']
  r['cs']=list(dict.fromkeys(cs))
# ---------- tranches (estimated re-release splits, $M worldwide); 'fix' = original fixed and reissues scaled to fill
TR={'Avatar|2009':{'t':[[2021,58],[2022,76]]},'Titanic|1997':{'t':[[2012,344],[2023,70]]},
'Star Wars|1977':{'t':[[1979,22.5],[1981,17.2],[1982,18],[1997,255.5]]},'E.T. the Extra-Terrestrial|1982':{'t':[[1985,60],[2002,68],[2022,15]]},
'Jaws|1975':{'t':[[1976,20],[1979,10]]},'The Exorcist|1973':{'t':[[1979,15],[2000,112]]},
'Snow White and the Seven Dwarfs|1937':{'fix':8,'t':[[1944,6],[1952,7],[1958,9],[1967,15],[1975,20],[1983,28],[1987,60],[1993,58]]},
'Gone with the Wind|1939':{'fix':40,'t':[[1942,4],[1947,6],[1954,8],[1961,15],[1967,80],[1971,40],[1974,30],[1989,3],[1998,7]]},
'Cinderella|1950':{'fix':10,'t':[[1957,8],[1965,12],[1973,20],[1981,30],[1987,40]]},
'One Hundred and One Dalmatians|1961':{'fix':14,'t':[[1969,15],[1979,25],[1985,30],[1991,61]]},
'The Sound of Music|1965':{'t':[[1973,20]]},'The Lion King|1994':{'t':[[2002,25],[2011,177]]},'Beauty and the Beast|1991':{'t':[[2002,31],[2012,63]]},
'The Little Mermaid|1989':{'t':[[1997,27]]},'Jurassic Park|1993':{'t':[[2013,116]]},
'Star Wars: Episode I – The Phantom Menace|1999':{'t':[[2012,102.7]]},'Finding Nemo|2003':{'t':[[2012,70]]},
"Harry Potter and the Philosopher's Stone|2001":{'t':[[2020,14]]},'Spirited Away|2001':{'t':[[2019,70]]},
'Bambi|1942':{'fix':3,'t':[[1947,4],[1957,8],[1966,12],[1975,20],[1982,35],[1988,60]]},
'Peter Pan|1953':{'fix':10,'t':[[1958,8],[1969,10],[1976,15],[1982,25],[1989,40]]},
'Lady and the Tramp|1955':{'fix':10,'t':[[1962,8],[1971,12],[1980,20],[1986,40]]},
'The Jungle Book|1967':{'fix':60,'t':[[1978,30],[1984,40],[1990,60]]},
'The Ten Commandments|1956':{'fix':122.7,'t':[[1966,13.3],[1972,4],[1989,2.1]]},
'Grease|1978':{'t':[[1998,40]]},'The Empire Strikes Back|1980':{'t':[[1981,26.8],[1982,14.5],[1997,124]]},
'Raiders of the Lost Ark|1981':{'t':[[1982,22],[1983,11]]},'Return of the Jedi|1983':{'t':[[1985,11.2],[1997,90]]},
'Demon Slayer: Kimetsu no Yaiba – The Movie: Mugen Train|2020':{'t':[[2021,180]]},'Top Gun|1986':{'t':[[2013,6]]},'Terminator 2: Judgment Day|1991':{'t':[[2017,4]]}}
# US & Canada takings by calendar year, added up from The Numbers' daily and weekly figures
EARNED={}
HOW={}  # 1: The Numbers' daily and weekly figures; 2: those plus reported re-release totals; 0: worked out from rentals
for x in csv.DictReader(open('data2/earned.csv',encoding='utf-8')):
  HOW[x['title']+'|'+x['year']]=1 if x['source'].startswith('The Numbers, daily') else 2 if x['source'].startswith('The Numbers') else 0
  EARNED.setdefault(x['title']+'|'+x['year'],{})[int(x['earned'])]=int(x['domestic'])
# Share of European cinema tickets sold in each year (European Audiovisual Observatory, LUMIERE)
OVER={}
for x in csv.DictReader(open('data2/overseas.csv',encoding='utf-8')): OVER.setdefault(x['title']+'|'+x['year'],{})[int(x['earned'])]=float(x['share'])
def split(r):
  '''[[year, worldwide, domestic], ...] for one film.
  Domestic: The Numbers' figures by year where it has them, otherwise in proportion to worldwide.
  International: re-releases in TR keep their own figure. The rest follows
  the yearly split of European admissions where LUMIERE has it, and otherwise the domestic split of the
  original run (the release year and the year after).'''
  k=r['t']+'|'+str(r['y']);spec=TR.get(k,{});E=EARNED.get(k);O=OVER.get(k)
  t={y:a*1e6 for y,a in spec.get('t',[])}
  if 'fix' in spec:
    orig=spec['fix']*1e6;sc=(r['ww']-orig)/sum(t.values());t={y:a*sc for y,a in t.items()}
  if O and not E: E={r['y']:r['dom']-sum(a*r['dom']/r['ww'] for a in t.values())}
  if not E:
    share=r['dom']/r['ww'];t[r['y']]=r['ww']-sum(t.values())
    return [[y,a,a*share] for y,a in sorted(t.items())]
  dom=dict(E)
  for y,a in t.items(): dom.setdefault(y,a*r['dom']/r['ww'])  # a re-release The Numbers doesn't date
  last=max((y for y in E if y<=r['y']+1 and y not in t),default=r['y'])
  dom[last]=dom.get(last,0)+r['dom']-sum(dom.values())  # the untracked tail ends the original run
  intl={y:max(0,a-dom.get(y,0)) for y,a in t.items()}
  rest=r['ww']-r['dom']-sum(intl.values())
  run={y:dom[y] for y in dom if y<=r['y']+1 and y not in t}
  if O: run={y:s for y,s in O.items() if y not in t}
  if sum(run.values())<=0: run={r['y']:1}  # opened in the US later than elsewhere
  for y,d in run.items(): intl[y]=intl.get(y,0)+rest*d/sum(run.values())
  return [[y,dom.get(y,0)+intl.get(y,0),dom.get(y,0)] for y in sorted({*dom,*intl})]
for r in rows:
  k=r['t']+'|'+str(r['y']);r['tr']=split(r)
  whole=[round(a) for _,a,_ in r['tr']];whole[0]+=r['ww']-sum(whole)  # rounding
  r['tr']=[[y,w,d] for (y,_,d),w in zip(r['tr'],whole)]
  if k in TR: r['trk']=1
  if k in EARNED: r['trm']=HOW[k]
  if r.get('trm')==0: del r['trm']
  if k in OVER: r['tro']=1
# ---------- ticket prices (average US price by year)
TIX={1933:.23,1937:.23,1940:.24,1943:.27,1946:.33,1948:.36,1954:.45,1958:.68,1963:.85,1967:1.20,1971:1.65,1974:1.87,1975:2.05,1976:2.13,1977:2.23,1978:2.34,1979:2.51,1980:2.69,1981:2.78,1982:2.94,1983:3.15,1984:3.36,1985:3.55,1986:3.71,1987:3.91,1988:4.11,1989:3.97,1990:4.23,1991:4.21,1992:4.15,1993:4.14,1994:4.18,1995:4.35,1996:4.42,1997:4.59,1998:4.69,1999:5.08,2000:5.39,2001:5.66,2002:5.81,2003:6.03,2004:6.21,2005:6.41,2006:6.55,2007:6.88,2008:7.18,2009:7.50,2010:7.89,2011:7.93,2012:7.96,2013:8.13,2014:8.17,2015:8.43,2016:8.65,2017:8.97,2018:9.11,2019:9.16,2020:9.18,2021:10.17,2022:10.53,2023:10.94,2024:11.31,2025:11.31,2026:11.31}
ks=sorted(TIX)
def tix(y):
  y=min(max(y,1933),2026)
  if y in TIX: return TIX[y]
  lo=max(k for k in ks if k<y); hi=min(k for k in ks if k>y); return TIX[lo]+(TIX[hi]-TIX[lo])*(y-lo)/(hi-lo)
for r in rows:
  # tranche = [year earned, reported $, 2026 $ by ticket price, US & Canada tickets]
  r['tr']=[[y,a,round(a*tix(2026)/tix(y)),round(d/tix(y))] for y,a,d in r['tr']]
  r['b26']=round(r['b']*tix(2026)/tix(r['y']))
  if r.get('op'): r['opt']=round(r['op']/tix(r['y']))
films=[{k:v for k,v in r.items() if v is not None} for r in rows]
# biggest flops: estimated losses (low-high, nominal) from Wikipedia's list of biggest box-office bombs,
# restated in 2026 dollars with the same ticket-price index. Kept apart from the main rankings.
FLOPSRC='https://en.wikipedia.org/wiki/List_of_biggest_box-office_bombs'
flops=[]
for x in csv.DictReader(open('data2/flops.csv')):
  y=int(x['year']);k=tix(2026)/tix(y)
  flops.append({'t':x['title'],'y':y,'st':x['studio'],'d':x['director'],'imdb':x['imdb'],'tmdb':x['tmdb'],'po':x['poster'] or None,
    'b':[int(x['budget_lo']),int(x['budget_hi'])],'ww':int(x['gross']),'loss':[int(x['loss_lo']),int(x['loss_hi'])],
    'loss26':[round(int(x['loss_lo'])*k),round(int(x['loss_hi'])*k)],'note':x['note'] or None,'src':FLOPSRC})
flops.sort(key=lambda f:-(f['loss26'][0]+f['loss26'][1]))
fl={f['imdb'] for f in flops}
for f in films:
  if f.get('imdb') in fl: f['flop']=1
problems=check.check(films)
if problems: sys.exit('Nothing written. '+str(len(problems))+' problems:\n'+'\n'.join(problems))
json.dump([{k:v for k,v in f.items() if v is not None} for f in flops],open('../flops.json','w'),separators=(',',':'),ensure_ascii=False)
json.dump(films,open('../data.json','w'),separators=(',',':'),ensure_ascii=False)
print(len(films),'films;',sum('op' in f for f in films),'openings;',sum('ad' in f for f in films),'with admissions;',sum('g' in f for f in films),'genres;',sum('bwd' in f for f in films),'budget flags')
