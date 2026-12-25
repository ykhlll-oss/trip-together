'use strict';
/* 行程頁：時間軸、一站的詳情、改時間、排順路、自動排一天、住宿。
   共用的函式（esc、ic、T、items…）在 app.js，這裡都是呼叫時才用到。 */
const WIDE=matchMedia('(min-width:900px)');
let pv='list',flash=null;                       // 手機上看清單或地圖；剛加進去、要捲到的那一站

/* ── 時間 ── 結束比開始早，就是過了午夜 */
const endOf=x=>{const a=mins(x.t1),b=mins(x.t2||x.t1);return b<a?b+1440:b};
const lenOf=x=>endOf(x)-mins(x.t1);
/* 半夜的行程可以算到隔天，其他的多半是填錯 */
const badEnd=(a,b,k)=>b<a&&k!=='t'&&!(a>=1020&&b<=600);
const till=x=>x.t2&&x.t2!==x.t1?` – ${esc(x.t2)}${endOf(x)>1440?'（隔天）':''}`:'';
const up5=m=>Math.ceil(m/5)*5;
/* 兩站之間：用直線距離粗估。1.3 公里內算走路；開車越遠平均越快；超過 150 公里多半搭高鐵或飛機，不猜時間 */
function hop(a,b){if(a?.lat==null||b?.lat==null)return null;const d=dist(a.lat,a.lon,b.lat,b.lon);if(d>150)return{d,far:1,m:0};
  return{d,walk:d<1.3,m:d<=.15?0:d<1.3?Math.ceil(d*1.3/4.5*60):Math.ceil(d*1.35/Math.min(70,22+d*.9)*60+6)}}
/* 太趕的站：late＝和上一站重疊，tight＝中間的交通時間不夠 */
function clashes(L){const K=new Map();let end=0;L.forEach((x,i)=>{const s=mins(x.t1),p=L[i-1];
  if(p&&s<end)K.set(x.id,'late');else if(p){const h=hop(p,x);if(h&&h.m>s-end)K.set(x.id,'tight')}end=Math.max(end,endOf(x))});return K}
/* 建議停留多久 */
const LONG={amusement_park:300,water_park:240,island:240,zoo:180,national_park:180,aquarium:150,museum:120,art_museum:120,history_museum:120,science_museum:120,mountain:120,hiking_trail:120,beach:90,hot_springs:90,shopping_mall:90,department_store:90,night_market:90,observatory:60,lighthouse:45,sculpture_statue:30};
const isNight=p=>p.t==='night_market'||/夜市|夜景/.test(p.n);
const stayMin=p=>isNight(p)?90:LONG[p.t]||(p.k==='f'?70:p.k==='c'?50:75);

/* ── 住宿 ── 沒寫住幾晚的就算一晚；退房、寄行李不算 */
const nightsOf=x=>x.k!=='h'||/退房|行李/.test(x.n)?0:x.nights||1;
const staysOn=(t,d)=>live(t.items).filter(x=>nightsOf(x)&&x.day<=d&&d<x.day+nightsOf(x)).sort((a,b)=>b.day-a.day||mins(b.t1)-mins(a.t1));
const stayOn=(t,d)=>staysOn(t,d)[0]||null;
const stayFrom=(t,d)=>d>0?stayOn(t,d-1):null;

/* ── 一次改好幾站，可以復原 ── */
function putAll(A){const t=T(),u=Date.now();for(const o of A){o.u=u;const i=t.items.findIndex(x=>x.id===o.id);i<0?t.items.push(o):t.items[i]=o}save()}
function change(A,msg){const t=T(),old=A.map(o=>({...(t.items.find(x=>x.id===o.id)||{id:o.id,del:1})}));putAll(A);render();undo(msg,()=>{putAll(old.map(o=>({...o})));render()})}
const at=(x,s,len=lenOf(x))=>({...x,t1:hm(s),t2:hm(s+len)});

/* ── 畫面 ── */
const segBtn=(v,k)=>`<span class="seg vw" role="group" aria-label="顯示方式">${[['list','list','清單'],['map','map','地圖']].map(([m,i,n])=>`<button data-${k}="${m}" aria-pressed="${v===m}">${ic(i)}${n}</button>`).join('')}</span>`;
function plan(){
  const t=T(),L=visits(t,day),c=cityOf(t,day),z=zone(tzOf(c)),D=ds(dayDate(t,day)),now=z.d===D?mins(z.t):-1;
  const P=L.filter(x=>x.lat!=null),h0=stayFrom(t,day),h1=stayOn(t,day),way=[h0,...P,h1].filter(x=>x?.lat!=null);
  const pins=[...(h0?.lat!=null?[{...h0,lab:'住',w:'出發'}]:[]),...P.map((x,i)=>({...x,lab:i+1,w:x.t1})),...(h1?.lat!=null&&h1.id!==h0?.id?[{...h1,lab:'住',w:'今晚'}]:[])];
  const mapOnly=pv==='map'&&!WIDE.matches&&L.length,G=gapsOf(L,c,now);
  $('#view').innerHTML=`<div class="top pad"><div class="row">${backBtn()}<div class="grow ttl"><h1 class="one pn">${esc(t.name)}</h1><button class="dts" data-a="editdates">${spanOf(t)}<span class="lnk">改日期</span></button></div><button class="btn icon" data-a="share" aria-label="分享這趟行程">${ic('share')}</button></div>${daysBar(t)}</div>
<div class="pad dayhd"><button class="cityb" data-a="daycity" aria-label="第 ${day+1} 天在${esc(c.zh)}，換城市"><span class="lnk">${ic('near')}${esc(c.zh)}</span><span class="mute one" id="wx"></span></button>${L.length?`${segBtn(pv,'pv')}<button class="btn icon" data-a="daymenu" aria-label="這一天的更多功能">${ic('more')}</button>`:''}</div>
<div class="pad split"><div ${mapOnly?'hidden':''}>${notices(t,c)}${L.length?`${fixBar(L)}<ol class="tl">${timeline(t,L,c,G,now)}</ol><div class="two addrow"><button class="btn main" data-a="add">${ic('plus')}加一站</button>${smartBtn('')}</div>${L.length<4?moreIdeas(t,c):''}`:blankDay(t,c)}</div>
<div class="side" ${mapOnly||WIDE.matches?'':'hidden'}><div id="map" aria-label="當天地圖"></div><p class="mute sm" id="mapn" style="margin-top:6px"></p>${mapOnly?`<ol class="ml">${pins.map(x=>`<li><button data-a="item" data-id="${esc(x.id)}"><span class="pin">${x.lab}</span><b class="num">${esc(x.w)}</b><span class="grow one">${esc(x.n)}</span></button></li>`).join('')}</ol>${L.length>P.length?`<p class="mute sm">還有 ${L.length-P.length} 站沒有地點，所以沒畫在地圖上。</p>`:''}`:''}${way.length>1?ext(gday(way),ic('map')+'用 Google 地圖開整天路線','btn full'):''}</div></div>`;
  showWx($('#wx'),c,D);
  if(mapOnly||WIDE.matches)drawMap(P.length?pins:cityPicks(c).map(p=>({...p,lab:'★'})),c,P.length&&way.length>1?way:false);
  G.forEach(g=>fillGap(g));
  if(flash){const id=flash;flash=null;const e=$$('.stop .bd').find(b=>b.dataset.id===id)?.closest('.stop');if(e){e.classList.add('new');e.scrollIntoView({block:'center'})}}}
/* 整理舊標題、收藏過的地方：有才出現 */
function notices(t,c){const M=messy(t),n=savedIn(c).filter(x=>!live(t.items).some(i=>i.n===x.n)).length;
  return(M.length?`<div class="demo"><p>有 ${M.length} 站的標題像一整句話</p><button class="btn main full" data-a="tidytrip">幫我整理成重點</button></div>`:'')+(n?`<button class="svbar" data-a="savedhere">${ic('star')}<span class="grow">你收藏過${esc(c.zh)} ${n} 個地方</span>${ic('go')}</button>`:'')}
function fixBar(L){const K=clashes(L);return K.size?`<div class="fix">${ic('clock')}<span class="grow">${K.size} 個地方時間重疊或太趕</span><button class="btn" data-a="fixday">幫我順一下</button></div>`:''}
const tagsOf=(x,bad)=>(x.bk==='need'?'<span class="tag warn">要訂位・訂票</span>':x.bk==='done'?'<span class="tag ok">已訂好</span>':'')+(bad==='late'?'<span class="tag warn">和上一站時間重疊</span>':'');
function stopRow(x,L,i,c,bad,now){const v=look(x),s=mins(x.t1),e=endOf(x),on=now>=s&&now<e,sub=subOf(x,v),ask=v.pick||v.q,where=x.ad||(x.k==='t'?'':c.zh);
  const note=[x.meet&&'集合：'+x.meet,x.note].filter(Boolean).join('・')||x.ad||'';
  const go=ask?'':v.to?ext(dirTo(v.to,where),ic('nav')+'<span>怎麼去</span>','nv'):v.ask?ext(gmap(x.n,c.zh),ic('map')+'<span>地圖</span>','nv'):'';
  return`<li class="stop${now>=e?' past':''}${on?' on':''}">${icoPic(x,v)}<div class="cd"><button class="bd" data-a="item" data-id="${esc(x.id)}"><span class="tm"><b class="num">${esc(x.t1)}</b>${till(x)}${v.l?`<span class="meal">${v.l}</span>`:''}${on?'<span class="tag ok">現在</span>':''}</span><strong>${esc(x.n)}</strong>${sub?`<span class="sm hotx">${sub}</span>`:''}${tagsOf(x,bad)}${note?`<span class="sm mute one">${esc(note)}</span>`:''}</button>${go}${ask?`<div class="acts">${goBtns(x,c,before(L,i))}</div>`:''}</div></li>`}
const moveRow=(p,x,h,bad)=>`<li class="move">${ic(h.walk?'walk':h.far?'nav':'car')}${ext(gdir(p,x),h.far?'看怎麼去':`${h.walk?'步行':'車程'}約 ${dur(h.m)}`,'')}<span>${h.far?`約 ${Math.round(h.d)} 公里`:km(h.d)}</span>${bad==='tight'?'<span class="tag warn">來不及</span>':''}</li>`;
function timeline(t,L,c,G,now){const K=clashes(L),from=stayFrom(t,day);let h='';
  if(from)h+=`<li class="edge">${ic('bed')}<span class="one">從 ${esc(from.n)} 出發</span></li>`;
  L.forEach((x,i)=>{for(const g of G)if(g.before===x.id)h+=gapRow(g);
    const p=i?L[i-1]:from,m=hop(p,x);if(m?.m||m?.far)h+=moveRow(p,x,m,K.get(x.id));
    h+=stopRow(x,L,i,c,K.get(x.id),now);
    for(const g of G)if(g.after===x.id)h+=gapRow(g)});
  return h+nightRow(t)}
function nightRow(t){const S=staysOn(t,day),c=cityOf(t,day);if(!S.length&&day>=t.days-1)return'';
  if(!S.length)return`<li class="stop night"><span class="ico">${ic('bed')}</span><div class="cd"><button class="bd" data-a="addstay"><strong>今晚住哪裡？</strong><span class="sm mute">點這裡填住宿，隔天會從這裡出發</span></button></div></li>`;
  return S.map(s=>{const v=look(s),ask=v.pick||v.q,to=ask?'':v.to||(s.lat!=null?s.n:''),n=nightsOf(s);
  return`<li class="stop night"><span class="ico">${ic('bed')}</span><div class="cd"><button class="bd" data-a="item" data-id="${esc(s.id)}"><span class="tm">今晚住${s.day===day?`・${esc(s.t1)} 入住`:''}${n>1?`（第 ${day-s.day+1} 晚，共 ${n} 晚）`:''}</span><strong>${esc(s.n)}</strong>${tagsOf(s)}</button>${to?ext(dirTo(to,s.ad||c.zh),ic('nav')+'<span>怎麼去</span>','nv'):ask?`<div class="acts">${goBtns(s,c,before(visits(t,day),99))}</div>`:''}</div></li>`}).join('')}

/* ── 空檔：一行就好，點了才看詳情 ── */
function gapsOf(L,c,now=-1){const G=[],has=x=>x?.lat!=null;if(!L.length)return G;let end=0,last=null;
  const add=g=>{if(now>=0){if(g.b<=now+30)return;if(g.a<now)g.a=up5(now)}if(g.b-g.a>=60)G.push(g)};
  if(mins(L[0].t1)-540>=120)add({a:540,b:mins(L[0].t1),at:has(L[0])?L[0]:mid(c),name:has(L[0])?L[0].n:c.zh,before:L[0].id});
  L.forEach((x,i)=>{const e=Math.max(end,endOf(x)),nx=L[i+1];if(has(x))last=x;const b=nx?mins(nx.t1):1260;
    if(b-e>=(nx?60:90))add({a:e,b,at:last||mid(c),name:last?last.n:c.zh,after:x.id});end=e});return G}
const slotKind=(a,b)=>{const m=[[690,810],[1050,1200]].some(([s,e])=>Math.min(b,e)-Math.max(a,s)>=45);return m?'f':b-a>=90?'a':'c'};
const gapRow=g=>`<li class="gap" data-gap="${g.a}-${g.b}"><div class="gh"><strong>空檔 ${dur(g.b-g.a)}</strong><span class="mute sm">${hm(g.a)}–${hm(g.b)}</span><button class="lnk" data-a="gapmore" data-g="${g.a}-${g.b}">看更多</button></div><div class="sg"><span class="mute sm">找附近能去的…</span></div></li>`;
const chip=(p,i)=>`<button class="pc" data-i="${i}"><strong class="one">${p.sv?ic('star'):''}${esc(p.n)}</strong><span class="one">${esc(p.sv&&!p.t?'收藏':tname(p.t,p.k))}${p.d!=null?'・'+km(p.d):''}</span></button>`;
async function fillGap(g){const box=$(`[data-gap="${g.a}-${g.b}"] .sg`),k=slotKind(g.a,g.b);if(!box)return;
  try{const A=await places(g.at.lat,g.at.lon,g.at.r?8:2);if(!box.isConnected)return;const used=new Set(live(T().items).map(x=>x.n));
    const ok=withSaved(A,g.at,g.at.r||5).filter(p=>!used.has(p.n)&&p.k!=='h'&&!(isNight(p)&&g.b<1050)),pick=(kk,n)=>ok.filter(p=>p.k===kk&&!p.sv).sort((a,b)=>rank(b,2)-rank(a,2)).slice(0,n);
    const mine=ok.filter(p=>p.sv).sort((a,b)=>a.d-b.d).slice(0,3),S=[...mine,...(k==='f'?[...pick('f',4),...pick('a',2)]:k==='a'?[...pick('a',4),...pick('c',2)]:[...pick('c',3),...pick('a',3)])];
    box.innerHTML=S.map(chip).join('')||'<span class="mute sm">兩公里內沒有收錄的地點。</span>';
    $$('button',box).forEach(b=>b.onclick=()=>placeDlg(S[b.dataset.i],g))}
  catch{if(box.isConnected)box.innerHTML='<span class="mute sm">地點資料讀不到，請檢查網路後再試。</span>'}}

/* ── 空白的一天 ── */
const cityPicks=c=>picks().filter(p=>dist(c.lat,c.lon,p.lat,p.lon)<=c.r);
const ideas=(t,c)=>{const used=new Set(live(t.items).map(x=>x.n));return[...savedIn(c).filter(x=>x.lat!=null&&x.k!=='h').map(x=>({...x,sv:1})),...cityPicks(c)].filter((p,i,A)=>!used.has(p.n)&&A.findIndex(q=>q.n===p.n)===i)};
let ideaL=[];
function blankDay(t,c){ideaL=ideas(t,c).slice(0,8);const from=stayFrom(t,day);
  return`${from?`<p class="edge">${ic('bed')}<span class="one">從 ${esc(from.n)} 出發</span></p>`:''}<section class="blank"><h2>第 ${day+1} 天還沒排</h2><p class="mute">選想去的地方，時間和順路幫你排好，之後都能改。</p><button class="btn main full" data-a="auto">${ic('spark')}幫我排這一天</button><div class="two"><button class="btn" data-a="add">${ic('plus')}自己加一站</button>${smartBtn('')}</div></section>
${ideaL.length?`<section class="sec"><div class="row"><h2 class="grow pn">${esc(c.zh.replace(/[市縣]$/,''))}熱門景點</h2><button class="lnk" data-a="explore">看更多</button></div><ul class="pk">${ideaL.map((p,i)=>`<li><button class="grow" data-idea="${i}">${tile(p,56)}<span class="grow"><strong>${esc(p.n)}</strong><span class="sm mute">${p.sv?'收藏過・':''}${esc(tname(p.t,p.k)||'')}・約 ${dur(stayMin(p))}</span></span></button><button class="btn icon" data-quick="${i}" aria-label="把${esc(p.n)}加進第 ${day+1} 天">${ic('plus')}</button></li>`).join('')}</ul></section>`:`<div class="acts"><button class="btn" data-a="explore">找附近景點和餐廳</button></div>`}`+(h=>h?`<ol class="tl solo">${h}</ol>`:'')(nightRow(t))}
function moreIdeas(t,c){ideaL=ideas(t,c).slice(0,10);return ideaL.length?`<section class="sec"><h2>還可以加</h2><div class="sg wide">${ideaL.map((p,i)=>chip(p,i).replace('data-i=','data-idea=')).join('')}</div></section>`:''}

/* ── 加進行程 ── */
function fromPlace(p,g){const L=visits(T(),day),last=L.at(-1),len=stayMin(p);let s;
  if(p.k==='h')return{n:p.n,k:'h',nights:1,...(p.lat!=null?{lat:p.lat,lon:p.lon}:{}),ad:p.ad||'',ph:p.ph||'',web:p.web||'',day,t1:'15:00',t2:'15:30'};
  if(g)s=g.a+(g.all?0:hop(g.at,p)?.m||0);else s=last?endOf(last)+(hop(before(L,L.length),p)?.m||15):600;
  if(!g&&isNight(p))s=Math.max(s,1080);s=Math.min(up5(s),1410);
  return{n:p.n,k:p.k,...(p.lat!=null?{lat:p.lat,lon:p.lon}:{}),ad:p.ad||'',ph:p.ph||'',web:p.web||'',day,t1:hm(s),t2:hm(g?Math.max(s+30,Math.min(g.b,s+len)):s+len)}}
function fromBlank(){const L=visits(T(),day),last=L.at(-1),a=last?Math.min(1320,up5(endOf(last)+30)):600;return{day,t1:hm(a),t2:hm(a+60)}}
function quickAdd(p,g,stay){const o={...fromPlace(p,g),id:sid(T().items),...(p.note?{note:p.note}:{})};flash=stay?null:o.id;putAll([o]);if(stay&&g&&near.slot&&p.k!=='h'){const e=up5(endOf(o));near.slot=g.b-e>=45?{...g,a:e,at:p.lat!=null?p:g.at}:null}if(stay){if(tab==='near')fill()}else go('plan');
  undo(nightsOf(o)?`已加到第 ${o.day+1} 天晚上`:`已加入第 ${o.day+1} 天 ${o.t1}`,()=>{putAll([{id:o.id,del:1}]);stay?tab==='near'&&fill():render()})}
/* 一個地點的介紹：加入、收藏、訂位、Google 地圖 */
function placeDlg(p,g){const t=T(),a=p.k==='a',D=t&&!hub;const sv=!!isSaved(p);
  openDlg(`<div class="in"><div class="hd"><h2 class="grow pn">${esc(p.n)}</h2>${X}</div><p class="sm"><span class="tag">${esc(tname(p.t,p.k)||'')}</span>${p.star?'<span class="tag ok">精選</span>':''}<span class="mute">${[p.d!=null?km(p.d):'',esc(p.ad||'')].filter(Boolean).join('・')}</span></p>${photoBox(p)}
${D?`<div class="padd">${t.days>1&&!g?`<select id="pd" aria-label="加到哪一天">${Array.from({length:t.days},(_,i)=>`<option value="${i}" ${i===day?'selected':''}>第 ${i+1} 天 ${md(dayDate(t,i))}</option>`).join('')}</select>`:''}<button class="btn main grow" id="pa">${ic('plus')}${g?`加到 ${hm(g.a)} 的空檔`:'加入行程'}</button></div>`:''}
<div class="qk">${ext(gmap(p.n,p.ad||cityOf(t||{city:p.city},day).zh),ic('map')+'Google 地圖')}<button class="btn" id="ps" aria-pressed="${sv}">${ic('star')}<span>${sv?'已收藏':'收藏'}</span></button>${p.ph?ext('tel:'+p.ph.replace(/[^\d+]/g,''),ic('phone')+'打電話'):''}</div>${xHtml(p.x)}
<h3 style="margin-top:18px">${a?'門票':'訂位'}</h3><div class="links">${/^https?:/.test(p.x?.r||'')?ext(p.x.r,'線上預訂','btn main'):''}${/^https?:/.test(p.web||'')?ext(p.web,'店家網站'):''}${ext(gsearch(p.n+' '+(p.ad||'').slice(0,12)+(a?' 門票 預訂':' 訂位')),a?'搜尋門票':'搜尋線上訂位')}</div><p class="mute sm" style="margin-top:12px">評價和營業時間請看 Google 地圖。電話和網站來自開放資料，出發前再確認一次。</p></div>`);
  if($('#pa'))$('#pa').onclick=()=>{const d=$('#pd')?+$('#pd').value:day,stay=tab==='near';day=d;closeDlg();quickAdd(p,g&&g.b>g.a?g:null,stay)};
  $('#ps').onclick=()=>toggleSave(p);fold($('#dlg'))}

/* ── 點一站：先看重點，要改再改 ── */
const BK=[['','不用訂'],['need','還沒訂'],['done','已訂好']];
function stopDlg(id){const t=T(),x=t.items.find(i=>i.id===id);if(!x||x.del)return;
  const v=look(x),c=cityOf(t,x.day),nt=nightsOf(x),L=nt?[x]:visits(t,x.day),i=L.findIndex(y=>y.id===id),rest=L.length-i-1,d=dayDate(t,x.day),where=x.ad||(x.k==='t'?'':c.zh),to=v.to,ask=v.pick||v.q;
  openDlg(`<div class="in"><div class="hd">${icoOf(v)}<h2 class="grow pn">${esc(x.n)}</h2>${X}</div>
<p class="sdt">第 ${x.day+1} 天 ${md(d)}（${WK[d.getDay()]}）　<b class="num">${esc(x.t1)}</b>${nt?` 入住　住 ${nt} 晚`:till(x)}</p>${x.ad?`<p class="mute sm">${esc(x.ad)}</p>`:''}${photoBox(x,1)}
${ask?`<p class="hotx" style="margin-top:8px">${subOf(x,v)}</p><div class="acts">${goBtns(x,c,before(L,i))}</div>`:`<div class="qk">${to?ext(dirTo(to,where),ic('nav')+'怎麼去')+ext(gmap(to,where),ic('map')+'Google 地圖'):v.i==='home'?'':ext(gmap(x.n,c.zh),ic('map')+'Google 地圖')}${x.lat!=null?`<button class="btn" data-a="nearitem" data-nk="${v.l?'a':'f'}" data-id="${esc(x.id)}">${ic(v.l?'cam':'food')}附近${v.l?'玩':'吃'}</button>`:''}<button class="btn" id="se">${ic('edit')}編輯</button></div>`}
${x.meet?`<p class="kv"><b>集合</b>${esc(x.meet)}</p>`:''}${x.note?`<p class="kv"><b>備註</b>${linkify(x.note)}</p>`:''}
<h3>訂位・訂票</h3><div class="seg full" role="group" aria-label="訂位狀態">${BK.map(([k,n])=>`<button data-bk="${k}" aria-pressed="${(x.bk||'')===k}">${n}</button>`).join('')}</div><div id="sb2"></div>
<h3>${nt?'入住時間':'改時間'}</h3><div class="two"><button class="btn" data-sh="-30">提早 30 分</button><button class="btn" data-sh="30">延後 30 分</button>${i>0?`<button class="btn" data-sw="-1">${ic('swap')}跟上一站換</button>`:''}${rest?`<button class="btn" data-sw="1">${ic('swap')}跟下一站換</button>`:''}</div>${rest?`<label class="ck"><input type="checkbox" id="sr" ${shiftRest?'checked':''}>後面 ${rest} 站跟著一起移</label>`:''}
${t.days>1?`<h3>移到別天</h3><div class="days in2">${Array.from({length:t.days},(_,k)=>`<button data-mv="${k}" aria-pressed="${k===x.day}" ${k===x.day?'disabled':''}><b class="num">第 ${k+1} 天</b>${md(dayDate(t,k))}</button>`).join('')}</div>`:''}
<div id="si"></div>
<div class="${ask?'two':''}" style="margin-top:20px"><button class="btn hot full" id="sd">刪除這一站</button>${ask?`<button class="btn full" id="se">${ic('edit')}編輯</button>`:''}</div></div>`);
  $$('[data-bk]').forEach(b=>b.onclick=()=>{put('items',{...x,bk:b.dataset.bk});render();stopDlg(id)});
  if($('#sr'))$('#sr').onchange=e=>{shiftRest=e.target.checked};
  $$('[data-sh]').forEach(b=>b.onclick=()=>{const g=+b.dataset.sh,A=[x,...(shiftRest?L.slice(i+1):[])];if(A.some(y=>mins(y.t1)+g<0||mins(y.t1)+g>1435))return toast('再移就超過這一天了');putAll(A.map(y=>at(y,mins(y.t1)+g)));render();stopDlg(id)});
  /* 兩站對調：早的那個時段給後面那一站，各自停留多久不變 */
  $$('[data-sw]').forEach(b=>b.onclick=()=>{const j=i+ +b.dataset.sw,A=L[Math.min(i,j)],B=L[Math.max(i,j)],s=mins(A.t1),e=s+lenOf(B);closeDlg();flash=id;change([at(B,s),at(A,Math.min(1435,Math.max(mins(B.t1),up5(e+(hop(B,A)?.m||0)))))],'已對調順序')});
  $$('[data-mv]').forEach(b=>b.onclick=()=>{const k=+b.dataset.mv;closeDlg();day=k;flash=id;change([{...x,day:k}],`已移到第 ${k+1} 天`)});
  $('#sd').onclick=()=>{closeDlg();change([{id,del:1}],'已刪除「'+x.n+'」')};
  $('#se').onclick=()=>editItem(x);
  /* 有觀光署介紹的，補上介紹、開放時間、電話 */
  const call=(ph,web)=>{const e=$('#sb2');if(e)e.innerHTML=ph||/^https?:/.test(web||'')?`<div class="acts">${ph?ext('tel:'+ph.replace(/[^\d+]/g,''),ic('phone')+'打電話'):''}${/^https?:/.test(web||'')?ext(web,'官方網站'):''}</div>`:''};call(x.ph,x.web);
  if(x.lat!=null)places(x.lat,x.lon,.3).then(A=>{const p=A.find(p=>p.n===x.n),e=$('#si');if(!p||!e?.isConnected)return;call(x.ph||p.ph,x.web||p.web);if(p.x)e.innerHTML='<h3 style="margin:20px 0 0">介紹</h3>'+(photoOf(x)?'':photoBox(p))+xHtml(p.x);fold(e)}).catch(()=>{})}
/* 太長的介紹先收成三行 */
function fold(box){const d=box&&$('.xd',box);if(!d||d.scrollHeight<d.clientHeight+8)return;const b=document.createElement('button');b.type='button';b.className='lnk';b.textContent='看全部';b.onclick=()=>{d.classList.remove('desc');b.remove()};d.after(b)}
let shiftRest=true;
const linkify=s=>esc(s).replace(/https?:\/\/[^\s，。）)]+/g,u=>`<a href="${u}" target="_blank" rel="noopener">${u.length>42?u.slice(0,40)+'…':u}</a>`);

/* ── 新增、編輯 ── */
function editItem(x){const t=T(),n={day,t1:'10:00',t2:'11:00',k:'a',n:'',...x},L=n.id?null:items(t,n.day);
  const dayOpt=(sel,from=0,last=0)=>Array.from({length:t.days+last-from},(_,j)=>j+from).map(i=>`<option value="${i}" ${i===sel?'selected':''}>${i<t.days?`第 ${i+1} 天 `:''}${md(dayDate(t,i))}${i<t.days?'':' 離開'}</option>`).join('');
  openDlg(`<form id="ef"><div class="hd"><h2>${n.id?'編輯':n.k==='h'?'加住宿':'加一站'}</h2>${X}</div><label class="f">${n.k==='h'?'住哪裡':'地點或活動'}<input id="en" required maxlength="200" autocomplete="off" value="${esc(n.n)}" placeholder="店名、景點，或貼上 Google 地圖連結"></label><p class="sm" id="eh" role="status"></p><div id="es"></div>
<div class="two"><label class="f"><span id="edl">第幾天</span><select id="ed">${dayOpt(n.day)}</select></label><label class="f">類型<select id="ek">${Object.entries(KIND).map(([k,v])=>`<option value="${k}" ${k===n.k?'selected':''}>${v}</option>`).join('')}</select></label></div>
<div class="two"><label class="f"><span id="e1l">開始</span><input id="e1" type="time" required value="${esc(n.t1)}"></label><label class="f" id="e2w">結束<input id="e2" type="time" required value="${esc(n.t2)}"></label><label class="f" id="enw">退房<select id="eo2"></select></label></div><p class="mute sm" id="el" role="status" style="margin-top:6px"></p>
<details class="more" ${n.bk||n.meet||n.note?'open':''}><summary>訂位、集合、備註</summary><div><label class="f">訂位・訂票<select id="eb">${BK.map(([k,v])=>`<option value="${k}" ${k===(n.bk||'')?'selected':''}>${v}</option>`).join('')}</select></label><label class="f">集合地點與時間<input id="em" maxlength="80" value="${esc(n.meet)}" placeholder="例如 飯店大廳 08:30"></label><label class="f">備註<textarea id="eo" rows="2" maxlength="400" placeholder="訂位代號、想點的菜">${esc(n.note)}</textarea></label></div></details>
<button class="btn main full" style="margin-top:16px">${n.id?'儲存':'加入'}</button></form>`);
  let loc=n.lat!=null?{n:n.n,lat:n.lat,lon:n.lon,ad:n.ad,ph:n.ph,web:n.web}:null,only=null,q,len=Math.max(0,lenOf(n)),no=0;
  const say=(m,hot)=>{const e=$('#eh');if(e){e.textContent=m;e.style.color=hot?'var(--hot)':''}};
  /* 住宿改填退房那天，其他的填結束時間 */
  const kind=()=>{const h=$('#ek').value==='h',d=+$('#ed').value;$('#e2w').hidden=h;$('#e2').required=!h;$('#enw').hidden=!h;$('#edl').textContent=h?'入住':'第幾天';$('#e1l').textContent=h?'入住時間':'開始';if(h){const out=Math.max(d+1,Math.min(t.days,+$('#eo2').value||n.day+(n.nights||1)));$('#eo2').innerHTML=dayOpt(out,d+1,1)}note()};
  const note=()=>{const h=$('#ek').value==='h',a=mins($('#e1').value),b=mins($('#e2').value);$('#el').style.color='';$('#el').textContent=h?`住 ${+$('#eo2').value-+$('#ed').value} 晚`:badEnd(a,b,$('#ek').value)?'結束時間要晚於開始時間':b<a?'結束時間算到隔天':b>a?`共 ${dur(b-a)}`:''};
  $('#e1').onchange=()=>{if($('#e1').value&&$('#ek').value!=='h')$('#e2').value=hm(mins($('#e1').value)+len);note()};
  $('#e2').onchange=()=>{const a=mins($('#e1').value),b=mins($('#e2').value);len=b<a?b+1440-a:b-a;note()};
  $('#ek').onchange=$('#ed').onchange=kind;$('#eo2').onchange=note;kind();
  const use=p=>{loc=p;$('#en').value=p.n;if(p.k&&(p.k!==$('#ek').value)&&!(n.k==='h'&&!p.t)){$('#ek').value=p.k;kind()}$('#es').innerHTML='';say(p.ad||'')};
  const show=R=>{const box=$('#es');box.innerHTML=R.length?`<ul class="list">${R.map((p,i)=>`<li><button type="button" class="grow" style="text-align:left;min-height:40px" data-i="${i}">${esc(p.n)} <span class="tag">${esc(p.sv?'收藏':tname(p.t,p.k)||'')}</span><span class="sm mute" style="display:block">${esc(p.ad||'')}</span></button></li>`).join('')}</ul>`:'';$$('button',box).forEach(b=>b.onclick=()=>use(R[b.dataset.i]))};
  const look1=async()=>{if(!$('#en'))return;const me=++no,raw=$('#en').value.trim(),v=simp(raw),c=cityOf(t,+$('#ed').value);say('');
    if(/https?:\/\//.test(raw)){show([]);say('正在讀連結…');try{await Promise.all(['smart.js','saved.js','maplink.js'].map(lib));const r=await readLink(raw.match(/https?:\/\/\S+/)[0]),G=r.map||{full:(await toTrad(r.text||'')).split('\n')[0].slice(0,40)};if(me!==no||!$('#en'))return;if(!G.full&&!G.ad&&G.lat==null)throw 0;const{p}=await linkPlace(G,c);if(me!==no||!$('#en'))return;use({...p,k:p.sure?p.k:n.k});say('讀到「'+p.n+'」'+(p.ad?'，'+p.ad:''))}catch{if(me===no)say('這個連結讀不到店名，請直接打店名。',1)}return}
    if(v.length<2||loc?.n===raw)return show([]);let A=[];try{A=await places(c.lat,c.lon,c.r)}catch{}if(me!==no||!$('#en'))return;
    const hk=$('#ek').value==='h',hit=p=>{const s=simp(p.n);return rank(p,c.r)+(s===v?60:s.startsWith(v)?20:0)-p.n.length*2},R=A.filter(p=>simp(p.n+' '+p.alt).includes(v)&&(!hk||p.k==='h')).sort((a,b)=>hit(b)-hit(a)),E=R.filter(p=>simp(p.n)===v);only=E.length===1?E[0]:null;
    // 打「九份」時，九份老街要排在店名有九份的芋圓店前面
    const near5=R.slice(0,5),P=hk||E.length||near5.some(p=>p.star)?[]:farPicks(v,c).filter(p=>!near5.some(s=>s.n===p.n)).slice(0,2),L=[...P,...near5];show(L.slice(0,5));
    // 範圍內沒有一樣的名字，再找全台的
    if((R.length<5||!E.length)&&!hk){const l0=loc,F=await far(v,c,L);if(me!==no||!$('#en')||loc!==l0||!F.length)return;const X=F.filter(p=>simp(p.n)===v&&(p.star||(p.ad||'').startsWith(c.zh.slice(0,2))));if(!E.length&&X.length===1)only=X[0];show([...F.filter(p=>p.hit>2),...L,...F.filter(p=>p.hit<3)].slice(0,6))}};
  $('#en').oninput=()=>{clearTimeout(q);q=setTimeout(look1,300)};
  $('#ef').onsubmit=e=>{e.preventDefault();const k=$('#ek').value,h=k==='h',a=$('#e1').value,b=h?hm(mins(a)+30):$('#e2').value,nm=$('#en').value.trim();if(!nm)return;if(/https?:\/\//.test(nm))return say('連結還沒讀好，請等一下，或直接打店名。',1);if(badEnd(mins(a),mins(b),k)){$('#el').style.color='var(--hot)';$('#el').textContent='結束時間要晚於開始時間';return $('#e2').focus()}
    // 打的名字剛好就是附近唯一的那一家，直接帶入位置
    if(!loc&&!n.id&&only&&k!=='t'&&simp(only.n)===simp(nm))loc={...only,n:nm};
    // 改了名字又沒重選地點，就不沿用舊座標
    const keep=loc&&(loc.n===nm||n.id&&n.n===nm)?{...(loc.lat!=null?{lat:loc.lat,lon:loc.lon}:{}),ad:loc.ad||'',ph:loc.ph||'',web:loc.web||''}:{};
    const o={id:n.id||sid(T().items),n:nm,day:+$('#ed').value,k,t1:a,t2:b,bk:$('#eb').value,meet:$('#em').value.trim(),note:$('#eo').value.trim(),...keep,...(h?{nights:Math.max(1,+$('#eo2').value-+$('#ed').value)}:{}),...(n.alts&&n.n===nm?{alts:n.alts}:{})};
    putAll([o]);day=o.day;flash=o.id;closeDlg();go('plan')}}

/* ── 這一天的更多功能 ── */
function dayMenu(){const t=T(),L=visits(t,day),r=route(t,L);
  const row=(a,i,n,s)=>`<li><button class="row grow mi" data-a="${a}">${ic(i)}<span class="grow"><strong>${n}</strong><span class="sm mute" style="display:block">${s}</span></span></button></li>`;
  openDlg(`<div class="in"><div class="hd"><h2>第 ${day+1} 天</h2>${X}</div><ul class="list">${row('route','route','排順路',r?`換一下順序，少跑約 ${km(r.was-r.now)}`:L.filter(x=>x.lat!=null).length<3?'至少要三站有地點':'現在的順序已經很順')}${row('late30','clock','整天延後 30 分鐘','第一站起，全部一起往後')}${row('early30','clock','整天提早 30 分鐘','第一站起，全部一起往前')}${row('auto','spark','再加幾個景點','接在最後一站後面，時間幫你排')}${row('copyday','share','複製這天的行程文字','貼到 LINE 給大家看')}</ul></div>`)}
function shiftDay(g){const L=visits(T(),day);if(!L.length)return;if(L.some(y=>mins(y.t1)+g<0||mins(y.t1)+g>1435))return toast('再移就超過這一天了');closeDlg();change(L.map(y=>at(y,mins(y.t1)+g)),`整天${g>0?'延後':'提早'} 30 分鐘`)}
/* 重疊或太趕：後面的往後推，留出交通時間；已經訂好的不動 */
function fixDay(){const L=visits(T(),day),out=[];let end=0,p=null;
  for(const x of L){let s=mins(x.t1);if(p){const need=end+(hop(p,x)?.m||0);if(s<need&&x.bk!=='done')s=up5(need)}if(s>1435)return toast('往後推會超過這一天，請先把幾站移到別天');if(s!==mins(x.t1))out.push(at(x,s));end=Math.max(end,s+lenOf(x));p=x}
  if(!out.length)return toast('卡住的是已經訂好的時間，請點那一站手動改');change(out,`已往後順 ${out.length} 站`)}

/* ── 排順路 ── 用餐、交通、住宿、已訂好的時間不動，其他的換順序 */
const pathLen=P=>{let s=0;for(let i=1;i<P.length;i++)s+=dist(P[i-1].lat,P[i-1].lon,P[i].lat,P[i].lon);return s};
/* A 是固定頭尾之間的點，回傳最短的排法；七個以內全部試，再多就兩兩交換到不能再好 */
function shortest(A,cost){let best=A,w=cost(A);
  if(A.length<=7){const go=(done,left)=>{if(!left.length){const c=cost(done);if(c<w-1e-9){w=c;best=done}return}left.forEach((x,i)=>go([...done,x],[...left.slice(0,i),...left.slice(i+1)]))};go([],A)}
  else for(let hit=true;hit;){hit=false;for(let i=0;i<best.length;i++)for(let j=i+1;j<best.length;j++){const B=[...best];[B[i],B[j]]=[B[j],B[i]];const C=[...best.slice(0,i),...best.slice(i,j+1).reverse(),...best.slice(j+1)];for(const o of[B,C]){const c=cost(o);if(c<w-1e-9){w=c;best=o;hit=true}}}}
  return best}
function route(t,L){const free=x=>x.lat!=null&&x.bk!=='done'&&!/[fth]/.test(x.k)&&!look(x).l&&!isNight(x),M=L.filter(free);if(M.length<2||L.filter(x=>x.lat!=null).length<3)return null;
  const a=stayFrom(t,day),b=stayOn(t,day),full=O=>{let i=0;return[a,...L.map(x=>free(x)?O[i++]:x),b].filter(x=>x?.lat!=null)},was=pathLen(full(M)),O=shortest(M,o=>pathLen(full(o))),now=pathLen(full(O));
  if(was-now<Math.max(.4,was*.08))return null;let i=0;const S=L.map(x=>free(x)?O[i++]:x);return{was,now,S}}
function routeDlg(){const t=T(),L=visits(t,day),r=route(t,L);if(!r)return toast(L.filter(x=>x.lat!=null).length<3?'至少要三站有地點才能排':'現在的順序已經很順了');
  /* 換位置後沿用那個時段的開始時間，太趕就往後推 */
  const out=[];let end=0,p=null;r.S.forEach((x,i)=>{let s=mins(L[i].t1);if(p&&x.bk!=='done')s=Math.max(s,up5(end+(hop(p,x)?.m||0)));out.push(at(x,Math.min(s,1435)));end=Math.max(end,s+lenOf(x));p=x});
  const li=(A,B)=>`<ol class="ro">${A.map((x,i)=>`<li class="${B&&B[i].id!==x.id?'mv':''}"><b class="num">${esc(x.t1)}</b>${esc(x.n)}</li>`).join('')}</ol>`;
  openDlg(`<div class="in"><div class="hd"><h2>這樣比較順</h2>${X}</div><p style="margin:8px 0 14px">直線距離從 ${km(r.was)} 變成 ${km(r.now)}。</p>${li(out,L)}<p class="mute sm" style="margin-top:10px">有顏色的是換過順序的。用餐和已訂好的時間不會動。</p><div class="two" style="margin-top:16px"><button class="btn" data-a="close">不要改</button><button class="btn main" id="ro">套用</button></div></div>`);
  $('#ro').onclick=()=>{closeDlg();change(out,'已排順路')}}

/* ── 幫我排這一天 ── 選地點，順序和時間用距離算，午餐晚餐先留空 */
function schedule(P,{start=600,from=null,meals=true,has={}}){const N=P.filter(isNight),A=P.filter(p=>!isNight(p)),O=shortest(A,o=>pathLen([...(from?[from]:[]),...o,...N.slice(0,1)])),market=N.some(p=>p.t==='night_market'||/夜市/.test(p.n));
  const out=[];let cur=start,p=from,lunch=!meals||has.lunch||start>=840,dinner=!meals||has.dinner||market||start>=1230;
  const way=x=>out.length||from?hop(p,x)?.m||0:0,add=(x,s,len)=>{out.push({x,s,e:s+len});cur=s+len},eat=(n,min,len)=>add({n,k:'f'},Math.max(min,up5(cur)),len);
  for(const x of O){const len=stayMin(x),arr=cur+way(x);
    if(!lunch&&(arr>=690||cur>=660&&arr+len>810)){eat('午餐',690,60);lunch=true}
    if(!dinner&&cur>=1050){eat('晚餐',1050,75);dinner=true}
    add(x,up5(cur+way(x)),len);p=x;
    if(len>=240&&cur>=720)lunch=true} // 樂園、離島：午餐在裡面吃
  if(!lunch&&cur>=660&&cur<=840){eat('午餐',690,60);lunch=true}
  if(!dinner&&O.length&&cur<=1230){eat('晚餐',1080,75);dinner=true}
  for(const x of N){add(x,Math.max(1080,up5(cur+way(x))),stayMin(x));p=x}
  return out.filter(o=>o.s<1410).map(({x,s,e})=>({n:x.n,k:x.k,...(x.lat!=null?{lat:x.lat,lon:x.lon,ad:x.ad||'',ph:x.ph||'',web:x.web||''}:{}),t1:hm(s),t2:hm(e)}))}
function autoDlg(){const t=T(),c=cityOf(t,day),L=visits(t,day),last=L.at(-1),from=last?before(L,L.length):stayFrom(t,day),start=last?up5(endOf(last)):600,has={lunch:L.some(x=>/f/.test(x.k)&&mins(x.t1)>=630&&mins(x.t1)<840),dinner:L.some(x=>/f/.test(x.k)&&mins(x.t1)>=1020)};
  if(start>=1260)return toast('這天已經排到晚上了，換一天試試');
  let A=ideas(t,c),S=new Set(),t0=start;
  const seed=()=>{const s=A[0];if(!s)return;const room=start<720?3:start<900?2:1;S=new Set([s,...A.filter(p=>p!==s&&!isNight(p)&&dist(p.lat,p.lon,s.lat,s.lon)<14).sort((a,b)=>!!b.sv-!!a.sv||dist(a.lat,a.lon,s.lat,s.lon)-dist(b.lat,b.lon,s.lat,s.lon)).slice(0,room-(isNight(s)?0:1))].slice(0,room));const n=A.find(p=>isNight(p)&&!S.has(p)&&dist(p.lat,p.lon,s.lat,s.lon)<12);if(n&&start<1080)S.add(n)};
  const draw=()=>{const ul=$('#al');if(!ul)return;ul.innerHTML=A.slice(0,16).map((p,i)=>`<li><button data-i="${i}" aria-pressed="${S.has(p)}"><span class="ckb">${ic('check')}</span><span class="grow"><strong>${esc(p.n)}</strong><span class="sm mute" style="display:block">${p.sv?'收藏過・':''}${esc(tname(p.t,p.k)||'')}・約 ${dur(stayMin(p))}</span></span>${tile(p,48)}</button></li>`).join('')||'<li class="empty">這個城市沒有收錄精選景點，請用「附近」找。</li>';$$('button',ul).forEach(b=>b.onclick=()=>{const p=A[b.dataset.i];S.has(p)?S.delete(p):S.add(p);b.setAttribute('aria-pressed',S.has(p));sum()});sum()};
  const make=()=>schedule([...S],{start:t0,from,meals:$('#am').checked,has}),sum=()=>{const O=make(),b=$('#ag');b.disabled=!S.size;const e=O.at(-1);$('#as').textContent=S.size?`${O[0].t1} 到 ${e.t2}，${O.filter(x=>x.lat!=null).length} 個地方${(m=>m?`，留 ${m} 餐`:'')(O.filter(x=>x.lat==null).length)}`:'先選想去的地方';$('#as').style.color=e&&endOf(e)>1350?'var(--hot)':'';if(e&&endOf(e)>1350)$('#as').textContent+='，有點滿'};
  openDlg(`<div class="in"><div class="hd"><h2>第 ${day+1} 天想去哪裡？</h2>${X}</div><p class="mute sm" style="margin-top:4px">先幫你勾了離得近的幾個，不喜歡就換掉。</p><ul class="al" id="al"></ul><div class="two" style="align-items:end"><label class="f">幾點開始<select id="at0">${Array.from({length:Math.max(1,Math.ceil((1200-start)/30))},(_,i)=>start+i*30).concat(last?[]:[480,510,540,570]).sort((a,b)=>a-b).map(m=>`<option value="${m}" ${m===start?'selected':''}>${hm(m)}</option>`).join('')}</select></label><label class="ck"><input type="checkbox" id="am" checked>留時間吃飯</label></div><div class="stick"><p class="sm" id="as" role="status"></p><button class="btn main full" id="ag">排進第 ${day+1} 天</button></div></div>`);
  seed();draw();$('#am').onchange=sum;$('#at0').onchange=e=>{t0=+e.target.value;sum()};
  $('#ag').onclick=()=>{const O=make().map(x=>({...x,id:sid(T().items),day}));closeDlg();if(!O.length)return;flash=O[0].id;change(O,`已排好 ${O.length} 站`)};
  /* 精選不夠多的城市，用附近分數高的景點補 */
  if(A.length<14)sights(c).then(async B=>{B=B.filter(p=>!A.some(q=>q.n===p.n)&&!live(t.items).some(x=>x.n===p.n)).slice(0,14-A.length);
    if(B.length){if(!$('#al'))return;const empty=!A.length;A=[...A,...B];if(empty)seed();draw()}return A.length<8?places(mid(c).lat,mid(c).lon,Math.min(c.r,18)):[]}).then(B=>{if(!B?.length)return;if(!$('#al'))return;const have=new Set([...A.map(p=>p.n),...live(t.items).map(x=>x.n)]),empty=!A.length;A=[...A,...B.filter(p=>p.k==='a'&&!have.has(p.n)).sort((a,b)=>rank(b,8)-rank(a,8)).slice(0,14-A.length)];if(empty)seed();draw()}).catch(()=>{})}

/* app.js 的動作表會把這些收進去 */
const PLANACT={item:stopDlg,add:()=>editItem(fromBlank()),addstay:()=>editItem({k:'h',day,t1:'15:00',t2:'15:30',nights:1}),daymenu:dayMenu,fixday:fixDay,route:routeDlg,late30:()=>shiftDay(30),early30:()=>shiftDay(-30),auto:()=>autoDlg(),
 copyday:()=>{closeDlg();copy(dayText(T(),day),'已複製，貼到 LINE 就可以')},addday:()=>{const t=T();if(t.days>=60)return toast('一趟最多 60 天');t.days++;day=t.days-1;save();render();const b=$('.days');if(b)b.scrollLeft=1e4;undo(`已加上第 ${t.days} 天`,()=>{if(items(t,t.days-1).length)return toast('那天已經有行程了');t.days--;day=Math.min(day,t.days-1);save();render()})},
 gapmore:(_,b)=>{const g=gapsOf(visits(T(),day),cityOf(T(),day)).find(g=>g.a+'-'+g.b===b.dataset.g)||gapsOf(visits(T(),day),cityOf(T(),day),mins(zone(tzOf(cityOf(T(),day))).t)).find(g=>g.a+'-'+g.b===b.dataset.g);if(!g)return;near.at=g.at.id&&!g.at.cc?g.at.id:null;near.slot=g;near.k=slotKind(g.a,g.b);near.r=near.at?3:10;near.q='';near.slotDay=day;go('near')}};
