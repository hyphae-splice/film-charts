{
'use strict';
const ASOF='24 December 2026';
const SITE='https://hyphae-splice.github.io/film-charts/';
// Studio colours, one step per mode. Both sets pass the palette validator's hard checks
// (lightness band, chroma, normal-vision separation) on the light (#fffdf9) and dark (#22090d) cards;
// the closest colour-blind pairs are backed up by a marker shape per studio and the data tables.
const STUDIO_L={"Disney":"#2f6fde","Warner Bros.":"#1f9d55","Universal":"#d6338a","20th Century":"#f07c1b","Sony":"#8b5cf6","Paramount":"#d4a900","Lionsgate":"#0fa3a3","DreamWorks":"#7fb800","Asian studios":"#e5383b","Other":"#8f8a8a"};
const STUDIO_D={"Disney":"#3b7be6","Warner Bros.":"#1f9d55","Universal":"#d6338a","20th Century":"#e8700f","Sony":"#8b5cf6","Paramount":"#bd9700","Lionsgate":"#0fa3a3","DreamWorks":"#80b000","Asian studios":"#e5383b","Other":"#8a8282"};
const STUDIO={...STUDIO_L};
const DPAL=["#2f6fde","#e5383b","#1f9d55","#f07c1b","#8b5cf6","#d6338a","#0fa3a3","#d4a900","#7fb800","#5b4636"];
const CN={USA:"United States",CHN:"China",GBR:"United Kingdom",NZL:"New Zealand",JPN:"Japan",IND:"India",KOR:"South Korea",HKG:"Hong Kong",FRA:"France",ITA:"Italy",ESP:"Spain",AUS:"Australia",SWE:"Sweden",MEX:"Mexico",RUS:"Russia",BRA:"Brazil",IRN:"Iran",ARG:"Argentina",DEU:"Germany",ZAF:"South Africa",CAN:"Canada",THA:"Thailand",TUR:"Turkey",VNM:"Vietnam"};
const MLAB={nom:'Reported gross',tix:'2026 $, adjusted by ticket prices in the year earned',adm:'Tickets sold, US & Canada'};
const MSHORT={nom:'Reported',tix:'Ticket-price adjusted',adm:'Tickets sold'};
const IDX={nom:1,tix:2,adm:3};
const POSTER='https://image.tmdb.org/t/p/';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=(v,d=2)=>v==null?'–':v>=1e9?'$'+(v/1e9).toFixed(d)+'B':v>=1e6?'$'+(v/1e6).toFixed(v>=1e8?0:1)+'M':'$'+Math.round(v/1e3)+'K';
const tickets=v=>v>=1e6?(v/1e6).toFixed(v>=1e8?0:1)+'M tickets':Math.round(v/1e3)+'K tickets';
const num=v=>v>=1e9?(v/1e9).toFixed(1)+'B':v>=1e6?(v/1e6).toFixed(v>=1e8?0:1)+'M':v>=1e3?Math.round(v/1e3)+'K':String(v);
const slug=s=>s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const mult=v=>v.toFixed(v<10?1:0)+'×';

let F=[],FL=[],DIRS=[],dcol={};
const S={m:'tix',color:'studio',country:null,sel:null,cmp:[],year:2026,rview:'time',topn:10,bview:'flat',cam:'angle',z:'y',rmode:'gross',rx:'rt',fview:'fr',ptype:'st',pick:null,timer:null,gview:'total',fln:20,tfilm:null};
try{const m=localStorage.getItem('fc-measure');if(m&&IDX[m])S.m=m}catch(e){}
const EMBED=new URLSearchParams(location.search).get('embed');

// ---------- values
function val(f,m=S.m,Y=2026){const k=IDX[m];return f.tr.reduce((s,t)=>t[0]<=Y?s+t[k]:s,0)}
const domPart=(f,v,m=S.m)=>m==='adm'?v:v*f.dom/f.ww;
const isMoney=()=>S.m!=='adm';
const fmtV=(v,m=S.m)=>m==='adm'?tickets(v):money(v);
const budg=f=>S.m==='tix'?f.b26:f.b;
const grossForRoi=f=>S.m==='adm'?f.ww:val(f);
const relFactor=f=>S.m==='tix'?f.tr[0][2]/Math.max(1,f.tr[0][1]):1;  // ticket-price factor for the release year
const fmtT=v=>!isMoney()?(v>=1e6?(+(v/1e6).toFixed(1))+'M':(v/1e3)+'K'):v>=1e9?'$'+(+(v/1e9).toFixed(1))+'B':v>=1e6?'$'+(+(v/1e6).toFixed(0))+'M':v>=1e3?'$'+(v/1e3)+'K':'$'+v;
const fmtM=v=>v>=1e9?'$'+(+(v/1e9).toFixed(1))+'B':v>=1e6?'$'+(+(v/1e6).toFixed(0))+'M':v>=1e3?'$'+(v/1e3)+'K':'$'+v;
function linAx(max,fm=fmtT){const n=narrow()?3:6;const st=[1e5,2e5,5e5,1e6,2e6,5e6,1e7,2e7,5e7,1e8,2.5e8,5e8,1e9,2e9,5e9,1e10,2e10,5e10,1e11,2e11,5e11,1e12].find(x=>max/x<=n)||1e12;const v=[];for(let x=0;x<=max*1.04;x+=st)v.push(x);return{tickvals:v,ticktext:v.map(x=>x?fm(x):(fm===fmtT&&!isMoney()?'0':fm===num?'0':(fm(1e9).startsWith('$')?'$0':'0')))}}
function logAx(lo,hi,dense,fm=fmtM){const v=[];for(let e=lo;e<=hi;e++)for(const m of dense?[1,2,5]:[1]){const x=m*10**e;if(x<=10**hi)v.push(x)}return{tickvals:v,ticktext:v.map(fm)}}

// ---------- theme + plotting
const dark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches};
const th=()=>({ink:dark()?'#f6eee6':'#1d0b0e',mute:dark()?'#c2aeb0':'#6b5458',grid:dark()?'#3a1419':'#ede4dc',line:dark()?'#4a1a21':'#e3d6cc',card:dark()?'#22090d':'#fffdf9',land:dark()?'#2c1014':'#ece3da',deep:dark()?'#ffcc4d':'#5c0f1b'});
const base=h=>{const t=th();return{height:h,paper_bgcolor:'rgba(0,0,0,0)',plot_bgcolor:'rgba(0,0,0,0)',font:{family:'Archivo, system-ui, sans-serif',color:t.ink,size:13},margin:{l:10,r:16,t:16,b:40},
  hoverlabel:{bgcolor:t.card,bordercolor:t.line,font:{family:'Archivo, system-ui, sans-serif',size:13,color:t.ink},align:'left'},
  legend:{font:{size:12,color:t.mute}},bargap:.32,barcornerradius:4,uniformtext:{minsize:10,mode:'hide'},showlegend:false}};
// One house style for every chart: hairline solid grids a step off the card, muted 12px tick
// labels, no tick marks or zero lines, and a 1.5px card-coloured ring on markers so overlaps stay legible.
function styleChart(d,l){const t=th();
  for(const k of Object.keys(l))if(/^[xy]axis\d*$/.test(k)&&l[k]){const a=l[k];
    l[k]={gridcolor:t.grid,gridwidth:1,zeroline:false,showline:false,ticks:'',automargin:true,...a,
      tickfont:{size:12,color:t.mute,...(a.tickfont||{})},title:a.title?{...(typeof a.title==='string'?{text:a.title}:a.title),font:{size:12,color:t.mute,...((a.title&&a.title.font)||{})}}:a.title}}
  for(const tr of d){if(tr.type==='scatter'&&/markers/.test(tr.mode||'')&&tr.marker&&!tr.marker.line)tr.marker.line={color:t.card,width:1.5};
    // touching bar segments are split by a thin gap in the card colour, never an outline
    if(tr.type==='bar'&&/stack|relative/.test(l.barmode||'')){tr.marker=tr.marker||{};if(!tr.marker.line)tr.marker.line={color:t.card,width:1.5}}}
  return l}
const cfg={responsive:true,displayModeBar:false,displaylogo:false,topojsonURL:'topo/'};
const narrow=()=>innerWidth<640;
// one-hue sequential ramp (velvet red); on the dark card it runs dark→light so the biggest values stand out
const SEQ=()=>dark()?[[0,'#4a1219'],[.5,'#c8293a'],[1,'#ffc2a0']]:[[0,'#f8d6c0'],[.5,'#e5383b'],[1,'#5c0f1b']];
// Charts are drawn only when they come near the screen, so the first load draws
// one or two charts instead of all of them. Until then the box keeps its height.
const pend={},seen=new Set();
const chartIO=new IntersectionObserver(es=>{for(const e of es){if(!e.isIntersecting)continue;const id=e.target.id;seen.add(id);chartIO.unobserve(e.target);const p=pend[id];if(p){delete pend[id];p()}}},{rootMargin:'600px 0px'});
function P(id,d,l,c=cfg){const el=$(id);if(!el)return Promise.resolve();el.style.height=l.height+'px';
  styleChart(d,l);
  if(seen.has(id))return Plotly.react(el,d,l,c);
  return new Promise(res=>{pend[id]=()=>Plotly.react(el,d,l,c).then(res);chartIO.observe(el)})}
const purgeC=id=>{delete pend[id];Plotly.purge(id)};
// The 3D chart's code is large, so it's fetched the first time someone picks 3D.
let full3d=null;
function load3d(){if(window.Plotly.__has3d)return Promise.resolve();if(full3d)return full3d;
  full3d=new Promise((res,rej)=>{const old=window.Plotly,sc=document.createElement('script');sc.src='lib/plotly-custom.min.js';
    sc.onload=()=>{const nu=window.Plotly;nu.__has3d=true;window.Plotly=old;
      document.querySelectorAll('.js-plotly-plot').forEach(el=>old.purge(el));window.Plotly=nu;res()};
    sc.onerror=()=>{window.Plotly=old;full3d=null;rej()};document.head.appendChild(sc)});
  return full3d}
// each studio (or director) also gets its own marker shape, so the charts don't rely on colour alone
const SYMS=['circle','square','diamond','triangle-up','cross','x','star','triangle-down','pentagon','hexagon','hourglass'];
const SYMPATH={circle:'<circle cx="7" cy="7" r="5.5"/>',square:'<rect x="2" y="2" width="10" height="10"/>',diamond:'<path d="M7 1l6 6-6 6-6-6z"/>','triangle-up':'<path d="M7 1.5l6 10.5H1z"/>',cross:'<path d="M5 1h4v4h4v4H9v4H5V9H1V5h4z"/>',x:'<path d="M2.5 1L7 5.5 11.5 1 13 2.5 8.5 7 13 11.5 11.5 13 7 8.5 2.5 13 1 11.5 5.5 7 1 2.5z"/>',star:'<path d="M7 1l1.8 4.1 4.4.4-3.3 2.9 1 4.4L7 10.5 3.1 12.8l1-4.4L.8 5.5l4.4-.4z"/>','triangle-down':'<path d="M1 2h12L7 12.5z"/>',pentagon:'<path d="M7 1l6 4.4-2.3 7.1H3.3L1 5.4z"/>',hexagon:'<path d="M4 1.5h6L13 7l-3 5.5H4L1 7z"/>',hourglass:'<path d="M2 1h10L7 7l5 6H2l5-6z"/>'};
const symName=n=>{const keys=S.color==='director'?DIRS.concat(['Other directors']):Object.keys(STUDIO);const i=keys.indexOf(n);return SYMS[(i<0?keys.length-1:i)%SYMS.length]};
const symOf=f=>symName(S.color==='director'?(dcol[f.d]?f.d:'Other directors'):f.st);
const colorOf=f=>S.color==='director'?(dcol[f.d]||'#b9aeae'):STUDIO[f.st];
const H=()=>new Set([S.sel,...S.cmp].filter(x=>x!=null));
const op=(f,hs,base=.9)=>hs.size?(hs.has(f.i)?1:.28):base;
const lw=(f,hs)=>hs.has(f.i)?3:1;
const lcol=(f,hs)=>hs.has(f.i)?'#ffcc4d':th().card;
const short=(s,n)=>s.length>n?s.slice(0,n-1)+'…':s;
const D=()=>S.country?F.filter(f=>f.cs.includes(S.country)):F;
// approximate: no figure from The Numbers, or published totals more than 5% apart (wr holds the range)
const isEst=f=>f.src==='est'||!!f.wr;
const span=v=>`${money(v[0])} to ${money(v[1])}`;
const estH=f=>isEst(f)?` <i>≈ approximate gross${f.wr?', '+span(f.wr):''}</i>`:'';
const hov=f=>`<b>${esc(f.n)}</b>${estH(f)}<br>${esc(f.d)} · ${esc(f.st)}<br>${MSHORT[S.m]}: ${fmtV(val(f))}`;
const rgba=(hex,a)=>{const n=parseInt(hex.slice(1),16);return`rgba(${n>>16&255},${n>>8&255},${n&255},${a})`};
function bind(id){const el=$(id);if(!el)return;el.removeAllListeners?.('plotly_click');el.on('plotly_click',e=>{const p=e.points[0];if(!p)return;const i=p.customdata;if(typeof i==='number'&&F[i]){S.sel=i;openFilm(F[i]);drawLinked()}})}

function legend(el,extra=''){
  const items=S.color==='director'?DIRS.map(d=>[d,dcol[d]]).concat([['Other directors','#b9aeae']]):Object.entries(STUDIO);
  $(el).innerHTML=items.map(([n,c])=>`<span><svg class="sym" width="14" height="14" viewBox="0 0 14 14" fill="${c}" aria-hidden="true">${SYMPATH[symName(n)]}</svg>${esc(n)}</span>`).join('')+extra;
}
// accessible data table under a chart
function dataTable(id,caption,head,rows){
  const el=$(id);if(!el)return;
  el.innerHTML=`<summary>Show the data (${rows.length} rows)</summary><div class="tablebox"><table><caption class="sr">${esc(caption)}</caption><thead><tr>${head.map((h,k)=>`<th scope="col" class="${k?'n':''}">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,k)=>k?`<td class="n">${esc(c)}</td>`:`<th scope="row">${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

// ---------- rankings: one view, domestic and international together
function pie(r,frac,steps=28){ // a wedge from 12 o'clock, clockwise, as a pixel path
  if(frac<=0)return null;
  if(frac>=.999){let p='';for(let k=0;k<=steps;k++){const a=2*Math.PI*k/steps;p+=(k?'L':'M')+(r*Math.sin(a)).toFixed(1)+','+(r*Math.cos(a)).toFixed(1)}return p+'Z'}
  const n=Math.max(2,Math.ceil(steps*frac));let p='M0,0';
  for(let k=0;k<=n;k++){const a=2*Math.PI*frac*k/n;p+='L'+(r*Math.sin(a)).toFixed(1)+','+(r*Math.cos(a)).toFixed(1)}
  return p+'Z';
}
function pieRest(r,frac,steps=28){ // the rest of the circle after a wedge of size frac
  if(frac>=.999)return null;if(frac<=0)return pie(r,1,steps);
  const n=Math.max(2,Math.ceil(steps*(1-frac)));let p='M0,0';
  for(let k=0;k<=n;k++){const a=2*Math.PI*(frac+(1-frac)*k/n);p+='L'+(r*Math.sin(a)).toFixed(1)+','+(r*Math.cos(a)).toFixed(1)}
  return p+'Z';
}
function drawRank(){
  const Y=S.year,hs=H(),t=th();
  $('barOpts').hidden=S.rview!=='bars';
  const pool=D().filter(f=>f.y<=Y).map(f=>({f,v:val(f,S.m,Y)})).filter(o=>o.v>0);
  const adm=S.m==='adm';
  if(S.rview==='bars'){
    const rows=pool.sort((a,b)=>b.v-a.v).slice(0,S.topn).reverse();
    const n=narrow();const names=rows.map(o=>n?short(o.f.n,24):o.f.n);
    const h=Math.max(300,rows.length*(n?26:24)+70);
    const maxV=Math.max(1,...rows.map(o=>o.v));
    const extra=o=>(Y<2026?`<br>Earned by ${Y}: ${fmtV(o.v)}`:'');
    const tr=[{type:'bar',orientation:'h',name:'Domestic',y:names,x:rows.map(o=>domPart(o.f,o.v)),marker:{color:rows.map(o=>colorOf(o.f)),opacity:rows.map(o=>op(o.f,hs,1)),line:{color:rows.map(o=>lcol(o.f,hs)),width:rows.map(o=>hs.has(o.f.i)?2:0)}},customdata:rows.map(o=>o.f.i),
      text:adm?rows.map(o=>fmtV(o.v).replace(' tickets','')):undefined,textposition:adm?'outside':undefined,cliponaxis:false,
      hovertext:rows.map(o=>adm?hov(o.f)+extra(o):`<b>${esc(o.f.n)}</b>${estH(o.f)}<br>Domestic (US & Canada): ${fmtV(domPart(o.f,o.v))} · ${Math.round(o.f.dom/o.f.ww*100)}%<br>Total: ${fmtV(o.v)}${extra(o)}`),hovertemplate:'%{hovertext}<extra></extra>'}];
    if(!adm)tr.push({type:'bar',orientation:'h',name:'International',y:names,x:rows.map(o=>o.v-domPart(o.f,o.v)),marker:{color:rows.map(o=>rgba(colorOf(o.f),.38)),opacity:rows.map(o=>op(o.f,hs,1)),line:{color:rows.map(o=>colorOf(o.f)),width:1}},customdata:rows.map(o=>o.f.i),
      text:rows.map(o=>fmtV(o.v)),textposition:'outside',cliponaxis:false,
      hovertext:rows.map(o=>`<b>${esc(o.f.n)}</b>${estH(o.f)}<br>International: ${fmtV(o.v-domPart(o.f,o.v))} · ${100-Math.round(o.f.dom/o.f.ww*100)}%<br>Total: ${fmtV(o.v)}${extra(o)}`),hovertemplate:'%{hovertext}<extra></extra>'});
    const emptyA=rows.length?[]:[{xref:'paper',yref:'paper',x:.5,y:.5,showarrow:false,text:'No films in this dataset were released by '+Y+(S.country?' in '+esc(CN[S.country]):''),font:{size:15,color:t.mute}}];
    P('rankChart',tr,{...base(h),annotations:emptyA,barmode:'stack',bargap:.22,margin:{l:10,r:70,t:10,b:40},xaxis:{...linAx(maxV),range:[0,maxV*1.15],gridcolor:t.grid,zeroline:false},yaxis:{automargin:true,type:'category',tickfont:{size:12}}}).then(()=>bind('rankChart'));
    dataTable('rankData','Rankings',['Film','Year','Domestic','International','Total'],[...rows].reverse().map(o=>[o.f.n,o.f.y,fmtV(domPart(o.f,o.v)),adm?'–':fmtV(o.v-domPart(o.f,o.v)),fmtV(o.v)]));
  }else{
    const rows=pool.filter(o=>o.f.src==='tn'||o.f.ww>1.5e8);
    const top=[...rows].sort((a,b)=>b.v-a.v).slice(0,narrow()?3:8);
    const maxV=Math.max(1,...rows.map(o=>o.v));
    const R=o=>Math.max(5,Math.sqrt(o.v/maxV)*(narrow()?13:19));
    const shapes=[];
    // stems
    rows.forEach(o=>shapes.push({type:'line',xref:'x',yref:'y',x0:o.f.y+.5,x1:o.f.y+.5,y0:0,y1:o.v,line:{color:t.grid,width:1.5},layer:'below'}));
    // pies, smallest on top
    [...rows].sort((a,b)=>b.v-a.v).forEach(o=>{
      const c=colorOf(o.f),hl=hs.has(o.f.i),dim=hs.size&&!hl,fr=adm?1:o.f.dom/o.f.ww,r=R(o);
      const common={type:'path',xref:'x',yref:'y',xsizemode:'pixel',ysizemode:'pixel',xanchor:o.f.y+.5,yanchor:o.v,opacity:dim?.3:1};
      const a=pie(r,fr),b=adm?null:pieRest(r,fr);
      if(b)shapes.push({...common,path:b,fillcolor:rgba(c,.3),line:{color:c,width:1}});
      if(a)shapes.push({...common,path:a,fillcolor:c,line:{color:c,width:1}});
      shapes.push({...common,path:pie(r+(hl?2:.5),1),fillcolor:'rgba(0,0,0,0)',line:{color:hl?'#ffcc4d':t.card,width:hl?3:1}});
    });
    P('rankChart',[{type:'scatter',mode:'markers',x:rows.map(o=>o.f.y+.5),y:rows.map(o=>o.v),customdata:rows.map(o=>o.f.i),
       marker:{size:rows.map(o=>R(o)*2),color:'rgba(0,0,0,0.01)',line:{width:0}},
       hovertext:rows.map(o=>`<b>${esc(o.f.n)}</b>${estH(o.f)} (${o.f.y})<br>${esc(o.f.st)}<br>Total: ${fmtV(o.v)}`+(adm?'':`<br>Domestic ${fmtV(domPart(o.f,o.v))} (${Math.round(o.f.dom/o.f.ww*100)}%) · International ${fmtV(o.v-domPart(o.f,o.v))}`)),hovertemplate:'%{hovertext}<extra></extra>'}],
      {...base(narrow()?440:580),shapes,margin:{l:64,r:20,t:30,b:40},xaxis:{gridcolor:t.grid,range:[1935,2028],zeroline:false},yaxis:{...linAx(maxV),range:[0,maxV*1.12],gridcolor:t.grid},
       annotations:top.map(o=>{const nb=top.some(p=>p!==o&&Math.abs(p.f.y-o.f.y)<=7&&p.v>o.v);return{x:o.f.y+.5,y:o.v,text:esc(short(o.f.n,22)),showarrow:true,arrowhead:0,ax:nb?14:0,ay:-R(o)-14,xanchor:nb?'left':'center',font:{size:12,color:t.ink},bgcolor:t.card,borderpad:2}})}).then(()=>bind('rankChart'));
    dataTable('rankData','Years',['Film','Year','Domestic share','Total'],[...rows].sort((a,b)=>b.v-a.v).map(o=>[o.f.n,o.f.y,Math.round(o.f.dom/o.f.ww*100)+'%',fmtV(o.v)]));
  }
  legend('rankLegend',adm?'':`<span class="key"><i class="pie"></i>Solid: US &amp; Canada · pale: international</span>`);
  const notes={nom:'Reported dollars, as earned.',tix:'Each year’s takings scaled by how much the average US ticket has risen since, so a re-release counts at its own year’s prices.',adm:'Estimated US and Canada tickets: domestic takings divided by each year’s average ticket price. There is no international split for this measure.'};
  $('rankNote').textContent=(Y<2026?`As of the end of ${Y}, counting only films released by then and money earned by then. Only the ${F.length} films tracked here can appear, so early years show the classics in this dataset rather than every hit of the time. `:'')+notes[S.m]+(S.rview==='time'&&!adm?' Each dot is a pie: the solid slice is the US and Canada share, the pale slice is the rest of the world.':'')+(S.country?` Showing films from ${CN[S.country]}.`:'');
}
function setYear(y){S.year=y;$('year').value=y;$('yearOut').textContent=y;drawRank()}
function togglePlay(){
  if(S.timer){clearInterval(S.timer);S.timer=null;$('play').textContent='▶ Play';return}
  if(S.year>=2026)setYear(1937);
  $('play').textContent='❚❚ Pause';
  const step=matchMedia('(prefers-reduced-motion: reduce)').matches?5:1;
  S.timer=setInterval(()=>{const y=Math.min(2026,S.year+step);setYear(y);if(y>=2026)togglePlay()},420);
}

// ---------- map
function drawMap(){
  const t=th();const mm=S.m==='adm'?'nom':S.m;
  const best={},cnt={};F.forEach(f=>{f.cs.forEach(c=>cnt[c]=(cnt[c]||0)+1);if(!best[f.c]||val(f,mm)>val(best[f.c],mm))best[f.c]=f});
  const rows=Object.values(best).sort((a,b)=>val(b,mm)-val(a,mm));
  P('mapChart',[{type:'choropleth',locationmode:'ISO-3',locations:rows.map(f=>f.c),z:rows.map(f=>Math.log10(val(f,mm))),customdata:rows.map(f=>f.c),
    hovertext:rows.map(f=>`<b>${esc(CN[f.c]||f.c)}</b><br>${esc(f.n)}<br>${money(val(f,mm))} · ${cnt[f.c]} film${cnt[f.c]>1?'s':''} in dataset<br>Click to filter the page`),hovertemplate:'%{hovertext}<extra></extra>',
    colorscale:SEQ(),zmin:7,zmax:9.8,marker:{line:{color:rows.map(f=>f.c===S.country?'#ffcc4d':t.card),width:rows.map(f=>f.c===S.country?3:.6)}},
    colorbar:{tickvals:[7,7.5,8,8.5,9,9.5],ticktext:['$10M','$30M','$100M','$300M','$1B','$3B'],thickness:10,len:.7,outlinewidth:0,tickfont:{color:t.ink}}}],
    {...base(narrow()?320:520),margin:{l:0,r:0,t:0,b:0},geo:{projection:{type:'natural earth'},showframe:false,showcoastlines:false,showcountries:true,countrycolor:t.grid,showland:true,landcolor:t.land,bgcolor:'rgba(0,0,0,0)',lataxis:{range:[-58,85]}}},{...cfg,scrollZoom:false})
  .then(()=>{const el=$('mapChart');el.removeAllListeners?.('plotly_click');el.on('plotly_click',e=>{const c=e.points[0]?.location;if(c)setCountry(S.country===c?null:c)})});
  $('champs').innerHTML=rows.map(f=>`<li><button data-c="${esc(f.c)}" aria-pressed="${f.c===S.country}"><b>${esc(f.c)}</b><span>${esc(f.n)} <small>${esc(CN[f.c]||f.c)} · ${cnt[f.c]} film${cnt[f.c]>1?'s':''} · ${esc(f.d)}</small></span><span class="big">${money(val(f,mm))}</span></button></li>`).join('');
  dataTable('mapData','Biggest film by country',['Country','Film','Films in dataset',MSHORT[mm]],rows.map(f=>[CN[f.c]||f.c,f.n,cnt[f.c],money(val(f,mm))]));
}

// ---------- budget: ROI flat + 3D
function drawBudget(){
  const t=th(),hs=H();
  $('opts3d').hidden=S.bview!=='3d';
  if(S.bview==='3d'&&!window.Plotly.__has3d){purgeC('budgetChart');$('budgetChart').innerHTML='<p class="empty" style="margin:16px">Loading the 3D chart…</p>';
    load3d().then(()=>{$('budgetChart').innerHTML='';drawAll()},()=>{$('budgetChart').innerHTML='<p class="empty" style="margin:16px">The 3D chart couldn’t load. Check your connection and pick 3D again.</p>'});return}
  const rows=D().filter(f=>f.b>0);
  const groups={};rows.forEach(f=>{const g=S.color==='director'?(dcol[f.d]?f.d:'Other directors'):f.st;(groups[g]=groups[g]||[]).push(f)});
  const gv=grossForRoi,bv=budg;
  const hovB=f=>`<b>${esc(f.n)}</b>${estH(f)}<br>Budget ${money(bv(f))} → ${money(gv(f))}<br>${mult(gv(f)/bv(f))} budget · ${esc(f.st)}`;
  const lines=[[1,'1× (budget back)'],[2.5,'2.5× break-even'],[10,'10×'],[100,'100×'],[1000,'1,000×']];
  const adjNote=S.m==='nom'?'':S.m==='adm'?'Tickets sold has no budget equivalent, so this chart shows reported dollars. ':'Gross and budgets are both scaled by US ticket prices, so the multiples match reported dollars. ';
  $('budgetNote').textContent=adjNote+(S.bview==='3d'?'The Top (ROI) camera looks straight down on budget and gross, which is the ROI matrix with the diagonals drawn on the floor.':'Labelled films mark the extremes: tiny horror budgets, and the costliest flops.');
  const adjLab=S.m==='tix'?' (2026 $)':'';
  if(S.bview==='flat'){
    const lt=lines.map(([m])=>({type:'scatter',mode:'lines',x:[1e4,3e9],y:[1e4*m,3e9*m],line:{color:m===2.5?'#e5383b':t.mute,width:m===2.5?1.6:1,dash:m===2.5?'solid':'dot'},hoverinfo:'skip'}));
    const pts=Object.entries(groups).map(([g,fs])=>({type:'scatter',mode:'markers',name:g,x:fs.map(bv),y:fs.map(gv),customdata:fs.map(f=>f.i),
      marker:{size:fs.map(f=>hs.has(f.i)?16:10),color:fs.map(colorOf),symbol:fs.map(symOf),opacity:fs.map(f=>op(f,hs,.85)),line:{color:fs.map(f=>lcol(f,hs)),width:fs.map(f=>lw(f,hs))}},hovertext:fs.map(hovB),hovertemplate:'%{hovertext}<extra></extra>'}));
    const ann=lines.map(([m,n])=>{const x0=Math.min(2.4e9,1.5e10/m);return{x:Math.log10(x0),y:Math.log10(x0*m),text:n,showarrow:false,font:{size:11,color:m===2.5?'#e5383b':t.mute},xanchor:'right',yanchor:'bottom'}});
    const flag={'Paranormal Activity':[-10,-24],'The Blair Witch Project':[-10,-24],'The Marvels':[44,28],'John Carter':[-56,34],'Snow White and the Seven Dwarfs':[-10,-24],'Ne Zha 2':[-10,-24],'Hi, Mom':[-30,-26]};
    const fa=rows.filter(f=>flag[f.t]&&!(f.t==='Snow White and the Seven Dwarfs'&&f.y!==1937)).map(f=>({x:Math.log10(bv(f)),y:Math.log10(gv(f)),text:esc(f.t),showarrow:true,arrowhead:0,ax:flag[f.t][0],ay:flag[f.t][1],font:{size:12,color:t.ink},bgcolor:t.card}));
    P('budgetChart',[...lt,...pts],{...base(narrow()?460:620),margin:{l:64,r:20,t:16,b:56},
      xaxis:{type:'log',title:{text:'Production budget'+adjLab},range:[4,9.6],...logAx(4,9,!narrow()),gridcolor:t.grid},
      yaxis:{type:'log',title:{text:'Worldwide gross'+adjLab},range:[6.8,10.3],...logAx(7,10,!narrow()),gridcolor:t.grid},
      annotations:[...ann,...(narrow()?[]:fa)]}).then(()=>bind('budgetChart'));
  }else{
    const zv=f=>S.z==='intl'?(f.ww-f.dom)/f.ww*100:f[S.z];
    const r3=rows.filter(f=>zv(f)!=null);
    const zs=r3.map(zv),zmin=Math.min(...zs);
    const ztitle={y:'Release year',rt:'Rotten Tomatoes %',ir:'IMDb user rating',intl:'International share %',rn:'Runtime (minutes)'}[S.z];
    const ax=(title,log,lo,hi)=>({title:{text:title},type:log?'log':'linear',...(log?logAx(lo,hi,false):{}),gridcolor:t.grid,zerolinecolor:t.grid,backgroundcolor:'rgba(0,0,0,0)',showbackground:false,color:t.ink});
    const floor=lines.map(([m])=>{const x0=Math.max(1e4,1e7/m),x1=Math.min(3e9,1.6e10/m);return{type:'scatter3d',mode:'lines',x:[x0,x1],y:[x0*m,x1*m],z:[zmin,zmin],line:{color:m===2.5?'#e5383b':t.mute,width:m===2.5?4:2,dash:m===2.5?'solid':'dot'},hoverinfo:'skip',showlegend:false}});
    const cams={angle:{eye:{x:1.6,y:-1.6,z:.8},up:{x:0,y:0,z:1}},top:{eye:{x:0,y:0,z:1.6},up:{x:0,y:1,z:0}},side:{eye:{x:1.6,y:0,z:0},up:{x:0,y:0,z:1}},front:{eye:{x:0,y:-1.6,z:0},up:{x:0,y:0,z:1}}};
    const cam={...cams[S.cam],projection:{type:S.cam==='angle'?'perspective':'orthographic'}};
    const pts=Object.entries(groups).map(([g,fs])=>{fs=fs.filter(f=>zv(f)!=null);return{type:'scatter3d',mode:'markers',name:g,x:fs.map(bv),y:fs.map(gv),z:fs.map(zv),customdata:fs.map(f=>f.i),
      marker:{size:fs.map(f=>(hs.has(f.i)?6:3)+((f.rt??50)/100)**2*9),color:fs.map(colorOf),opacity:hs.size?.55:.9,line:{width:0}},hovertext:fs.map(f=>hovB(f)+`<br>${esc(ztitle)}: ${S.z==='intl'?zv(f).toFixed(0)+'%':zv(f)}`),hovertemplate:'%{hovertext}<extra></extra>'}});
    const hl=r3.filter(f=>hs.has(f.i));
    if(hl.length)pts.push({type:'scatter3d',mode:'markers+text',name:'Highlighted',x:hl.map(bv),y:hl.map(gv),z:hl.map(zv),text:hl.map(f=>esc(f.n)),textposition:'top center',textfont:{color:t.ink,size:12},customdata:hl.map(f=>f.i),marker:{size:12,color:'#ffcc4d',line:{color:t.ink,width:1}},hovertext:hl.map(hovB),hovertemplate:'%{hovertext}<extra></extra>',showlegend:false});
    P('budgetChart',[...floor,...pts],{...base(narrow()?480:640),showlegend:!narrow(),legend:{font:{size:12},bgcolor:'rgba(0,0,0,0)',x:0,y:1,xanchor:'left'},margin:{l:0,r:0,t:0,b:0},
      scene:{xaxis:{...ax('Budget'+adjLab,true,4,9),range:[4,9.6],visible:S.cam!=='side'},yaxis:{...ax('Worldwide gross'+adjLab,true,7,10),range:[6.8,10.3],visible:S.cam!=='front'},zaxis:{...ax(ztitle,false),visible:S.cam!=='top'},camera:cam,aspectmode:'manual',aspectratio:S.cam==='angle'?{x:1,y:1,z:1}:{x:1.7,y:1.7,z:1.7}}},{...cfg,displayModeBar:true,modeBarButtonsToRemove:['toImage','resetCameraLastSave3d']}).then(()=>bind('budgetChart'));
  }
  legend('budgetLegend');
  dataTable('budgetData','Budget against gross',['Film','Budget'+adjLab,'Gross'+adjLab,'Multiple'],[...rows].sort((a,b)=>gv(b)/bv(b)-gv(a)/bv(a)).map(f=>[f.n,money(bv(f)),money(gv(f)),mult(gv(f)/bv(f))]));
}

// ---------- ratings
function pearson(a,b){const n=a.length;if(n<3)return null;const ma=a.reduce((s,x)=>s+x,0)/n,mb=b.reduce((s,x)=>s+x,0)/n;let sab=0,sa=0,sb=0;for(let i=0;i<n;i++){sab+=(a[i]-ma)*(b[i]-mb);sa+=(a[i]-ma)**2;sb+=(b[i]-mb)**2}return sab/Math.sqrt(sa*sb)}
function drawRatings(){
  const t=th(),hs=H();
  $('rxWrap').hidden=S.rmode!=='gross';
  const rlab={rt:'Rotten Tomatoes critics %',mc:'Metacritic',ir:'IMDb user rating'};
  let rows,x,y,xt,yt,ylog;
  if(S.rmode==='gross'){rows=D().filter(f=>f[S.rx]!=null);x=rows.map(f=>f[S.rx]);y=rows.map(f=>val(f));xt=rlab[S.rx];yt=MLAB[S.m];ylog=true}
  else{rows=D().filter(f=>f.rt!=null&&f.ir!=null);x=rows.map(f=>f.rt);y=rows.map(f=>f.ir);xt='Critics: Rotten Tomatoes %';yt='Audience: IMDb user rating';ylog=false}
  const r=pearson(x,ylog?y.map(v=>Math.log10(Math.max(v,1))):y);
  $('corr').innerHTML=r==null?'<span>Too few films for a correlation</span>':`<b style="font-size:22px;display:inline">r = ${r.toFixed(2)}</b> <span>${Math.abs(r)<.2?'almost no link':Math.abs(r)<.4?'a weak link':Math.abs(r)<.6?'a moderate link':'a strong link'} across ${rows.length} films</span>`;
  const maxV=Math.max(...rows.map(f=>f.iv||1));
  const tr=[{type:'scatter',mode:'markers',x,y,customdata:rows.map(f=>f.i),
    marker:{size:rows.map(f=>7+Math.sqrt((f.iv||1)/maxV)*17),color:rows.map(colorOf),symbol:rows.map(symOf),opacity:rows.map(f=>op(f,hs,.72)),line:{color:rows.map(f=>lcol(f,hs)),width:rows.map(f=>lw(f,hs))}},
    hovertext:rows.map(f=>`<b>${esc(f.n)}</b>${estH(f)}<br>RT ${f.rt??'–'}% · Metacritic ${f.mc??'–'} · IMDb ${f.ir??'–'} (${f.iv?(f.iv/1e3).toFixed(0)+'K votes':'–'})<br>${MSHORT[S.m]}: ${fmtV(val(f))}`),hovertemplate:'%{hovertext}<extra></extra>'}];
  const ann=[];
  if(S.rmode==='gap'&&!narrow()){
    const gap=rows.map(f=>({f,g:f.ir*10-f.rt})).sort((a,b)=>b.g-a.g);
    [...gap.slice(0,3),...gap.slice(-2)].forEach(o=>ann.push({x:o.f.rt,y:o.f.ir,text:esc(short(o.f.n,26)),showarrow:true,arrowhead:0,ax:o.g>0?30:-30,ay:o.g>0?-18:18,font:{size:11,color:t.ink},bgcolor:t.card}));
    ann.push({x:20,y:9.2,text:'Audiences liked it more than critics',showarrow:false,font:{size:12,color:t.mute},xanchor:'left'},{x:99,y:5.1,text:'Critics liked it more',showarrow:false,font:{size:12,color:t.mute},xanchor:'right'});
  }
  P('ratingChart',tr,{...base(narrow()?440:560),margin:{l:70,r:20,t:16,b:56},xaxis:{title:{text:xt},gridcolor:t.grid,zeroline:false},
    yaxis:ylog?{type:'log',title:{text:yt},...logAx(isMoney()?7:5,isMoney()?10:9,true,fmtT),gridcolor:t.grid}:{title:{text:yt},gridcolor:t.grid,zeroline:false},annotations:ann}).then(()=>bind('ratingChart'));
  dataTable('ratingData','Ratings',['Film','Rotten Tomatoes','Metacritic','IMDb',MSHORT[S.m]],rows.map(f=>[f.n,f.rt!=null?f.rt+'%':'–',f.mc??'–',f.ir??'–',fmtV(val(f))]));
}

// ---------- genres
function drawGenres(){
  const t=th();const rows=D().filter(f=>f.g);
  const G={};rows.forEach(f=>f.g.forEach(g=>{(G[g]=G[g]||[]).push(f)}));
  const ent=Object.entries(G).map(([g,fs])=>{const m=fs.filter(f=>f.b>0).map(f=>f.ww/f.b).sort((a,b)=>a-b);return{g,fs,tot:fs.reduce((s,f)=>s+val(f),0),med:m.length?m[Math.floor(m.length/2)]:null,rn:fs.filter(f=>f.rn).reduce((s,f,_,a)=>s+f.rn/a.length,0)}}).sort((a,b)=>b.tot-a.tot);
  // decade view: the seven biggest genres in a validated 8-slot order, the rest folded into Other
  const GCOL=dark()?['#338ced','#e76624','#00a888','#d28e05','#e24d8b','#0aac23','#9887ef']:['#257de0','#f47230','#00b894','#f2a600','#ee7fac','#008a17','#6a4ce2'];
  const topG=ent.slice(0,7).map(e=>e.g);
  if(S.gview==='total'){
    const r=[...ent].reverse();
    P('genreChart',[{type:'bar',orientation:'h',y:r.map(e=>e.g),x:r.map(e=>e.tot),marker:{color:dark()?'#e0485a':'#c8102e'},
      text:r.map(e=>fmtV(e.tot).replace(' tickets','')),textposition:'outside',cliponaxis:false,textfont:{size:11,color:t.ink},
      hovertext:r.map(e=>`<b>${esc(e.g)}</b><br>${e.fs.length} films · ${fmtV(e.tot)}<br>Median multiple of budget: ${e.med?mult(e.med):'–'}<br>Average runtime: ${Math.round(e.rn)} min<br>Biggest: ${esc([...e.fs].sort((a,b)=>val(b)-val(a))[0].n)}`),hovertemplate:'%{hovertext}<extra></extra>'}],
      {...base(Math.max(360,r.length*26+60)),margin:{l:10,r:20,t:10,b:40},xaxis:{...linAx(Math.max(...r.map(e=>e.tot))),range:[0,Math.max(...r.map(e=>e.tot))*(narrow()?1.32:1.12)],gridcolor:t.grid},yaxis:{automargin:true,type:'category'}});
    $('genreNote').textContent='A film counts once in each genre IMDb gives it (up to three), so the bars add up to more than the total. Hover a bar, or open the data, for film counts and each genre’s median multiple of budget.';
  }else{
    const dec=[...new Set(rows.map(f=>Math.floor(f.y/10)*10))].sort();
    const tr=[...topG,'Other'].map((g,k)=>({type:'bar',name:g,x:dec.map(d=>d+'s'),y:dec.map(d=>{const fs=rows.filter(f=>Math.floor(f.y/10)*10===d);const tot=fs.reduce((s,f)=>s+val(f)*f.g.length,0)||1;
      const part=fs.reduce((s,f)=>s+(g==='Other'?f.g.filter(x=>!topG.includes(x)).length:f.g.includes(g)?1:0)*val(f),0);return part/tot*100}),marker:{color:g==='Other'?(dark()?'#5a4a4c':'#cfc6c0'):GCOL[k],line:{color:t.card,width:2}},hovertemplate:`${esc(g)}, %{x}: %{y:.0f}%<extra></extra>`}));
    P('genreChart',tr,{...base(narrow()?420:480),barmode:'stack',showlegend:true,legend:{orientation:'h',y:1.02,yanchor:'bottom',x:0},margin:{l:44,r:10,t:60,b:40},yaxis:{range:[0,100],ticksuffix:'%',gridcolor:t.grid},xaxis:{type:'category'}});
    $('genreNote').textContent='Share of each decade’s total ('+MSHORT[S.m].toLowerCase()+') by genre tag, for the films in this dataset. Early decades hold only a few classics, so their bars rest on very few films.';
  }
  dataTable('genreData','Genres',['Genre','Films',MSHORT[S.m],'Median multiple','Average runtime'],ent.map(e=>[e.g,e.fs.length,fmtV(e.tot),e.med?mult(e.med):'–',Math.round(e.rn)+' min']));
}

// ---------- opening weekend against final domestic gross
function drawOpen(){
  const t=th(),hs=H();
  const rows=D().filter(f=>f.op);
  const ad=S.m==='adm';
  const ox=f=>ad?f.opt:f.op*relFactor(f), oy=f=>ad?val(f,'adm'):f.dom*relFactor(f);
  if(!rows.length){purgeC('openChart');$('openChart').style.height='auto';$('openChart').innerHTML='<p class="empty" style="margin:16px">None of the films shown had one of the 100 biggest opening weekends.</p>';$('openData').innerHTML='';return}
  if(!$('openChart').data)$('openChart').innerHTML='';
  const legs=rows.map(f=>({f,l:f.dom/f.op})).sort((a,b)=>b.l-a.l);
  const lab=[...legs.slice(0,3),...legs.slice(-3)];
  const mx=Math.max(...rows.map(ox))*1.08,my=Math.max(...rows.map(oy))*1.08;
  const guides=[2,3,4,5].map(m=>({type:'scatter',mode:'lines+text',x:[0,Math.min(mx,my/m)],y:[0,Math.min(mx,my/m)*m],text:['',m+'×'],textposition:'top left',textfont:{size:11,color:t.mute},line:{color:m===3?'#e5383b':t.mute,width:1,dash:'dot'},hoverinfo:'skip'}));
  P('openChart',[...guides,{type:'scatter',mode:'markers',x:rows.map(ox),y:rows.map(oy),customdata:rows.map(f=>f.i),marker:{size:rows.map(f=>hs.has(f.i)?16:11),color:rows.map(colorOf),symbol:rows.map(symOf),opacity:rows.map(f=>op(f,hs,.85)),line:{color:rows.map(f=>lcol(f,hs)),width:rows.map(f=>lw(f,hs))}},
    hovertext:rows.map(f=>`<b>${esc(f.n)}</b>${estH(f)}<br>Opening weekend: ${ad?tickets(f.opt):money(ox(f))}<br>Final domestic: ${ad?tickets(oy(f)):money(oy(f))}<br>${mult(f.dom/f.op)} the opening`),hovertemplate:'%{hovertext}<extra></extra>'}],
    {...base(narrow()?420:540),margin:{l:84,r:20,t:16,b:56},xaxis:{title:{text:'Opening weekend, US & Canada'+(S.m==='tix'?' (2026 $)':'')},...linAx(mx,ad?num:fmtM),range:[0,mx],gridcolor:t.grid,zeroline:false},yaxis:{title:{text:'Final domestic gross'+(S.m==='tix'?' (2026 $)':ad?' (tickets)':'')},...linAx(my,ad?num:fmtM),range:[0,my],gridcolor:t.grid,zeroline:false},
     annotations:narrow()?[]:lab.map((o,k)=>({x:ox(o.f),y:oy(o.f),text:esc(short(o.f.n,24))+' '+mult(o.l),showarrow:true,arrowhead:0,ax:k<3?-40:40,ay:k<3?-24:20,font:{size:11,color:t.ink},bgcolor:t.card}))}).then(()=>bind('openChart'));
  dataTable('openData','Opening weekends',['Film','Opening weekend','Final domestic','Multiple'],legs.map(o=>[o.f.n,money(o.f.op),money(o.f.dom),mult(o.l)]));
}

// ---------- tickets by country
const TC={USA:'US & Canada',FRA:'France',DEU:'Germany',KOR:'South Korea'};
const TCOL={USA:'#5c0f1b',FRA:'#2f6fde',DEU:'#d4a900',KOR:'#1f9d55'};
const tixOf=f=>({USA:val(f,'adm'),...(f.ad||{})});
function drawTickets(){
  const t=th(),hs=H();
  const rows=D().filter(f=>f.ad).map(f=>({f,a:tixOf(f)})).map(o=>({...o,tot:Object.values(o.a).reduce((s,x)=>s+x,0)})).sort((a,b)=>b.tot-a.tot).slice(0,25);
  if(!rows.length){purgeC('tixChart');purgeC('tixMap');$('tixChart').style.height='auto';$('tixChart').innerHTML='<p class="empty" style="margin:16px">No admissions counts for films from this country.</p>';return}
  if(!$('tixChart').data)$('tixChart').innerHTML='';
  const r=[...rows].reverse();const names=r.map(o=>narrow()?short(o.f.n,22):o.f.n);
  P('tixChart',Object.keys(TC).map(c=>({type:'bar',orientation:'h',name:TC[c],y:names,x:r.map(o=>o.a[c]||0),customdata:r.map(o=>o.f.i),marker:{color:TCOL[c],opacity:r.map(o=>op(o.f,hs,1))},hovertext:r.map(o=>`<b>${esc(o.f.n)}</b>${estH(o.f)}<br>${TC[c]}: ${o.a[c]?tickets(o.a[c]):'not in the national list'}`),hovertemplate:'%{hovertext}<extra></extra>'})),
    {...base(Math.max(360,r.length*24+90)),barmode:'stack',showlegend:true,legend:{orientation:'h',y:1.02,yanchor:'bottom',x:0},margin:{l:10,r:20,t:40,b:40},xaxis:{...linAx(Math.max(...r.map(o=>o.tot)),num),gridcolor:t.grid},yaxis:{automargin:true,type:'category',tickfont:{size:12}}}).then(()=>bind('tixChart'));
  const sel=$('tixFilm');const opts=D().filter(f=>f.ad).sort((a,b)=>a.n.localeCompare(b.n));
  if(S.tfilm==null||!opts.some(f=>f.i===S.tfilm))S.tfilm=(hs.size&&[...hs].find(i=>F[i].ad))??rows[0].f.i;
  sel.innerHTML=opts.map(f=>`<option value="${f.i}" ${f.i===S.tfilm?'selected':''}>${esc(f.n)}</option>`).join('');
  const f=F[S.tfilm],a=tixOf(f);const cs=Object.keys(a).filter(c=>a[c]);
  P('tixMap',[{type:'choropleth',locationmode:'ISO-3',locations:cs.flatMap(c=>c==='USA'?['USA','CAN']:[c]),z:cs.flatMap(c=>c==='USA'?[a.USA,a.USA]:[a[c]]),
    hovertext:cs.flatMap(c=>c==='USA'?[1,2].map(()=>`<b>US & Canada</b><br>${tickets(a.USA)}`):[`<b>${TC[c]}</b><br>${tickets(a[c])}`]),hovertemplate:'%{hovertext}<extra></extra>',colorscale:SEQ(),zmin:0,marker:{line:{color:t.card,width:.6}},
    colorbar:{thickness:10,len:.6,outlinewidth:0,tickfont:{color:t.ink},tickformat:'.2s'}}],
    {...base(narrow()?280:360),margin:{l:0,r:0,t:0,b:0},geo:{projection:{type:'natural earth'},showframe:false,showcoastlines:false,showcountries:true,countrycolor:t.grid,showland:true,landcolor:t.land,bgcolor:'rgba(0,0,0,0)',lataxis:{range:[-50,80]}}},{...cfg,scrollZoom:false});
  $('tixSum').innerHTML=`<b>${esc(f.n)}</b>${estH(f)}: ${cs.map(c=>`${TC[c]} ${tickets(a[c])}`).join(' · ')}. Known total ${tickets(cs.reduce((s,c)=>s+a[c],0))}.`;
  dataTable('tixData','Tickets by country',['Film','US & Canada','France','Germany','South Korea'],rows.map(o=>[o.f.n,...Object.keys(TC).map(c=>o.a[c]?num(o.a[c]):'–')]));
}


// ---------- franchises
function drawFr(zoom){
  const rows=D().filter(f=>S.fview==='all'||f.fr!=='Standalone');
  const groups={};rows.forEach(f=>{(groups[f.fr]=groups[f.fr]||[]).push(f)});
  const ent=Object.entries(groups).map(([n,fs])=>({n,fs,tot:fs.reduce((s,f)=>s+val(f),0)})).sort((a,b)=>b.tot-a.tot);
  const ids=[],labels=[],parents=[],values=[],colors=[],cd=[],hover=[];
  const hs=H();
  ent.forEach(e=>{
    const sc={};e.fs.forEach(f=>sc[f.st]=(sc[f.st]||0)+val(f));const dom=Object.entries(sc).sort((a,b)=>b[1]-a[1])[0][0];
    ids.push('F:'+e.n);labels.push(e.n);parents.push('');values.push(e.tot);colors.push(STUDIO[dom]);cd.push(-1);hover.push(`<b>${esc(e.n)}</b><br>${e.fs.length} film${e.fs.length>1?'s':''} · ${fmtV(e.tot)}`);
    e.fs.forEach(f=>{ids.push('f'+f.i);labels.push(f.n);parents.push('F:'+e.n);values.push(val(f));colors.push(hs.has(f.i)?'#ffcc4d':colorOf(f));cd.push(f.i);hover.push(hov(f))});
  });
  const t=th();
  P('frChart',[{type:'treemap',ids,labels,parents,values,branchvalues:'total',customdata:cd,hovertext:hover,hovertemplate:'%{hovertext}<extra></extra>',textinfo:'label',
    marker:{colors,line:{color:t.card,width:2}},pathbar:{visible:true,textfont:{family:'Archivo'}},textfont:{family:'Archivo',color:'#fff'},level:zoom?'F:'+zoom:undefined,maxdepth:2,tiling:{pad:2}}],
    {...base(narrow()?440:560),margin:{l:4,r:4,t:30,b:4},uniformtext:{minsize:11,mode:'hide'}}).then(()=>{const el=$('frChart');el.removeAllListeners?.('plotly_treemapclick');el.on('plotly_treemapclick',e=>{const p=e.points[0];if(p&&p.customdata>=0){S.sel=p.customdata;openFilm(F[p.customdata]);drawLinked();return false}})});
  $('frList').innerHTML=ent.map((e,k)=>`<li><button data-fr="${esc(e.n)}"><b>${k+1}</b><span>${esc(e.n)}<small>${e.fs.length} film${e.fs.length>1?'s':''} · best: ${esc(short([...e.fs].sort((a,b)=>val(b)-val(a))[0].n,30))}</small></span><span class="big">${fmtV(e.tot).replace(' tickets','')}</span></button></li>`).join('');
  dataTable('frData','Franchises',['Franchise','Films',MSHORT[S.m]],ent.map(e=>[e.n,e.fs.length,fmtV(e.tot)]));
}

// ---------- profiles
function groupStats(rows,key){
  const g={};rows.forEach(f=>{(g[f[key]]=g[f[key]]||[]).push(f)});
  return Object.entries(g).map(([n,fs])=>{
    const ms=fs.filter(f=>f.b>0).map(f=>grossForRoi(f)/budg(f)).sort((a,b)=>a-b);
    const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
    const wb=fs.filter(f=>f.b>0);
    return{n,fs,tot:fs.reduce((s,f)=>s+val(f),0),cnt:fs.length,med:ms.length?ms[Math.floor(ms.length/2)]:0,hit:wb.length?wb.filter(f=>f.ww/f.b>=2.5).length/wb.length:0,rt:avg(fs.filter(f=>f.rt!=null).map(f=>f.rt)),ir:avg(fs.filter(f=>f.ir!=null).map(f=>f.ir))};
  }).sort((a,b)=>b.tot-a.tot);
}
function drawProfiles(){
  const t=th();const rows=D();
  let gs=groupStats(rows,S.ptype);
  const ranked=S.ptype==='d'?gs.filter(g=>g.cnt>=2).slice(0,15):gs;
  const sel=$('pick');const opts=gs.map(g=>g.n);
  if(!S.pick||!opts.includes(S.pick))S.pick=(ranked[0]||gs[0])?.n||null;
  sel.innerHTML=opts.map(n=>`<option ${n===S.pick?'selected':''}>${esc(n)}</option>`).join('');
  const r=[...ranked].reverse();
  P('profRank',[{type:'bar',orientation:'h',y:r.map(g=>narrow()?short(g.n,22):g.n),x:r.map(g=>g.tot),customdata:r.map(g=>g.n),
    marker:{color:r.map(g=>g.n===S.pick?(S.ptype==='st'?STUDIO[g.n]:(dcol[g.n]||'#b9aeae')):(dark()?'#4d2a31':'#e6d9cf')),line:{width:0}},
    text:r.map(g=>fmtV(g.tot).replace(' tickets','')),textposition:'outside',cliponaxis:false,textfont:{color:t.ink,size:11},
    hovertext:r.map(g=>`<b>${esc(g.n)}</b><br>${g.cnt} films · ${fmtV(g.tot)}<br>Median multiple ${g.med.toFixed(1)}× · hit rate ${Math.round(g.hit*100)}%`),hovertemplate:'%{hovertext}<extra></extra>'}],
    {...base(Math.max(320,r.length*30+70)),margin:{l:10,r:16,t:30,b:40},title:{text:(S.ptype==='st'?'Studios':'Directors with 2+ films')+', by total',font:{size:13},x:.02},
     xaxis:{...linAx(Math.max(1,...r.map(g=>g.tot))),range:[0,Math.max(1,...r.map(g=>g.tot))*(narrow()?1.35:1.15)],gridcolor:t.grid},yaxis:{automargin:true,type:'category'}})
  .then(()=>{const el=$('profRank');el.removeAllListeners?.('plotly_click');el.on('plotly_click',e=>{const n=e.points[0]?.customdata;if(n){S.pick=n;drawProfiles();setHash((S.ptype==='st'?'studio-':'director-')+slug(n))}})});
  const g=gs.find(x=>x.n===S.pick);
  $('profName').textContent=g?g.n:'No films for this filter';
  if(!g){$('profStats').innerHTML='';purgeC('profChart');return}
  const best=[...g.fs].sort((a,b)=>val(b)-val(a))[0];
  $('profStats').innerHTML=[[g.cnt,'films in this dataset'],[fmtV(g.tot).replace(' tickets',''),'total, '+MSHORT[S.m].toLowerCase()],[g.med.toFixed(1)+'×','median multiple of budget'],[Math.round(g.hit*100)+'%','hit rate (2.5× budget)'],[g.rt!=null?Math.round(g.rt)+'%':'–','average Rotten Tomatoes'],[g.ir!=null?g.ir.toFixed(1):'–','average IMDb rating']].map(([a,b])=>`<div class="stat"><b>${a}</b><span>${b}</span></div>`).join('')+`<p class="note" style="grid-column:1/-1;margin:0">Biggest: ${esc(best.n)}, ${fmtV(val(best))}.</p>`;
  const fs=[...g.fs].sort((a,b)=>val(a)-val(b)).slice(-15);const hs=H();
  P('profChart',[{type:'bar',orientation:'h',y:fs.map(f=>narrow()?short(f.n,22):f.n),x:fs.map(f=>val(f)),customdata:fs.map(f=>f.i),marker:{color:fs.map(colorOf),opacity:fs.map(f=>op(f,hs,1))},hovertext:fs.map(hov),hovertemplate:'%{hovertext}<extra></extra>'}],
    {...base(Math.max(220,fs.length*26+60)),margin:{l:10,r:16,t:10,b:40},xaxis:{...linAx(Math.max(1,...fs.map(f=>val(f)))),gridcolor:t.grid},yaxis:{automargin:true,type:'category',tickfont:{size:12}}}).then(()=>bind('profChart'));
  dataTable('profData',S.ptype==='st'?'Studios':'Directors',[S.ptype==='st'?'Studio':'Director','Films',MSHORT[S.m],'Median multiple','Hit rate'],gs.map(x=>[x.n,x.cnt,fmtV(x.tot),x.med.toFixed(1)+'×',Math.round(x.hit*100)+'%']));
}

// ---------- video dumbbell + streaming
// ---------- biggest flops: estimated losses, kept apart from the success rankings
function drawFlops(){
  if(!FL.length)return;
  const t=th(),nom=S.m==='nom',L=f=>nom?f.loss:f.loss26;
  const rows=FL.slice(0,S.fln).slice().sort((a,b)=>(L(a)[0]+L(a)[1])-(L(b)[0]+L(b)[1]));
  const lab=rows.map(f=>`${narrow()?short(f.t,20):f.t} (${f.y})`);
  const rng=v=>v[0]===v[1]?money(v[0]):`${money(v[0]).replace(/[MB]$/,'')}–${money(v[1])}`;
  const fcol=f=>STUDIO[f.st]||STUDIO.Other,fsym=f=>symName(f.st);
  const lx=[],ly=[];rows.forEach((f,k)=>{lx.push(L(f)[0],L(f)[1],null);ly.push(lab[k],lab[k],null)});
  const hovF=f=>`<b>${esc(f.t)}</b> (${f.y}) · ${esc(f.st)}<br>Estimated loss: ${rng(f.loss)} at the time${nom?'':`, ${rng(f.loss26)} in 2026 ticket prices`}<br>Budget ${rng(f.b)} · worldwide gross ${money(f.ww)}${f.note?'<br><i>'+esc(f.note)+'</i>':''}`;
  P('flopChart',[
    {type:'scatter',mode:'lines',x:lx,y:ly,line:{color:t.mute,width:3},opacity:.45,hoverinfo:'skip',showlegend:false},
    {type:'scatter',mode:'markers',x:rows.map(f=>L(f)[0]),y:lab,customdata:rows.map(f=>FL.indexOf(f)),marker:{size:12,color:rows.map(fcol),symbol:rows.map(fsym),line:{color:t.card,width:1}},hovertext:rows.map(hovF),hovertemplate:'%{hovertext}<extra></extra>',showlegend:false},
    {type:'scatter',mode:'markers+text',x:rows.map(f=>L(f)[1]),y:lab,customdata:rows.map(f=>FL.indexOf(f)),text:rows.map(f=>rng(L(f))),textposition:'middle right',textfont:{size:narrow()?10:11,color:t.ink},
      marker:{size:12,color:rows.map(fcol),symbol:rows.map(fsym),line:{color:t.card,width:1}},hovertext:rows.map(hovF),hovertemplate:'%{hovertext}<extra></extra>',showlegend:false}],
    {...base(rows.length*30+80),margin:{l:10,r:20,t:10,b:50},
     xaxis:{...linAx(Math.max(...rows.map(f=>L(f)[1])),fmtM),range:[0,Math.max(...rows.map(f=>L(f)[1]))*(narrow()?1.6:1.25)],...(narrow()?{tickvals:[0,1e8,2e8,3e8,4e8],ticktext:['$0','$100M','$200M','$300M','$400M'],tickangle:0}:{}),gridcolor:t.grid,zeroline:false,title:{text:narrow()?(nom?'Loss, $ at the time':'Loss, 2026 $'):(nom?'Estimated loss, dollars at the time':'Estimated loss, 2026 dollars by ticket prices')}},
     yaxis:{automargin:true,type:'category',tickfont:{size:12}}}).then(()=>{const el=$('flopChart');el.removeAllListeners?.('plotly_click');el.on('plotly_click',e=>{const p=e.points[0];if(p&&FL[p.customdata])openFlop(FL[p.customdata])})});
  legend('flopLegend');
  $('flopNote').textContent=(S.m==='adm'?'Losses are money, so they are shown in 2026 dollars while the tickets measure is selected. ':'')+`Ranked by the middle of each estimate in 2026 ticket prices. A dot at each end marks the low and high estimate; one dot means a single published figure. The four Disney titles from 2020–22 went largely to Disney+, so their "losses" count cinema takings only.`;
  dataTable('flopData','Biggest flops',['Film','Year','Studio','Budget','Worldwide gross','Estimated loss (at the time)','In 2026 ticket prices','Note'],FL.slice(0,S.fln).map(f=>[f.t,f.y,f.st,rng(f.b),money(f.ww),rng(f.loss),rng(f.loss26),f.note||'']));
}
function openFlop(f){
  const m=F.find(x=>x.imdb===f.imdb);if(m){S.sel=m.i;openFilm(m);drawLinked();return}
  const rng=v=>v[0]===v[1]?money(v[0]):`${money(v[0])} to ${money(v[1])}`;
  $('dlgTitle').textContent=f.t;$('dlgSub').textContent=`${f.y} · directed by ${f.d} · ${f.st}`;
  $('dlgBody').innerHTML=`<div class="cardtop">${f.po?`<img class="poster" src="https://image.tmdb.org/t/p/w342${esc(f.po)}" alt="Poster for ${esc(f.t)}" loading="lazy">`:''}<dl class="facts">
    <div><dt>Estimated loss</dt><dd>${rng(f.loss)}</dd></div><div><dt>In 2026 ticket prices</dt><dd>${rng(f.loss26)}</dd></div>
    <div><dt>Budget</dt><dd>${rng(f.b)}</dd></div><div><dt>Worldwide gross</dt><dd>${money(f.ww)}</dd></div>
    <div><dt>Flop rank</dt><dd>#${FL.indexOf(f)+1} of ${FL.length}</dd></div></dl></div>
    ${f.note?`<p class="note">${esc(f.note)}</p>`:''}
    <p class="note">Losses are reporters’ estimates from budget, marketing and the studio’s share of ticket sales, not studio figures. Source: <a href="${esc(f.src)}" target="_blank" rel="noopener">Wikipedia’s list of biggest box-office bombs</a>, which cites each estimate. Not in the main rankings, which cover the most successful films.</p>
    <div class="links"><a href="https://www.imdb.com/title/${encodeURIComponent(f.imdb)}/" target="_blank" rel="noopener">IMDb</a><a href="https://www.themoviedb.org/movie/${encodeURIComponent(f.tmdb)}" target="_blank" rel="noopener">TMDB</a><a class="alt" href="https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(f.t+' '+f.y+' film')}" target="_blank" rel="noopener">Wikipedia</a></div>`;
  delete $('dlgBody').dataset.i;
  if(!dlg.open)dlg.showModal();
}
function drawVideo(){
  const t=th(),hs=H();
  const rows=D().filter(f=>f.hv).sort((a,b)=>a.hv/a.dom-b.hv/b.dom);
  if(!rows.length){purgeC('videoChart');$('videoChart').style.height='auto';$('videoChart').innerHTML='<p class="empty" style="margin:16px">No films from this country are on the home video list.</p>'}
  else{
    if(!$('videoChart').data)$('videoChart').innerHTML='';
    const names=rows.map(f=>narrow()?short(f.n,22):f.n);
    const lx=[],ly=[];rows.forEach((f,k)=>{lx.push(f.dom,f.hv,null);ly.push(names[k],names[k],null)});
    P('videoChart',[
      {type:'scatter',mode:'lines',x:lx,y:ly,line:{color:t.grid,width:6},hoverinfo:'skip',showlegend:false},
      {type:'scatter',mode:'markers',name:'Domestic box office',x:rows.map(f=>f.dom),y:names,customdata:rows.map(f=>f.i),marker:{size:12,color:dark()?'#9c8a8c':'#7d6b6e',opacity:rows.map(f=>op(f,hs,1)),line:{color:rows.map(f=>lcol(f,hs)),width:rows.map(f=>lw(f,hs))}},hovertext:rows.map(f=>`<b>${esc(f.n)}</b>${estH(f)}<br>Domestic box office: ${money(f.dom)}`),hovertemplate:'%{hovertext}<extra></extra>'},
      {type:'scatter',mode:'markers+text',name:'US home video sales',x:rows.map(f=>f.hv),y:names,customdata:rows.map(f=>f.i),text:rows.map(f=>(f.hv/f.dom).toFixed(1)+'×'),textposition:rows.map(f=>f.hv>f.dom?'middle right':'middle left'),textfont:{size:11,color:t.mute},
       marker:{size:12,color:dark()?'#ff5a6a':'#c8102e',opacity:rows.map(f=>op(f,hs,1)),line:{color:rows.map(f=>lcol(f,hs)),width:rows.map(f=>lw(f,hs))}},hovertext:rows.map(f=>`<b>${esc(f.n)}</b>${estH(f)}<br>Home video: ${money(f.hv)} (${f.hvu}M units)<br>Video ÷ box office: ${(f.hv/f.dom).toFixed(1)}×`),hovertemplate:'%{hovertext}<extra></extra>'}
    ],{...base(rows.length*34+100),showlegend:true,legend:{orientation:'h',y:1.02,yanchor:'bottom',x:0},margin:{l:10,r:30,t:40,b:40},
      xaxis:{...linAx(9.2e8,fmtM),range:[0,narrow()?1.12e9:9.6e8],gridcolor:t.grid,zeroline:false},yaxis:{automargin:true,type:'category',tickfont:{size:12}}}).then(()=>bind('videoChart'));
  }
  dataTable('videoData','Home video',['Film','Domestic box office','US home video','Units','Ratio'],rows.map(f=>[f.n,money(f.dom),money(f.hv),f.hvu+'M',(f.hv/f.dom).toFixed(1)+'×']));
  // streaming: Nielsen year-end minutes
  const sr=D().filter(f=>f.sm).flatMap(f=>f.sm.map(s=>({f,y:s[0],m:s[1],src:s[2]}))).sort((a,b)=>a.m-b.m);
  if(!sr.length){purgeC('streamChart');$('streamChart').style.height='auto';$('streamChart').innerHTML='<p class="empty" style="margin:16px">No streaming figures for films from this country.</p>';return}
  if(!$('streamChart').data)$('streamChart').innerHTML='';
  const lab=sr.map(o=>`${narrow()?short(o.f.n,18):o.f.n} (${o.y})`);
  P('streamChart',[{type:'bar',orientation:'h',y:lab,x:sr.map(o=>o.m),customdata:sr.map(o=>o.f.i),marker:{color:sr.map(o=>colorOf(o.f)),opacity:sr.map(o=>op(o.f,hs,1))},
    text:sr.map(o=>`${(o.m/1e9).toFixed(1)}B min`),textposition:'outside',cliponaxis:false,textfont:{size:11,color:t.ink},
    hovertext:sr.map(o=>`<b>${esc(o.f.n)}</b>${estH(o.f)}, US streaming in ${o.y}<br>${(o.m/1e9).toFixed(2)} billion minutes<br>≈ ${(o.m/(o.f.rn||100)/1e6).toFixed(0)}M full viewings at ${o.f.rn||100} min<br>Domestic box office: ${tickets(val(o.f,'adm'))}`),hovertemplate:'%{hovertext}<extra></extra>'}],
    {...base(Math.max(300,sr.length*30+70)),margin:{l:10,r:20,t:10,b:40},xaxis:{...linAx(Math.max(...sr.map(o=>o.m)),v=>(v/1e9)+'B'),range:[0,Math.max(...sr.map(o=>o.m))*1.12],gridcolor:t.grid,title:{text:'Minutes streamed in the US in one year (Nielsen)'}},yaxis:{automargin:true,type:'category',tickfont:{size:12}}}).then(()=>bind('streamChart'));
  dataTable('streamData','Streaming',['Film','Year streamed','Minutes','Full viewings (estimate)','Source'],[...sr].reverse().map(o=>[o.f.n,o.y,(o.m/1e9).toFixed(2)+'B',(o.m/(o.f.rn||100)/1e6).toFixed(0)+'M',new URL(o.src).hostname]));
}

// ---------- compare
function drawCompare(){
  const fs=S.cmp.map(i=>F[i]);const t=th();
  const rowsDef=[['Year',f=>f.y,String,null],['Reported gross',f=>f.ww,money,'max'],['Ticket-price adjusted',f=>val(f,'tix'),money,'max'],['Tickets sold, US & Canada',f=>val(f,'adm'),tickets,'max'],['Budget',f=>f.b||null,money,null],['Multiple of budget',f=>f.b?f.ww/f.b:null,mult,'max'],['Domestic share',f=>f.dom/f.ww*100,v=>v.toFixed(0)+'%',null],['Opening weekend',f=>f.op,money,'max'],['Runtime',f=>f.rn,v=>v+' min',null],['Rotten Tomatoes',f=>f.rt,v=>v+'%','max'],['Metacritic',f=>f.mc,String,'max'],['IMDb rating',f=>f.ir,v=>v.toFixed(1),'max'],['IMDb votes',f=>f.iv,v=>(v/1e3).toFixed(0)+'K','max']];
  const best=rowsDef.map(([,g,,m])=>m&&fs.length>1?Math.max(...fs.map(f=>g(f)??-1)):null);
  $('cmpCards').innerHTML=fs.length?fs.map(f=>`<div class="cmpcard">${f.po?`<img class="cmpposter" src="${POSTER}w154${esc(f.po)}" alt="" loading="lazy">`:''}<h3 data-i="${f.i}" tabindex="0">${esc(f.n)}</h3><div class="note" style="margin:2px 0 0">${esc(f.d)} · ${esc(f.st)}</div><button class="x2" data-rm="${f.i}" aria-label="Remove ${esc(f.t)}">×</button><dl>${rowsDef.map(([n,g,fm],k)=>{const v=g(f);return`<dt>${esc(n)}</dt><dd class="${best[k]!=null&&v!=null&&v===best[k]?'win':''}">${v==null?'–':esc(fm(v))}</dd>`}).join('')}</dl></div>`).join('')+(fs.length<4?`<div class="empty">Room for ${4-fs.length} more</div>`:''):'<div class="empty full">No films yet. Try Avatar, Titanic and Gone with the Wind.</div>';
  $('cmpCharts').hidden=!fs.length;
  if(!fs.length)return;
  const names=fs.map(f=>short(f.n,20));const cols=fs.map(colorOf);
  P('cmpMoney',[{type:'bar',name:MSHORT[S.m],x:names,y:fs.map(f=>val(f)),marker:{color:cols},text:fs.map(f=>fmtV(val(f)).replace(' tickets','')),textposition:'outside',cliponaxis:false,hovertemplate:'%{x}: %{text}<extra></extra>'},
    ...(isMoney()?[{type:'bar',name:'Budget',x:names,y:fs.map(budg),marker:{color:cols,opacity:.4},text:fs.map(f=>money(budg(f))),textposition:'outside',cliponaxis:false,hovertemplate:'%{x} budget: %{text}<extra></extra>'}]:[])],
    {...base(340),showlegend:false,barmode:'group',margin:{l:56,r:10,t:36,b:60},title:{text:isMoney()?MLAB[S.m]+' (solid) and budget (faded)':MLAB[S.m],font:{size:13},x:.02},yaxis:{...linAx(Math.max(...fs.map(f=>val(f)))*1.1),gridcolor:t.grid},xaxis:{tickfont:{size:12}}});
  P('cmpRate',[{type:'bar',name:'Rotten Tomatoes',x:names,y:fs.map(f=>f.rt??0),marker:{color:'#e5383b'}},{type:'bar',name:'Metacritic',x:names,y:fs.map(f=>f.mc??0),marker:{color:'#f07c1b'}},{type:'bar',name:'IMDb × 10',x:names,y:fs.map(f=>f.ir?f.ir*10:0),marker:{color:'#d4a900'}}],
    {...base(340),showlegend:true,legend:{orientation:'h',y:1.02,yanchor:'bottom',x:0},barmode:'group',margin:{l:40,r:10,t:44,b:60},yaxis:{range:[0,100],gridcolor:t.grid},xaxis:{tickfont:{size:12}}});
}
function addCmp(i){if(S.cmp.includes(i))return;if(S.cmp.length>=4){toast('Compare holds four films. Remove one first.');return}S.cmp.push(i);drawCompare();drawLinked();chips();toast(F[i].n+' added to the comparison')}
function rmCmp(i){S.cmp=S.cmp.filter(x=>x!==i);drawCompare();drawLinked();chips()}

// ---------- table
let sortK='val',sortDir=-1;
function drawTable(){
  const q=$('q').value.trim().toLowerCase();const hs=H();
  $('valH').textContent=MSHORT[S.m];$('tbl').classList.toggle('nom',S.m==='nom');
  const rows=D().filter(f=>!q||(f.t+' '+f.d+' '+f.st+' '+f.fr+' '+(f.g||[]).join(' ')+' '+f.cs.map(c=>CN[c]||c).join(' ')).toLowerCase().includes(q)).map(f=>({f,val:val(f)}))
    .sort((a,b)=>{const x=sortK==='val'?a.val:a.f[sortK]??-1,y=sortK==='val'?b.val:b.f[sortK]??-1;return(x>y?1:x<y?-1:0)*sortDir});
  $('filmsH').textContent=(S.country?`${CN[S.country]}: `:'All ')+rows.length+' films';
  document.querySelector('#tbl tbody').innerHTML=rows.map(({f,val})=>`<tr data-i="${f.i}" tabindex="0" class="${hs.has(f.i)?'on':''}"><td><span class="dot" style="background:${STUDIO[f.st]}"></span>${esc(f.n)}${isEst(f)?` <abbr class="est" title="${f.wr?`Sources range from ${span(f.wr)}`:'Approximate gross'}">≈</abbr>`:''}</td><td class="n">${f.y}</td><td>${esc(f.d)}</td><td>${esc(f.st)}</td><td class="gen">${esc((f.g||[]).join(', '))}</td><td class="n">${f.rn?f.rn+'′':'–'}</td><td class="n">${money(f.ww)}</td><td class="n vc">${fmtV(val).replace(' tickets','')}</td><td class="n">${f.b?money(f.b):'–'}</td><td class="n">${f.b?mult(f.roi):'–'}</td><td class="n">${f.rt!=null?f.rt+'%':'–'}</td><td class="n">${f.ir!=null?f.ir.toFixed(1):'–'}</td></tr>`).join('');
  document.querySelectorAll('#tbl th').forEach(h=>{if(h.dataset.k===sortK)h.setAttribute('aria-sort',sortDir<0?'descending':'ascending');else h.removeAttribute('aria-sort')});
}

// ---------- film card
const dlg=$('dlg');
function openFilm(f){
  $('dlgTitle').textContent=f.t;
  $('dlgSub').textContent=`${f.y} · directed by ${f.d} · ${f.st} · ${f.cs.map(c=>CN[c]||c).join(' / ')}${f.fr!=='Standalone'?' · '+f.fr:''}`;
  const rank=[...F].sort((a,b)=>b.ww-a.ww).indexOf(f)+1;
  const L=[f.imdb&&['IMDb','https://www.imdb.com/title/'+encodeURIComponent(f.imdb)+'/'],f.tmdb&&['TMDB','https://www.themoviedb.org/movie/'+encodeURIComponent(f.tmdb)],
    ['Rotten Tomatoes',f.rtid?'https://www.rottentomatoes.com/'+f.rtid.split('/').map(encodeURIComponent).join('/'):'https://www.rottentomatoes.com/search?search='+encodeURIComponent(f.t)],
    ['Metacritic','https://www.metacritic.com/search/'+encodeURIComponent(f.t)+'/?category=2'],
    ['Wikipedia',f.wiki||'https://en.wikipedia.org/w/index.php?search='+encodeURIComponent(f.t+' film')],
    f.imdb&&['Box Office Mojo','https://www.boxofficemojo.com/title/'+encodeURIComponent(f.imdb)+'/']].filter(Boolean);
  const sc=(v,n,pct,max=100)=>`<div class="score"><b>${v!=null?v+(pct?'%':''):'–'}</b><span>${n}</span><div class="meter"><i style="width:${v!=null?v/max*100:0}%"></i></div></div>`;
  const inC=S.cmp.includes(f.i);
  const srcName=f.src==='tn'?'The Numbers, all-time worldwide chart':f.src==='tnf'?'The Numbers':f.src==='wp'?'Wikipedia, in line with other databases':'Wikipedia (approximate)';
  const bnote=[f.bwd&&`Wikidata ${money(f.bwd)}`,f.btm&&`TMDB ${money(f.btm)}`].filter(Boolean);
  const ad=f.ad?Object.entries(tixOf(f)).filter(([,v])=>v).map(([c,v])=>`${TC[c]} ${tickets(v)}`).join(' · '):'';
  $('dlgBody').innerHTML=`
  <div class="cardtop">${f.po?`<img class="poster" src="${POSTER}w342${esc(f.po)}" alt="Poster for ${esc(f.t)}" loading="lazy">`:''}
  <dl class="facts">
   <div><dt>Reported worldwide</dt><dd>${money(f.ww)}${f.wr?`<small> (${span(f.wr)})</small>`:''}</dd></div>
   <div><dt>2026 $, by ticket prices</dt><dd>${money(val(f,'tix'))}</dd></div>
   <div><dt>Tickets sold, US &amp; Canada</dt><dd>${tickets(val(f,'adm'))}</dd></div>
   <div><dt>Domestic · international</dt><dd>${money(f.dom)} · ${money(f.ww-f.dom)}</dd></div>
   <div><dt>Budget · multiple</dt><dd>${f.b?money(f.b)+' · '+mult(f.roi)+(f.br?`<small> (${span(f.br)} · ${mult(f.ww/f.br[1])} to ${mult(f.ww/f.br[0])})</small>`:''):'Not known'}</dd></div>
   <div><dt>Rank by reported gross</dt><dd>#${rank} of ${F.length}</dd></div>
   ${f.op?`<div><dt>Opening weekend (US)</dt><dd>${money(f.op)} · ${mult(f.dom/f.op)} final</dd></div>`:''}
   ${f.rn||f.g?`<div><dt>Runtime · genres</dt><dd>${f.rn?f.rn+' min':''}${f.rn&&f.g?' · ':''}${esc((f.g||[]).join(', '))}</dd></div>`:''}
   ${f.hv?`<div><dt>US home video</dt><dd>${money(f.hv)} (${f.hvu}M units)</dd></div>`:''}
  </dl></div>
  ${f.flop&&FL.length?(()=>{const x=FL.find(q=>q.imdb===f.imdb);return x?`<p class="note"><b>Also one of the biggest flops:</b> estimated loss ${x.loss[0]===x.loss[1]?money(x.loss[0]):money(x.loss[0])+' to '+money(x.loss[1])}, #${FL.indexOf(x)+1} on the <a href="#flops">flops list</a>.</p>`:''})():''}
  ${ad?`<p class="note"><b>Tickets by country:</b> ${ad}.</p>`:''}
  ${f.sm?`<p class="note"><b>US streaming (Nielsen):</b> ${f.sm.map(s=>`${(s[1]/1e9).toFixed(1)} billion minutes in ${s[0]}`).join(' · ')}.</p>`:''}
  ${bnote.length?`<p class="note"><b>Budget estimates differ:</b> ${money(f.b)} used here; ${bnote.join(', ')}.</p>`:''}
  ${f.bn?`<p class="note"><b>Budget:</b> ${esc(f.bn)}.</p>`:''}
  ${f.tr.length>1?`<p class="note"><b>Earned by year:</b> ${f.tr.map(t=>t[0]+' '+money(t[1])).join(' · ')}. ${f.trm?`US and Canada from The Numbers’ daily and weekly figures${f.trm===2?' and reported re-release totals':''}; the international part ${f.tro?'follows the yearly split of European admissions (LUMIERE)':'is estimated'}.`:'Estimated.'}</p>`:''}
  <p class="note">${f.wn?esc(f.wn)+'. ':''}Grosses: ${f.su?`<a href="${esc(f.su)}" target="_blank" rel="noopener">${esc(srcName)}</a>`:esc(srcName)}.</p>
  <div class="scores">${sc(f.rt,'Rotten Tomatoes critics',true)}${sc(f.mc,'Metacritic',false)}${sc(f.ir!=null?f.ir.toFixed(1):null,'IMDb users'+(f.iv?', '+(f.iv/1e3).toFixed(0)+'K votes':''),false,10)}</div>
  <div class="links">${L.map((l,i)=>`<a ${i>1?'class="alt"':''} href="${esc(l[1])}" target="_blank" rel="noopener">${esc(l[0])}</a>`).join('')}</div>
  <div class="acts"><button class="btn ${inC?'':'pri'}" data-act="cmp">${inC?'Remove from comparison':'Add to comparison'}</button>${f.imdb?'<button class="btn" data-act="share">Share this film</button>':''}<button class="btn" data-act="hl">${S.sel===f.i?'Stop highlighting':'Highlight on every chart'}</button>${f.cs.map(c=>`<button class="btn" data-act="country" data-c="${c}">${S.country===c?'Show all countries':'Only films from '+esc(CN[c]||c)}</button>`).join('')}</div>`;
  $('dlgBody').dataset.i=f.i;
  if(!dlg.open)dlg.showModal();
  if(f.imdb)setHash('film-'+f.imdb);
}
$('dlgBody').addEventListener('click',e=>{if(e.target.closest('a[href^="#"]')){dlg.close();return}});
$('dlgBody').addEventListener('click',e=>{const b=e.target.closest('button[data-act]');if(!b)return;const f=F[+$('dlgBody').dataset.i];
  if(b.dataset.act==='share'){const url=SITE+'f/'+f.imdb+'.html';  // this page carries the film's own link preview
    if(navigator.share&&narrow())navigator.share({title:f.n+' · Film Gains',url}).catch(()=>{});else copy(url,'Link copied. It shows a preview card for '+f.n+' when shared.','Copy this link:');return}
  if(b.dataset.act==='cmp'){S.cmp.includes(f.i)?rmCmp(f.i):addCmp(f.i)}
  if(b.dataset.act==='hl'){S.sel=S.sel===f.i?null:f.i;drawLinked();chips()}
  if(b.dataset.act==='country'){dlg.close();setCountry(S.country===b.dataset.c?null:b.dataset.c);return}
  openFilm(f)});
$('dlgX').onclick=()=>dlg.close();
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
dlg.addEventListener('close',()=>{if(location.hash.startsWith('#film-'))setHash('');chips()});

// ---------- chips, hash, toast
function chips(){
  const c=[];
  if(S.country)c.push(`<button class="chip" data-chip="country">Country: <b>${esc(CN[S.country])}</b><span aria-hidden="true">×</span></button>`);
  if(S.sel!=null)c.push(`<button class="chip" data-chip="sel">Highlighting: <b>${esc(short(F[S.sel].n,28))}</b><span aria-hidden="true">×</span></button>`);
  if(S.cmp.length)c.push(`<button class="chip" data-chip="cmp">Comparing <b>${S.cmp.length}</b> →</button>`);
  $('chips').innerHTML=c.join('');
}
$('chips').addEventListener('click',e=>{const b=e.target.closest('[data-chip]');if(!b)return;const k=b.dataset.chip;
  if(k==='country')setCountry(null);if(k==='sel'){S.sel=null;drawLinked();chips()}if(k==='cmp')$('compare').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})});
function setHash(n){if(EMBED)return;try{history.replaceState(null,'',n?'#'+n:location.pathname+location.search)}catch(e){}}
let tt;function toast(m,ms=2600){const el=$('toast');el.textContent=m;el.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('on'),ms)}
// one Share button per section: a small menu with link, embed code and the system share sheet
const viewHash=n=>{
  if(n==='compare'&&S.cmp.length)return'compare-'+S.cmp.map(i=>F[i].imdb).join('-');
  if(n==='world'&&S.country)return'country-'+S.country.toLowerCase();
  if(n==='profiles'&&S.pick)return(S.ptype==='st'?'studio-':'director-')+slug(S.pick);
  return n};
const copy=(txt,ok,label)=>(navigator.clipboard?.writeText(txt)||Promise.reject()).then(()=>toast(ok),()=>{prompt(label,txt)});
const sm=$('shareMenu');let smBtn=null;
const closeSM=()=>{if(sm.hidden)return;sm.hidden=true;if(smBtn){smBtn.setAttribute('aria-expanded','false');smBtn.focus()}smBtn=null};
document.querySelectorAll('[data-share]').forEach(b=>b.onclick=e=>{
  e.stopPropagation();if(smBtn===b){closeSM();return}
  smBtn=b;b.setAttribute('aria-expanded','true');
  sm.querySelector('[data-sm="embed"]').hidden=b.dataset.share==='compare';
  sm.querySelector('[data-sm="native"]').hidden=!navigator.share;
  sm.hidden=false;const r=b.getBoundingClientRect();
  sm.style.top=(scrollY+r.bottom+6)+'px';sm.style.left=Math.max(8,Math.min(scrollX+r.right-sm.offsetWidth,scrollX+innerWidth-sm.offsetWidth-8))+'px';
  sm.querySelector('button:not([hidden])').focus()});
sm.addEventListener('click',e=>{const it=e.target.closest('[data-sm]');if(!it||!smBtn)return;
  const sec=smBtn.dataset.share,n=viewHash(sec),url=SITE+'#'+n,title=smBtn.closest('.sh').querySelector('h2,h3').textContent;
  setHash(n);
  if(it.dataset.sm==='link')copy(url,'Link copied. It opens this exact view.','Copy this link:');
  if(it.dataset.sm==='embed')copy(`<iframe src="${SITE}?embed=${sec}" width="100%" height="760" style="border:0" title="Film Gains: ${esc(title)}" loading="lazy"></iframe>`,'Embed code copied. Paste it into any page.','Copy this embed code:');
  if(it.dataset.sm==='native')navigator.share({title:'Film Gains: '+title,url}).catch(()=>{});
  closeSM()});
document.addEventListener('click',e=>{if(!sm.hidden&&!sm.contains(e.target))closeSM()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSM()});
addEventListener('resize',closeSM);
// Deep dives: three panels behind tabs; links to #ratings, #openings or #tickets open the right tab
const DEEP=['ratings','openings','tickets'];
function showDeep(id){DEEP.forEach(d=>{const on=d===id;$(d).hidden=!on;const t=$('tab-'+d);t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1})}
document.querySelector('.tabs').addEventListener('click',e=>{const b=e.target.closest('[data-deep]');if(b){showDeep(b.dataset.deep);setHash(b.dataset.deep)}});
document.querySelector('.tabs').addEventListener('keydown',e=>{const i=DEEP.findIndex(d=>!$(d).hidden);let n=null;
  if(e.key==='ArrowRight')n=(i+1)%3;else if(e.key==='ArrowLeft')n=(i+2)%3;else if(e.key==='Home')n=0;else if(e.key==='End')n=2;
  if(n!=null){e.preventDefault();showDeep(DEEP[n]);$('tab-'+DEEP[n]).focus();setHash(DEEP[n])}});
const reveal=id=>{if(DEEP.includes(id))showDeep(id)};
function applyHash(){
  const h=decodeURIComponent(location.hash.slice(1));if(!h)return;
  let m;
  if(DEEP.includes(h)){showDeep(h);$('deep').scrollIntoView();return}
  if(m=h.match(/^film-(tt\d+)$/)){const f=F.find(x=>x.imdb===m[1]);if(f){S.sel=f.i;drawLinked();chips();openFilm(f)}}
  else if(m=h.match(/^compare-((?:tt\d+-?){1,4})$/)){S.cmp=m[1].split('-').filter(Boolean).map(id=>F.find(x=>x.imdb===id)).filter(Boolean).map(f=>f.i).slice(0,4);drawCompare();drawLinked();chips();$('compare').scrollIntoView()}
  else if(m=h.match(/^country-([a-z]{3})$/)){const c=m[1].toUpperCase();if(CN[c]){setCountry(c,true);$('world').scrollIntoView()}}
  else if(m=h.match(/^(studio|director)-(.+)$/)){S.ptype=m[1]==='studio'?'st':'d';pressSeg('ptype',S.ptype);const all=[...new Set(F.map(f=>f[S.ptype]))];S.pick=all.find(n=>slug(n)===m[2])||null;drawProfiles();$('profiles').scrollIntoView()}
  else if(h==='story')startStory();
}
addEventListener('hashchange',applyHash);

// ---------- story mode
const STEPS=[
  {sec:'rankings',set:()=>{setMeasure('nom');S.rview='bars';pressSeg('rview','bars');S.sel=null;setYear(2026)},title:'The record books',text:()=>{const t=[...F].sort((a,b)=>b.ww-a.ww);return`In reported dollars, ${t[0].t} leads with ${money(t[0].ww)}, just ahead of ${t[1].t}. ${F.filter(f=>f.ww>=1e9).length} films have passed $1 billion.`}},
  {sec:'rankings',set:()=>setMeasure('tix'),title:'Adjust for ticket prices',text:()=>{const t=[...F].sort((a,b)=>val(b,'tix')-val(a,'tix'));return`A ticket cost about 23 cents in 1939 and $11.31 today. Scale each year’s takings by that rise and ${t[0].t} leads at ${money(val(t[0],'tix'))}, ahead of ${t[1].t} and ${t[2].t}.`}},
  {sec:'rankings',set:()=>setMeasure('adm'),title:'Count the audience',text:()=>{const t=[...F].sort((a,b)=>val(b,'adm')-val(a,'adm'));return`Counting tickets sold in the US and Canada, ${t[0].t} drew about ${tickets(val(t[0],'adm'))}, more than any film since. ${t[1].t} comes next with ${tickets(val(t[1],'adm'))}.`}},
  {sec:'rankings',set:()=>{setMeasure('tix');S.rview='time';pressSeg('rview','time');setYear(2026)},title:'Where the money came from',text:()=>{const a=F.filter(f=>f.y>=2010&&f.src==='tn'),b=F.filter(f=>f.y<1990&&f.src!=='tn'&&f.dom>0);const s=x=>Math.round(x.reduce((q,f)=>q+(f.ww-f.dom),0)/x.reduce((q,f)=>q+f.ww,0)*100);return`Each pie splits a film’s takings: solid for the US and Canada, pale for the rest of the world. Big films since 2010 earned about ${s(a)}% abroad. For the classics here before 1990, it was ${s(b)}%.`}},
  {sec:'budget',set:()=>{S.bview='flat';pressSeg('bview','flat');S.sel=F.find(f=>f.t==='John Carter')?.i??null;drawLinked();chips()},title:'The 2.5× rule',text:()=>{const n=F.filter(f=>f.b&&f.ww/f.b<2.5).length;return`Cinemas keep about half of ticket sales and marketing costs extra, so a film needs roughly 2.5 times its budget to break even. ${n} films in this set fell short, including John Carter. Paranormal Activity made almost 13,000 times its budget.`}},
  {sec:'ratings',set:()=>{S.sel=null;S.rmode='gap';pressSeg('rmode','gap');drawLinked();chips()},title:'Critics against audiences',text:()=>{const r=F.filter(f=>f.rt!=null&&f.ir!=null);const g=[...r].sort((a,b)=>(b.ir*10-b.rt)-(a.ir*10-a.rt));return`Critics and IMDb users mostly agree. Audiences liked ${g[0].t} far more than critics did. Critics liked ${g.at(-1).t} more than audiences did.`}},
  {sec:'world',set:()=>{S.rmode='gross';pressSeg('rmode','gross');setCountry('CHN',true)},title:'China’s rise',text:()=>{const c=F.filter(f=>f.c==='CHN').sort((a,b)=>b.ww-a.ww);return`${c.length} Chinese films are in this set, almost all from the last ten years. ${c[0].t} took ${money(c[0].ww)}, nearly all of it at home.`}},
];
let story=-1;
function setMeasure(m){S.m=m;$('measure').value=m;drawAll()}
function showStep(k){
  story=k;const s=STEPS[k];s.set();
  $('storyBox').hidden=false;$('storyN').textContent=`${k+1} of ${STEPS.length}`;$('storyT').textContent=s.title;$('storyP').textContent=s.text();
  $('storyPrev').disabled=k===0;$('storyNext').textContent=k===STEPS.length-1?'Finish':'Next';
  reveal(s.sec);$(DEEP.includes(s.sec)?'deep':s.sec).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
function startStory(){showStep(0)}
function endStory(){story=-1;$('storyBox').hidden=true;if(S.country)setCountry(null,true);chips()}
$('storyBtn').onclick=startStory;
$('storyPrev').onclick=()=>story>0&&showStep(story-1);
$('storyNext').onclick=()=>story<STEPS.length-1?showStep(story+1):endStory();
$('storyX').onclick=endStory;

// ---------- global
function setCountry(c,quiet){S.country=c;drawAll();chips();if(!quiet)setHash(c?'country-'+c.toLowerCase():'');if(c&&!quiet)toast(`Showing films from ${CN[c]} on every chart`)}
function drawLinked(){drawRank();drawBudget();drawRatings();drawFr();drawProfiles();drawVideo();drawOpen();drawTickets();drawTable()}
function drawAll(){Object.assign(STUDIO,dark()?STUDIO_D:STUDIO_L);drawRank();drawMap();drawBudget();drawFlops();drawRatings();drawGenres();drawOpen();drawTickets();drawFr();drawProfiles();drawVideo();drawCompare();drawTable()}
function pressSeg(k,v){const s=document.querySelector(`.seg[data-ctl="${k}"]`);if(s)s.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===String(v)))}

if(EMBED&&$(EMBED)){document.body.classList.add('embed');$(EMBED).classList.add('embedded');if(DEEP.includes(EMBED)){showDeep(EMBED);$('deep').classList.add('embedded')}}
fetch('data.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(d=>{
  F=d.map((f,i)=>({...f,i,roi:f.b?f.ww/f.b:0}));
  const cnt={};F.forEach(f=>cnt[f.t]=(cnt[f.t]||0)+1);F.forEach(f=>f.n=cnt[f.t]>1?f.t+' ('+f.y+')':f.t);
  const byD={};F.forEach(f=>byD[f.d]=(byD[f.d]||0)+f.ww);
  DIRS=Object.entries(byD).sort((a,b)=>b[1]-a[1]).slice(0,10).map(x=>x[0]);DIRS.forEach((n,i)=>dcol[n]=DPAL[i]);
  $('titles').innerHTML=[...F].sort((a,b)=>a.n.localeCompare(b.n)).map(f=>`<option value="${esc(f.n)}">`).join('');
  $('measure').value=S.m;
  $('asof').textContent=`Box office figures read ${ASOF}. ${F.length} films: the all-time worldwide top 250, plus classics, low-budget hits and the biggest films from ${new Set(F.map(f=>f.c)).size} countries.`;
  $('loading').remove();
  drawAll();chips();applyHash();
  fetch('flops.json').then(r=>r.ok?r.json():[]).then(d=>{FL=d;drawFlops()}).catch(()=>{});
}).catch(e=>{const l=$('loading');if(l)l.textContent='The chart data could not load. Reload the page to try again.';console.error(e)});

// ---------- controls
document.querySelectorAll('.seg').forEach(s=>s.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  const k=s.dataset.ctl;pressSeg(k,b.dataset.v);
  const v=k==='topn'?+b.dataset.v:b.dataset.v;
  ({color:()=>{S.color=v;drawAll()},rview:()=>{S.rview=v;drawRank()},topn:()=>{S.topn=v;drawRank()},fln:()=>{S.fln=+v;drawFlops()},
    bview:()=>{S.bview=v;drawBudget()},cam:()=>{S.cam=v;drawBudget()},rmode:()=>{S.rmode=v;drawRatings()},fview:()=>{S.fview=v;drawFr()},
    ptype:()=>{S.ptype=v;S.pick=null;drawProfiles()},gview:()=>{S.gview=v;drawGenres()}})[k]();
}));
$('measure').onchange=e=>{S.m=e.target.value;try{localStorage.setItem('fc-measure',S.m)}catch(x){}drawAll()};
$('year').oninput=e=>{if(S.timer)togglePlay();setYear(+e.target.value)};
$('play').onclick=togglePlay;
$('zAxis').onchange=e=>{S.z=e.target.value;drawBudget()};
$('rx').onchange=e=>{S.rx=e.target.value;drawRatings()};
$('pick').onchange=e=>{S.pick=e.target.value;drawProfiles();setHash((S.ptype==='st'?'studio-':'director-')+slug(S.pick))};
$('tixFilm').onchange=e=>{S.tfilm=+e.target.value;drawTickets()};
$('q').oninput=drawTable;
document.querySelectorAll('#tbl th').forEach(h=>h.onclick=()=>{const k=h.dataset.k;if(sortK===k)sortDir*=-1;else{sortK=k;sortDir=(k==='t'||k==='d'||k==='st')?1:-1}drawTable()});
const tb=document.querySelector('#tbl tbody');
const rowOpen=r=>{const f=F[+r.dataset.i];S.sel=f.i;openFilm(f);drawLinked();chips()};
tb.addEventListener('click',e=>{const r=e.target.closest('tr');if(r)rowOpen(r)});
tb.addEventListener('keydown',e=>{if(e.key==='Enter'){const r=e.target.closest('tr');if(r){e.preventDefault();rowOpen(r)}}});
$('champs').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setCountry(S.country===b.dataset.c?null:b.dataset.c)});
$('frList').addEventListener('click',e=>{const b=e.target.closest('button');if(b){drawFr(b.dataset.fr);$('frChart').scrollIntoView({block:'nearest'})}});
const findTitle=s=>{s=s.trim().toLowerCase();return F.find(f=>f.n.toLowerCase()===s)||F.find(f=>f.n.toLowerCase().startsWith(s))||F.find(f=>f.n.toLowerCase().includes(s))};
$('cmpAdd').onclick=()=>{const f=findTitle($('cmpIn').value);if(!f||!$('cmpIn').value.trim()){toast('No film matches that title');return}addCmp(f.i);$('cmpIn').value=''};
$('cmpIn').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('cmpAdd').click()}});
$('cmpClear').onclick=()=>{S.cmp=[];drawCompare();drawLinked();chips()};
$('cmpCards').addEventListener('click',e=>{const r=e.target.closest('[data-rm]');if(r){rmCmp(+r.dataset.rm);return}const h=e.target.closest('h3[data-i]');if(h)openFilm(F[+h.dataset.i])});
$('cmpCards').addEventListener('keydown',e=>{const h=e.target.closest('h3[data-i]');if(h&&e.key==='Enter'){e.preventDefault()}if(h&&e.key==='Enter')openFilm(F[+h.dataset.i])});
// search box: jump to any film
const goFind=()=>{const v=$('find').value;if(!v.trim())return;const f=findTitle(v);if(!f){toast('No film matches “'+v+'”');return}S.sel=f.i;openFilm(f);drawLinked();chips();$('find').value='';$('find').blur()};
$('find').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();goFind()}if(e.key==='Escape')$('find').blur()});
$('find').addEventListener('change',()=>{if(F.some(f=>f.n===$('find').value))goFind()});
// keyboard shortcuts
const SECS=['rankings','world','budget','flops','deep','genres','franchises','profiles','video','compare','films'];
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  const tag=(e.target.tagName||'').toLowerCase();if(tag==='input'||tag==='select'||tag==='textarea'||dlg.open||$('keys').open)return;
  const k=e.key;
  if(k==='/'){e.preventDefault();$('find').focus()}
  else if(k==='?'){$('keys').showModal()}
  else if(k==='m'){const o=['tix','nom','adm'];setMeasure(o[(o.indexOf(S.m)+1)%3]);toast('Measure: '+MSHORT[S.m])}
  else if(k==='s'){story<0?startStory():endStory()}
  else if(k==='j'||k==='k'){const y=innerHeight*.3;let i=SECS.findIndex(id=>$(id).getBoundingClientRect().top>y);if(i<0)i=SECS.length;const n=k==='j'?i:Math.max(0,i-2);$(SECS[Math.min(n,SECS.length-1)]).scrollIntoView()}
  else if(k==='c'&&S.country){setCountry(null)}
  else if(story>=0&&(k==='ArrowRight'||k==='ArrowLeft')){k==='ArrowRight'?$('storyNext').click():$('storyPrev').click()}
});
$('keysX').onclick=()=>$('keys').close();
$('keysBtn').onclick=()=>$('keys').showModal();

const themeObs=new MutationObserver(()=>{if(F.length)drawAll()});themeObs.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(F.length)drawAll()});
const chartRO=new ResizeObserver(es=>{for(const e of es){if(e.target.data&&e.target.offsetParent)Plotly.Plots.resize(e.target)}});
document.querySelectorAll('.chart').forEach(c=>chartRO.observe(c));
let lastNarrow=narrow();addEventListener('resize',()=>{if(narrow()!==lastNarrow&&F.length){lastNarrow=narrow();drawAll()}});
}
