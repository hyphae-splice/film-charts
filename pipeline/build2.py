import json,csv,gzip,os,re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
# ---------- base rows
rows=[];sec='top'
for l in open('films.txt').read().splitlines():
  if l.startswith('# the numbers'): sec='top'
  if l.startswith('# classics'): sec='classic'
  if l.startswith('# country') or l.startswith('# more'): sec='country'
  if not l or l.startswith('#'): continue
  t,y,ww,dom,b,st,dr,c=l.split('|'); rows.append(dict(t=t,y=int(y),ww=int(ww),dom=int(dom),b=int(b),st=st.replace('Chinese studios','Asian studios'),d=dr,c=c,src='tn' if sec=='top' else 'est'))
ids=json.load(open('ids_full.json'))
for x in csv.DictReader(open('t3.csv')):
  pass
new={}
for x in csv.DictReader(open('t3.csv')):
  new.setdefault(x['imdb'],x)
newmap={'The Battle at Lake Changjin':'tt13462900','Wolf Warrior 2':'tt7131870','Hi, Mom':'tt13364790','Ne Zha':'tt10627720','The Wandering Earth':'tt7605074','Detective Chinatown 3':'tt10370822','The Wandering Earth 2':'tt13539646','Operation Red Sea':'tt6878882','Monster Hunt':'tt3781476','Demon Slayer: Kimetsu no Yaiba – The Movie: Mugen Train':'tt11032374','Spirited Away':'tt0245429','Baahubali 2: The Conclusion':'tt4849438','Train to Busan':'tt5700672','The Intouchables':'tt1675434','Taken 2':'tt1397280','The Fifth Element':'tt0119116',"The King's Speech":'tt1504320','Slumdog Millionaire':'tt1010048','Paddington':'tt1109624','Crocodile Dundee':'tt0090555'}
imdbR=json.load(open('data2/imdb_all.json')) if False else None
hv={'The Lion King|1994':(48.5,852),'Finding Nemo|2003':(40.6,801.4),'Snow White and the Seven Dwarfs|1937':(36,598),'Aladdin|1992':(34.63,748),'Beauty and the Beast|1991':(34,554),'Titanic|1997':(30.3,655),'Toy Story|1995':(26.65,401),'Avatar|2009':(26.5,400),'Jurassic Park|1993':(26,345),'Spider-Man|2002':(26,727),'The Little Mermaid|1989':(25.87,565),'Cinderella|1950':(25.8,293),'Shrek|2001':(25.3,450),'Independence Day|1996':(24.3,588),'Cars|2006':(23.4,334),'Frozen|2013':(22.4,415.651),'The Dark Knight|2008':(21.8,317),'One Hundred and One Dalmatians|1961':(21.1,264),'How the Grinch Stole Christmas|2000':(20.8,337),'Shrek 2|2004':(20.7,348)}
for r in rows:
  k=r['t']+'|'+str(r['y'])
  if k in ids:
    i=ids[k]; r.update(imdb=i.get('imdb'),tmdb=i.get('tmdb'),rtid=i.get('rtid'),wiki=i.get('wiki'),rt=int(i['rt'].rstrip('%')) if i.get('rt') else None,mc=int(i['mc'].split('/')[0]) if i.get('mc') else None)
  elif r['t'] in newmap:
    x=new[newmap[r['t']]]; r.update(imdb=newmap[r['t']],tmdb=x['tmdb'] or None,rtid=x['rtid'] or None,wiki=x['wiki'] or None,rt=int(x['rt'].rstrip('%')) if x['rt'] else None,mc=int(x['mc'].split('/')[0]) if x['mc'] else None)
  if r['t']=='The Odyssey': r['wiki']='https://en.wikipedia.org/wiki/The_Odyssey_(2026_film)'
  if k in hv: r['hvu'],r['hv']=hv[k][0],round(hv[k][1]*1e6)
# IMDb audience
ids_needed={r['imdb'] for r in rows if r.get('imdb')}
im={}
with gzip.open('data2/ratings.tsv.gz','rt') as g:
  next(g)
  for l in g:
    t,a,v=l.rstrip('\n').split('\t')
    if t in ids_needed: im[t]=(float(a),int(v))
for r in rows:
  if r.get('imdb') in im: r['ir'],r['iv']=im[r['imdb']]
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
TR={'Avatar|2009':{'t':[[2010,33],[2021,57.7],[2022,76]]},'Titanic|1997':{'t':[[2012,344],[2023,70]]},
'Star Wars|1977':{'t':[[1978,40],[1979,23],[1981,17],[1982,15],[1997,256]]},'E.T. the Extra-Terrestrial|1982':{'t':[[1985,60],[2002,68],[2022,15]]},
'Jaws|1975':{'t':[[1976,20],[1979,10]]},'The Exorcist|1973':{'t':[[1979,15],[2000,112]]},
'Snow White and the Seven Dwarfs|1937':{'fix':8,'t':[[1944,6],[1952,7],[1958,9],[1967,15],[1975,20],[1983,28],[1987,60],[1993,58]]},
'Gone with the Wind|1939':{'fix':40,'t':[[1942,4],[1947,6],[1954,8],[1961,15],[1967,80],[1971,40],[1974,30],[1989,3],[1998,7]]},
'Cinderella|1950':{'fix':10,'t':[[1957,8],[1965,12],[1973,20],[1981,30],[1987,40]]},
'One Hundred and One Dalmatians|1961':{'fix':14,'t':[[1969,15],[1979,25],[1985,30],[1991,61]]},
'The Sound of Music|1965':{'t':[[1973,20]]},'The Lion King|1994':{'t':[[2002,25],[2011,177]]},'Beauty and the Beast|1991':{'t':[[2002,31],[2012,63]]},
'The Little Mermaid|1989':{'t':[[1997,27]]},'Toy Story|1995':{'t':[[2009,32]]},'Jurassic Park|1993':{'t':[[2013,116]]},
'Star Wars: Episode I – The Phantom Menace|1999':{'t':[[2012,102.7]]},'Finding Nemo|2003':{'t':[[2012,70]]},
"Harry Potter and the Philosopher's Stone|2001":{'t':[[2020,14]]},'Spirited Away|2001':{'t':[[2019,70]]},
'Bambi|1942':{'fix':3,'t':[[1947,4],[1957,8],[1966,12],[1975,20],[1982,35],[1988,60]]},
'Peter Pan|1953':{'fix':10,'t':[[1958,8],[1969,10],[1976,15],[1982,25],[1989,40]]},
'Lady and the Tramp|1955':{'fix':10,'t':[[1962,8],[1971,12],[1980,20],[1986,40]]},
'The Jungle Book|1967':{'fix':60,'t':[[1978,30],[1984,40],[1990,60]]},
'The Ten Commandments|1956':{'fix':60,'t':[[1966,15],[1972,8],[1989,3]]},
'Grease|1978':{'t':[[1998,40]]},'The Empire Strikes Back|1980':{'t':[[1981,26],[1982,20],[1997,124]]},
'Raiders of the Lost Ark|1981':{'t':[[1982,22],[1983,11]]},'Return of the Jedi|1983':{'t':[[1985,11],[1997,90]]},
'Ghostbusters|1984':{'t':[[1985,9.4]]},'Top Gun|1986':{'t':[[2013,6]]},'Terminator 2: Judgment Day|1991':{'t':[[2017,4]]}}
for r in rows:
  k=r['t']+'|'+str(r['y']); spec=TR.get(k)
  if not spec: r['tr']=[[r['y'],r['ww']]]; continue
  t=[[y,a*1e6] for y,a in spec['t']]
  if 'fix' in spec:
    orig=spec['fix']*1e6; s=sum(a for _,a in t); sc=(r['ww']-orig)/s; t=[[y,a*sc] for y,a in t]
  else: orig=r['ww']-sum(a for _,a in t)
  r['tr']=[[r['y'],round(orig)]]+[[y,round(a)] for y,a in t]; r['trk']=1
# ---------- factor tables
CPI={1937:14.4,1938:14.1,1939:13.9,1940:14.0,1941:14.7,1942:16.3,1943:17.3,1944:17.6,1945:18.0,1946:19.5,1947:22.3,1948:24.1,1949:23.8,1950:24.1,1951:26.0,1952:26.5,1953:26.7,1954:26.9,1955:26.8,1956:27.2,1957:28.1,1958:28.9,1959:29.1}
wb=json.load(open('data2/cpi.json'))[1]; fxr=json.load(open('data2/fx.json'))[1]
LC={};FX={}
for x in wb:
  if x['value'] is not None: LC.setdefault(x['countryiso3code'],{})[int(x['date'])]=x['value']
for x in fxr:
  if x['value'] is not None: FX.setdefault(x['countryiso3code'],{})[int(x['date'])]=x['value']
US={1960:29.6,1961:29.9,1962:30.2,1963:30.6,1964:31.0,1965:31.5,1966:32.4,1967:33.4,1968:34.8,1969:36.7,1970:38.8,1971:40.5,1972:41.8,1973:44.4,1974:49.3,1975:53.8,1976:56.9,1977:60.6,1978:65.2,1979:72.6,1980:82.4,1981:90.9,1982:96.5,1983:99.6,1984:103.9,1985:107.6,1986:109.6,1987:113.6,1988:118.3,1989:124.0,1990:130.7,1991:136.2,1992:140.3,1993:144.5,1994:148.2,1995:152.4,1996:156.9,1997:160.5,1998:163.0,1999:166.6,2000:172.2,2001:177.1,2002:179.9,2003:184.0,2004:188.9,2005:195.3,2006:201.6,2007:207.3,2008:215.3,2009:214.5,2010:218.1,2011:224.9,2012:229.6,2013:233.0,2014:236.7,2015:237.0,2016:240.0,2017:245.1,2018:251.1,2019:255.7,2020:258.8,2021:271.0,2022:292.7,2023:304.7,2024:313.7,2025:322.2,2026:330.0}
CPI.update(US)
cpi=lambda y:CPI[min(max(y,1937),2026)]
TIX={1933:.23,1937:.23,1940:.24,1943:.27,1946:.33,1948:.36,1954:.45,1958:.68,1963:.85,1967:1.20,1971:1.65,1974:1.87,1975:2.05,1976:2.13,1977:2.23,1978:2.34,1979:2.51,1980:2.69,1981:2.78,1982:2.94,1983:3.15,1984:3.36,1985:3.55,1986:3.71,1987:3.91,1988:4.11,1989:3.97,1990:4.23,1991:4.21,1992:4.15,1993:4.14,1994:4.18,1995:4.35,1996:4.42,1997:4.59,1998:4.69,1999:5.08,2000:5.39,2001:5.66,2002:5.81,2003:6.03,2004:6.21,2005:6.41,2006:6.55,2007:6.88,2008:7.18,2009:7.50,2010:7.89,2011:7.93,2012:7.96,2013:8.13,2014:8.17,2015:8.43,2016:8.65,2017:8.97,2018:9.11,2019:9.16,2020:9.18,2021:10.17,2022:10.53,2023:10.94,2024:11.31,2025:11.31,2026:11.31}
ks=sorted(TIX)
def tix(y):
  y=min(max(y,1933),2026)
  if y in TIX: return TIX[y]
  lo=max(k for k in ks if k<y); hi=min(k for k in ks if k>y); return TIX[lo]+(TIX[hi]-TIX[lo])*(y-lo)/(hi-lo)
LEG={'DEU':1.95583,'FRA':6.55957,'ITA':1936.27,'ESP':166.386}
def lc(c,y):
  d=LC[c]; last=max(d)
  if y>last:  # extrapolate with last annual growth
    g=d[last]/d[last-1]; return d[last]*g**(y-last)
  return d.get(y)
def fx(c,y):
  d=FX[c]; y=min(y,max(d)); v=d.get(y)
  if v is None: return None
  if c in LEG and y<1999: v=v/LEG[c]
  return v
def locf(c,y):
  """USD earned in country c in year y, restated in 2026 USD via local CPI and FX"""
  if c=='USA' or c not in LC or c not in FX or c in ('IRN','ARG') or y<1960: return cpi(2026)/cpi(y)
  a,b=lc(c,y),lc(c,2026); f0,f1=fx(c,y),fx(c,2026)
  if not all([a,b,f0,f1]): return cpi(2026)/cpi(y)
  return (b/a)*(f0/f1)
def basket(y):
  if y<2000: w={'GBR':.15,'JPN':.2,'DEU':.1,'FRA':.09,'ITA':.06,'ESP':.06,'AUS':.06,'MEX':.04,'BRA':.04,'KOR':.03}
  elif y<2012: w={'JPN':.14,'GBR':.11,'DEU':.08,'FRA':.09,'ITA':.04,'ESP':.05,'AUS':.07,'MEX':.05,'BRA':.04,'KOR':.05,'CHN':.06,'RUS':.05,'IND':.02}
  else: w={'CHN':.22,'GBR':.08,'JPN':.07,'KOR':.05,'DEU':.05,'FRA':.05,'AUS':.05,'MEX':.05,'BRA':.03,'ITA':.03,'ESP':.03,'RUS':.03 if y<2022 else 0,'IND':.03}
  s=sum(w.values()); return sum(v*locf(c,y) for c,v in w.items())/s
for r in rows:
  share=r['dom']/r['ww'] if r['ww'] else 0
  out=[]
  for y,a in r['tr']:
    d=a*share; i=a-d
    if r['c']=='USA' or r['st'] not in ('Asian studios','Other') or r['c'] in ('GBR','NZL','AUS'):
      intl=i*basket(y)
    else:
      intl=i*locf(r['c'],y)
    out.append([y,a,round(a*cpi(2026)/cpi(y)),round(a*tix(2026)/tix(y)),round(d*cpi(2026)/cpi(y)+intl),round(d/tix(y))])
  r['tr']=out
  r['b26']=round(r['b']*cpi(2026)/cpi(r['y']))
  r['cpiR']=round(r['ww']*cpi(2026)/cpi(r['y']))
films=[{k:v for k,v in r.items() if v is not None} for r in rows]
json.dump(films,open('../data.json','w'),separators=(',',':'),ensure_ascii=False)
print(len(films),len(json.dumps(films,ensure_ascii=False)))
def s(i): return sum(t[i] for t in r['tr'])
res=[]
for r in films:
  res.append((r['t'],r['y'],r['ww'],r['cpiR'],sum(t[2] for t in r['tr']),sum(t[3] for t in r['tr']),sum(t[4] for t in r['tr']),sum(t[5] for t in r['tr'])))
for i,n in ((3,'cpiR'),(4,'cpiE'),(5,'tix'),(6,'loc'),(7,'adm')):
  print(n,[(x[0][:22],round(x[i]/(1e9 if i<7 else 1e6),2)) for x in sorted(res,key=lambda x:-x[i])[:7]])
print([(r['t'],r.get('ir'),r.get('iv')) for r in films if 'ir' not in r])
