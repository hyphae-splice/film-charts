{
'use strict';
const ASOF='15 December 2026';
const STUDIO={"Disney":"#2f6fde","Warner Bros.":"#1f9d55","Universal":"#d6338a","20th Century":"#f07c1b","Sony":"#8b5cf6","Paramount":"#d4a900","Lionsgate":"#0fa3a3","DreamWorks":"#7fb800","Asian studios":"#e5383b","Other":"#8f8a8a"};
const DPAL=["#2f6fde","#e5383b","#1f9d55","#f07c1b","#8b5cf6","#d6338a","#0fa3a3","#d4a900","#7fb800","#5b4636"];
const CN={USA:"United States",CHN:"China",GBR:"United Kingdom",NZL:"New Zealand",JPN:"Japan",IND:"India",KOR:"South Korea",HKG:"Hong Kong",FRA:"France",ITA:"Italy",ESP:"Spain",AUS:"Australia",SWE:"Sweden",MEX:"Mexico",RUS:"Russia",BRA:"Brazil",IRN:"Iran",ARG:"Argentina",DEU:"Germany"};
const MLAB={nom:'Reported gross',cpiE:'2026 $, CPI by year earned',tix:'2026 $, ticket prices by year earned',loc:'2026 $, local terms',cpiR:'2026 $, CPI by release year',adm:'Tickets sold, US & Canada'};
const MSHORT={nom:'Reported',cpiE:'CPI (year earned)',tix:'Ticket prices',loc:'Local terms',cpiR:'CPI (release year)',adm:'Tickets sold'};
const IDX={nom:1,cpiE:2,tix:3,loc:4,adm:5};

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=(v,d=2)=>v==null?'–':v>=1e9?'$'+(v/1e9).toFixed(d)+'B':v>=1e6?'$'+(v/1e6).toFixed(v>=1e8?0:1)+'M':'$'+Math.round(v/1e3)+'K';
const tickets=v=>v>=1e6?(v/1e6).toFixed(v>=1e8?0:1)+'M tickets':Math.round(v/1e3)+'K tickets';
const slug=s=>s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');

let F=[],DIRS=[],dcol={};
const S={m:'nom',color:'studio',country:null,sel:null,cmp:[],year:2026,rview:'bars',topn:10,split:'total',bview:'flat',cam:'angle',z:'y',rmode:'gross',rx:'rt',fview:'fr',ptype:'st',pick:null,timer:null};
try{const m=localStorage.getItem('fc-measure');if(m&&IDX[m]||m==='cpiR')S.m=m}catch(e){}

// ---------- values
const nomAsOf=(f,Y)=>f.tr.reduce((s,t)=>t[0]<=Y?s+t[1]:s,0);
function val(f,m=S.m,Y=2026){
  if(m==='cpiR')return nomAsOf(f,Y)*f.cpiR/f.ww;
  const k=IDX[m];return f.tr.reduce((s,t)=>t[0]<=Y?s+t[k]:s,0);
}
const domPart=(f,v,m=S.m)=>m==='adm'?v:v*f.dom/f.ww;
const isMoney=()=>S.m!=='adm';
const fmtV=(v,m=S.m)=>m==='adm'?tickets(v):money(v);
const budg=f=>(S.m==='nom'||S.m==='adm')?f.b:f.b26;
const grossForRoi=f=>S.m==='adm'?f.ww:val(f);
const fmtT=v=>!isMoney()?(v>=1e6?(+(v/1e6).toFixed(1))+'M':(v/1e3)+'K'):v>=1e9?'$'+(+(v/1e9).toFixed(1))+'B':v>=1e6?'$'+(+(v/1e6).toFixed(0))+'M':v>=1e3?'$'+(v/1e3)+'K':'$'+v;
const fmtM=v=>v>=1e9?'$'+(+(v/1e9).toFixed(1))+'B':v>=1e6?'$'+(+(v/1e6).toFixed(0))+'M':v>=1e3?'$'+(v/1e3)+'K':'$'+v;
function linAx(max,fm=fmtT){const n=narrow()?3:6;const st=[1e6,2e6,5e6,1e7,2e7,5e7,1e8,2.5e8,5e8,1e9,2e9,5e9,1e10].find(x=>max/x<=n)||1e10;const v=[];for(let x=0;x<=max*1.04;x+=st)v.push(x);return{tickvals:v,ticktext:v.map(x=>x?fm(x):(fm===fmtT&&!isMoney()?'0':'$0'))}}
function logAx(lo,hi,dense,fm=fmtM){const v=[];for(let e=lo;e<=hi;e++)for(const m of dense?[1,2,5]:[1]){const x=m*10**e;if(x<=10**hi)v.push(x)}return{tickvals:v,ticktext:v.map(fm)}}

// ---------- theme + plotting
const dark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches};
const th=()=>({ink:dark()?'#f6eee6':'#1d0b0e',mute:dark()?'#c2aeb0':'#6b5458',grid:dark()?'#3a1419':'#e9dfd6',card:dark()?'#22090d':'#fffdf9',land:dark()?'#2c1014':'#ece3da',deep:dark()?'#ffcc4d':'#5c0f1b'});
const base=h=>{const t=th();return{height:h,paper_bgcolor:'rgba(0,0,0,0)',plot_bgcolor:'rgba(0,0,0,0)',font:{family:'Archivo, system-ui, sans-serif',color:t.ink,size:13},margin:{l:10,r:16,t:16,b:40},hoverlabel:{font:{family:'Archivo'}},showlegend:false}};
const cfg={responsive:true,displayModeBar:false,displaylogo:false,topojsonURL:'topo/'};
const narrow=()=>innerWidth<640;
function P(id,d,l,c=cfg){const el=$(id);el.style.height=l.height+'px';return Plotly.react(el,d,l,c)}
const colorOf=f=>S.color==='director'?(dcol[f.d]||'#b9aeae'):STUDIO[f.st];
const H=()=>new Set([S.sel,...S.cmp].filter(x=>x!=null));
const op=(f,hs,base=.9)=>hs.size?(hs.has(f.i)?1:.28):base;
const lw=(f,hs)=>hs.has(f.i)?3:1;
const lcol=(f,hs)=>hs.has(f.i)?'#ffcc4d':th().card;
const short=(s,n)=>s.length>n?s.slice(0,n-1)+'…':s;
const D=()=>S.country?F.filter(f=>f.cs.includes(S.country)):F;
const hov=f=>`<b>${esc(f.n)}</b><br>${esc(f.d)} · ${esc(f.st)}<br>${MSHORT[S.m]}: ${fmtV(val(f))}`;
function bind(id){const el=$(id);el.removeAllListeners?.('plotly_click');el.on('plotly_click',e=>{const p=e.points[0];if(!p)return;const i=p.customdata;if(typeof i==='number'&&F[i]){S.sel=i;openFilm(F[i]);drawLinked()}})}

function legend(el){
  const items=S.color==='director'?DIRS.map(d=>[d,dcol[d]]).concat([['Other directors','#b9aeae']]):Object.entries(STUDIO);
  $(el).innerHTML=items.map(([n,c])=>`<span><i style="background:${c}"></i>${esc(n)}</span>`).join('');
}

// ---------- hero (fixed)
function drawHero(){
  const top=[...F].sort((a,b)=>b.ww-a.ww).slice(0,8).reverse();
  const adj=top.map(f=>val(f,'cpiE'));
  P('heroChart',[
    {type:'bar',orientation:'h',y:top.map(f=>f.n),x:adj,marker:{color:'#ffcc4d55',line:{color:'#ffcc4d',width:1}},customdata:top.map(f=>f.i),hovertext:top.map((f,k)=>`${esc(f.n)}<br>2026 $ (year earned): ${money(adj[k])}`),hovertemplate:'%{hovertext}<extra></extra>'},
    {type:'bar',orientation:'h',y:top.map(f=>f.n),x:top.map(f=>f.ww),marker:{color:'#ff4d5e'},customdata:top.map(f=>f.i),hovertext:top.map(f=>`${esc(f.n)}<br>Reported: ${money(f.ww)}`),hovertemplate:'%{hovertext}<extra></extra>'}
  ],{...base(narrow()?380:430),barmode:'overlay',bargap:.28,font:{family:'Archivo',color:'#fbeee4',size:13},margin:{l:10,r:20,t:40,b:30},
    title:{text:'Today’s top 8: reported (red) and in 2026 dollars by year earned (gold)',font:{size:13,color:'#f3dcd6'},x:.02,y:.97},
    xaxis:{...linAx(Math.max(...adj),fmtM),gridcolor:'#ffffff22',color:'#f3dcd6'},yaxis:{automargin:true,color:'#fbeee4'}}).then(()=>bind('heroChart'));
}

// ---------- rankings
function drawRank(){
  const Y=S.year,hs=H(),t=th();
  $('barOpts').hidden=S.rview!=='bars';
  const pool=D().filter(f=>f.y<=Y).map(f=>({f,v:val(f,S.m,Y)})).filter(o=>o.v>0);
  if(S.rview==='bars'){
    const rows=pool.sort((a,b)=>b.v-a.v).slice(0,S.topn).reverse();
    const n=narrow();const names=rows.map(o=>n?short(o.f.n,24):o.f.n);
    const h=Math.max(300,rows.length*(n?26:24)+70);
    const maxV=Math.max(1,...rows.map(o=>o.v));
    let tr;
    if(S.split==='split'&&S.m!=='adm'){
      tr=[{type:'bar',orientation:'h',y:names,x:rows.map(o=>domPart(o.f,o.v)),marker:{color:rows.map(o=>colorOf(o.f)),opacity:rows.map(o=>op(o.f,hs,1)),line:{color:rows.map(o=>lcol(o.f,hs)),width:rows.map(o=>hs.has(o.f.i)?2:0)}},customdata:rows.map(o=>o.f.i),hovertext:rows.map(o=>`<b>${esc(o.f.n)}</b><br>Domestic: ${fmtV(domPart(o.f,o.v))}`),hovertemplate:'%{hovertext}<extra></extra>'},
          {type:'bar',orientation:'h',y:names,x:rows.map(o=>o.v-domPart(o.f,o.v)),marker:{color:rows.map(o=>colorOf(o.f)),opacity:rows.map(o=>op(o.f,hs,1)*.45)},customdata:rows.map(o=>o.f.i),hovertext:rows.map(o=>`<b>${esc(o.f.n)}</b><br>International: ${fmtV(o.v-domPart(o.f,o.v))}`),hovertemplate:'%{hovertext}<extra></extra>'}];
    }else{
      tr=[{type:'bar',orientation:'h',y:names,x:rows.map(o=>o.v),marker:{color:rows.map(o=>colorOf(o.f)),opacity:rows.map(o=>op(o.f,hs,1)),line:{color:rows.map(o=>lcol(o.f,hs)),width:rows.map(o=>hs.has(o.f.i)?3:0)}},customdata:rows.map(o=>o.f.i),
        text:rows.map(o=>fmtV(o.v).replace(' tickets','')),textposition:'outside',cliponaxis:false,hovertext:rows.map(o=>hov(o.f)+(Y<2026?`<br>Earned by ${Y}: ${fmtV(o.v)}`:'')),hovertemplate:'%{hovertext}<extra></extra>'}];
    }
    const emptyA=rows.length?[]:[{xref:'paper',yref:'paper',x:.5,y:.5,showarrow:false,text:'No films in this dataset were released by '+Y+(S.country?' in '+esc(CN[S.country]):''),font:{size:15,color:t.mute}}];
    P('rankChart',tr,{...base(h),annotations:emptyA,barmode:'stack',bargap:.22,margin:{l:10,r:64,t:10,b:40},xaxis:{...linAx(maxV),range:[0,maxV*1.14],gridcolor:t.grid,zeroline:false},yaxis:{automargin:true,type:'category',tickfont:{size:12}},transition:S.timer?{duration:0}:undefined}).then(()=>bind('rankChart'));
  }else{
    const rows=pool.filter(o=>o.f.src==='tn'||o.f.ww>1.5e8);
    const x=[],y=[];rows.forEach(o=>{x.push(o.f.y+.5,o.f.y+.5,null);y.push(0,o.v,null)});
    const top=[...rows].sort((a,b)=>b.v-a.v).slice(0,narrow()?3:8);
    const maxV=Math.max(1,...rows.map(o=>o.v));
    P('rankChart',[{type:'scatter',mode:'lines',x,y,line:{color:t.grid,width:2},hoverinfo:'skip'},
      {type:'scatter',mode:'markers',x:rows.map(o=>o.f.y+.5),y:rows.map(o=>o.v),customdata:rows.map(o=>o.f.i),
       marker:{size:rows.map(o=>Math.max(7,Math.sqrt(o.v/maxV)*30)),color:rows.map(o=>colorOf(o.f)),opacity:rows.map(o=>op(o.f,hs)),line:{color:rows.map(o=>lcol(o.f,hs)),width:rows.map(o=>lw(o.f,hs))}},
       hovertext:rows.map(o=>hov(o.f)),hovertemplate:'%{hovertext}<extra></extra>'}],
      {...base(narrow()?420:540),margin:{l:64,r:20,t:24,b:40},xaxis:{gridcolor:t.grid,range:[1935,2027.5],zeroline:false},yaxis:{...linAx(maxV),range:[0,maxV*1.12],gridcolor:t.grid},
       annotations:top.map(o=>({x:o.f.y+.5,y:o.v,text:esc(short(o.f.n,22)),showarrow:true,arrowhead:0,ax:0,ay:-20,font:{size:12,color:t.ink},bgcolor:t.card,borderpad:2}))}).then(()=>bind('rankChart'));
  }
  legend('rankLegend');
  const notes={nom:'Reported dollars, as earned.',cpiE:'Each year’s takings restated in 2026 dollars with US CPI for that year.',tix:'Each year’s takings scaled by how much US ticket prices have risen since.',loc:'Domestic takings use US CPI; overseas takings use local inflation and exchange rates.',cpiR:'All takings restated from the release year, which overstates heavily re-released classics.',adm:'Estimated US and Canada tickets: domestic takings divided by each year’s average ticket price. The domestic/international split does not apply.'};
  $('rankNote').textContent=(Y<2026?`As of the end of ${Y}, counting only films released by then and money earned by then. Only the ${F.length} films tracked here can appear, so early years show the classics in this dataset rather than every hit of the time. `:'')+notes[S.m]+(S.country?` Showing films from ${CN[S.country]}.`:'');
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
    colorscale:[[0,'#f6c9a8'],[.5,'#e5383b'],[1,'#4a0612']],zmin:7.3,zmax:9.7,marker:{line:{color:rows.map(f=>f.c===S.country?'#ffcc4d':t.card),width:rows.map(f=>f.c===S.country?3:.6)}},
    colorbar:{tickvals:[7.5,8,8.5,9,9.5],ticktext:['$30M','$100M','$300M','$1B','$3B'],thickness:10,len:.7,outlinewidth:0,tickfont:{color:t.ink}}}],
    {...base(narrow()?320:520),margin:{l:0,r:0,t:0,b:0},geo:{projection:{type:'natural earth'},showframe:false,showcoastlines:false,showcountries:true,countrycolor:t.grid,showland:true,landcolor:t.land,bgcolor:'rgba(0,0,0,0)',lataxis:{range:[-58,85]}}},{...cfg,scrollZoom:false})
  .then(()=>{const el=$('mapChart');el.removeAllListeners?.('plotly_click');el.on('plotly_click',e=>{const c=e.points[0]?.location;if(c)setCountry(S.country===c?null:c)})});
  $('champs').innerHTML=rows.map(f=>`<li><button data-c="${esc(f.c)}" aria-pressed="${f.c===S.country}"><b>${esc(f.c)}</b><span>${esc(f.n)} <small>${esc(CN[f.c]||f.c)} · ${cnt[f.c]} film${cnt[f.c]>1?'s':''} · ${esc(f.d)}</small></span><span class="big">${money(val(f,mm))}</span></button></li>`).join('');
}

// ---------- budget: ROI flat + 3D
function drawBudget(){
  const t=th(),hs=H();
  $('opts3d').hidden=S.bview!=='3d';
  const rows=D().filter(f=>f.b>0);
  const groups={};rows.forEach(f=>{const g=S.color==='director'?(dcol[f.d]?f.d:'Other directors'):f.st;(groups[g]=groups[g]||[]).push(f)});
  const gv=grossForRoi,bv=budg;
  const hovB=f=>`<b>${esc(f.n)}</b><br>Budget ${money(bv(f))} → ${money(gv(f))}<br>${(gv(f)/bv(f)).toFixed(gv(f)/bv(f)<10?1:0)}× budget · ${esc(f.st)}`;
  const lines=[[1,'1× (budget back)'],[2.5,'2.5× break-even'],[10,'10×'],[100,'100×'],[1000,'1,000×']];
  const adjNote=S.m==='nom'?'':S.m==='adm'?'Tickets sold has no budget equivalent, so this chart shows reported dollars. ':'Gross uses the chosen measure; budgets are restated with US CPI by release year. ';
  $('budgetNote').textContent=adjNote+(S.bview==='3d'?'The Top (ROI) camera looks straight down on budget and gross, which is the ROI matrix with the diagonals drawn on the floor.':'Labelled films mark the extremes: tiny horror budgets, and the costliest flops.');
  if(S.bview==='flat'){
    const lt=lines.map(([m])=>({type:'scatter',mode:'lines',x:[1e4,3e9],y:[1e4*m,3e9*m],line:{color:m===2.5?'#e5383b':t.mute,width:m===2.5?1.6:1,dash:m===2.5?'solid':'dot'},hoverinfo:'skip'}));
    const pts=Object.entries(groups).map(([g,fs])=>({type:'scatter',mode:'markers',name:g,x:fs.map(bv),y:fs.map(gv),customdata:fs.map(f=>f.i),
      marker:{size:fs.map(f=>hs.has(f.i)?16:11),color:fs.map(colorOf),opacity:fs.map(f=>op(f,hs,.88)),line:{color:fs.map(f=>lcol(f,hs)),width:fs.map(f=>lw(f,hs))}},hovertext:fs.map(hovB),hovertemplate:'%{hovertext}<extra></extra>'}));
    const ann=lines.map(([m,n])=>{const x0=Math.min(2.4e9,1.5e10/m);return{x:Math.log10(x0),y:Math.log10(x0*m),text:n,showarrow:false,font:{size:11,color:m===2.5?'#e5383b':t.mute},xanchor:'right',yanchor:'bottom'}});
    const flag={'Paranormal Activity':[-10,-24],'The Blair Witch Project':[-10,-24],'The Marvels':[44,28],'John Carter':[-56,34],'Snow White and the Seven Dwarfs':[-10,-24],'Ne Zha 2':[-10,-24],'Hi, Mom':[-30,-26]};
    const fa=rows.filter(f=>flag[f.t]&&!(f.t==='Snow White and the Seven Dwarfs'&&f.y!==1937)).map(f=>({x:Math.log10(bv(f)),y:Math.log10(gv(f)),text:esc(f.t),showarrow:true,arrowhead:0,ax:flag[f.t][0],ay:flag[f.t][1],font:{size:12,color:t.ink},bgcolor:t.card}));
    P('budgetChart',[...lt,...pts],{...base(narrow()?460:620),margin:{l:64,r:20,t:16,b:56},
      xaxis:{type:'log',title:{text:'Production budget'+(S.m!=='nom'&&S.m!=='adm'?' (2026 $)':'')},range:[4,9.5],...logAx(4,9,!narrow()),gridcolor:t.grid},
      yaxis:{type:'log',title:{text:'Worldwide gross'+(S.m!=='nom'&&S.m!=='adm'?' ('+MSHORT[S.m]+')':'')},range:[7,10.2],...logAx(7,10,!narrow()),gridcolor:t.grid},
      annotations:[...ann,...(narrow()?[]:fa)]}).then(()=>bind('budgetChart'));
  }else{
    const zv=f=>S.z==='intl'?(f.ww-f.dom)/f.ww*100:f[S.z];
    const r3=rows.filter(f=>zv(f)!=null);
    const zs=r3.map(zv),zmin=Math.min(...zs);
    const ztitle={y:'Release year',rt:'Rotten Tomatoes %',ir:'IMDb user rating',intl:'International share %'}[S.z];
    const ax=(title,log,lo,hi)=>({title:{text:title},type:log?'log':'linear',...(log?logAx(lo,hi,false):{}),gridcolor:t.grid,zerolinecolor:t.grid,backgroundcolor:'rgba(0,0,0,0)',showbackground:false,color:t.ink});
    const floor=lines.map(([m])=>{const x0=Math.max(1e4,1e7/m),x1=Math.min(3e9,1.6e10/m);return{type:'scatter3d',mode:'lines',x:[x0,x1],y:[x0*m,x1*m],z:[zmin,zmin],line:{color:m===2.5?'#e5383b':t.mute,width:m===2.5?4:2,dash:m===2.5?'solid':'dot'},hoverinfo:'skip',showlegend:false}});
    const cams={angle:{eye:{x:1.6,y:-1.6,z:.8},up:{x:0,y:0,z:1}},top:{eye:{x:0,y:0,z:1.6},up:{x:0,y:1,z:0}},side:{eye:{x:1.6,y:0,z:0},up:{x:0,y:0,z:1}},front:{eye:{x:0,y:-1.6,z:0},up:{x:0,y:0,z:1}}};
    const cam={...cams[S.cam],projection:{type:S.cam==='angle'?'perspective':'orthographic'}};
    const pts=Object.entries(groups).map(([g,fs])=>{fs=fs.filter(f=>zv(f)!=null);return{type:'scatter3d',mode:'markers',name:g,x:fs.map(bv),y:fs.map(gv),z:fs.map(zv),customdata:fs.map(f=>f.i),
      marker:{size:fs.map(f=>(hs.has(f.i)?6:3)+((f.rt??50)/100)**2*9),color:fs.map(colorOf),opacity:hs.size?.55:.9,line:{width:0}},hovertext:fs.map(f=>hovB(f)+`<br>${esc(ztitle)}: ${S.z==='intl'?zv(f).toFixed(0)+'%':zv(f)}`),hovertemplate:'%{hovertext}<extra></extra>'}});
    const hl=r3.filter(f=>hs.has(f.i));
    if(hl.length)pts.push({type:'scatter3d',mode:'markers+text',name:'Highlighted',x:hl.map(bv),y:hl.map(gv),z:hl.map(zv),text:hl.map(f=>esc(f.n)),textposition:'top center',textfont:{color:t.ink,size:12},customdata:hl.map(f=>f.i),marker:{size:12,color:'#ffcc4d',line:{color:t.ink,width:1}},hovertext:hl.map(hovB),hovertemplate:'%{hovertext}<extra></extra>',showlegend:false});
    P('budgetChart',[...floor,...pts],{...base(narrow()?480:640),showlegend:!narrow(),legend:{font:{size:12},bgcolor:'rgba(0,0,0,0)',x:0,y:1,xanchor:'left'},margin:{l:0,r:0,t:0,b:0},
      scene:{xaxis:{...ax('Budget',true,4,9),range:[4,9.5],visible:S.cam!=='side'},yaxis:{...ax('Worldwide gross',true,7,10),range:[7,10.2],visible:S.cam!=='front'},zaxis:{...ax(ztitle,false),visible:S.cam!=='top'},camera:cam,aspectmode:'manual',aspectratio:S.cam==='angle'?{x:1,y:1,z:1}:{x:1.7,y:1.7,z:1.7}}},{...cfg,displayModeBar:true,modeBarButtonsToRemove:['toImage','resetCameraLastSave3d']}).then(()=>bind('budgetChart'));
  }
  legend('budgetLegend');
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
    marker:{size:rows.map(f=>6+Math.sqrt((f.iv||1)/maxV)*26),color:rows.map(colorOf),opacity:rows.map(f=>op(f,hs,.78)),line:{color:rows.map(f=>lcol(f,hs)),width:rows.map(f=>lw(f,hs))}},
    hovertext:rows.map(f=>`<b>${esc(f.n)}</b><br>RT ${f.rt??'–'}% · Metacritic ${f.mc??'–'} · IMDb ${f.ir??'–'} (${f.iv?(f.iv/1e3).toFixed(0)+'K votes':'–'})<br>${MSHORT[S.m]}: ${fmtV(val(f))}`),hovertemplate:'%{hovertext}<extra></extra>'}];
  const ann=[];
  if(S.rmode==='gap'&&!narrow()){
    const gap=rows.map(f=>({f,g:f.ir*10-f.rt})).sort((a,b)=>b.g-a.g);
    [...gap.slice(0,3),...gap.slice(-2)].forEach(o=>ann.push({x:o.f.rt,y:o.f.ir,text:esc(short(o.f.n,26)),showarrow:true,arrowhead:0,ax:o.g>0?30:-30,ay:o.g>0?-18:18,font:{size:11,color:t.ink},bgcolor:t.card}));
    ann.push({x:20,y:9.2,text:'Audiences liked it more than critics',showarrow:false,font:{size:12,color:t.mute},xanchor:'left'},{x:99,y:5.1,text:'Critics liked it more',showarrow:false,font:{size:12,color:t.mute},xanchor:'right'});
  }
  P('ratingChart',tr,{...base(narrow()?440:560),margin:{l:70,r:20,t:16,b:56},xaxis:{title:{text:xt},gridcolor:t.grid,zeroline:false},
    yaxis:ylog?{type:'log',title:{text:yt},...logAx(isMoney()?7:5,isMoney()?10:9,true,fmtT),gridcolor:t.grid}:{title:{text:yt},gridcolor:t.grid,zeroline:false},annotations:ann}).then(()=>bind('ratingChart'));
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
    {...base(narrow()?440:560),margin:{l:4,r:4,t:30,b:4}}).then(()=>{const el=$('frChart');el.removeAllListeners?.('plotly_treemapclick');el.on('plotly_treemapclick',e=>{const p=e.points[0];if(p&&p.customdata>=0){S.sel=p.customdata;openFilm(F[p.customdata]);drawLinked();return false}})});
  $('frList').innerHTML=ent.map((e,k)=>`<li><button data-fr="${esc(e.n)}"><b>${k+1}</b><span>${esc(e.n)}<small>${e.fs.length} film${e.fs.length>1?'s':''} · best: ${esc(short([...e.fs].sort((a,b)=>val(b)-val(a))[0].n,30))}</small></span><span class="big">${fmtV(e.tot).replace(' tickets','')}</span></button></li>`).join('');
}

// ---------- profiles
function groupStats(rows,key){
  const g={};rows.forEach(f=>{(g[f[key]]=g[f[key]]||[]).push(f)});
  return Object.entries(g).map(([n,fs])=>{
    const mult=fs.map(f=>grossForRoi(f)/budg(f)).sort((a,b)=>a-b);
    const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
    return{n,fs,tot:fs.reduce((s,f)=>s+val(f),0),cnt:fs.length,med:mult[Math.floor(mult.length/2)],hit:fs.filter(f=>f.ww/f.b>=2.5).length/fs.length,rt:avg(fs.filter(f=>f.rt!=null).map(f=>f.rt)),ir:avg(fs.filter(f=>f.ir!=null).map(f=>f.ir))};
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
    marker:{color:r.map(g=>S.ptype==='st'?STUDIO[g.n]:(dcol[g.n]||'#b9aeae')),opacity:r.map(g=>g.n===S.pick?1:.55),line:{color:r.map(g=>g.n===S.pick?t.ink:'rgba(0,0,0,0)'),width:2}},
    text:r.map(g=>`${g.cnt} · ${Math.round(g.hit*100)}% hits`),textposition:'inside',insidetextanchor:'end',textfont:{color:'#fff',size:11},
    hovertext:r.map(g=>`<b>${esc(g.n)}</b><br>${g.cnt} films · ${fmtV(g.tot)}<br>Median multiple ${g.med.toFixed(1)}× · hit rate ${Math.round(g.hit*100)}%`),hovertemplate:'%{hovertext}<extra></extra>'}],
    {...base(Math.max(320,r.length*30+70)),margin:{l:10,r:16,t:30,b:40},title:{text:(S.ptype==='st'?'Studios':'Directors with 2+ films')+', by total',font:{size:13},x:.02},
     xaxis:{...linAx(Math.max(1,...r.map(g=>g.tot))),gridcolor:t.grid},yaxis:{automargin:true,type:'category'}})
  .then(()=>{const el=$('profRank');el.removeAllListeners?.('plotly_click');el.on('plotly_click',e=>{const n=e.points[0]?.customdata;if(n){S.pick=n;drawProfiles();setHash((S.ptype==='st'?'studio-':'director-')+slug(n))}})});
  const g=gs.find(x=>x.n===S.pick);
  $('profName').textContent=g?g.n:'No films for this filter';
  if(!g){$('profStats').innerHTML='';Plotly.purge('profChart');return}
  const best=[...g.fs].sort((a,b)=>val(b)-val(a))[0];
  $('profStats').innerHTML=[[g.cnt,'films in this dataset'],[fmtV(g.tot).replace(' tickets',''),'total, '+MSHORT[S.m].toLowerCase()],[g.med.toFixed(1)+'×','median multiple of budget'],[Math.round(g.hit*100)+'%','hit rate (2.5× budget)'],[g.rt!=null?Math.round(g.rt)+'%':'–','average Rotten Tomatoes'],[g.ir!=null?g.ir.toFixed(1):'–','average IMDb rating']].map(([a,b])=>`<div class="stat"><b>${a}</b><span>${b}</span></div>`).join('')+`<p class="note" style="grid-column:1/-1;margin:0">Biggest: ${esc(best.n)}, ${fmtV(val(best))}.</p>`;
  const fs=[...g.fs].sort((a,b)=>val(a)-val(b)).slice(-15);const hs=H();
  P('profChart',[{type:'bar',orientation:'h',y:fs.map(f=>narrow()?short(f.n,22):f.n),x:fs.map(f=>val(f)),customdata:fs.map(f=>f.i),marker:{color:fs.map(colorOf),opacity:fs.map(f=>op(f,hs,1))},hovertext:fs.map(hov),hovertemplate:'%{hovertext}<extra></extra>'}],
    {...base(Math.max(220,fs.length*26+60)),margin:{l:10,r:16,t:10,b:40},xaxis:{...linAx(Math.max(1,...fs.map(f=>val(f)))),gridcolor:t.grid},yaxis:{automargin:true,type:'category',tickfont:{size:12}}}).then(()=>bind('profChart'));
}

// ---------- video dumbbell
function drawVideo(){
  const t=th(),hs=H();
  const rows=D().filter(f=>f.hv).sort((a,b)=>a.hv/a.dom-b.hv/b.dom);
  if(!rows.length){Plotly.purge('videoChart');$('videoChart').style.height='auto';$('videoChart').innerHTML='<p class="empty" style="margin:16px">No films from this country are on the home video list.</p>';return}
  if(!$('videoChart').data)$('videoChart').innerHTML='';
  const names=rows.map(f=>narrow()?short(f.n,22):f.n);
  const lx=[],ly=[];rows.forEach((f,k)=>{lx.push(f.dom,f.hv,null);ly.push(names[k],names[k],null)});
  P('videoChart',[
    {type:'scatter',mode:'lines',x:lx,y:ly,line:{color:t.grid,width:6},hoverinfo:'skip',showlegend:false},
    {type:'scatter',mode:'markers',name:'Domestic box office',x:rows.map(f=>f.dom),y:names,customdata:rows.map(f=>f.i),marker:{size:13,color:t.deep,opacity:rows.map(f=>op(f,hs,1)),line:{color:rows.map(f=>lcol(f,hs)),width:rows.map(f=>lw(f,hs))}},hovertext:rows.map(f=>`<b>${esc(f.n)}</b><br>Domestic box office: ${money(f.dom)}`),hovertemplate:'%{hovertext}<extra></extra>'},
    {type:'scatter',mode:'markers+text',name:'US home video sales',x:rows.map(f=>f.hv),y:names,customdata:rows.map(f=>f.i),text:rows.map(f=>(f.hv/f.dom).toFixed(1)+'×'),textposition:rows.map(f=>f.hv>f.dom?'middle right':'middle left'),textfont:{size:11,color:t.mute},
     marker:{size:13,color:'#e5383b',opacity:rows.map(f=>op(f,hs,1)),line:{color:rows.map(f=>lcol(f,hs)),width:rows.map(f=>lw(f,hs))}},hovertext:rows.map(f=>`<b>${esc(f.n)}</b><br>Home video: ${money(f.hv)} (${f.hvu}M units)<br>Video ÷ box office: ${(f.hv/f.dom).toFixed(1)}×`),hovertemplate:'%{hovertext}<extra></extra>'}
  ],{...base(rows.length*34+100),showlegend:true,legend:{orientation:'h',y:1.02,yanchor:'bottom',x:0},margin:{l:10,r:30,t:40,b:40},
    xaxis:{...linAx(9.2e8,fmtM),range:[0,9.6e8],gridcolor:t.grid,zeroline:false},yaxis:{automargin:true,type:'category',tickfont:{size:12}}}).then(()=>bind('videoChart'));
}

// ---------- compare
function drawCompare(){
  const fs=S.cmp.map(i=>F[i]);const t=th();
  const rowsDef=[['Year',f=>f.y,String,null],['Reported gross',f=>f.ww,money,'max'],...(S.m==='nom'?[]:[[MSHORT[S.m],f=>val(f),v=>fmtV(v),'max']]),['Budget',f=>f.b,money,null],['Multiple of budget',f=>f.ww/f.b,v=>v.toFixed(v<10?1:0)+'×','max'],['Domestic share',f=>f.dom/f.ww*100,v=>v.toFixed(0)+'%',null],['Rotten Tomatoes',f=>f.rt,v=>v+'%','max'],['Metacritic',f=>f.mc,String,'max'],['IMDb rating',f=>f.ir,v=>v.toFixed(1),'max'],['IMDb votes',f=>f.iv,v=>(v/1e3).toFixed(0)+'K','max']];
  const best=rowsDef.map(([,g,,m])=>m&&fs.length>1?Math.max(...fs.map(f=>g(f)??-1)):null);
  $('cmpCards').innerHTML=fs.length?fs.map(f=>`<div class="cmpcard"><h3 data-i="${f.i}" tabindex="0">${esc(f.n)}</h3><div class="note" style="margin:2px 0 0">${esc(f.d)} · ${esc(f.st)}</div><button class="x2" data-rm="${f.i}" aria-label="Remove ${esc(f.t)}">×</button><dl>${rowsDef.map(([n,g,fm],k)=>{const v=g(f);return`<dt>${esc(n)}</dt><dd class="${best[k]!=null&&v!=null&&v===best[k]?'win':''}">${v==null?'–':esc(fm(v))}</dd>`}).join('')}</dl></div>`).join('')+(fs.length<4?`<div class="empty">Room for ${4-fs.length} more</div>`:''):'<div class="empty full">No films yet. Try Avatar, Titanic and Gone with the Wind.</div>';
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
  const rows=D().filter(f=>!q||(f.t+' '+f.d+' '+f.st+' '+f.fr+' '+f.cs.map(c=>CN[c]||c).join(' ')).toLowerCase().includes(q)).map(f=>({f,val:val(f)}))
    .sort((a,b)=>{const x=sortK==='val'?a.val:a.f[sortK]??-1,y=sortK==='val'?b.val:b.f[sortK]??-1;return(x>y?1:x<y?-1:0)*sortDir});
  $('filmsH').textContent=(S.country?`${CN[S.country]}: `:'All ')+rows.length+' films';
  document.querySelector('#tbl tbody').innerHTML=rows.map(({f,val})=>`<tr data-i="${f.i}" tabindex="0" class="${hs.has(f.i)?'on':''}"><td><span class="dot" style="background:${STUDIO[f.st]}"></span>${esc(f.n)}</td><td class="n">${f.y}</td><td>${esc(f.d)}</td><td>${esc(f.st)}</td><td class="n">${money(f.ww)}</td><td class="n vc">${fmtV(val).replace(' tickets','')}</td><td class="n">${money(f.b)}</td><td class="n">${f.roi.toFixed(f.roi<10?1:0)}×</td><td class="n">${f.rt!=null?f.rt+'%':'–'}</td><td class="n">${f.ir!=null?f.ir.toFixed(1):'–'}</td></tr>`).join('');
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
  $('dlgBody').innerHTML=`
  <dl class="facts">
   <div><dt>Reported worldwide</dt><dd>${money(f.ww)}</dd></div>
   <div><dt>2026 $, CPI by year earned</dt><dd>${money(val(f,'cpiE'))}</dd></div>
   <div><dt>2026 $, ticket prices</dt><dd>${money(val(f,'tix'))}</dd></div>
   <div><dt>2026 $, local terms</dt><dd>${money(val(f,'loc'))}</dd></div>
   <div><dt>Tickets sold, US &amp; Canada</dt><dd>${tickets(val(f,'adm'))}</dd></div>
   <div><dt>Domestic · international</dt><dd>${money(f.dom)} · ${money(f.ww-f.dom)}</dd></div>
   <div><dt>Budget · multiple</dt><dd>${money(f.b)} · ${f.roi.toFixed(f.roi<10?1:0)}×</dd></div>
   <div><dt>Rank by reported gross</dt><dd>#${rank} of ${F.length}</dd></div>
   ${f.hv?`<div><dt>US home video</dt><dd>${money(f.hv)} (${f.hvu}M units)</dd></div>`:''}
   <div><dt>Figures</dt><dd>${f.src==='tn'?'The Numbers, Dec 2026':'Approximate'}</dd></div>
  </dl>
  ${f.trk?`<p class="note">Earned by year (estimated): ${f.tr.map(t=>t[0]+' '+money(t[1])).join(' · ')}</p>`:''}
  <div class="scores">${sc(f.rt,'Rotten Tomatoes critics',true)}${sc(f.mc,'Metacritic',false)}${sc(f.ir!=null?f.ir.toFixed(1):null,'IMDb users'+(f.iv?', '+(f.iv/1e3).toFixed(0)+'K votes':''),false,10)}</div>
  <div class="links">${L.map((l,i)=>`<a ${i>1?'class="alt"':''} href="${esc(l[1])}" target="_blank" rel="noopener">${esc(l[0])}</a>`).join('')}</div>
  <div class="acts"><button class="btn ${inC?'':'pri'}" data-act="cmp">${inC?'Remove from comparison':'Add to comparison'}</button><button class="btn" data-act="hl">${S.sel===f.i?'Stop highlighting':'Highlight on every chart'}</button>${f.cs.map(c=>`<button class="btn" data-act="country" data-c="${c}">${S.country===c?'Show all countries':'Only films from '+esc(CN[c]||c)}</button>`).join('')}</div>`;
  $('dlgBody').dataset.i=f.i;
  if(!dlg.open)dlg.showModal();
  if(f.imdb)setHash('film-'+f.imdb);
}
$('dlgBody').addEventListener('click',e=>{const b=e.target.closest('button[data-act]');if(!b)return;const f=F[+$('dlgBody').dataset.i];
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
  if(S.country)c.push(`<button class="chip" data-chip="country">Country: <b>${esc(CN[S.country])}</b><span aria-hidden="true">×</span><span class="sr" hidden>Clear</span></button>`);
  if(S.sel!=null)c.push(`<button class="chip" data-chip="sel">Highlighting: <b>${esc(short(F[S.sel].n,28))}</b><span aria-hidden="true">×</span></button>`);
  if(S.cmp.length)c.push(`<button class="chip" data-chip="cmp">Comparing <b>${S.cmp.length}</b> →</button>`);
  $('chips').innerHTML=c.join('');
}
$('chips').addEventListener('click',e=>{const b=e.target.closest('[data-chip]');if(!b)return;const k=b.dataset.chip;
  if(k==='country')setCountry(null);if(k==='sel'){S.sel=null;drawLinked();chips()}if(k==='cmp')$('compare').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})});
function setHash(n){try{history.replaceState(null,'',n?'#'+n:location.pathname+location.search)}catch(e){}}
let tt;function toast(m){const el=$('toast');el.textContent=m;el.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('on'),2600)}
document.querySelectorAll('[data-share]').forEach(b=>b.onclick=()=>{
  let n=b.dataset.share;
  if(n==='compare'&&S.cmp.length)n='compare-'+S.cmp.map(i=>F[i].imdb).join('-');
  if(n==='world'&&S.country)n='country-'+S.country.toLowerCase();
  if(n==='profiles'&&S.pick)n=(S.ptype==='st'?'studio-':'director-')+slug(S.pick);
  setHash(n);toast('This view now has its own link (#'+n+'). Copy it from the address bar or Share.');
});
function applyHash(){
  const h=decodeURIComponent(location.hash.slice(1));if(!h)return;
  let m;
  if(m=h.match(/^film-(tt\d+)$/)){const f=F.find(x=>x.imdb===m[1]);if(f){S.sel=f.i;drawLinked();chips();openFilm(f)}}
  else if(m=h.match(/^compare-((?:tt\d+-?){1,4})$/)){S.cmp=m[1].split('-').filter(Boolean).map(id=>F.find(x=>x.imdb===id)).filter(Boolean).map(f=>f.i).slice(0,4);drawCompare();drawLinked();chips();$('compare').scrollIntoView()}
  else if(m=h.match(/^country-([a-z]{3})$/)){const c=m[1].toUpperCase();if(CN[c]){setCountry(c,true);$('world').scrollIntoView()}}
  else if(m=h.match(/^(studio|director)-(.+)$/)){S.ptype=m[1]==='studio'?'st':'d';pressSeg('ptype',S.ptype);const all=[...new Set(F.map(f=>f[S.ptype]))];S.pick=all.find(n=>slug(n)===m[2])||null;drawProfiles();$('profiles').scrollIntoView()}
}
addEventListener('hashchange',applyHash);

// ---------- global
function setCountry(c,quiet){S.country=c;drawAllButHero();chips();if(!quiet)setHash(c?'country-'+c.toLowerCase():'');if(c&&!quiet)toast(`Showing films from ${CN[c]} on every chart`)}
function drawLinked(){drawRank();drawBudget();drawRatings();drawFr();drawProfiles();drawVideo();drawTable()}
function drawAllButHero(){drawRank();drawMap();drawBudget();drawRatings();drawFr();drawProfiles();drawVideo();drawCompare();drawTable()}
function drawAll(){drawHero();drawAllButHero()}
function pressSeg(k,v){const s=document.querySelector(`.seg[data-ctl="${k}"]`);if(s)s.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===String(v)))}

fetch('data.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(d=>{
  F=d.map((f,i)=>({...f,i,roi:f.ww/f.b}));
  const cnt={};F.forEach(f=>cnt[f.t]=(cnt[f.t]||0)+1);F.forEach(f=>f.n=cnt[f.t]>1?f.t+' ('+f.y+')':f.t);
  const byD={};F.forEach(f=>byD[f.d]=(byD[f.d]||0)+f.ww);
  DIRS=Object.entries(byD).sort((a,b)=>b[1]-a[1]).slice(0,10).map(x=>x[0]);DIRS.forEach((n,i)=>dcol[n]=DPAL[i]);
  $('titles').innerHTML=[...F].sort((a,b)=>a.n.localeCompare(b.n)).map(f=>`<option value="${esc(f.n)}">`).join('');
  $('measure').value=S.m;
  const top=[...F].sort((a,b)=>b.ww-a.ww),topE=[...F].sort((a,b)=>val(b,'cpiE')-val(a,'cpiE')),topA=[...F].sort((a,b)=>val(b,'adm')-val(a,'adm'));
  $('kpis').innerHTML=[[money(top[0].ww),esc(top[0].t)+', the highest reported gross'],[money(val(topE[0],'cpiE')),esc(topE[0].t)+' in 2026 dollars, by year earned'],[tickets(val(topA[0],'adm')).replace(' tickets',''),'estimated US tickets for '+esc(topA[0].t)+', the most here'],[F.filter(f=>f.ww>=1e9).length,'films past $1 billion worldwide']].map(([a,b])=>`<div class="kpi"><strong>${a}</strong><span>${b}</span></div>`).join('');
  $('asof').textContent=`Box office figures read ${ASOF}. ${F.length} films: the all-time worldwide top 100, plus classics, low-budget hits and the biggest films from 19 countries.`;
  $('loading').remove();
  drawAll();chips();applyHash();
}).catch(e=>{const l=$('loading');if(l)l.textContent='The chart data could not load. Reload the page to try again.';console.error(e)});

// ---------- controls
document.querySelectorAll('.seg').forEach(s=>s.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  const k=s.dataset.ctl;pressSeg(k,b.dataset.v);
  const v=k==='topn'?+b.dataset.v:b.dataset.v;
  ({color:()=>{S.color=v;drawAllButHero()},rview:()=>{S.rview=v;drawRank()},topn:()=>{S.topn=v;drawRank()},split:()=>{S.split=v;drawRank()},
    bview:()=>{S.bview=v;drawBudget()},cam:()=>{S.cam=v;drawBudget()},rmode:()=>{S.rmode=v;drawRatings()},fview:()=>{S.fview=v;drawFr()},
    ptype:()=>{S.ptype=v;S.pick=null;drawProfiles()}})[k]();
}));
$('measure').onchange=e=>{S.m=e.target.value;try{localStorage.setItem('fc-measure',S.m)}catch(x){}drawAllButHero()};
$('year').oninput=e=>{if(S.timer)togglePlay();setYear(+e.target.value)};
$('play').onclick=togglePlay;
$('zAxis').onchange=e=>{S.z=e.target.value;drawBudget()};
$('rx').onchange=e=>{S.rx=e.target.value;drawRatings()};
$('pick').onchange=e=>{S.pick=e.target.value;drawProfiles();setHash((S.ptype==='st'?'studio-':'director-')+slug(S.pick))};
$('q').oninput=drawTable;
document.querySelectorAll('#tbl th').forEach(h=>h.onclick=()=>{const k=h.dataset.k;if(sortK===k)sortDir*=-1;else{sortK=k;sortDir=(k==='t'||k==='d'||k==='st')?1:-1}drawTable()});
const tb=document.querySelector('#tbl tbody');
const rowOpen=r=>{const f=F[+r.dataset.i];S.sel=f.i;openFilm(f);drawLinked();chips()};
tb.addEventListener('click',e=>{const r=e.target.closest('tr');if(r)rowOpen(r)});
tb.addEventListener('keydown',e=>{if(e.key==='Enter'){const r=e.target.closest('tr');if(r)rowOpen(r)}});
$('champs').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setCountry(S.country===b.dataset.c?null:b.dataset.c)});
$('frList').addEventListener('click',e=>{const b=e.target.closest('button');if(b){drawFr(b.dataset.fr);$('frChart').scrollIntoView({block:'nearest'})}});
const findTitle=s=>{s=s.trim().toLowerCase();return F.find(f=>f.n.toLowerCase()===s)||F.find(f=>f.n.toLowerCase().startsWith(s))||F.find(f=>f.n.toLowerCase().includes(s))};
$('cmpAdd').onclick=()=>{const f=findTitle($('cmpIn').value);if(!f||!$('cmpIn').value.trim()){toast('No film matches that title');return}addCmp(f.i);$('cmpIn').value=''};
$('cmpIn').addEventListener('keydown',e=>{if(e.key==='Enter')$('cmpAdd').click()});
$('cmpClear').onclick=()=>{S.cmp=[];drawCompare();drawLinked();chips()};
$('cmpCards').addEventListener('click',e=>{const r=e.target.closest('[data-rm]');if(r){rmCmp(+r.dataset.rm);return}const h=e.target.closest('h3[data-i]');if(h)openFilm(F[+h.dataset.i])});
$('cmpCards').addEventListener('keydown',e=>{const h=e.target.closest('h3[data-i]');if(h&&e.key==='Enter')openFilm(F[+h.dataset.i])});

const themeObs=new MutationObserver(()=>{if(F.length)drawAll()});themeObs.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(F.length)drawAll()});
const chartRO=new ResizeObserver(es=>{for(const e of es){if(e.target.data&&e.target.offsetParent)Plotly.Plots.resize(e.target)}});
document.querySelectorAll('.chart,#heroChart').forEach(c=>chartRO.observe(c));
let lastNarrow=narrow();addEventListener('resize',()=>{if(narrow()!==lastNarrow&&F.length){lastNarrow=narrow();drawAll()}});
}
