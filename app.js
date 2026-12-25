'use strict';
/* 揪團走：行程資料存在這台裝置（localStorage）；在 Claude 頁面上另外同步到 db。
   清單項目各自帶更新時間 u，合併時以較新的為準；刪除用 del 標記。 */
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const IN_CLAUDE=!!window.claude||/claude/.test(location.hostname);
const WEB=/^https?:/.test(location.protocol)&&!IN_CLAUDE;
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const I={food:'<path d="M7 3v7M4.500 3v4.500a2.500 2.500 0 005 0V3M7 10v11M17 21v-7M17 14c-2.200 0-3-1.800-3-5 0-3.500 1.300-6 3-6z"/>',cup:'<path d="M4 9h13v6a5 5 0 01-5 5H9a5 5 0 01-5-5zM17 10.500h1.500a2.500 2.500 0 010 5H17M8 3v2.500M12.500 3v2.500"/>',glass:'<path d="M4 4h16l-8 9zM12 13v7M8 20.500h8"/>',bed:'<path d="M3 18V6M3 15h18v3M21 15v-2.500A3.500 3.500 0 0017.500 9H11v6"/><circle cx="7" cy="10.500" r="1.800"/>',train:'<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M9 14h.1M15 14h.1M8 17l-2.500 4M16 17l2.500 4"/>',car:'<path d="M4 16v-4l2-5.500A2 2 0 018 5h8a2 2 0 012 1.500l2 5.500v4a1 1 0 01-1 1H5a1 1 0 01-1-1zM4.500 12h15M7.500 17v2M16.500 17v2M8 14.500h.1M16 14.500h.1"/>',plane:'<path d="M12 3c1 0 1.500 1 1.500 2.500V10l7 4v2l-7-2v4.500l2 1.500v1L12 20l-3.500 1v-1l2-1.500V14l-7 2v-2l7-4V5.500C10.500 4 11 3 12 3z"/>',boat:'<path d="M3 15h18l-2.500 5h-13zM12 15V3l7 9M12 5l-5 7h5"/>',ball:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.500 5.800c3.500 3.500 3.500 8.900 0 12.400M18.500 5.800c-3.500 3.500-3.500 8.900 0 12.400"/>',ticket:'<path d="M3 7h18v3.500a1.500 1.500 0 000 3V17H3v-3.500a1.500 1.500 0 000-3zM14.500 7v10"/>',spa:'<path d="M12 20c-5 0-9-3-9-8 3 0 5 1 6.500 2.500C9 10.500 10 7 12 4c2 3 3 6.500 2.500 10.500C16 13 18 12 21 12c0 5-4 8-9 8z"/>',hill:'<path d="M3 19l6-11 4 7 2.500-4L21 19z"/>',wave:'<path d="M3 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',note:'<path d="M9 18V5.500L19 3v12.500"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="15.500" r="2.500"/>',dice:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.500 8.500h.1M15.500 8.500h.1M12 12h.1M8.500 15.500h.1M15.500 15.500h.1"/>',gym:'<path d="M3 12h1.500M19.500 12H21M4.500 8.500v7M7.500 6.500v11M16.500 6.500v11M19.500 8.500v7M7.500 12h9"/>',temple:'<path d="M3 9c4 0 7-2 9-5 2 3 5 5 9 5M6 9v11M18 9v11M3.500 20h17M10 20v-6h4v6"/>',people:'<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20a6.500 6.500 0 0113 0M16 5a3.500 3.500 0 010 6.500M18 14.500a6.500 6.500 0 013.500 5.500"/>',cam:'<path d="M4 7.500h3.500L9 5h6l1.500 2.500H20a1 1 0 011 1V18a1 1 0 01-1 1H4a1 1 0 01-1-1V8.500a1 1 0 011-1z"/><circle cx="12" cy="13" r="3.500"/>',pick:'<path d="M12 21v-7M12 14c0-4-5-3-5-8M12 14c0-4 5-3 5-8M4.500 8L7 5.500 9.500 8M14.500 8L17 5.500 19.500 8"/>',nav:'<path d="M20.500 3.500L3.500 10.500l7 3 3 7z"/>',flag:'<path d="M5 21V4M5 4h12l-2.500 4L17 12H5"/>',star:'<path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/>',mic:'<rect x="9" y="2.5" width="6" height="11.500" rx="3"/><path d="M5.500 11a6.500 6.500 0 0013 0M12 17.500V21M8.500 21h7"/>',pic:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.500" cy="9.500" r="1.500"/><path d="M4 18l5.500-5.500 3.500 3.500 3-3 4.500 4.500"/>',over:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 2v5M16 2v5M8 15h5"/>',back:'<path d="M15 5l-7 7 7 7"/>',go:'<path d="M9 5l7 7-7 7"/>',home:'<path d="M3 11l9-8 9 8M5 9.5V21h14V9.5M10 21v-6h4v6"/>',plan:'<path d="M5 4v16M5 6h6M5 12h12M5 18h9"/><circle cx="5" cy="6" r="1.5"/><circle cx="5" cy="12" r="1.5"/><circle cx="5" cy="18" r="1.5"/>',near:'<path d="M12 21s7-6.2 7-11.5a7 7 0 10-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',split:'<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6"/>',tool:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V4h8v3M3 13h18"/>',plus:'<path d="M12 5v14M5 12h14"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',share:'<path d="M12 15V3M8 7l4-4 4 4M5 12v8h14v-8"/>',down:'<path d="M6 9l6 6 6-6"/>',map:'<path d="M9 4L3 6.5v13L9 17l6 2.5 6-2.5V4l-6 2.500zM9 4v13M15 6.500v13"/>',phone:'<path d="M6 3h4l1.500 5-2.500 1.500a12 12 0 005.500 5.500L16 12.500l5 1.500v4a2 2 0 01-2 2A16 16 0 014 5a2 2 0 012-2z"/>',shield:'<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM8.500 12l2.500 2.500 4.500-5"/>',sos:'<path d="M12 3l10 18H2zM12 10v5M12 18v.1"/>',money:'<path d="M4 8h15l-4-4M20 16H5l4 4"/>',talk:'<path d="M4 5h16v11H9l-5 4z"/>',bag:'<path d="M5 8h14l1 13H4zM9 8V6a3 3 0 016 0v2"/>',edit:'<path d="M4 20l1-5L16 4l4 4L9 19z"/>',gps:'<circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>'};
Object.assign(I,{list:'<path d="M9 6h11M9 12h11M9 18h11M4.500 6h.1M4.500 12h.1M4.500 18h.1"/>',more:'<g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></g>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',walk:'<circle cx="13" cy="4.500" r="1.800"/><path d="M8 21l2.500-6 3 2.200L14.500 21M10.500 15l1.200-6.500L8.500 10 7.500 13M11.700 8.500h1.800l2 3.500 2.500 1"/>',route:'<circle cx="6" cy="18.500" r="2.300"/><circle cx="18" cy="5.500" r="2.300"/><path d="M8.300 18.500H15a3.250 3.250 0 000-6.500H9a3.250 3.250 0 010-6.500h6.700"/>',spark:'<path d="M10.500 4l1.900 5.100L17.500 11l-5.100 1.900L10.500 18l-1.900-5.100L3.500 11l5.100-1.900zM18.500 15l1 2.500 2.500 1-2.500 1-1 2.500-1-2.500-2.500-1 2.500-1z"/>',check:'<path d="M5 12.500l4.500 4.500L19 7.500"/>',swap:'<path d="M8 20V4M8 4L4.500 7.500M8 4l3.500 3.500M16 4v16M16 20l-3.500-3.500M16 20l3.500-3.500"/>',doc:'<path d="M6 3h9l4 4v14H6zM9.500 8H13M9.500 12h6M9.500 16h6"/>'});
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const KIND={a:'景點',f:'餐廳',c:'咖啡甜點',s:'購物市集',h:'住宿',t:'交通',o:'活動'};
const TYPE={japanese_restaurant:'日式',chinese_restaurant:'中式',sushi_restaurant:'壽司',ramen_restaurant:'拉麵',barbecue_restaurant:'燒烤',italian_restaurant:'義式',korean_restaurant:'韓式',taiwanese_restaurant:'台菜小吃',seafood_restaurant:'海鮮',steakhouse:'牛排',thai_restaurant:'泰式',vietnamese_restaurant:'越式',indian_restaurant:'印度',vegetarian_restaurant:'素食',vegan_restaurant:'純素',breakfast_and_brunch_restaurant:'早午餐',fast_food_restaurant:'速食',french_restaurant:'法式',pizza_restaurant:'披薩',burger_restaurant:'漢堡',chicken_restaurant:'炸雞・雞肉',fondue_restaurant:'火鍋',dumpling_restaurant:'餃子',dim_sum_restaurant:'點心',buffet_restaurant:'吃到飽',food_truck_stand:'小吃攤',food_court:'美食街',bar:'酒吧',pub:'酒館',sake_bar:'居酒屋',cocktail_bar:'調酒吧',wine_bar:'葡萄酒吧',cafe:'咖啡館',coffee_shop:'咖啡',bakery:'麵包烘焙',dessert_shop:'甜點',ice_cream_shop:'冰品',shaved_ice_shop:'刨冰',tea_room:'茶館',bubble_tea_shop:'手搖飲',smoothie_juice_bar:'果汁',diner:'餐館',asian_restaurant:'亞洲料理',american_restaurant:'美式',park:'公園',national_park:'國家公園',historic_site:'景點',buddhist_place_of_worship:'寺廟',hindu_place_of_worship:'印度廟',christian_place_of_worship:'教堂',roman_catholic_place_of_worship:'教堂',muslim_place_of_worship:'清真寺',place_of_worship:'廟宇',mountain:'山景',shrine:'神社・廟',art_gallery:'藝廊',monument:'紀念地標',beach:'海灘',museum:'博物館',history_museum:'博物館',art_museum:'美術館',science_museum:'科學館',cultural_center:'文化館',hiking_trail:'步道',hot_springs:'溫泉',lake:'湖景',waterfall:'瀑布',amusement_park:'樂園',water_park:'水上樂園',botanical_garden:'花園',garden:'花園',zoo:'動物園',petting_zoo:'牧場',aquarium:'水族館',castle:'城堡',palace:'宮殿',lighthouse:'燈塔',observatory:'觀景台',nature_reserve:'自然保護區',wildlife_sanctuary:'生態園區',visitor_center:'遊客中心',theatre_venue:'劇場',stadium:'球場',street_art:'街頭藝術',sculpture_statue:'雕像',island:'島嶼',forest:'森林',cave:'洞穴',pier:'碼頭',shopping_mall:'商場',department_store:'百貨',night_market:'夜市',farmers_market:'市場',market:'市場',flea_market:'市集',seafood_market:'漁市場',souvenir_store:'伴手禮',outlet_store:'Outlet',hotel:'飯店',bed_and_breakfast:'民宿',inn:'旅館',hostel:'青年旅館',resort:'度假村',motel:'汽車旅館',campground:'露營區',lodging:'住宿'};
const tname=(t,k)=>TYPE[t]||KIND[k];
/* ── 狀態 ── */
const LS={get(k,d){try{return JSON.parse(localStorage.getItem('jtz.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('jtz.'+k,JSON.stringify(v));return true}catch{return false}}};
let trips=LS.get('trips',{}),cur=LS.get('cur',null),tab='home',hub=LS.get('hub',true),day=0,db=null,saveWarned=false;
let IDX=null;const shard={};
/* 收藏：跟行程分開存，每一趟都用得到 */
let saved=LS.get('saved',[]);
const keepSaved=()=>{if(!LS.set('saved',saved))toast('這個瀏覽器不讓存檔');navigator.storage?.persist?.().catch(()=>{})};
const savedNear=(at,r)=>saved.filter(x=>x.lat!=null).map(x=>({...x,alt:'',sc:320,sv:1,d:dist(at.lat,at.lon,x.lat,x.lon)})).filter(x=>x.d<=r);
const savedIn=c=>saved.filter(x=>x.city===c.id||x.lat!=null&&dist(c.lat,c.lon,x.lat,x.lon)<=c.r);
const isSaved=p=>saved.find(x=>x.n===p.n&&(x.lat==null||p.lat==null||dist(x.lat,x.lon,p.lat,p.lon)<.5));
/* 把收藏併進附近的清單：收錄過的標記起來，沒收錄的補進去 */
const withSaved=(A,at,r)=>{const S=savedNear(at,r),out=A.map(p=>{const i=S.findIndex(x=>x.n===p.n&&dist(x.lat,x.lon,p.lat,p.lon)<.5);if(i<0)return p;const x=S.splice(i,1)[0];return{...p,k:x.k,sv:1,sc:p.sc+300,url:x.url}});return[...out,...S]};
const near={k:'a',r:3,q:'',sort:'best',at:null,n:30,slot:null,map:false};
let rates=LS.get('rates',null);
// 內建匯率（1 單位外幣＝多少台幣），有網路時改抓最新
const BASE={date:'2026-12-24',r:{TWD:1,USD:32.985,JPY:.20376,KRW:.02474,THB:.973,VND:.0012691,SGD:25.4063,MYR:7.9386,IDR:.0017978,PHP:.51604,HKD:4.2081,MOP:4.0856,KHR:.0081066,LAK:.0014671}};
const T=()=>trips[cur];
const live=a=>(a||[]).filter(x=>!x.del);
const city=id=>IDX.cities.find(c=>c.id===id)||IDX.cities[0];
const cityOf=(t,d)=>city(t.dc?.[d]||t.city);
const tzOf=c=>CITYTZ[c.id]||CC[c.cc].tz;
const rate=c=>T()?.rate?.[c]||rates?.r?.[c]||BASE.r[c]||1;
const fmt=n=>Math.round(n).toLocaleString('zh-TW');
const pd=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const ds=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const dayDate=(t,i)=>{const d=pd(t.start);d.setDate(d.getDate()+i);return d};
const WK='日一二三四五六';
const md=d=>`${d.getMonth()+1}/${d.getDate()}`;
const mins=s=>{const[a,b]=(s||'0:0').split(':');return a*60+ +b};
const hm=m=>`${String(Math.floor(m/60)%24).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
const dur=m=>(m>=60?Math.floor(m/60)+' 小時':'')+(m%60?` ${m%60} 分`:'');
const zone=tz=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return{d:`${p.year}-${p.month}-${p.day}`,t:`${p.hour}:${p.minute}`}};
const dist=(a,b,c,d)=>{const r=Math.PI/180;return 12742*Math.asin(Math.sqrt(Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2))};
const km=d=>d<1?Math.round(d*100)*10+' 公尺':d.toFixed(1)+' 公里';
const gmap=(n,x='')=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent((n+' '+x).trim());
const gdir=(a,b)=>`https://www.google.com/maps/dir/?api=1&origin=${a.lat},${a.lon}&destination=${b.lat},${b.lon}`;
// 整天路線：Google 地圖網址最多帶 9 個中途點
const gday=P=>{const q=x=>encodeURIComponent((x.n+' '+(x.ad||'')).trim()),m=P.slice(1,-1).slice(0,9);return`https://www.google.com/maps/dir/?api=1&origin=${q(P[0])}&destination=${q(P.at(-1))}`+(m.length?'&waypoints='+m.map(q).join('%7C'):'')};
const gsearch=q=>'https://www.google.com/search?q='+encodeURIComponent(q);
const ext=(h,l,c='btn')=>`<a class="${c}" href="${esc(h)}" target="_blank" rel="noopener">${l}</a>`;
let tt;function toast(s){const e=$('#toast');e.textContent=s;
  // 視窗開著時，要重新顯示一次才會疊在視窗上面
  try{if(e.matches(':popover-open'))e.hidePopover();e.showPopover()}catch{}
  e.classList.add('on');hideToast(2600)}
function hideToast(ms){clearTimeout(tt);tt=setTimeout(()=>{const e=$('#toast');e.classList.remove('on');tt=setTimeout(()=>{e.textContent=''},250)},ms)}
async function copy(s,m='已複製'){try{await navigator.clipboard.writeText(s);toast(m)}catch{openDlg(`<div class="in"><div class="hd"><h2>長按文字複製</h2>${X}</div><textarea id="cp" rows="9" readonly style="margin-top:12px">${esc(s)}</textarea></div>`);$('#cp').select()}}
/* ── 合併與儲存 ── */
const LISTS=['items','exp','pack','members'];
function merge(a,b){if(!a)return b;if(!b)return a;const n=(b.u||0)>(a.u||0)?b:a,o={...n};
  for(const k of LISTS){const m=new Map();for(const x of[...(a[k]||[]),...(b[k]||[])]){const y=m.get(x.id);if(!y||(x.u||0)>(y.u||0))m.set(x.id,x)}o[k]=[...m.values()]}return o}
const okTrip=t=>t&&typeof t==='object'&&/^[a-z0-9]{6,24}$/.test(t.id||'')&&typeof t.name==='string'&&/^\d{4}-\d\d-\d\d$/.test(t.start||'')&&t.days>=1&&t.days<=60&&LISTS.every(k=>Array.isArray(t[k]))&&LISTS.every(k=>t[k].every(x=>x&&typeof x.id==='string'))&&!(IDX&&!IDX.cities.some(c=>c.id===t.city));
const pend=new Set();let writing=false;
async function flush(){if(writing||!db)return;writing=true;
  while(pend.size){const id=[...pend][0];pend.delete(id);const t=trips[id];if(!t)continue;try{await db.doc('trips/'+id).set(JSON.parse(JSON.stringify(t)))}catch(e){if(!saveWarned){saveWarned=true;toast('雲端同步失敗，行程仍存在這台裝置')}break}}writing=false}
let ft;function save(t=T(),top){if(!t)return;if(top!==false)t.u=Date.now();if(!LS.set('trips',trips)&&!db)toast('這個瀏覽器不讓存檔，請先用「分享」備份');LS.set('cur',cur);pend.add(t.id);clearTimeout(ft);ft=setTimeout(flush,500)}
function put(list,o){const t=T();o.u=Date.now();if(!o.id){o.id=uid();t[list].push(o)}else{const i=t[list].findIndex(x=>x.id===o.id);i<0?t[list].push(o):t[list][i]=o}save()}
const kill=(list,id)=>{const o=T()[list].find(x=>x.id===id);const old={...o};put(list,{id,del:1});return old};
/* ── 地點資料 ── */
const load=f=>shard[f]||(shard[f]=fetch('data/'+f+'.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(a=>a.map(x=>({n:x[0],alt:x[1],k:x[2],t:x[3],lat:x[4],lon:x[5],ad:x[6],ph:x[7],web:x[8],sc:x[9],x:x[10]}))).catch(e=>{delete shard[f];throw e}));
let PICKS=null;
function picks(){return PICKS||(PICKS=IDX.cities.flatMap(c=>c.pick.map(p=>({n:p[0],alt:p[1],k:p[2],t:p[3],lat:p[4],lon:p[5],ad:p[6]||'',ph:p[7]||'',web:p[8]||'',sc:220,star:1,city:c.id}))))}
const xHtml=x=>x?`${WEB&&x.i?`<img src="${esc(x.i)}" alt="" loading="lazy" referrerpolicy="no-referrer" style="width:100%;max-height:240px;object-fit:cover;border-radius:14px;margin-top:12px">`:''}<p class="xd desc" style="margin-top:12px">${esc(x.d)}</p>${x.t?`<p style="margin-top:10px"><b>開放時間</b>　${esc(x.t)}</p>`:''}${x.f?`<p style="margin-top:6px"><b>票價</b>　${esc(x.f)}</p>`:''}<p class="mute sm" style="margin-top:6px">觀光署資料${x.u?'，'+esc(x.u.replace('-',' 年 '))+' 月更新':''}</p>`:'';
async function places(lat,lon,r){const d=r/111,e=d/Math.cos(lat*Math.PI/180);
  const fs=IDX.tw.filter(b=>b[1]<=lat+d&&b[3]>=lat-d&&b[2]<=lon+e&&b[4]>=lon-e).map(b=>b[0]);
  for(const c of IDX.cities)if(c.cc!=='TW'&&dist(lat,lon,c.lat,c.lon)<c.r+r)fs.push(c.id);
  const got=await Promise.allSettled(fs.map(load));if(fs.length&&got.every(x=>x.status==='rejected'))throw new Error('load');
  const st=picks().filter(p=>dist(lat,lon,p.lat,p.lon)<=r),out=[...st];
  const same=(p,s)=>Math.abs(p.lat-s.lat)<.003&&Math.abs(p.lon-s.lon)<.003&&(p.n===s.n||p.n===s.alt||p.n.startsWith(s.n)&&p.n.length<s.n.length+3);
  const nz=s=>s.replaceAll('臺','台').replace(/[\s()（）]/g,''),off=(p,s)=>Math.abs(p.lat-s.lat)<.012&&Math.abs(p.lon-s.lon)<.012&&(nz(p.n)===nz(s.n)||nz(p.n).endsWith(nz(s.n))&&nz(p.n).length<nz(s.n).length+5);
  for(const g of got)if(g.status==='fulfilled')for(const p of g.value){if(Math.abs(p.lat-lat)>d||Math.abs(p.lon-lon)>e)continue;if(dist(lat,lon,p.lat,p.lon)>r)continue;const s=st.find(s=>same(p,s)||p.x&&p.k===s.k&&off(p,s));if(s){if(p.x&&!s.x){s.x=p.x;s.ad||=p.ad;s.ph||=p.ph;s.web||=p.web}continue}out.push(p)}
  return out.map(p=>({...p,d:dist(lat,lon,p.lat,p.lon)}))}
const rank=(p,r)=>p.sc-(p.d/Math.max(r,.5))*45;
/* ── 匯率、天氣（只有架在自己網址時才連得到外部服務）── */
async function online(){if(!WEB)return;
  try{const q=Object.keys(CUR).filter(c=>c!=='TWD');const r=await fetch('https://api.frankfurter.dev/v2/rates?base=twd&quotes='+q.join(',').toLowerCase());if(!r.ok)throw 0;const a=await r.json();const o={TWD:1};for(const x of a)if(x.rate>0)o[x.quote]=1/x.rate;if(Object.keys(o).length>3){rates={date:a[0].date,r:o};LS.set('rates',rates)}}catch{}}
/* 天氣存三小時，沒有網路時先給上次查到的 */
const wx=LS.get('wx',{});async function weather(c){if(!WEB)return null;const o=wx[c.id];if(o&&Date.now()-o.at<108e5)return o.d;try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16`);if(!r.ok)throw 0;const d=(await r.json()).daily;wx[c.id]={at:Date.now(),d};LS.set('wx',wx);return d}catch{return o?.d||null}}
const WX=c=>c<2?'晴':c<3?'多雲':c===3?'陰':c<50?'有霧':c<68?'下雨':c<78?'下雪':c<83?'陣雨':c<87?'陣雪':'雷雨';
async function showWx(el,c,date){const w=await weather(c);if(!w||!el.isConnected)return;const i=w.time.indexOf(date);if(i<0)return;el.textContent=`${WX(w.weather_code[i])} ${Math.round(w.temperature_2m_min[i])}–${Math.round(w.temperature_2m_max[i])}° 降雨 ${w.precipitation_probability_max[i]??'–'}%`}
/* ── 畫面 ── */
const TABS=[['home','總覽','over'],['plan','行程','plan'],['near','附近','near'],['split','分帳','split'],['tool','工具','tool']];
let map=null,tick=null,dirty=false,popping=false,leaving=false,daysX=0;
const HIST=WEB&&!window.claude;
const push=s=>{try{history.pushState(s,'')}catch{}};
function setHub(v){hub=v;LS.set('hub',v)}
function go(t){closeDlg();tab=t;if(hub&&T()){setHub(false);if(HIST)history.state?.dlg?history.replaceState({trip:1},''):push({trip:1})}scrollTo(0,0);render()}
function goHub(){const s=HIST&&history.state;if(s?.trip){leaving=true;setTimeout(()=>{if(leaving){leaving=false;setHub(true);render()}},700);return history.go(s.dlg?-2:-1)}setHub(true);scrollTo(0,0);render()}
/* iPhone 從左邊往右滑、Android 按返回：有視窗就先關視窗，沒有才回主頁。
   視窗打開時在瀏覽紀錄多放一格 dlg，用按鈕關掉時再把那一格退掉 */
if(HIST)addEventListener('popstate',e=>{const d=$('#dlg'),s=e.state;
  if(popping){popping=false;if(!hub&&T()&&!s?.trip)push({trip:1});if(d.open)push({...history.state,dlg:1});return}
  if(d.open&&!leaving){if(!dirty)return closeDlg();dirty=false;push({...s,dlg:1});return toast('內容還沒存，再返回一次就會關掉')}
  leaving=false;if(s?.dlg)return history.back();
  const h=!(s?.trip&&T());if(h!==hub){closeDlg();setHub(h);scrollTo(0,0);render()}});
const isDemo=t=>t.demo||t.name.endsWith('（範例）');
const backBtn=()=>`<button class="btn back" data-a="hub">${ic('back')}主頁</button>`;
function render(){if(map){map.remove();map=null}clearInterval(tick);
  const t=T();if(!t&&!hub)setHub(true);$('#tabs').hidden=hub;document.body.classList.toggle('hub',hub);
  if(hub)return welcome();
  day=Math.min(day,t.days-1);
  $('#tabs').innerHTML=TABS.map(([k,n,i])=>`<button data-tab="${k}" ${tab===k?'aria-current="page"':''}>${ic(i)}${n}</button>`).join('');
  ({home,plan,near:nearV,split,tool})[tab]();
  /* 天數多的時候，選到的那一天要看得到 */
  const B=$('#view .days'),b=B&&$('[aria-pressed=true]',B);if(b)B.scrollLeft=Math.max(b.offsetLeft+b.offsetWidth+30-B.clientWidth,Math.min(daysX,b.offsetLeft-30))}
WIDE.addEventListener?.('change',()=>{if(!$('#dlg').open&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)&&IDX)render()});
const scene=`<svg class="sc1" viewBox="0 0 300 150" preserveAspectRatio="xMaxYMax meet" aria-hidden="true"><circle cx="236" cy="40" r="27" fill="#fff" opacity=".9"/><path d="M0 150l62-48 34 20 58-62 62 58 38-26 46 34v24z" fill="#f29d38"/><path d="M154 60l-24 26 17-4 9 10 11-12 15 7z" fill="#fff" opacity=".85"/></svg><svg class="sc2" viewBox="0 0 800 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 16c120-22 220-10 340 0s260 0 460-14v58H0z" fill="#1c8a7c"/><path d="M0 28c180-16 300 8 460 2s230-14 340-8v38H0z" fill="#0b5d63"/><path d="M0 44c140-8 240 6 400 2s280-10 400-4v18H0z" fill="#08484f"/></svg><svg class="sc3" viewBox="518 212 80 80" aria-hidden="true"><path d="M520 268h76l-13 21h-50z" fill="#d93a20"/><path d="M555 266v-52l34 44z" fill="#fff"/><path d="M549 266v-40l-22 34z" fill="#ffe7a3"/></svg>`;
const autoName=(id,n)=>city(id).zh.replace(/[市縣]$/,'')+(n>1?` ${n} 天 ${n-1} 夜`:'一日遊');
function welcome(){const now=ds(new Date()),end=t=>ds(dayDate(t,t.days-1)),A=Object.values(trips).filter(t=>!t.gone);
  const L=[...A.filter(t=>end(t)>=now).sort((a,b)=>a.start.localeCompare(b.start)),...A.filter(t=>end(t)<now).sort((a,b)=>b.start.localeCompare(a.start))];
  const when=t=>{const d=Math.round((pd(t.start)-pd(now))/864e5);return end(t)<now?'已結束':d>0?`再 ${d} 天`:'旅途中'};
  $('#view').innerHTML=`<section class="hero pad ${L.length?'low':'first'}">${scene}<div class="in"><h1 class="big">揪團走</h1>${L.length?'':'<p class="lead"><span>排好幾點到幾點，</span><span>空檔就看附近吃什麼、玩什麼。</span></p>'}</div></section>
<div class="pad hubw">${L.length?`<section class="sec"><h2>我的行程</h2><ul class="trips">${L.map(t=>`<li><button data-t="${esc(t.id)}"><span class="grow"><strong>${esc(t.name)}</strong><span class="sm mute" style="display:block">${md(dayDate(t,0))}${t.days>1?' 到 '+md(dayDate(t,t.days-1)):''}・${live(t.items).filter(x=>!nightsOf(x)).length} 站・${live(t.members).length} 人</span></span><span class="tag when">${when(t)}</span>${ic('go')}</button>${isDemo(t)?`<button class="off" data-a="offdemo" data-id="${esc(t.id)}">移除範例</button>`:''}</li>`).join('')}</ul></section>`:''}
<section class="sec stack"><button class="btn main full tall" data-a="new">${ic('plus')}建立${L.length?'新':''}行程</button>${smartBtn('full').replace('截圖','截圖建立行程')}</section>
<section class="sec"><div class="svrow"><button class="grow" data-a="saved">${ic('star')}<span class="grow"><strong>收藏的地方</strong><span class="sm mute">${saved.length?`${saved.length} 個，排行程時會先建議`:'想去的先存起來'}</span></span></button><button class="btn" data-a="saveadd">${ic('plus')}加收藏</button></div></section>
<div class="lks">${A.some(isDemo)?'':'<button class="lnk" data-a="demo">看範例行程</button>'}<button class="lnk" data-a="import">匯入朋友的行程</button>${WEB&&!APP?'<button class="lnk" data-a="install">裝到手機</button>':''}</div>
<p class="mute sm foot">收錄全台灣約 ${fmt(IDX.total.tw/1e4)} 萬個地點，以及日、韓、泰、越、星馬、印尼、菲律賓、港澳、柬埔寨、寮國共 ${IDX.cities.filter(c=>c.cc!=='TW').length} 個旅遊城市。</p></div>`;
  $$('.trips [data-t]').forEach(b=>b.onclick=()=>{if(cur!==b.dataset.t){cur=b.dataset.t;day=0;near.at=null;near.slot=null;LS.set('cur',cur)}go('home')})}
function items(t,d){return live(t.items).filter(x=>x.day===d).sort((a,b)=>mins(a.t1)-mins(b.t1)||mins(a.t2)-mins(b.t2))}
/* 當天真的要去的站。住宿的入住時間有彈性，不算進重疊、空檔和順路 */
const visits=(t,d)=>items(t,d).filter(x=>!nightsOf(x));
/* ── 每一站：圖示、餐別、怎麼去 ── */
const dirTo=(n,a='')=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent((n+' '+a).trim());
const icoOf=v=>`<span class="ico${v.l||v.tbd?' eat':''}">${ic(v.i)}</span>`;
const subOf=(x,v)=>v.tbd?'還沒選餐廳':v.pick?'還沒決定，先選一個：':v.q&&v.l?'還沒選店家':'';
/* 帶路、開 Google 地圖；還沒有店家的先挑一家。near 是前一個有位置的站 */
function goBtns(x,c,near){const v=look(x),id=esc(x.id),at=near&&near.lat!=null&&!near.cc?near.n+'附近 ':c.zh+' ';
  if(v.pick)return x.alts.map((a,j)=>`<button class="btn" data-a="choose" data-id="${id}" data-j="${j}">${esc(a.n)}</button>`).join('');
  if(v.q)return`<button class="btn main" data-a="pickshop" data-id="${id}">${ic('near')}${v.tbd?'選餐廳':v.l?'選店家':v.q==='住宿'?'選住宿':'選地點'}</button>${ext(gmap(at+v.q),ic('map')+'Google 地圖','btn glink')}`;
  if(v.to)return ext(dirTo(v.to,x.ad||(x.k==='t'?'':c.zh)),ic('nav')+'怎麼去','btn go')+ext(gmap(v.to,x.ad||(x.k==='t'?'':c.zh)),ic('map')+'Google 地圖','btn glink');
  return v.ask?ext(gmap(x.n,c.zh),ic('map')+'Google 地圖','btn glink'):''}
const before=(L,i)=>L.slice(0,i).filter(y=>y.lat!=null).at(-1)||L.slice(i+1).find(y=>y.lat!=null)||null;
/* ── 總覽：下一站、還沒處理的事、每一天 ── */
function todos(t,from=0){const need=[],pick=[],nights=[],empty=[],N=L=>L.map(d=>d+1).join('、');
  for(let d=from;d<t.days;d++){if(!visits(t,d).length)empty.push(d);if(d<t.days-1&&!stayOn(t,d))nights.push(d);
    for(const x of items(t,d)){const v=look(x),o={n:x.n,a:'item',id:x.id};if(x.bk==='need')need.push({...o,i:'ticket',s:`第 ${d+1} 天・還沒訂`});else if(v.pick)pick.push({...o,i:v.i,s:`第 ${d+1} 天・還沒決定去哪個`});else if(v.tbd||v.q&&v.l)pick.push({...o,i:v.i,s:`第 ${d+1} 天・還沒選${v.tbd?'餐廳':'店家'}`})}}
  return[...need,...pick,...(nights.length?[{i:'bed',n:`第 ${N(nights)} 晚住哪裡`,s:'還沒填住宿',a:'staynight',id:nights[0]}]:[]),...(empty.length?[{i:'plan',n:`第 ${N(empty)} 天還沒排`,s:'可以幫你自動排',a:'goday',id:empty[0]}]:[])]}
function dayCard(t,d,on){const L=visits(t,d),D=dayDate(t,d),s=staysOn(t,d).map(x=>x.n).join('、');
  return`<button class="dc" data-a="goday" data-id="${d}"><span class="dh"><b class="num">第 ${d+1} 天</b><span class="mute sm grow one">${md(D)}（${WK[D.getDay()]}）${esc(cityOf(t,d).zh)}</span>${on?'<span class="tag ok">今天</span>':''}${ic('go')}</span>${L.map(x=>`<span class="dl"><b class="num">${esc(x.t1)}</b><span class="one">${esc(x.n)}</span></span>`).join('')||'<span class="mute sm">還沒排，點進去可以自動排</span>'}${s?`<span class="dl mute">${ic('bed')}<span class="one">住 ${esc(s)}</span></span>`:''}</button>`}
let allTodo=false;
function home(){const t=T(),c0=cityOf(t,0),now=zone(tzOf(c0)),diff=Math.round((pd(t.start)-pd(now.d))/864e5),di=-diff;
  const on=di>=0&&di<t.days,over=di>=t.days,c=cityOf(t,on?di:0),z=zone(tzOf(c)),far=tzOf(c)!=='Asia/Taipei',abroad=t.dc&&Object.values(t.dc).some(i=>city(i).cc!=='TW')||city(t.city).cc!=='TW';
  let nx=null;if(!over)for(let d=on?di:0;d<t.days&&!nx;d++)nx=visits(t,d).find(x=>!(on&&d===di&&endOf(x)<=mins(z.t)))||(on&&d===di?stayOn(t,d):null);
  const head=over?'旅程結束':on?`第 ${di+1} 天`:`再 ${diff} 天出發`,bed=!!nx&&nightsOf(nx)>0,nowIn=nx&&!bed&&on&&nx.day===di&&mins(nx.t1)<=mins(z.t),D=over?[]:todos(t,on?di:0),V=allTodo?D:D.slice(0,4);
  const nxHtml=()=>{const v=look(nx),L=visits(t,nx.day);return`<button class="next" data-a="item" data-id="${esc(nx.id)}">${icoOf(v)}<span class="grow"><span class="tm">${bed?'今晚住':`<b class="num">${esc(nx.t1)}</b>${till(nx)}`}${v.l?`<span class="meal">${v.l}</span>`:''}</span><strong>${esc(nx.n)}</strong><span class="mute sm" style="display:block">${[bed?'':`第 ${nx.day+1} 天`,subOf(nx,v),nx.meet?'集合：'+esc(nx.meet):'',esc(nx.note)].filter(Boolean).join('・')}</span></span></button><div class="acts">${goBtns(nx,cityOf(t,nx.day),before(L,L.findIndex(x=>x.id===nx.id)))}${nx.lat!=null?`<button class="btn" data-a="nearitem" data-id="${esc(nx.id)}">${ic('near')}看附近</button>`:''}</div>`};
  $('#view').innerHTML=`<section class="hero pad low">${scene}<div class="in ${far?'ck':''}"><div class="row">${backBtn()}<button class="btn right" data-a="share">${ic('share')}分享</button></div><p class="trip">${esc(t.name)}</p><h1 class="big">${head}</h1><p class="lead">${md(dayDate(t,0))}（${WK[dayDate(t,0).getDay()]}）${t.days>1?'到 '+md(dayDate(t,t.days-1)):''}・${live(t.members).length} 人　<span id="wx"></span></p>${far?`<div class="clocks"><div><span>${esc(c.zh)}</span><b class="num" id="ck1"></b></div><div><span>台灣</span><b class="num" id="ck2"></b></div></div>`:''}</div></section>
<div class="pad split homev"><div>${isDemo(t)?`<div class="demo"><p>這是範例行程，可以隨意點看看。</p><div class="two"><button class="btn" data-a="hub">離開範例</button><button class="btn main" data-a="new">建立自己的行程</button></div></div>`:''}
<section class="sec"><h2>${over?'記得結帳':nowIn?'現在':'下一站'}</h2>${over?`<div class="acts"><button class="btn main" data-tab="split">${ic('split')}看分帳結算</button></div>`:nx?nxHtml():`<p class="mute">${live(t.items).length?'今天的行程都結束了。':'還沒有排行程。選幾個想去的地方，時間幫你排好。'}</p><div class="acts"><button class="btn main" data-a="goday" data-id="${on?di:0}">${ic('spark')}開始排行程</button>${smartBtn('')}</div>`}</section>
${D.length?`<section class="sec"><h2>還沒處理的事</h2><ul class="td">${V.map(x=>`<li><button data-a="${x.a}" data-id="${esc(x.id)}">${ic(x.i)}<span class="grow"><strong>${esc(x.n)}</strong><span class="sm mute">${x.s}</span></span>${ic('go')}</button></li>`).join('')}</ul>${D.length>V.length?`<button class="lnk" data-a="alltodo">還有 ${D.length-V.length} 件</button>`:''}</section>`:''}</div>
<div><section class="sec"><h2>每一天</h2><div class="dcs">${Array.from({length:t.days},(_,d)=>dayCard(t,d,on&&d===di)).join('')}</div></section>
<section class="sec"><h2>旅途中</h2><div class="quick ${abroad?'':'q3'}"><button data-a="eatnow">${ic('food')}附近吃</button><button data-a="exp">${ic('split')}記帳</button><button data-a="pack">${ic('bag')}行李</button>${abroad?`<button data-a="fx">${ic('money')}匯率</button><button data-a="phr">${ic('talk')}常用語</button>`:''}<button data-a="safe">${ic('shield')}報平安</button><button data-a="sos" style="color:var(--hot)">${ic('sos')}緊急</button><button data-a="smart">${ic('mic')}說・截圖</button></div></section></div></div>`;
  if(far){const ck=()=>{$('#ck1').textContent=zone(tzOf(c)).t;$('#ck2').textContent=zone('Asia/Taipei').t};ck();tick=setInterval(ck,10000)}
  if(!over)showWx($('#wx'),c,on?z.d:t.start)}
const daysBar=t=>`<div class="days">${Array.from({length:t.days},(_,i)=>{const d=dayDate(t,i);return`<button data-day="${i}" aria-pressed="${i===day}"><b class="num">第 ${i+1} 天</b>${md(d)}（${WK[d.getDay()]}）</button>`}).join('')}<button class="addd" data-a="addday" aria-label="加一天">${ic('plus')}</button></div>`;
/* 地圖：能連 OpenStreetMap 時有街道底圖，否則只畫相對位置 */
function drawMap(P,c,line,dots){const el=$('#map');if(!el||!window.L)return;map=L.map(el,{scrollWheelZoom:false,attributionControl:true,preferCanvas:true});map.attributionControl.setPrefix('Leaflet');
  if(WEB)L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> 貢獻者'}).addTo(map);
  else{const n=$('#mapn');if(n)n.textContent='這個版本顯示相對位置，沒有街道底圖。要看街道請點「Google 地圖」。'}
  const css=getComputedStyle(document.documentElement);const sea=getComputedStyle($('#tabs button[aria-current]')).color;
  for(const d of dots||[])L.circleMarker([d.lat,d.lon],{radius:3,stroke:false,fillColor:sea,fillOpacity:.35,interactive:false}).addTo(map);
  if(line&&P.length>1)L.polyline((Array.isArray(line)?line:P).map(p=>[p.lat,p.lon]),{color:sea,weight:3,dashArray:'2 8'}).addTo(map);
  for(const p of P){const m=L.marker([p.lat,p.lon],{icon:L.divIcon({className:'',html:`<div class="pin ${p.me?'me':''}" style="width:30px;height:30px">${esc(p.lab)}</div>`,iconSize:[30,30],iconAnchor:[4,30]}),title:p.n}).addTo(map);const d=document.createElement('div');d.textContent=p.n;m.bindTooltip(d,{direction:'top',offset:[10,-26]});if(!p.me){const a=document.createElement('a');a.href=gmap(p.n,p.ad);a.target='_blank';a.rel='noopener';a.textContent=p.n+'　開 Google 地圖';m.bindPopup(a,{offset:[10,-20]})}}
  if(P.length>1)map.fitBounds(P.map(p=>[p.lat,p.lon]),{padding:[36,36],maxZoom:16,animate:false});else map.setView(P.length?[P[0].lat,P[0].lon]:[c.lat,c.lon],P.length?15:12);}
function centre(){const t=T();if(near.at==='gps'&&near.gps)return near.gps;const x=near.at&&live(t.items).find(i=>i.id===near.at&&i.lat!=null);if(x)return x;const c=near.at&&IDX.cities.find(c=>c.id===near.at)||cityOf(t,day);return{lat:c.lat,lon:c.lon,n:c.zh+'市中心',city:c}}
const slotNow=()=>near.slot&&near.slotDay===day?near.slot:null;
/* 打字搜尋時先不分類別，免得在「景點」找不到咖啡店；再點分類才縮小 */
const anyKind=()=>near.all&&!!near.q.trim(),kindOn=k=>!anyKind()&&near.k===k,RANGE=[.5,1,3,10,30],wider=()=>RANGE.find(r=>r>near.r);
function nearV(){const t=T(),C=centre(),S=live(t.items).filter(x=>x.lat!=null).sort((a,b)=>a.day-b.day||mins(a.t1)-mins(b.t1)),c=cityOf(t,day);
  const val=near.at==='gps'?'gps':near.at&&S.some(x=>x.id===near.at)?near.at:(C.city||c).id;
  $('#view').innerHTML=`<div class="top pad flat"><div class="row">${backBtn()}<h1 class="grow">附近</h1>${segBtn(near.map?'map':'list','nv')}</div><div class="search"><select id="nat" aria-label="以哪裡為中心">${near.gps?'<option value="gps">我現在的位置</option>':''}<optgroup label="城市">${[...new Set([(C.city||c).id,t.city,...Object.values(t.dc||{})])].map(i=>`<option value="${esc(i)}">${esc(city(i).zh)}</option>`).join('')}<option value="_">換其他城市…</option></optgroup>${S.length?`<optgroup label="行程裡的地點">${S.map(x=>`<option value="${esc(x.id)}">第 ${x.day+1} 天 ${esc(x.n)}</option>`).join('')}</optgroup>`:''}</select><select id="nr" aria-label="範圍" class="slim" style="width:104px">${[[.5,'500 公尺'],[1,'1 公里'],[3,'3 公里'],[10,'10 公里'],[30,'30 公里']].map(([v,n])=>`<option value="${v}" ${near.r==v?'selected':''}>${n}</option>`).join('')}</select>${WEB?`<button class="btn icon" data-a="gps" aria-label="用我現在的位置">${ic('gps')}</button>`:''}</div>
</div><div class="chips stick pad" id="nk"><button data-a="savedhere">${ic('star')}收藏</button>${['a','f','c','s','h'].map(k=>`<button data-k="${k}" aria-pressed="${kindOn(k)}">${KIND[k]}</button>`).join('')}</div><div class="pad"><div class="search" style="margin-top:4px"><input id="nq" type="search" placeholder="店名、類型或路名" aria-label="搜尋附近" value="${esc(near.q)}"><select id="ns" aria-label="排序" class="slim" style="width:78px"><option value="best">推薦</option><option value="d" ${near.sort==='d'?'selected':''}>最近</option></select></div></div>
<div class="pad split nearv"><div class="side" ${near.map||WIDE.matches?'':'hidden'}><div id="map"></div><p class="mute sm" id="mapn" style="margin-top:6px"></p></div><div><div class="nch"><p class="mute sm grow" id="nc">尋找中…</p><div class="addto sm" id="na"></div></div><ul class="pl" id="pl"></ul></div></div>`;
  $('#nat').value=val;$('#nat').onchange=e=>{if(e.target.value==='_'){e.target.value=val;return cityDlg('看哪個城市附近？',id=>{near.at=id;near.r=10;nearV()})}near.at=e.target.value;if(city(near.at).id===near.at)near.r=Math.max(near.r,3);render()};
  $('#nk').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;near.k=b.dataset.k;near.all=false;near.n=30;marks();fill()};
  $('#nr').onchange=e=>{near.r=+e.target.value;near.n=30;fill()};$('#ns').onchange=e=>{near.sort=e.target.value;fill()};
  const marks=()=>$$('#nk [data-k]').forEach(x=>x.setAttribute('aria-pressed',kindOn(x.dataset.k)));
  let q;$('#nq').oninput=e=>{const had=!!near.q.trim();near.q=e.target.value;if(!had||!near.q.trim())near.all=true;near.n=30;marks();clearTimeout(q);q=setTimeout(fill,250)};
  fill()}
/* 按「加入」會放到哪一天、哪個空檔 */
function addTo(){const e=$('#na'),t=T(),g=slotNow();if(!e)return;
  e.innerHTML=g?`<span>加到第 ${day+1} 天 ${hm(g.a)}–${hm(g.b)}</span><button class="x sm" data-a="noslot" aria-label="不限這個空檔">${ic('x')}</button>`:t.days>1?`<label for="nd">加到</label><select id="nd" class="slim">${Array.from({length:t.days},(_,i)=>`<option value="${i}" ${i===day?'selected':''}>第 ${i+1} 天 ${md(dayDate(t,i))}</option>`).join('')}</select>`:'';
  if($('#nd'))$('#nd').onchange=x=>{day=+x.target.value;near.at||(C=>C!==cityOf(t,day).id&&render())($('#nat').value)}}
let fillNo=0;
async function fill(){const ul=$('#pl');if(!ul||!T())return;const no=++fillNo,C=centre();addTo();let A;try{A=await places(C.lat,C.lon,near.r)}catch{if(no===fillNo&&ul?.isConnected){$('#nc').innerHTML='地點資料讀不到，請檢查網路。 <button class="btn" data-a="refill">再試一次</button>';ul.innerHTML=''}return}
  if(no!==fillNo||!ul?.isConnected)return;const q=simp(near.q.trim()),had=new Map(live(T().items).map(x=>[x.n,x])),pins=near.map||WIDE.matches;
  A=withSaved(A,C,near.r);const any=anyKind(),hit=p=>{const s=simp(p.n);return rank(p,near.r)+(q?s===q?60:s.startsWith(q)?25:s.includes(q)?15:0:0)};let R=any?A:A.filter(p=>p.k===near.k);if(q)R=R.filter(p=>simp(p.n+' '+p.alt+' '+tname(p.t,p.k)+' '+p.ad).includes(q));
  R.sort(near.sort==='d'?(a,b)=>a.d-b.d:(a,b)=>hit(b)-hit(a));const V=R.slice(0,near.n);near.res=V;
  $('#nc').textContent=R.length?any?`找到 ${fmt(R.length)} 個`:`${fmt(R.length)} 個${KIND[near.k]}`:'';const W=wider();
  ul.innerHTML=V.map((p,i)=>`<li><div class="row"><h3 class="grow">${pins&&i<20?i+1+'. ':''}${ext(gmap(p.n,p.ad||C.city?.zh),esc(p.n),'nm')}</h3><button class="sv" data-sv="${i}" aria-pressed="${!!p.sv}" aria-label="收藏 ${esc(p.n)}">${ic('star')}</button></div>${p.alt&&p.alt!==p.n?`<p class="sm mute">${esc(p.alt)}</p>`:''}<p class="sm"><span class="tag">${esc(tname(p.t,p.k))}</span>${(x=>x?`<span class="tag ok">已排第 ${x.day+1} 天</span>`:'')(had.get(p.n))}${p.sv?'<span class="tag ok">收藏</span>':p.star?'<span class="tag ok">精選</span>':''}<span class="mute">${km(p.d)}${p.ad?'・'+esc(p.ad):''}</span></p>${p.x?.d?`<p class="sm desc">${esc(p.x.d)}</p>`:''}${p.x?.t?`<p class="sm one"><b>開放</b>　${esc(p.x.t)}</p>`:''}<div class="acts"><button class="btn main" data-p="${i}">${ic('plus')}加入</button><button class="btn" data-b="${i}">${p.k==='a'?'介紹・門票':p.k==='s'?'介紹・聯絡':'詳情・訂位'}</button>${ext(gmap(p.n,p.ad||C.city?.zh),ic('map')+'地圖')}</div></li>`).join('')+(R.length>near.n?'<li><button class="btn full" data-a="more">看更多</button></li>':'')+(R.length?'':`<li class="none"><p>${near.r<1?'500 公尺':near.r+' 公里'}內${q?`沒有「${esc(near.q.trim())}」`:'沒有收錄的'+KIND[near.k]}。</p><div class="acts">${W?`<button class="btn main" data-a="wider">找 ${W} 公里內</button>`:''}${ext(gmap(near.q.trim()||KIND[near.k],C.city?.zh||cityOf(T(),day).zh),ic('map')+'用 Google 地圖找')}</div></li>`);
  if(map){map.remove();map=null}if(pins)drawMap([{lat:C.lat,lon:C.lon,n:C.n,lab:'●',me:1},...V.slice(0,20).map((p,i)=>({...p,lab:i+1}))],C,false,R.slice(20,1500))}
/* 收藏、取消收藏；回傳現在是不是收藏 */
const cityAt=p=>{if(p.lat==null)return'';const b=IDX.cities.map(c=>({id:c.id,q:dist(c.lat,c.lon,p.lat,p.lon)/c.r})).sort((a,b)=>a.q-b.q)[0];return b.q<1.3?b.id:''};
function toggleSave(p){const o=isSaved(p),show=()=>{if(tab==='near'&&!hub)fill();const b=$('#ps');if(b){const on=!!isSaved(p);b.setAttribute('aria-pressed',on);$('span',b).textContent=on?'已收藏':'收藏'}};
  if(o){saved=saved.filter(x=>x!==o);keepSaved();show();undo('已取消收藏',()=>{saved.push(o);keepSaved();show()});return false}
  saved.push({id:uid(),n:p.n,k:p.k,city:p.city||cityAt(p)||cityOf(T(),day).id,lat:p.lat??null,lon:p.lon??null,ad:p.ad||'',ph:p.ph||'',web:p.web||'',url:'',note:'',u:Date.now()});keepSaved();show();toast('已收藏「'+p.n+'」');return true}
/* ── 分帳 ── pay:1 是還款，只影響誰欠誰，不算花費 */
function balances(t){const M=live(t.members),z=()=>Object.fromEntries(M.map(m=>[m.id,0])),b=z(),paid=z(),own=z();let sum=0;for(const e of live(t.exp)){const v=e.amt*rate(e.cur),F=(e.for||[]).filter(i=>i in b);if(!(e.by in b)||!F.length)continue;if(!e.pay){sum+=v;paid[e.by]+=v;for(const i of F)own[i]+=v/F.length}b[e.by]+=v;for(const i of F)b[i]-=v/F.length}return{b,sum,paid,own}}
function settle(b){const p=Object.entries(b).filter(x=>x[1]>.5).sort((a,b)=>b[1]-a[1]),n=Object.entries(b).filter(x=>x[1]<-.5).sort((a,b)=>a[1]-b[1]),o=[];let i=0,j=0;while(i<p.length&&j<n.length){const v=Math.min(p[i][1],-n[j][1]);if(v>=.5)o.push([n[j][0],p[i][0],v]);p[i][1]-=v;n[j][1]+=v;if(p[i][1]<.5)i++;if(n[j][1]>-.5)j++}return o}
const mem=(t,id)=>t.members.find(m=>m.id===id)?.n||'已移除';
function split(){const t=T(),{b,sum,paid,own}=balances(t),S=settle(b),E=live(t.exp).sort((a,b)=>(b.at||0)-(a.at||0)),M=live(t.members),amt=e=>`${esc(e.cur)} ${Number(e.amt).toLocaleString('zh-TW')}${e.cur!=='TWD'?`<span class="sm mute" style="display:block">約 NT$ ${fmt(e.amt*rate(e.cur))}</span>`:''}`;
  $('#view').innerHTML=`<div class="top pad"><div class="row">${backBtn()}<h1 class="grow">分帳</h1><button class="btn" data-a="members">${ic('people')}${M.length} 人</button></div></div><div class="pad split"><div><div class="pay"><span class="sm">總共花了</span><div class="num" style="font-size:34px">NT$ ${fmt(sum)}</div>${E.length?S.length?'':'<div>目前互不相欠</div>':`<div>${M.length>1?'記下第一筆，就會自動算誰該給誰多少':'先加同行的人，記帳時就會自動算誰該給誰'}</div>`}</div>
${S.length?`<ul class="list owe">${S.map(([a,c,v])=>`<li><span class="grow">${esc(mem(t,a))} 給 ${esc(mem(t,c))} <b class="num">NT$ ${fmt(v)}</b></span><button class="btn" data-a="paid" data-id="${esc(a)}" data-to="${esc(c)}" data-v="${v}">記已還</button></li>`).join('')}</ul>`:''}
${M.length<2?`<button class="btn full" data-a="members" style="margin-top:14px">${ic('people')}加同行的人</button>`:''}<button class="btn main full" data-a="exp" style="margin-top:${M.length<2?10:14}px">${ic('plus')}記一筆</button>${S.length?`<button class="btn full" data-a="copysplit" style="margin-top:10px">${ic('share')}把結算傳給大家</button>`:''}
${sum&&M.length>1?`<details class="rest"><summary>每個人花了多少</summary><table class="own"><thead><tr><th></th><th>先付了</th><th>該分攤</th></tr></thead><tbody>${M.map(m=>`<tr><th>${esc(m.n)}</th><td>${fmt(paid[m.id])}</td><td>${fmt(own[m.id])}</td></tr>`).join('')}</tbody></table></details>`:''}</div>
<div class="sec"><h2>明細</h2>${E.length?`<ul class="list">${E.map(e=>`<li><button data-a="${e.pay?'payback':'exp'}" data-id="${esc(e.id)}" class="grow" style="text-align:left"><strong>${esc(e.n)}</strong><span class="sm mute" style="display:block">${e.pay?`${esc(mem(t,e.by))} 還給 ${esc(mem(t,e.for[0]))}`:`${esc(mem(t,e.by))} 先付・${e.for.length} 人分`}</span></button><span style="text-align:right">${amt(e)}</span></li>`).join('')}</ul>`:'<p class="empty">還沒有任何花費。</p>'}</div></div>`}
/* ── 工具 ── */
let openTool='';
function tool(){const t=T(),c=cityOf(t,day),cc=CC[c.cc],cu=cc.cur==='TWD'?'JPY':cc.cur,P=live(t.pack),lang=cc.lang||'ja',R=rates||BASE;
  const det=(k,n,i,h)=>`<details data-d="${k}" ${openTool===k?'open':''}><summary>${ic(i)}${n}</summary><div>${h}</div></details>`;
  const cs=v=>Object.entries(CUR).map(([k,n])=>`<option value="${k}" ${k===v?'selected':''}>${n} ${k}</option>`).join('');
  const FX=()=>det('fx','匯率換算','money',`<div class="two"><label class="f">金額<input id="fa" type="number" inputmode="decimal" min="0" value="1000"></label><label class="f">幣別<select id="fc">${cs(cu)}</select></label></div><p class="num" id="fo" style="font-size:30px;margin-top:14px"></p><label class="f">自訂匯率（1 單位外幣等於多少台幣）<input id="fr" type="number" inputmode="decimal" step="any" min="0"></label><p class="mute sm" style="margin-top:8px">${esc(R.date)} 參考匯率${rates?'，來源 Frankfurter':''}。實際以銀行或刷卡匯率為準，自訂後分帳也會套用。</p>`),
  PHR=()=>det('phr','常用語（點一下放大給店員看）','talk',`<label class="f">語言<select id="pg">${[['ja','日文'],['ko','韓文'],['th','泰文'],['vi','越南文'],['ms','馬來文'],['id','印尼文'],['en','英文']].map(([k,n])=>`<option value="${k}" ${k===lang?'selected':''}>${n}</option>`).join('')}</select></label><div class="cards" id="pc" style="margin-top:12px"></div>`),
  SOS=()=>det('sos','緊急電話','sos',Object.values(CC).sort((a,b)=>(b===cc)-(a===cc)).slice(0,1).map(x=>sosHtml(x)).join('')+`<div class="acts"><button class="btn" data-a="sosall">看其他國家</button></div>`);
  $('#view').innerHTML=`<div class="top pad"><div class="row">${backBtn()}<h1 class="grow">工具</h1></div></div><div class="pad">
${det('trip','行程設定','edit',`<div class="acts"><button class="btn" data-a="edittrip">改名稱、日期、城市</button><button class="btn" data-a="members">管理成員</button><button class="btn" data-a="import">匯入行程</button><button class="btn hot" data-a="deltrip">刪除這趟行程</button></div>`)}
${det('pack',`行李清單（${P.filter(x=>x.ok).length}/${P.length}）`,'bag',`<ul class="list">${P.map(x=>`<li><label class="row grow"><input type="checkbox" data-pk="${esc(x.id)}" ${x.ok?'checked':''}><span class="${x.ok?'done':''}">${esc(x.n)}</span></label><button class="x" data-pd="${esc(x.id)}" aria-label="刪除 ${esc(x.n)}">${ic('x')}</button></li>`).join('')}</ul><form id="pf" class="search"><input id="pn" placeholder="加一項，例如泳衣" aria-label="行李項目"><button class="btn main">加入</button></form>`)}
${cc===CC.TW?SOS()+FX()+PHR():FX()+PHR()+SOS()}
${det('src','資料來源','map',`<p class="sm">讀連結標題：YouTube、Microlink。截圖辨識：Tesseract.js（Apache 2.0）；簡體轉繁體：OpenCC（MIT、Apache 2.0）。</p><p class="sm">景點、餐廳、住宿：${ext('https://overturemaps.org/','Overture Maps Foundation','')} 2026-12-16 版，含 Foursquare、Meta、Microsoft 等來源（CDLA-Permissive 2.0、Apache 2.0）。精選景點座標：© ${ext('https://www.openstreetmap.org/copyright','OpenStreetMap 貢獻者','')}（ODbL）。台灣景點與餐飲介紹：${ext('https://data.gov.tw/dataset/7777','交通部觀光署觀光資訊資料庫','')}（政府資料開放授權條款第 1 版）。部分台灣地址原本是英文，已用${ext('https://github.com/donma/taiwanaddresscityarearoadchineseenglishjson','中華郵政路名中英對照表','')}（MIT）自動轉成中文。${WEB?`天氣：${ext('https://open-meteo.com/','Open-Meteo','')}（CC BY 4.0）。`:''}海外急難專線：${ext('https://www.boca.gov.tw/cp-87-2121-7a5da-1.html','外交部領事事務局','')}。</p><p class="sm mute" style="margin-top:8px">開放資料沒有評價和即時營業狀況，偶爾會有歇業或位置偏差，出發前請用 Google 地圖再確認。</p>`)}
</div>`;
  $$('details').forEach(d=>d.ontoggle=()=>{if(d.open)openTool=d.dataset.d;else if(openTool===d.dataset.d)openTool=''});
  const f=()=>{const k=$('#fc').value,r=rate(k),a=+$('#fa').value||0;$('#fo').textContent=`約 NT$ ${(a*r)<100?(a*r).toFixed(1):fmt(a*r)}`};const g=()=>{$('#fr').value=+rate($('#fc').value).toPrecision(5);f()};g();$('#fa').oninput=f;$('#fc').onchange=g;$('#fr').onchange=e=>{const v=+e.target.value;t.rate={...t.rate};if(v>0)t.rate[$('#fc').value]=v;else delete t.rate[$('#fc').value];save();g()};
  const pc=()=>{const l=$('#pg').value;$('#pc').innerHTML=PH_ZH.map((z,i)=>`<button data-ph="${i}">${z}<small>${esc(PHRASE[l][i])}</small></button>`).join('')};pc();$('#pg').onchange=pc;
  $('#pc').onclick=e=>{const b=e.target.closest('[data-ph]');if(b)openDlg(`<div class="in"><div class="hd"><span>${PH_ZH[b.dataset.ph]}</span>${X}</div><p class="big-phrase" lang="${$('#pg').value}">${esc(PHRASE[$('#pg').value][b.dataset.ph])}</p></div>`)};
  $('#pf').onsubmit=e=>{e.preventDefault();const v=$('#pn').value.trim();if(!v)return;put('pack',{n:v});tool();$('#pn').focus()}}
const sosHtml=x=>`<h3 style="margin-top:10px">${x.n}</h3><ul class="list">${x.em.map(([a,b])=>`<li><span class="grow">${a}</span>${/或/.test(b)?`<b class="num">${b}</b>`:`<a class="btn hot num" href="tel:${b.replace(/\D/g,'')}">${b}</a>`}</li>`).join('')}${x===CC.TW?'':`${x.toll?`<li><span class="grow">外交部急難救助（當地免付費）</span><a class="num" href="tel:${x.toll.replace(/\D/g,'')}">${x.toll}</a></li>`:''}<li><span class="grow">外交部急難救助（付費）</span><a class="num" href="tel:+886800085095">+886-800-085-095</a></li>`}</ul>`;
/* ── 對話框 ── */
const X=`<button type="button" class="x" data-a="close" aria-label="關閉">${ic('x')}</button>`;
function openDlg(h){const d=$('#dlg');d.innerHTML=h;dirty=false;if(!d.open){d.showModal();if(HIST&&!popping&&!history.state?.dlg)push({...history.state,dlg:1})}const t=$('h2',d);if(t){t.tabIndex=-1;t.focus()}d.scrollTop=0}
const closeDlg=()=>$('#dlg').open&&$('#dlg').close();
const UNSAVED='內容還沒存。不要的話，按右上角的 ×';
{const d=$('#dlg');
  d.addEventListener('close',()=>{dirty=false;if(!HIST||leaving||popping||d.open||!history.state?.dlg)return;popping=true;history.back()});
  // 打到一半，不小心點到外面不會不見
  d.addEventListener('input',e=>{if(e.target.matches('textarea,input:not([type=search]):not([type=checkbox]):not([type=file])'))dirty=true});
  d.addEventListener('cancel',e=>{if(dirty){e.preventDefault();toast(UNSAVED)}});
  d.addEventListener('click',e=>{if(e.target===d)dirty?toast(UNSAVED):closeDlg()})}
function cityDlg(title,cb){const g={};for(const c of IDX.cities)(g[c.cc]??=[]).push(c);
  openDlg(`<div class="in"><div class="hd"><h2>${title}</h2>${X}</div><input id="cq" type="search" placeholder="輸入城市，例如京都" aria-label="搜尋城市" style="margin:12px 0"><div id="cl"></div></div>`);
  const f=()=>{const q=simp($('#cq').value.trim());$('#cl').innerHTML=['TW',...Object.keys(CC).filter(k=>k!=='TW')].map(k=>{const L=(g[k]||[]).filter(c=>!q||simp(c.zh+c.en+CC[k].n).includes(q));return L.length?`<h3 style="margin:14px 0 8px">${CC[k].n}</h3><div class="picks">${L.map(c=>`<button class="btn" data-c="${c.id}">${c.zh}</button>`).join('')}</div>`:''}).join('')||'<p class="empty">目前沒有收錄這個城市，先選最近的城市，再用自訂地點加行程。</p>'};f();$('#cq').oninput=f;
  $('#cl').onclick=e=>{const b=e.target.closest('[data-c]');if(b){closeDlg();cb(b.dataset.c)}}}
let draft=null;
const plusDay=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ds(d)};
/* 建立行程：先選去哪裡，再選日期；名稱不填就用「京都 3 天 2 夜」 */
const newDlg=()=>cityDlg('這次去哪裡？',id=>{draft={name:'',city:id,start:ds(new Date(Date.now()+7*864e5)),days:3,mem:''};tripDlg()});
function tripDlg(t){const n=draft||{name:t?.name||'',city:t?.city||'',start:t?.start||ds(new Date(Date.now()+7*864e5)),days:t?.days||3,mem:''};draft=null;
  const nameF=`<label class="f">行程名稱${t?'':'（可以不填）'}<input id="tn" ${t?'required':''} maxlength="40" value="${esc(n.name)}"></label>`;
  openDlg(`<form id="tf"><div class="hd"><h2>${t?'行程設定':'建立行程'}</h2>${X}</div>${t?nameF:''}<label class="f">${t?'主要城市':'去哪裡'}<button type="button" class="btn full" id="tc">${ic('near')}${n.city?esc(city(n.city).zh):'選擇城市'}<span class="chg">換</span></button></label><div class="two"><label class="f">開始日期<input id="ts" type="date" required value="${esc(n.start)}"></label><label class="f">結束日期<input id="te" type="date" required value="${plusDay(n.start,n.days-1)}"></label></div><p class="mute sm" id="tl" role="status" style="margin-top:8px"></p>${t?'':`${nameF}<label class="f">同行的人（分帳用，之後再加也可以）<input id="tm" placeholder="我、媽媽、小美" value="${esc(n.mem)}"></label>`}<button class="btn main full" style="margin-top:18px">${t?'儲存':'建立'}</button></form>`);
  const span=()=>{const a=$('#ts').value,b=$('#te').value;return a&&b?Math.round((pd(b)-pd(a))/864e5)+1:0};let len=n.days;
  const show=()=>{const d=span();$('#te').min=$('#ts').value;$('#tl').textContent=d<1?'結束日期要在開始日期之後':d===1?'當天來回':`共 ${d} 天 ${d-1} 夜`;$('#tl').style.color=d<1||d>60?'var(--hot)':'';if(d>60)$('#tl').textContent='一趟最多 60 天';if(!t)$('#tn').placeholder=n.city&&d>0?autoName(n.city,d):''};
  // 改開始日期時，結束日期跟著移，旅程長度不變
  $('#ts').onchange=()=>{if($('#ts').value)$('#te').value=plusDay($('#ts').value,len-1);show()};$('#te').onchange=()=>{const d=span();if(d>0)len=d;show()};show();
  const keep=()=>({name:$('#tn').value,city:n.city,start:$('#ts').value||n.start,days:span()||n.days,mem:$('#tm')?.value||''});
  $('#tc').onclick=()=>{const k=keep();cityDlg('主要去哪裡？',id=>{draft={...k,city:id};tripDlg(t)})};
  $('#tf').onsubmit=e=>{e.preventDefault();const k=keep();const days=span();if(days<1){$('#te').focus();return toast('結束日期要在開始日期之後')}if(days>60)return toast('一趟最多 60 天');if(!k.city)return toast('請先選城市');
    if(t){const lost=live(t.items).filter(x=>x.day>=days);for(const x of lost){x.day=days-1;x.u=Date.now()}Object.assign(t,{name:k.name.trim(),city:k.city,start:k.start,days});save();closeDlg();render();if(lost.length)toast(`${lost.length} 站已移到最後一天`);return}
    const N=k.mem.split(/[,，、\s]+/).filter(Boolean);newTrip({name:k.name.trim()||autoName(k.city,days),city:k.city,start:k.start,days},N.length?N:['我']);closeDlg();go('plan')}}
function dropTrip(id){delete trips[id];pend.delete(id);if(cur===id)cur=Object.keys(trips)[0]||null;LS.set('trips',trips);LS.set('cur',cur);if(db)db.doc('trips/'+id).delete().catch(()=>{})}
function newTrip(o,names){const u=Date.now(),t={id:uid(),...o,dc:{},rate:{},items:[],exp:[],members:names.map((n,i)=>({id:'m'+i+uid(),n:n.slice(0,20),u})),pack:[...PACK,...(city(o.city).cc==='TW'?[]:PACK2)].map((n,i)=>({id:'p'+i+uid(),n,u}))};trips[t.id]=t;cur=t.id;day=0;near.at=null;save(t);return t}
function demo(){const d=new Date();d.setDate(d.getDate()+3);const t=newTrip({name:'台南兩天一夜（範例）',city:'tw-tainan',start:ds(d),days:2},['我','媽媽','小美']);const P=Object.fromEntries(city('tw-tainan').pick.map(p=>[p[0],p])),u=Date.now();
  const A=(n,day,t1,t2,k,x={})=>{const p=P[n];t.items.push({id:uid(),n,day,t1,t2,k,u,...(p?{lat:p[4],lon:p[5]}:{}),...x})};
  A('赤崁樓',0,'10:00','11:00','a',{meet:'台南火車站前站 09:30'});A('林百貨',0,'14:00','15:00','s');A('安平古堡',0,'16:00','17:30','a');A('花園夜市',0,'19:00','20:30','f',{note:'出發前確認當天有沒有營業'});A('奇美博物館',1,'10:00','12:30','a',{bk:'need'});A('四草綠色隧道',1,'15:00','16:00','a',{bk:'need'});
  const m=t.members.map(x=>x.id);t.exp.push({id:uid(),n:'高鐵票（範例金額）',amt:3000,cur:'TWD',by:m[0],for:m,at:u,u});save(t);go('plan')}
/* 標題像一整句話的站：以前口語沒整理乾淨留下來的 */
const RAMBLE=/我|你|他|她|就是|然后|或是|或者|帮|因为|记得|的话|一个|截图|结束$|开始|反正|觉得|会去|要去|也会|大概/;
const TALK=/我记得|因为我|我要|我想|我是|你就|帮我|比如说|的话|反正/;
const messy=t=>{const L=live(t.items).filter(x=>x.lat==null&&!x.alts),B=L.filter(x=>{const z=simp(x.n);return x.n.length>9&&RAMBLE.test(z)||x.n.length>4&&TALK.test(z)||/^(?:结束|开始|餐厅|然后|完.{2,})$/.test(z)});return B.some(x=>x.n.length>9)?B:[]};
const smart=async(isNew,then)=>{try{await Promise.all(['smart.js','saved.js','maplink.js'].map(lib))}catch{return toast('功能載入失敗，請確認網路後再試')}then?then():smartDlg(isNew)};
const smartBtn=c=>`<button class="btn ${c}" data-a="smart">${ic('mic')}用說的或截圖</button>`;
function undo(s,f){const e=$('#toast');toast(s+'　');const b=document.createElement('button');b.textContent='復原';b.style.cssText='text-decoration:underline;font-weight:700;pointer-events:auto;min-height:32px';b.onclick=()=>{f();toast('已復原')};e.append(b);hideToast(6000)}
function expDlg(id){const t=T(),M=live(t.members),c=cityOf(t,day),x=id?t.exp.find(e=>e.id===id):{n:'',amt:'',cur:CC[c.cc].cur,by:M[0]?.id,for:M.map(m=>m.id)};
  if(!M.length)return membersDlg();
  openDlg(`<form id="xf"><div class="hd"><h2>${id?'編輯花費':'記一筆'}</h2>${X}</div><label class="f">花在什麼<input id="xn" required maxlength="50" value="${esc(x.n)}" placeholder="例如 晚餐、計程車"></label><div class="two"><label class="f">金額<input id="xa" type="number" inputmode="decimal" step="any" min="0.01" required value="${esc(x.amt)}"></label><label class="f">幣別<select id="xc">${Object.entries(CUR).map(([k,n])=>`<option value="${k}" ${k===x.cur?'selected':''}>${n}</option>`).join('')}</select></label></div><label class="f">誰先付<select id="xb">${M.map(m=>`<option value="${esc(m.id)}" ${m.id===x.by?'selected':''}>${esc(m.n)}</option>`).join('')}</select></label><p class="sm" style="font-weight:600;margin-top:12px">誰要分攤</p><div class="picks">${M.map(m=>`<label><input type="checkbox" name="xf" value="${esc(m.id)}" ${x.for.includes(m.id)?'checked':''}>${esc(m.n)}</label>`).join('')}</div><button class="btn main full" style="margin-top:16px">儲存</button>${id?'<div class="acts"><button type="button" class="btn hot" id="xd">刪除</button></div>':''}</form>`);
  $('#xf').onsubmit=e=>{e.preventDefault();const F=$$('[name=xf]:checked').map(i=>i.value);if(!F.length)return toast('至少要一個人分攤');put('exp',{id,n:$('#xn').value.trim(),amt:+$('#xa').value,cur:$('#xc').value,by:$('#xb').value,for:F,at:x.at||Date.now()});closeDlg();go('split')};
  if(id)$('#xd').onclick=()=>{const old=kill('exp',id);closeDlg();render();undo('已刪除',()=>{put('exp',old);render()})}}
function membersDlg(){const t=T(),M=live(t.members);openDlg(`<div class="in"><div class="hd"><h2>同行成員</h2>${X}</div><ul class="list">${M.map(m=>`<li><span class="grow">${esc(m.n)}</span><button class="x" data-md="${esc(m.id)}" aria-label="移除 ${esc(m.n)}">${ic('x')}</button></li>`).join('')}</ul><form id="mf" class="search" style="padding:0;margin-top:14px"><input id="mn" maxlength="20" placeholder="名字" aria-label="新成員名字"><button class="btn main">加入</button></form></div>`);
  $('#mf').onsubmit=e=>{e.preventDefault();const v=$('#mn').value.trim();if(!v)return;put('members',{n:v});render();membersDlg();$('#mn').focus()};
  $$('[data-md]').forEach(b=>b.onclick=()=>{const id=b.dataset.md;if(live(t.exp).some(e=>e.by===id||e.for.includes(id)))return toast('這個人還有帳，先改掉相關花費才能移除');if(M.length<2)return toast('至少要留一個人');kill('members',id);render();membersDlg()})}
/* ── 分享與匯入 ── */
const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const pipe=async(u,s)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(s)).arrayBuffer());
async function pack(t){const s=new TextEncoder().encode(JSON.stringify(t));return window.CompressionStream?'1'+b64(await pipe(s,new CompressionStream('deflate-raw'))):'0'+b64(s)}
async function unpack(s){s=s.trim();const m=s.match(/#t=([\w-]+)/)||s.match(/JTZ:([\w-]+)/)||s.match(/^([\w-]{40,})$/);if(!m)throw 0;s=m[1];const u=Uint8Array.from(atob(s.slice(1).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));const t=JSON.parse(new TextDecoder().decode(s[0]==='1'?await pipe(u,new DecompressionStream('deflate-raw')):u));if(!okTrip(t))throw 0;return t}
/* 電話和網站開啟時會從地點資料再找回來，不放進連結，網址才不會太長。
   openExternalBrowser 讓 LINE 用 Safari 或 Chrome 打開，不然會存在 LINE 裡面 */
const slimTrip=t=>({...t,items:t.items.map(({ph,web,...x})=>x)});
const tripLink=async t=>location.origin+location.pathname+'?openExternalBrowser=1#t='+await pack(slimTrip(t));
const sayStop=x=>{const v=look(x);return`${x.t1}${x.t2&&x.t2!==x.t1?'–'+x.t2:''} ${v.l?v.l+' '+x.n:v.tbd?x.n+'（還沒選餐廳）':x.n}${x.bk==='need'?'（要訂）':x.bk==='done'?'（已訂）':''}${x.meet?`\n　集合：${x.meet}`:''}`};
function dayText(t,d){const L=visits(t,d),D=dayDate(t,d),s=staysOn(t,d).map(x=>x.n).join('、');return`第 ${d+1} 天 ${md(D)}（${WK[D.getDay()]}）${cityOf(t,d).zh}\n${L.map(sayStop).join('\n')||'自由活動'}\n${s?`住：${s}\n`:''}`}
const tripSpan=t=>`${md(dayDate(t,0))}${t.days>1?` 到 ${md(dayDate(t,t.days-1))}・${t.days} 天 ${t.days-1} 夜`:'・當天來回'}`;
const asText=t=>`【${t.name}】\n${tripSpan(t)}\n\n`+Array.from({length:t.days},(_,d)=>dayText(t,d)).join('\n');
async function shareDlg(){const t=T(),link=WEB?await tripLink(t):'',code=link?'':'JTZ:'+await pack(slimTrip(t)),can=!!(link&&navigator.share),row=(id,i,n,s)=>`<li><button class="row grow mi" id="${id}">${ic(i)}<span class="grow"><strong>${n}</strong><span class="sm mute" style="display:block">${s}</span></span></button></li>`;
  openDlg(`<div class="in"><div class="hd"><h2>分享行程</h2>${X}</div>${can?`<button class="btn main full tall" id="s3" style="margin-top:14px">${ic('share')}傳給家人朋友</button>`:''}<p class="mute sm" style="margin-top:12px">${link?'他們點連結就能看到整份行程和分帳，也可以一起改。':'把代碼貼到「匯入行程」，就會有同一份行程和分帳。'}改過之後再傳一次，雙方的修改會合在一起。</p>
<ul class="list" style="margin-top:6px">${row('s2','share',link?'複製連結':'複製行程代碼','貼到 LINE 群組')}${row('s1','doc','複製行程文字','不用點連結就看得到')}${row('s4','pic','做成一張圖片','適合傳給長輩，也可以存到相簿')}</ul></div>`);
  $('#s1').onclick=()=>copy(asText(t),'已複製，貼到 LINE 就可以');$('#s2').onclick=()=>copy(link||code,'已複製');$('#s4').onclick=()=>picDlg(t);
  if(can)$('#s3').onclick=()=>navigator.share({title:t.name,text:`【${t.name}】${tripSpan(t)}`,url:link}).catch(()=>{})}
/* 整趟畫成一張圖。先跑一次量高度，再真的畫 */
function tripPic(t){const W=1080,P=60,c=document.createElement('canvas'),g=c.getContext('2d'),INK='#14302f',MUTE='#566b69',SEA='#0b6b6b';let y=0,on=false,band=0;
  const text=(s,x,z,b,col,w=W-P-x)=>{g.font=`${b?'bold ':''}${z}px "PingFang TC","Noto Sans TC","Noto Sans CJK TC","Microsoft JhengHei",sans-serif`;let l='';const out=()=>{y+=z*1.4;if(on){g.fillStyle=col;g.fillText(l,x,y-z*.38)}l=''};for(const ch of s){if(l&&g.measureText(l+ch).width>w)out();l+=ch}if(l)out()},
    box=(a,h,col)=>{if(on){g.fillStyle=col;g.fillRect(P-20,a,W-2*P+40,h)}};
  const paint=()=>{y=P;if(on){g.fillStyle='#fff';g.fillRect(0,0,W,1e5);g.fillStyle='#ffc93c';g.fillRect(0,0,W,band)}
    text(t.name,P,66,1,INK);y+=4;text(tripSpan(t),P,38,0,INK);y+=32;band=y;y+=34;
    for(let d=0;d<t.days;d++){const L=visits(t,d),D=dayDate(t,d),s=staysOn(t,d),a=y;box(a,74,'#e4f0ee');y=a+9;text(`第 ${d+1} 天　${md(D)}（${WK[D.getDay()]}）　${cityOf(t,d).zh}`,P,40,1,SEA);y=a+74+18;
      for(const x of L){const v=look(x),a=y;text(x.t1,P,38,1,SEA,150);const b=y;y=a;text((v.l?v.l+'：':'')+x.n+(v.tbd?'（還沒選）':''),P+150,38,1,INK);const sub=[x.meet&&'集合：'+x.meet,x.ad,x.bk==='need'?'要先訂位・訂票':'',x.note].filter(Boolean).join('・');if(sub)text(sub,P+150,30,0,MUTE);y=Math.max(y,b)+16}
      if(!L.length&&!s.length){text('自由活動',P,36,0,MUTE);y+=10}for(const x of s){const a=y;text('住',P,38,1,SEA,150);const b=y;y=a;text(x.n,P+150,38,1,INK);if(x.ad&&x.day===d)text(x.ad,P+150,30,0,MUTE);y=Math.max(y,b)+16}y+=20}
    text('用「揪團走」排的行程',P,28,0,MUTE);y+=P*.6};
  paint();const h=Math.ceil(y),k=Math.min(1,Math.sqrt(15e6/(W*h)));c.width=Math.round(W*k);c.height=Math.round(h*k);g.scale(k,k);on=true;paint();return new Promise(r=>c.toBlob(r,'image/png'))}
async function picDlg(t){const b=await tripPic(t).catch(()=>null);if(!b)return toast('圖片做不出來，請改用「複製行程文字」');const u=URL.createObjectURL(b),n=t.name.replace(/[\\/:*?"<>|]/g,' ').trim()+'.png',f=new File([b],n,{type:'image/png'});let can=false;try{can=navigator.canShare({files:[f]})}catch{}
  openDlg(`<div class="in"><div class="hd"><h2>行程圖片</h2>${X}</div>${can?`<button class="btn main full" id="g1" style="margin-top:14px">${ic('share')}傳送圖片</button>`:`<a class="btn main full" style="margin-top:14px" href="${u}" download="${esc(n)}">${ic('down')}存圖片</a>`}<p class="mute sm" style="margin-top:10px">長按圖片也可以存到相簿。</p><img class="tpic" src="${u}" alt="${esc(t.name)}的行程圖片"></div>`);
  if(can)$('#g1').onclick=()=>navigator.share({files:[f]}).catch(()=>{});$('#dlg').addEventListener('close',()=>setTimeout(()=>URL.revokeObjectURL(u),6e4),{once:true})}
function importDlg(){openDlg(`<form id="if"><div class="hd"><h2>匯入行程</h2>${X}</div><label class="f">貼上朋友給的連結或代碼<textarea id="ic" rows="5" required></textarea></label><button class="btn main full" style="margin-top:14px">匯入</button></form>`);$('#if').onsubmit=async e=>{e.preventDefault();try{const t=await unpack($('#ic').value);closeDlg();take(t)}catch{toast('代碼不完整，請對方重新複製一次')}}}
function take(t){const had=trips[t.id]&&!trips[t.id].gone;trips[t.id]=had?merge(trips[t.id],t):{...t};if(cur!==t.id){cur=t.id;day=0}near.at=null;save(trips[t.id],false);go('home');toast(had?'已合併雙方的修改':'已匯入「'+t.name+'」');tidyZh()}
function confirmDlg(h,p,b,f,no='取消'){openDlg(`<div class="in"><h2>${h}</h2><p style="margin:10px 0 18px">${p}</p><div class="two"><button class="btn" data-a="close">${no}</button><button class="btn hot" id="cf">${b}</button></div></div>`);$('#cf').onclick=()=>{closeDlg();f()}}
/* ── 安裝到手機（只有架在網站上的版本）── */
let inst=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();inst=e});
const APP=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Mac/.test(navigator.userAgent);
const instBtn=c=>WEB&&!APP?`<button class="btn ${c}" data-a="install">${ic('down')}裝到手機</button>`:'';
function installDlg(){if(inst){inst.prompt();inst=null;return}const ios=IOS;
  const a='<h3 style="margin-top:16px">iPhone、iPad</h3><ol><li>用 Safari 打開這個網址。</li><li>按「分享」按鈕，往下找「加入主畫面」。</li><li>按「加入」，主畫面就會出現「揪團走」。</li></ol><p class="mute sm">裝好之後，在 App 裡按「匯入」，貼上朋友給你的同一個連結，行程就會進來。</p>',b='<h3 style="margin-top:16px">Android</h3><ol><li>用 Chrome 打開這個網址。</li><li>按右上角選單，選「安裝應用程式」或「加到主畫面」。</li></ol>';
  openDlg(`<div class="in"><div class="hd"><h2>裝到手機</h2>${X}</div>${ios?a+b:b+a}<button class="btn full" id="iu">複製網址給親友</button></div>`);$('#iu').onclick=()=>copy(location.origin+location.pathname,'已複製網址')}
/* ── 動作 ── */
const act={...PLANACT,close:closeDlg,install:installDlg,new:newDlg,smart:()=>smart(hub),
 saveadd:()=>smart(null,()=>saveDlg()),saved:()=>smart(null,()=>savedDlg('')),savedhere:()=>smart(null,()=>savedDlg((tab==='near'&&centre().city||cityOf(T(),day)).id)),demo,import:importDlg,share:shareDlg,hub:goHub,
 offdemo:id=>{const o=trips[id];dropTrip(id);render();undo('已移除範例',()=>{trips[id]=o;cur=id;save(o,false);render()})},
 pickshop:id=>smart(null,()=>pickDlg(id)),tidytrip:()=>smart(null,()=>tidyTrip()),
 choose:(id,b)=>{const x=T().items.find(i=>i.id===id),a=x?.alts?.[b.dataset.j];if(!a)return;const o={...x,n:a.n,k:a.k||x.k};delete o.alts;closeDlg();put('items',o);render();undo('已選「'+a.n+'」',()=>{put('items',{...x});render()})},
 members:membersDlg,exp:id=>expDlg(id),
 paid:(a,b)=>{const t=T(),c=b.dataset.to,o={n:'還款',amt:Math.round(+b.dataset.v),cur:'TWD',by:a,for:[c],pay:1,at:Date.now()};put('exp',o);render();undo(`${mem(t,a)} 還給 ${mem(t,c)} NT$ ${fmt(o.amt)}`,()=>{kill('exp',o.id);render()})},
 payback:id=>{const t=T(),e=t.exp.find(x=>x.id===id);confirmDlg('取消這筆還款？',`${esc(mem(t,e.by))} 還給 ${esc(mem(t,e.for[0]))} NT$ ${fmt(e.amt)}，取消後會變回還沒還。`,'取消還款',()=>{kill('exp',id);render()},'保留')},
 edittrip:()=>{draft=null;tripDlg(T())},
 deltrip:()=>confirmDlg('刪除這趟行程？',`「${esc(T().name)}」的行程和分帳都會刪掉。`,'刪除',()=>{const o=T();dropTrip(cur);goHub();setTimeout(()=>undo(`已刪除「${o.name}」`,()=>{trips[o.id]=o;cur=o.id;save(o,false);render()}),350)}),
 daycity:()=>cityDlg(`第 ${day+1} 天在哪個城市？`,id=>{const t=T(),old={...t.dc};t.dc={...t.dc};for(let i=day;i<t.days;i++)if(i===day||!(i in old))t.dc[i]=id;save();render();undo(`第 ${day+1} 天起改為${city(id).zh}`,()=>{t.dc=old;save();render()})}),
 goday:id=>{day=+id;go('plan')},staynight:id=>{day=+id;go('plan');act.addstay()},alltodo:()=>{allTodo=true;render()},noslot:()=>{near.slot=null;fill()},
 nearitem:(id,b)=>{const x=T().items.find(i=>i.id===id);if(x)day=x.day;near.at=id;near.k=b.dataset.nk||'f';near.r=1;near.q='';near.slot=null;go('near')},explore:()=>{near.at=null;near.k='a';near.r=10;near.slot=null;go('near')},
 eatnow:()=>{const t=T(),n=zone(tzOf(cityOf(t,0))),di=Math.round((pd(n.d)-pd(t.start))/864e5);near.slot=null;near.at=null;if(di>=0&&di<t.days){day=di;const L=visits(t,di).filter(x=>x.lat!=null&&mins(x.t1)<=mins(n.t)),h=stayFrom(t,di);near.at=L.at(-1)?.id||(h?.lat!=null?h.id:null)}near.k='f';near.r=near.at?1:3;near.q='';go('near')},
 more:()=>{near.n+=30;fill()},refill:fill,wider:()=>{near.r=wider()||near.r;const e=$('#nr');if(e)e.value=near.r;fill()},
 gps:()=>{toast('正在定位…');navigator.geolocation?.getCurrentPosition(p=>{near.gps={lat:p.coords.latitude,lon:p.coords.longitude,n:'你的位置'};near.at='gps';near.r=1;if(tab==='near')render()},()=>toast('拿不到位置，請在手機設定允許定位'),{enableHighAccuracy:true,timeout:12000})},
 fx:()=>{openTool='fx';go('tool')},phr:()=>{openTool='phr';go('tool')},pack:()=>{openTool='pack';go('tool')},
 sos:()=>openDlg(`<div class="in"><div class="hd"><h2>緊急求助</h2>${X}</div>${sosHtml(CC[cityOf(T(),day).cc])}<div class="acts"><button class="btn" data-a="sosall">看其他國家</button></div></div>`),
 sosall:()=>openDlg(`<div class="in"><div class="hd"><h2>各國緊急電話</h2>${X}</div>${Object.values(CC).map(sosHtml).join('')}</div>`),
 safe:()=>{const t=T(),c=cityOf(t,day),z=zone(tzOf(c)),can=WEB&&!!navigator.share;openDlg(`<div class="in"><div class="hd"><h2>報平安</h2>${X}</div><textarea id="sf" rows="3" style="margin:14px 0" aria-label="平安訊息">我在${esc(c.zh)}，一切平安。當地時間 ${z.t}。</textarea>${can?`<button class="btn main full" id="sn">${ic('share')}傳給家人</button>`:''}<button class="btn ${can?'':'main'} full" id="sb" style="margin-top:10px">複製，貼到 LINE</button></div>`);$('#sb').onclick=()=>copy($('#sf').value,'已複製，貼到群組就可以');if(can)$('#sn').onclick=()=>navigator.share({text:$('#sf').value}).catch(()=>{})},
 copysplit:()=>{const t=T(),{b,sum}=balances(t),s=`【${t.name}】分帳結算\n總花費 NT$ ${fmt(sum)}\n`+settle(b).map(([a,c,v])=>`${mem(t,a)} 給 ${mem(t,c)} NT$ ${fmt(v)}`).join('\n');WEB&&navigator.share?navigator.share({text:s}).catch(()=>{}):copy(s,'已複製，貼到群組就可以')}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.tab){if(d.tab==='near')near.slot=null;return go(d.tab)}
  if(d.day!=null){daysX=$('#view .days')?.scrollLeft||0;day=+d.day;return render()}
  if(d.pv){pv=d.pv;return render()}
  if(d.nv){near.map=d.nv==='map';return render()}
  if(d.idea!=null)return placeDlg(ideaL[d.idea]);
  if(d.quick!=null)return quickAdd(ideaL[d.quick]);
  if(d.p!=null)return quickAdd(near.res[d.p],slotNow(),1);
  if(d.b!=null)return placeDlg(near.res[d.b],slotNow());
  if(d.sv!=null)return toggleSave(near.res[d.sv]);
  if(d.pd){const o=kill('pack',d.pd);tool();return undo('已刪除「'+o.n+'」',()=>{put('pack',o);tool()})}
  if(d.a&&act[d.a])act[d.a](d.id,b)});
document.addEventListener('change',e=>{const k=e.target.dataset?.pk;if(k){const o=T().pack.find(x=>x.id===k);put('pack',{...o,ok:e.target.checked});tool()}});
/* ── 啟動 ── */
async function sync(){if(!window.claude?.use)return;db=await window.claude.use('db');if(!db)return;let first=true;
  db.collection('trips').onSnapshot(s=>{let ch=false;const seen=new Set();for(const d of s.docs){const r=d.data();seen.add(d.id);if(!okTrip(r))continue;const old=trips[d.id],m=old?merge(old,JSON.parse(JSON.stringify(r))):JSON.parse(JSON.stringify(r));if(JSON.stringify(m)!==JSON.stringify(old)){trips[d.id]=m;ch=true}}
    if(!s.metadata.fromCache){const known=new Set(LS.get('synced',[]));for(const id in trips)if(!seen.has(id)){if(known.has(id)&&!pend.has(id)){delete trips[id];ch=true}else if(first)pend.add(id)}LS.set('synced',[...seen]);first=false;flush()}
    if(!trips[cur]){cur=Object.values(trips).sort((a,b)=>(b.u||0)-(a.u||0))[0]?.id||null;ch=true}
    if(ch){LS.set('trips',trips);LS.set('cur',cur);if(!$('#dlg').open&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))render()}},()=>{db=null})}
/* 以前用簡體輸入的行程和收藏改成繁體；在日本挑的地名本來就是日文漢字，不動 */
async function tidyZh(){const L=[],add=(o,...K)=>K.forEach(k=>isHans(o[k])&&L.push([o,k])),jp=id=>IDX.cities.find(c=>c.id===id)?.cc==='JP';
  for(const t of Object.values(trips)){add(t,'name');for(const x of live(t.items))add(x,...(x.lat!=null&&jp(t.dc?.[x.day]||t.city)?[]:['n']),'note','meet');for(const k of['exp','pack','members'])for(const x of live(t[k]))add(x,'n')}
  for(const x of saved)add(x,...(x.lat!=null&&jp(x.city)?[]:['n']),'note');
  if(L.length){try{await loadZh()}catch{return}for(const[o,k]of L)o[k]=trad(o[k]);LS.set('trips',trips);keepSaved();if(!$('#dlg').open&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))render()}LS.set('zh',1)}
/* 以前從附近清單存下的台灣店家，地址還是英文的，換成現在資料裡的中文地址 */
const enAd=s=>/[\u4e00-\u9fff]/.test(s||'')&&/\b(?:Rd|St|Lane|Section|Alley|Blvd|Road|Street)\b/.test(s);
async function tidyAds(){const L=[...Object.values(trips).flatMap(t=>live(t.items)),...saved].filter(x=>x.lat!=null&&enAd(x.ad)),left=()=>L.filter(x=>enAd(x.ad)).map(x=>x.id).join();
  if(!L.length||LS.get('ads','')===left())return;
  for(const x of L)try{const p=(await places(x.lat,x.lon,.05)).find(p=>p.n===x.n);if(p?.ad&&!enAd(p.ad))x.ad=p.ad}catch{return}
  LS.set('trips',trips);keepSaved();LS.set('ads',left());if(!$('#dlg').open&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))render()}
/* 以前貼地圖連結時，把郵遞區號當成店名存下來的（例如「106」），從地址找回真正的店名 */
async function tidyNums(){const L=[...Object.values(trips).flatMap(t=>live(t.items)),...saved].filter(x=>/^\d(?:\d\d)?$/.test((x.n||'').trim())&&/^\d{0,6}\s*(?:台灣|臺灣)?[\u4e00-\u9fff]{2}[市縣]/.test(x.ad||''));if(!L.length)return;
  try{await Promise.all(['smart.js','saved.js','maplink.js'].map(lib));for(const x of L){const s=splitAd(x.ad)||splitAd('100'+x.ad);if(!s||!s.full&&x.lat!=null&&(await places(x.lat,x.lon,.1)).some(p=>p.n===x.n.trim()))continue;const{p}=await linkPlace({...s,...(x.lat!=null?{lat:x.lat,lon:x.lon}:{})});x.n=p.n;x.ad=p.ad||s.ad;if(x.lat==null&&p.lat!=null){x.lat=p.lat;x.lon=p.lon}}}catch(e){return console.error(e)}
  LS.set('trips',trips);keepSaved();if(!$('#dlg').open&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))render()}
/* 有新版就自動換上：打開時、從背景切回來時都檢查；正在填資料就等關掉視窗再換 */
function keepFresh(){const sw=navigator.serviceWorker,had=!!sw.controller;let done=false;
  sw.addEventListener('controllerchange',()=>{if(!had||done)return;const go=()=>{if(done)return;if($('#dlg').open)return $('#dlg').addEventListener('close',()=>setTimeout(go,400),{once:true});done=true;try{sessionStorage.setItem('jtz.back',JSON.stringify({tab,day}))}catch{}location.reload()};go()});
  sw.register('sw.js',{updateViaCache:'none'}).then(r=>{const f=()=>document.visibilityState==='visible'&&r.update().catch(()=>{});document.addEventListener('visibilitychange',f);if(had)f()}).catch(()=>{})}
/* 打開朋友傳來的連結 */
async function openLink(h){const m=(h||'').match(/#t=([\w-]+)/);if(!m)return;try{take(await unpack(m[0]))}catch{toast('這個連結不完整，請朋友重新傳一次')}}
if(WEB)addEventListener('hashchange',()=>{const h=location.hash;if(!/#t=/.test(h))return;history.replaceState(history.state,'',location.pathname);openLink(h)});
async function boot(state){try{state??=JSON.parse(sessionStorage.getItem('jtz.back'));sessionStorage.removeItem('jtz.back')}catch{}if(state?.tab){tab=state.tab;day=state.day||0}
  try{const r=await fetch('data/index.json');if(!r.ok)throw 0;IDX=await r.json()}catch{$('#view').innerHTML='<p class="boot">讀不到地點資料。<br>如果是直接點開檔案，請改用「開啟App.bat」。</p>';return}
  for(const id in trips)if(!okTrip(trips[id]))delete trips[id];if(!trips[cur])cur=Object.keys(trips)[0]||null;
  const h=location.hash,sp=new URLSearchParams(location.search),shared=['su','sx','st'].map(k=>sp.get(k)).filter(Boolean).join('\n'),s0=HIST&&history.state?.trip&&!hub?{trip:1}:null;
  if(HIST){history.replaceState(s0,'',location.pathname);if(!hub&&T()&&!s0)push({trip:1})}
  render();if(shared)smart(null,()=>saveDlg(shared));await openLink(h);
  online().then(()=>{if(tab==='split'||tab==='tool')render()});sync();if(!LS.get('zh',0))tidyZh();tidyAds();tidyNums();
  if(WEB&&'serviceWorker'in navigator)keepFresh()}
window.claude?.hot?.snapshot?.(()=>({tab,day}));
if(window.claude?.hot?.ready)window.claude.hot.ready(boot);else boot(window.claude?.hot?.data);
document.addEventListener('error',e=>{if(e.target.tagName==='IMG'&&e.target.closest('#dlg'))e.target.remove()},true);
