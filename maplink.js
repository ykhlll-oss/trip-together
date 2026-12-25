/* Google 地圖（和 Apple 地圖）連結：讀出店名、地址、城市和位置，不用自己打。 */
const MAPURL=/https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|share\.google|(?:www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.apple(?:\.com)?)(?:[/?][^\s"'<>，。、）)]*)?/g;
const mapUrls=s=>[...new Set(s.match(MAPURL)||[])];

/* 中文介面分享的連結，常把「郵遞區號＋地址＋店名」連成一串，例如「106台北市大安區和平東路三段1號某某球館」。
   拆成店名和地址；只有地址時 full 是空的，開頭不是地址就回 null */
const TWCITY='(?:[台臺][北中南東]|新北|基隆|桃園|新竹|苗栗|彰化|南投|雲林|嘉義|高雄|屏東|宜蘭|花蓮|澎湖|金門|連江)[市縣]',TWZIP='(?:(?:台灣|臺灣)\\s*)?(\\d{3,6}\\s*)?(?:(?:台灣|臺灣)\\s*)?';
const FLOOR='(?:地下)?(?:[Bb]?\\d+|[一二三四五六七八九十]+)(?:[、,~\\-–]\\d+)*(?:樓|[Ff](?![a-z]))(?:\\s*之\\s*\\d+|-\\d+)?|[Bb]\\d(?![\\da-z])',letters=s=>(s.match(/\p{L}/gu)||[]).length;
function splitAd(s){s=s.replace(/\s+/g,' ').trim();let ad='',tail='',m=s.match(new RegExp(`^${TWZIP}(${TWCITY}.*)$`));
  if(m){const a=m[2],h=a.match(/^(.*?(?:\d+(?:\s*[-–~、之]\s*\d+)*|[路街巷弄段道村里][一二三四五六七八九十]+)\s*號(?:\s*[之\-–]\s*\d+)?)(.*)$/);
    if(h&&!/[,，]/.test(h[1])){ad=h[1];tail=h[2]}
    else{const r=a.match(new RegExp(`^(${TWCITY}\\s*(?:[\\u4e00-\\u9fff]{1,3}?[區鄉鎮市](?!場))?)((?:[\\u4e00-\\u9fff]{1,3}[里村](?=.))?)((?:[\\u4e00-\\u9fff]{1,5}?(?:路|街|大道)(?:[一二三四五六七八九十\\d]+段)?(?:\\d+巷)?(?:\\d+弄)?)?)(.*)$`));
      // 沒有門牌又沒有郵遞區號時，「新北市板橋區公所」本身就是名字
      if(!r||!m[1])return null;ad=r[1]+r[2]+r[3];tail=r[4]}}
  else{m=s.normalize('NFKC').match(/^(?:日本\s*)?〒?\s*\d{3}-\d{4}\s*(\D.*?\d+(?:\s*(?:丁目|番地?|号|號|の|[-−–ー])\s*\d*)*)(.*)$/);if(!m)return null;ad=m[1].trim();tail=m[2]}
  tail=tail.replace(new RegExp(`[,，]\\s*${TWZIP}${TWCITY}.*$`),'').replace(/[\s,，]*(?:台灣|臺灣|Taiwan|日本)$/i,'');
  const f=tail.match(new RegExp(`^(?:[\\s,，、~\\-–]*(?:${FLOOR}))+`))?.[0]||'';let full=tail.slice(f.length).replace(/^[\s,，、。.·・\-–—:：]+/,'').replace(/^[(（][^()（）]*[)）]\s*(?=\S*\p{L})/u,'');
  // 「101購物中心B1鼎泰豐」：樓層後面的才是店名
  const b=full.match(new RegExp(`^(\\S.*?[^\\dA-Za-z])(?:${FLOOR})\\s*(\\D.*)$`));if(b&&letters(b[2])>1)full=b[2].trim();
  if(full.length<2||!letters(full)||/^[A-Z]?\d*[室棟座攤]$/i.test(full)||/^(?:附近|旁|對面|斜對面|交叉口|隔壁|後面|前面)/.test(full))full='';
  return{full,ad:ad+f.trim()}}
/* 只有地址、沒有店名時，用路名和門牌當名稱 */
const shortAd=ad=>ad.replace(new RegExp(`^${TWZIP}${TWCITY}\\s*`),'').replace(/^[\u4e00-\u9fff]{1,3}?[區鄉鎮市](?!場)/,'').replace(/^[\u4e00-\u9fff]{1,3}[里村](?=[\u4e00-\u9fff]{1,6}(?:路|街|巷|大道))/,'')||ad;
/* 網址本身就有的資料：店名,地址、經緯度 */
function fromMapUrl(u){let U;try{U=new URL(u)}catch{return null}
  const q=U.searchParams,pos=s=>{const m=(s||'').match(/^\s*(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/);return m?{lat:+m[1],lon:+m[2]}:{}};
  if(/(^|\.)maps\.apple/.test(U.hostname)){const n=q.get('name')||q.get('q')||'';return{full:n.trim(),ad:q.get('address')||'',...pos(q.get('coordinate')||q.get('ll'))}}
  if(!/(^|\.)google\./.test(U.hostname))return null;
  if(/placelists|!11m\d+!2s/.test(u))return{full:'',ad:'',list:1};
  let s=U.pathname.match(/\/maps\/(?:place|search)\/([^/@]+)/)?.[1]||'';try{s=decodeURIComponent(s.replace(/\+/g,' '))}catch{s=''}
  s=(s||q.get('q')||q.get('query')||'').replace(/\s+/g,' ').trim();
  const at=u.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/),p=at?{lat:+at[1],lon:+at[2]}:pos(s),cell=u.match(/(?:ftid=|!1s)(0x[0-9a-f]+)(?::|%3A)/i)?.[1];
  if(pos(s).lat!=null)s='';
  const own=splitAd(s);if(own)return{...own,...p,...(cell?{cell}:{})};
  const m=s.match(/^(.+?)[,，]\s*(\S.*)$/)||s.match(/^(?!\d+\s*(?:台灣|臺灣)?[\u4e00-\u9fff]{2}[市縣])(.*?\S)\s*((?:\d{3,6})?(?:台灣|臺灣)?[\u4e00-\u9fff]{2}[市縣][\u4e00-\u9fff]{1,3}[區鄉鎮市]\S*[路街道巷村里段]\S*\d號?\S*)$/);
  return{full:m?m[1]:s,ad:m?m[2]:'',...p,...(cell?{cell}:{})}}

/* 有的店名後面塞了一整串關鍵字，只留真正的店名 */
const SEO=/訂位|推薦|必吃|必訪|必去|美食|不限時|熱門|評價|菜單|外送|外帶|附近|旅遊|網美|打卡|包場|聚餐|寵物友善|優惠|官網|預約|ptt|dcard/i;
function tidyShop(s){s=s.replace(/\s+/g,' ').trim();if([...s].length<15)return s;let h=s.split(/\s*[|｜]\s*/)[0],out='';
  for(const w of h.match(/[^\s\-–—/／【〔(（]+|[\s\-–—/／【〔(（]+/g)||[]){if(out&&SEO.test(w))break;out+=w}
  out=out.replace(/[\s\-–—/／【〔(（]+$/,'');return[...out].length>1?out:h}

/* 地址：拿掉國名和郵遞區號。英文介面會給「No. 1號南京東路五段66巷12弄松山區台北市105」，排回中文的順序 */
function tidyAd(s){s=(s||'').replace(/\s+/g,' ').trim().replace(/臺/g,'台').replace(/^(?:台灣|Taiwan)[\s,]*/i,'').replace(/[\s,]*(?:台灣|Taiwan)$/i,'');
  const z='[^\\d\\s,，路街道巷弄號段樓]',m=s.match(new RegExp(`^(?:(B?\\d+)F\\.?[\\s,]*)?(?:No\\.?\\s*)?(\\d[\\d\\-之]*號(?:之\\d+)?)?((?:B?\\d+樓(?:之\\d+)?)?)[\\s,]*(\\S*?[路街道巷弄村里段]\\S*?)[\\s,]*(${z}{1,3}[區鄉鎮市])[\\s,]*(${z}{2}[市縣])[\\s,]*\\d{0,6}$`));
  if(m)s=m[6]+m[5]+m[4]+(m[2]||'').replace(/號之(\d+)$/,'之$1號')+(m[3]||(m[1]?m[1]+'樓':''));
  return s.replace(/^\d{3,6}\s*(?=\p{L})/u,'').replace(/[\s,]+\d{3,6}$/,'').slice(0,120)}

/* ── 在哪個城市 ── */
const latin=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
const ENCITY={'new taipei':'tw-newtaipei',taipei:'tw-taipei',keelung:'tw-keelung',taoyuan:'tw-taoyuan','hsinchu county':'tw-hsinchuc',hsinchu:'tw-hsinchu',miaoli:'tw-miaoli',taichung:'tw-taichung',changhua:'tw-changhua',nantou:'tw-nantou',yunlin:'tw-yunlin','chiayi county':'tw-chiayic',chiayi:'tw-chiayi',tainan:'tw-tainan',kaohsiung:'tw-kaohsiung',pingtung:'tw-pingtung',yilan:'tw-yilan',hualien:'tw-hualien',taitung:'tw-taitung',penghu:'tw-penghu',kinmen:'tw-kinmen',lienchiang:'tw-matsu',matsu:'tw-matsu','fujikawaguchiko':'kawaguchiko',biei:'furano','ho chi minh':'hcmc',saigon:'hcmc','george town':'penang',ubud:'bali',kuta:'bali',denpasar:'bali',melaka:'malacca','krung thep':'bangkok','angkor':'siemreap'};
function cityByAd(ad){if(!ad)return'';if(/綠島鄉|蘭嶼鄉/.test(ad))return'tw-ludao';
  let b=null;for(const c of IDX.cities)if(c.cc==='TW'){const i=ad.indexOf(c.zh.replace(/（.*/,''));if(i>=0&&(!b||i<b.i))b={i,id:c.id}}if(b)return b.id;
  const z=guessCity(ad);if(z)return z;const s=latin(ad);
  for(const[n,id]of[...Object.entries(ENCITY),...IDX.cities.filter(c=>c.en).map(c=>[latin(c.en),c.id])]){const i=s.lastIndexOf(n);if(i>=0&&!/[a-z]/.test((s[i-1]||' ')+(s[i+n.length]||' '))&&(!b||i+n.length>b.e||i+n.length===b.e&&n.length>b.l))b={e:i+n.length,l:n.length,id}}
  return b?.id||''}
const cityByPos=(lat,lon)=>{const c=IDX.cities.map(c=>({id:c.id,d:dist(c.lat,c.lon,lat,lon)/c.r})).sort((a,b)=>a.d-b.d)[0];return c.d<1.3?c.id:''};
/* 連結裡的地點編號（ftid）前半段是 S2 格子，換算出來會差幾公里，只拿來判斷城市 */
function cellPos(hex){const id=BigInt(hex),f=Number(id>>61n),P=[[0,1,3,2],[0,2,3,1],[3,2,0,1],[3,1,0,2]];if(f>5)return null;let o=f&1,i=0,j=0;
  for(let k=29;k>=0;k--){const p=Number(id>>BigInt(2*k+1)&3n),q=P[o][p];i=i*2+(q>>1);j=j*2+(q&1);o^=[1,0,0,3][p]}
  const g=x=>{const s=(x+.5)/2**30;return s>=.5?(4*s*s-1)/3:(1-4*(1-s)*(1-s))/3},u=g(i),v=g(j),[x,y,z]=[[1,u,v],[-u,1,v],[-u,-v,1],[-1,-v,-u],[v,-1,-u],[v,u,-1]][f],R=180/Math.PI;
  return[Math.atan2(z,Math.hypot(x,y))*R,Math.atan2(y,x)*R]}

/* ── 對到收錄的店家 ── */
/* 把地址拆成 路、段、巷、弄、號，中文和英文寫法都可以比 */
function adParts(s){s=s||'';const n=(re)=>s.match(re)?.[1]||'',cut=s.replace(/^.*?[市縣]/,'').replace(/^\d*[\u4e00-\u9fff]{1,3}[區鄉鎮市](?=[\u4e00-\u9fff])/,'').replace(/^[\u4e00-\u9fff]{1,3}[里村](?=[\u4e00-\u9fff])/,''),
    sec=n(/([一二三四五六七八九十\d])段/)||n(/\bSec(?:tion|\.)?\s*(\d)/i);
  return{road:cut.match(/^([\u4e00-\u9fff]{1,6}?(?:路|街|大道))/)?.[1]||'',sec:String('一二三四五六七八九十'.indexOf(sec)+1||sec),lane:n(/(\d+)巷/)||n(/\bLane\s*(\d+)/i),alley:n(/(\d+)弄/)||n(/\bAlley\s*(\d+)/i),no:n(/(\d+)(?:[-之]\d+)?號/)||n(/\bNo\.?\s*(\d+)/i),area:s.match(/[市縣]\d*([\u4e00-\u9fff]{1,3}[區鄉鎮市])/)?.[1]||''}}
function sameShop(A,names,ad,pos){const F=s=>pkey(latin(s)),Q=[...new Set(names.map(F))].filter(q=>q.length>1),a=adParts(ad),hasAd=a.road||a.lane||a.no,want=nameKind(names.join(' ')),L=[];
  for(const p of A){let s=0;for(const z0 of p.z){const z=/[^\x00-\x7f\u3400-\u9fff]/.test(z0)?F(z0):z0;for(const q of Q){const m=Math.min(z.length,q.length),r=m/Math.max(z.length,q.length);s=Math.max(s,z===q?5:m>2&&(z.startsWith(q)||q.startsWith(z))?2+r:m>3&&near1(q,z)?2.5:m>3&&(z.includes(q)||q.includes(z))?1+r:0)}}
    if(!s)continue;if(s<5&&want&&p.k!==want&&!(/[fc]/.test(want)&&/[fc]/.test(p.k)))s-=2;let ok=0;
    if(hasAd&&p.ad){const b=adParts(p.ad),same=k=>a[k]===b[k];if(a.road&&b.road){if(same('road')&&(same('sec')||!a.sec||!b.sec)){ok=1;s+=3+(same('no')?2:0)+(same('lane')?1:0)}else s-=3}
      else if((a.lane||b.lane)&&a.no&&b.no){if(same('lane')&&same('no')){ok=1;s+=4}else s-=3}}
    if(pos.lat!=null){const d=dist(pos.lat,pos.lon,p.lat,p.lon);if(d<.15){ok=1;s+=3}else if(d<.4)s+=1;else if(d>.6)s-=6}
    if(s>=5)L.push({p,s,ok})}
  L.sort((x,y)=>y.s-x.s||y.p.sc-x.p.sc);const t=L[0];if(!t)return null;
  // 同名的分店不只一家，又沒有地址可以分辨，就不要亂猜
  return!t.ok&&L.some(x=>x.s===t.s&&dist(x.p.lat,x.p.lon,t.p.lat,t.p.lon)>.5)?null:{...t.p,same:t.p.z.some(z=>Q.some(q=>q===F(z)||near1(q,F(z))||t.ok&&F(z).length>2&&q.endsWith(F(z))))}}
/* 沒收錄的店：用同一條路、同一條巷子的其他店家推算大概的位置 */
function nearAd(A,ad){const a=adParts(ad);if(!a.road)return null;const L=[];
  for(const p of A){if(!p.ad||!p.ad.includes(a.road))continue;const b=adParts(p.ad);if(b.road!==a.road||a.sec&&b.sec&&a.sec!==b.sec||a.area&&b.area&&a.area!==b.area)continue;
    const n=+(a.lane||a.no)||0,m=+(b.lane||b.no)||0;L.push({p,s:(a.lane&&a.lane===b.lane?1e4+(a.alley===b.alley?1e3:0)-Math.abs(a.no-b.no||0):0)-Math.min(999,Math.abs(n-m))-(n%2!==m%2?20:0)})}
  L.sort((x,y)=>y.s-x.s);const t=L[0];if(!t||t.s<-150)return null;
  // 鄉鎮常有同名的路，前幾個差太遠就不採用
  return L.slice(0,6).some(x=>dist(x.p.lat,x.p.lon,t.p.lat,t.p.lon)>1.5)?null:{lat:t.p.lat,lon:t.p.lon}}
const KINDEN=[['c',/咖啡|甜點|甜品|茶|冰|烘焙|麵包|蛋糕|cafe|coffee|tea|bakery|dessert|ice cream|patisserie/i],['h',/飯店|旅館|民宿|酒店|旅社|青年旅|露營|hotel|inn\b|hostel|homestay|lodging|guest house|resort|campground|bed & breakfast/i],['f',/餐|料理|小吃|鍋|麵|飯|燒|烤|食堂|酒吧|restaurant|bistro|diner|eatery|food|noodle|barbecue|\bbar\b|grill|buffet/i],['s',/商店|商場|百貨|市場|超市|購物|服飾|store|shop|mall|market/i],['a',/公園|博物館|美術館|寺|廟|宮|神社|大社|教堂|景點|步道|海灘|老街|古蹟|故居|展望台|燈塔|瀑布|樂園|球館|球場|體育館|體育場|運動中心|巨蛋|劇場|劇院|音樂廳|影城|展覽館|動物園|水族館|植物園|廣場|碼頭|[山湖橋塔島]$|museum|park|temple|shrine|attraction|landmark|gallery|trail|beach/i]];
const nameKind=s=>kindOf(simp(s))||KINDEN.find(([,re])=>re.test(s))?.[0]||'';
/* 店名看不出是什麼店時，看同一個品牌的其他分店 */
function brandKind(A,n){const b=pkey(n.split(/[\s\-–—・·（(]/)[0]);if(b.length<2)return'';const c={};for(const p of A)if(p.z.some(z=>z.startsWith(b)))c[p.k]=(c[p.k]||0)+1;return Object.entries(c).sort((x,y)=>y[1]-x[1])[0]?.[0]||''}
/* L：從連結或截圖讀到的 {full 店名, ad 地址, lat, lon, cell, desc}；back：地址看不出城市時用的城市 */
async function linkPlace(L,back){await lib('parse.js');const n=await toTrad(tidyShop(L.full||'')),ad=await toTrad(tidyAd(L.ad)),pos=L.lat!=null?{lat:L.lat,lon:L.lon}:{};
  let id=cityByAd(ad);if(!id&&pos.lat!=null){try{const N=(await places(pos.lat,pos.lon,1)).sort((a,b)=>a.d-b.d).slice(0,8);id=N.map(p=>cityByAd(p.ad)).find(Boolean)||''}catch{}id||=cityByPos(pos.lat,pos.lon)}
  if(!id&&L.cell){const c=cellPos(L.cell);if(c)id=cityByPos(...c)}id||=cityByAd(L.full);
  const c=id?city(id):back||null,A=c?await loadPlaces(c):[],p=n?sameShop(A,[n,L.full],ad,pos):null,zh=/[\u4e00-\u9fff]\S*[路街道巷村里段]|[\u4e00-\u9fff]{2,}/.test(ad)&&!/\b(Lane|Alley|Section|Rd|St)\b/.test(ad);
  const at=pos.lat!=null?pos:p||nearAd(A,p?.ad||ad)||{},say=(L.desc||'').split('·').pop().replace(/[★☆\s]/g,''),k=p?.k||KINDEN.find(([,re])=>re.test(L.desc||''))?.[0]||nameKind(L.full||'')||(say?'o':brandKind(A,n));
  return{c:id?c:null,p:{n:p?.same?p.n:n||(ad?shortAd(ad):'地圖上的地點'),k:k||(n?'f':'a'),sure:!!k,t:p?.t||'',ad:(zh||!p?.ad?ad:p.ad)||p?.ad||'',lat:at.lat??null,lon:at.lon??null,ph:p?.ph||'',web:p?.web||'',link:1}}}
