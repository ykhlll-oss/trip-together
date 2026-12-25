/* 收藏：貼連結、截圖或文字，找出裡面的地點存起來。 */
let saveText='';
const SRC=u=>{let h='';try{h=new URL(u).hostname.replace(/^(www|m|vm|vt)\./,'')}catch{}return/instagram/.test(h)?'IG':/threads/.test(h)?'脆':/youtu/.test(h)?'YouTube':/facebook|fb\./.test(h)?'Facebook':/tiktok/.test(h)?'TikTok':/google|goo\.gl/.test(h)?'Google 地圖':/apple/.test(h)?'Apple 地圖':h||'連結'};
const getUrl=s=>s.match(/https?:\/\/[^\s"'<>，。、）)]+/)?.[0]||'';

function saveDlg(init){if(init!=null)saveText=init;
  openDlg(`<div class="in"><div class="hd"><h2>加收藏</h2>${X}</div>
<div class="two smart" style="margin-top:14px"><button type="button" class="btn big2" id="sp">${ic('share')}<span>貼上連結</span></button>${WEB?`<label class="btn big2" id="sl">${ic('pic')}<span>選截圖</span><input type="file" id="si" accept="image/*" multiple class="vh"></label>`:''}</div>
<p class="sm" id="st" role="status" style="margin-top:10px;min-height:22px"></p>
${BOX('連結、貼文內容或店名，可以直接改','貼上 Google 地圖、IG、脆、YouTube 連結，或直接打店名和城市',saveText)}
<button class="btn main full" id="sg" style="margin-top:14px">找出地點</button>
<p class="mute sm" style="margin-top:12px">在 Google 地圖、IG、脆或 YouTube 按「分享」再按「複製連結」，回來按「貼上連結」就好。Google 地圖的連結會自動帶出店名、地址和城市。${WEB?'<br>IG 不讓外面讀貼文內容；脆和 Google 地圖的短連結，每天大約只能讀 5 個。讀不到時改選一張截圖就好，截圖沒有次數限制。讀連結時，網址會傳給 YouTube 或 Microlink 查詢。<br>'+PICNOTE:''}</p></div>`);
  const x=$('#sx'),sync=textBox(sayer,v=>{saveText=v});
  const go=async()=>{saveText=x.value;if(!saveText.trim()){x.focus();return sayer('先貼上連結、選截圖，或打上店名。',1)}$('#sg').disabled=true;try{await findSpots(sayer)}finally{if($('#sg'))$('#sg').disabled=false}};
  $('#sg').onclick=go;
  $('#sp').onclick=async()=>{let t='';try{t=(await navigator.clipboard.readText()).trim()}catch{x.focus();return sayer('請在文字框長按，選「貼上」。')}if(!t)return sayer('剪貼簿是空的，先去複製連結。',1);const old=x.value.trim();x.value=old&&!old.includes(t)?t+'\n'+old:t;sync();go()};
  if($('#si'))$('#si').onchange=e=>{const F=[...e.target.files];e.target.value='';if(F.length)readShots(F,x,sayer,sync,'找出地點')};
  if(init)go()}

/* ── 讀連結 ── */
async function readLink(u){let lim=false;const src=SRC(u),j=async a=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{const r=await fetch(a,{signal:c.signal});if(r.status===429)lim=true;return r.ok?await r.json():null}catch{return null}finally{clearTimeout(t)}};
  // 地圖的長網址裡就有店名和地址，不用再問別人
  const map=mapUrls(u).length?fromMapUrl(u)||{full:'',ad:''}:null;if(map&&(map.full||map.ad||map.lat!=null||map.list))return{src,map,list:map.list,text:map.full};
  if(!WEB||src==='IG')return{src,text:''};
  if(src==='YouTube'){const d=await j('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent(u));return{src,text:d?.title||'',title:d?.title}}
  const r=await j('https://api.microlink.io/?url='+encodeURIComponent(u)),d=r?.data;if(!d)return{src,text:'',lim};
  // 地圖的短網址：先看它轉到哪個長網址，再用頁面標題「店名 · 地址」補
  if(map){const P=[...(r.redirects||[]).map(x=>x.url),d.url].map(x=>fromMapUrl(x||'')).filter(Boolean),m={full:'',ad:'',...(P.find(x=>x.full)||P.find(x=>x.ad)||P.find(x=>x.lat!=null))},t=(d.title||'').split(/\s+·\s+/);let n=/^google( maps| 地圖)?$/i.test(t[0].trim())?'':t[0].trim();
    // 標題也可能是「郵遞區號＋地址＋店名」
    const own=splitAd(n);if(own){n=own.full;m.ad||=own.ad}
    if(!m.full&&P.some(x=>x.list))return{src,list:1,text:''};if(!m.full||n.length>1&&m.full.startsWith(n))m.full=n;m.alt=n;m.ad||=n?t.slice(1).join(' '):'';m.cell||=P.find(x=>x.cell)?.cell;m.desc=/^find local businesses/i.test(d.description||'')?'':d.description||'';return{src,map:m,text:m.full}}
  const own=/on (Threads|Instagram)|^(Threads|Instagram|Facebook)$/.test(d.title||'');return{src,text:[own?'':d.title,d.description].filter(Boolean).join('\n'),title:own?d.description:d.title}}

/* ── 找出文字裡的地點 ── */
const NOTSPOT=/^(台湾|日本|韩国|泰国|越南|香港|澳门|新加坡)?(美食|小吃|景点|旅游|旅行|自由行|民宿|住宿|饭店|餐厅|咖啡|咖啡厅|咖啡馆|甜点|早餐|早午餐|午餐|晚餐|宵夜|下午茶|火锅|烧肉|拉面|牛肉面|牛肉汤|夜市|老街|车站|机场|公园|博物馆|美术馆|百货|市场|海边|沙滩|温泉|打卡|推荐|必吃|必去|懒人包|攻略|一日游|两天一夜|停车场|便利商店|伴手礼|亲子|特色|包栋|海景|老宅|深夜|网美|景观|平价|质感|位置|地址|交通|电话|时间|价格|价位|菜单|环境|服务|口味|恒春半岛|北海岸|东海岸|东北角|花东纵谷|环岛|全台|北部|中部|南部|东部|离岛|市区|私房|秘境|绝美|最美|热门|口袋名单|清单|必逛|必买)+$/;
/* 店名的記號：行首的圖示、「店名：」；📍 後面也可能是地址或「某某旁邊」 */
const PIN=/(?:(?:^|\n)\s*(?:🏠|🏡|🍽️?|🍴|☕️?|🏨|🍰|🍜|🍲|🧋|🍺|🛏️?)|📍|📌|(?:店名|店家|店鋪|(?:民宿|飯店|餐廳|咖啡廳|景點|地點)(?:名稱|名字)?|名稱)\s*[:：｜|])\s*[:：]?\s*([^\n#＃,，|｜📍📌⏰🕐☎📞💰📮]{2,30})/gu;
const QUOTED=/[「『《【〈]([^「」『』《》【】〈〉\n]{2,18})[」』》】〉]/g,LATIN=/[A-Z][\w'’&.]*(?:[ ](?:[A-Z&][\w'’&.]*|of|the|de|la|by))+(?:\s*[\u4e00-\u9fff]{1,6}店)?|[A-Za-z][\w'’&.]{2,}\s*[\u4e00-\u9fff]{1,6}店/g;
/* 清單的每一行：1. ① 1️⃣ ✔️ ・ */
const BULLET=/^\s*(?:\d{1,2}\s*[.、)）]|\d\uFE0F?\u20E3|[①-⑳❶-❿]|[✔✅☑✓🔸🔹🔺▪•‧・➤👉▶⭐✨🌟💡]\uFE0F?)\s*(?=\S)/u;
const SHOPEND=/(?:会馆|民宿|饭店|酒店|旅店|旅馆|行馆|山庄|咖啡|咖啡[厅馆店]|餐厅|食堂|小吃店?|小馆|面店|面馆|冰店|冰室|豆花|火锅|烧肉|牛排|酒吧|茶[屋馆坊]|甜点店?|烘焙|面包店?|寿司|拉面|居酒屋|热炒|锅物|蛋糕店?|早午餐|牧场|农场|园区|步道|瀑布|老街|夜市|仓库|旗舰店|[本总分]店|食府|商行|cafe|coffee|bistro|bakery|bar)$/i;
/* 貼文寫的地址和收錄的是不是同一條路：不是的話，多半是同名的另一家，用貼文的 */
const sameRoad=(a,b)=>{const r=s=>simp(s||'').match(/[\u4e00-\u9fff]{2,4}?(?:大道|[路街])/g)?.at(-1)?.slice(-3)||'';return!r(a)||!r(b)||r(a)===r(b)};
/* 標題、心得、價錢，不是店名 */
const JUNK=/必[吃去逛喝住買买玩]|推[薦荐]|懶人|懒人|攻略|私藏|[隱隐]藏|精[選选]|整理|特輯|特辑|合集|\d+\s*[間间家個个大]|\d{3,}|一晚|每人|低消|新[開开]|人[氣气]|排[隊队]|超|很|真的|最|好[吃喝玩]|打卡|[網网]美|美食|收藏|分享|停[車车]/;
/* 「湯咖哩 GARAKU」：前面是賣什麼，後面才是店名。沒有寫店名就回空的 */
const offDish=x=>{const m=x.match(/^(\S{1,5})\s+(\S.+)$/);return m&&DISH.test(simp(m[1]))&&!DISH.test(simp(m[2]))?m[2]:''};
/* 沒收錄的店，看名字和貼文猜是吃的、住的還是玩的 */
const guessKind=(n,text)=>{const z=simp(n),t=simp(text),o=offDish(n);return INNISH.test(z)?'h':o?kindOf(z.split(/\s/)[0]):kindOf(z)||(/民宿|住宿|一晚|一泊|入住|订房/.test(t)?'h':/咖啡|甜点|蛋糕|饮料|手摇/.test(t)?'c':/吃|餐|美食|小吃|料理|火锅|锅物|拉面|米其林|排队|菜单|口味|[烤烧牛羊猪鸡鸭鹅]肉|咖哩|生鱼片|海鲜|小笼|面店|热炒/.test(t)?'f':'a')};
/* 貼文裡的地址：不當店名，配給前面那家 */
const POSTAD=/(?:[\u4e00-\u9fff]{2,3}[市縣]\s*)?(?:[\u4e00-\u9fff]{1,3}[區鄉鎮市]\s*)?(?:[\u4e00-\u9fff]{1,4}[里村]\s*)?[\u4e00-\u9fff\d]{1,7}(?:大道|[路街道巷村])?(?:[一二三四五六七八九十\d]{1,2}段)?\s*(?:\d+\s*巷)?\s*(?:\d+\s*弄)?\s*\d+(?:[-之]\d+)*\s*號(?:之\d+)?(?:\s*(?:地下)?B?[\d一二三四五六七八九十]+\s*樓)?/g;
/* 全台景點名單：貼文提到的景點多半在哪個縣市 */
async function cityBySpotName(text){const Z=pkey(text),V={};for(const p of await load('spots').catch(()=>[])){const z=zOf(p).find(z=>z.length>3&&Z.includes(z));if(z){const id=cityByAd(p.ad);if(id)V[id]=(V[id]||0)+z.length}}return Object.entries(V).sort((a,b)=>b[1]-a[1])[0]?.[0]||''}
function cityByPick(s){const z=pkey(s);let b=null;for(const c of IDX.cities)for(const p of c.pick)for(const n of[p[0],p[1]]){const k=pkey(n);if(k.length>2&&z.includes(k)&&(!b||k.length>b.l))b={l:k.length,id:c.id}}return b?.id||''}
async function spotsIn(text,c){const A=c?await loadPlaces(c):[],hit=[],cz=c?c.zh.split(/[・（）]/).map(z=>pkey(z).replace(/[市县]$/,'')):[],raw=text,ads=[...text.matchAll(POSTAD)].map(m=>({s:tidyAd(m[0]),i:m.index}));
  text=text.replace(POSTAD,m=>'\n'+' '.repeat(Math.max(0,m.length-1)));if((text.match(/[\s：:，,；;。]\d{1,2}[.、)）]\s*[^\d\s.]/g)||[]).length>1)text=text.replace(/[\s：:，,；;。](?=\d{1,2}[.、)）]\s*[^\d\s.])/g,'\n');text=text.split('\n').map(l=>/^\s*(?:⏰|🕐|🕙|⏱|☎|📞|📱|💰|💵|🚗|🅿)|營業時間|公休|電話\s*[:：]|低消/u.test(l)?' '.repeat(l.length):l).join('\n');const Z=pkey(text);
  const bad=z=>z.length<3||NOTSPOT.test(z)||cz.some(n=>z===n||NOTSPOT.test(z.replace(n,''))||z.startsWith(n)&&(/^[市县]?.{1,3}[区乡镇]$/.test(z.slice(n.length))||isArea(z.slice(n.length).replace(/^[市县]/,''))))||GENERIC.test(z)||/^(.{2,3}[市县])?.{1,3}[区乡镇]$/.test(z)||/^.{1,2}[^夜][市县]$/.test(z);
  const strip=s=>{s=s.replace(/(\S)\s*[#＃]\S.*$/u,'$1').replace(BULLET,'').replace(/\d{1,2}[:：]\d{2}(\s*[-~–]\s*\d{1,2}[:：]\d{2})?/g,' ').replace(/[！!？?。].*$/,'').replace(/^([^\p{L}\p{N}]*[\p{L}\p{N}][^\n]*?)\s*\p{Extended_Pictographic}.*$/u,'$1').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N})）]+$/gu,'').trim();if(offDish(s))return s;for(const z of c?c.zh.split(/[・（）]/):[]){const k=z.replace(/[市縣]$/,'');if(s.startsWith(k)&&s.length>k.length+1)s=s.slice(s.startsWith(z)?z.length:k.length).trim()}return s};
  // 「在東市場吃了某某店」：市場只是說明位置
  const where=(p,z)=>p.t==='market'&&/^(?:里|內|内|旁|對面|对面|附近|吃|的|買|买)/.test(Z.slice(Z.indexOf(z)+z.length));
  for(const p of A){const z=p.z.find(z=>z.length>=(p.star||p.x?3:4)&&!bad(z)&&Z.includes(z)&&!where(p,z));if(z)hit.push({p,z,i:Z.indexOf(z)})}
  // 離市區遠的景點（七美、阿里山）不在上面的範圍，用全台名單再找一次
  if(c)for(const p of await load(c.cc==='TW'?'spots':'asia').catch(()=>[])){if(p.t==='town'||(c.cc==='TW'?!p.ad.startsWith(c.zh.slice(0,2)):dist(c.lat,c.lon,p.lat,p.lon)>80))continue;const z=zOf(p).find(z=>z.length>3&&!bad(z)&&Z.includes(z)&&!where(p,z));if(z&&!hit.some(h=>h.z===z))hit.push({p:{...p,d:dist(c.lat,c.lon,p.lat,p.lon),x:p.x??1},z,i:Z.indexOf(z)})}
  // 同一段文字只留最長、最可靠的一個
  hit.sort((a,b)=>b.z.length-a.z.length||(rank(b.p,c.r)||0)-(rank(a.p,c.r)||0));const out=[];for(const h of hit)if(!out.some(o=>h.i<o.i+o.z.length&&o.i<h.i+h.z.length||o.z.includes(h.z)))out.push(h);
  // 有記號的、清單裡的、寫在「」裡的，就算沒收錄也留著；短短一行的（截圖常見）要對得到才算
  const L=text.split('\n'),B=L.filter(l=>BULLET.test(l)),C=[],put=(s0,pin,near)=>{const s=strip(s0),o=s0.trim().replace(BULLET,'');if(s)C.push({s,pin,near,full:o.length>s.length&&o.length<16&&o.endsWith(s)?o:s})};
  for(const m of text.matchAll(PIN))put(m[1].replace(/\s+\d+\s*[樓F]$/i,''),/旁邊|附近|對面|隔壁|門口|巷口|步行/.test(m[1])?0:2);
  for(const m of text.matchAll(QUOTED))put(m[1],2);
  if(B.length>1)for(const l of B){const n=l.replace(BULLET,'').split(/[：:｜|（(，,、\-–—~]/)[0];if(n.length<15&&!/先|記得|不要|建議|可以|需要|元|分鐘|小時/.test(n))put(n,2)}
  // 「香港｜尖沙咀｜蘭芳園」：前面是地區，最後才是店名
  for(const l of L){const Q=l.split(/\s*[｜|]\s*/).map(strip);if(Q.length>1&&Q.at(-1).length<15&&!/[的裡裏]/.test(Q.at(-1))&&Q.slice(0,-1).every(x=>{const k=pkey(x);return!k||isArea(k)||NOTSPOT.test(k)||cz.some(n=>k.startsWith(n)&&k.length<n.length+4)}))put(Q.at(-1),2)}
  if(L.filter(l=>/^\s*\d{1,2}[:：]\d\d/.test(l)).length>1){try{for(const x of parsePlan(text,{day:0,today:ds(new Date()),cities:CITYZ()}).items)if(!x.tbd&&x.n&&!/[th]/.test(x.k||'')&&(!x.act||x.V?.[0]!==x.n))put(x.n,2)}catch{}}
  for(const l of L){const W=l.trim().split(/\s+/).map(strip).filter(x=>x.length>1);if(W.length>2&&W.every(x=>x.length<9&&/^[\u4e00-\u9fff]+$/.test(x)))for(const x of W)put(x,SHOPEND.test(simp(x))&&simp(x).replace(SHOPEND,'')?2:1,W.map(pkey))}
  for(const l of L.flatMap(l=>l.split(/[！!？?。｜|】✨🔥💯❤️👇]+/u))){const P=l.replace(/^[^：:]{1,8}[：:](?!\d)/,'').split(/\s*(?:➡️?|→|➔|➕|＋|\+|、|／|>)\s*/u).map(x=>strip(x)).filter(x=>x.length>1&&x.length<15);if(P.length>1)for(const x of P)put(x,offDish(x)||SHOPEND.test(simp(x))&&simp(x).replace(SHOPEND,'')&&!/的/.test(x)?2:1,P.map(pkey))}
  for(const m of raw.matchAll(/(?:這[家間]|叫做?|名叫|店名是|旁邊的|附近的)\s*([^\n，,。！!？?、]{2,20})/g))if(SHOPEND.test(simp(strip(m[1])))&&simp(strip(m[1])).replace(SHOPEND,''))put(m[1],2);
  for(const l of L){const x=strip(l);if(x.length>2&&x.length<16)put(x,offDish(x)||SHOPEND.test(simp(x))&&!/^(?:今天|昨天|前天|明天|剛剛|終於|我們?|大家|一起)|[來去]吃/.test(x)&&simp(x).replace(SHOPEND,'')&&!/的/.test(x)?2:0)}
  // 比較確定的先放，同一串裡的其他家才跟得上
  C.sort((a,b)=>b.pin-a.pin);const seen=new Set(),maybe=[];for(const{s,pin,near,full}of C.slice(0,60)){const k=pkey(s),isAd=isAddr(s)||/[路街道巷]\S*\d+\s*號/.test(s);if(isAd||bad(k)&&!(pin===2&&k.length===2&&!NOTSPOT.test(k)&&!cz.includes(k))||seen.has(k)||s.length>24||JUNK.test(s)||pin===2&&/^.[区乡镇市]$/.test(k)||out.some(o=>k.includes(o.z)||o.z.includes(k)))continue;seen.add(k);
    const p=c&&k.length>2?await findPlace([s,offDish(s)].filter(Boolean),c,A):null,i=Math.max(0,Z.indexOf(k));if(p&&(pin||p.star||p.x)){if(!out.some(o=>o.p?.n===p.n))out.push({p,z:p.z?.[0]||k,i})}else if(pin===2||pin&&near.some(n=>out.some(o=>o.z===n||n.includes(o.z)||o.z.includes(n))))out.push({name:full,z:k,i})}
  // 英文店名：Jay Fai 對到 Raan Jay Fai
  for(const m of text.matchAll(LATIN)){const k=pkey(m[0]);if(k.length<5||out.some(o=>o.z.includes(k)||k.includes(o.z)))continue;const p=A.filter(p=>p.z.some(z=>z.includes(k)||z.length>5&&k.includes(z))).sort((a,b)=>rank(b,c.r)-rank(a,c.r))[0];if(p)out.push({p,z:k,i:Z.indexOf(k)});else if(!/^(?:instagram|threads|youtube|facebook|follow|must|open|google)/i.test(m[0])&&out.length<8)out.push({name:m[0].trim(),z:k,i:Z.indexOf(k)})}
  if(!out.length)for(const m of text.matchAll(/[A-Z][A-Za-z'’&]{3,}/g))if(!/^(?:instagram|threads|youtube|facebook|google|line)$/i.test(m[0])&&!out.some(o=>o.name===m[0]))out.push({name:m[0],z:pkey(m[0]),i:Z.indexOf(pkey(m[0]))});
  // 都沒有：從「今天來吃鼎泰豐信義店」這種句子裡找
  if(!out.length)for(const l of text.split(/[\n，,。！!；;]/).slice(0,8)){if(/[？?嗎吗]/.test(l))continue;const m=l.trim().match(/^(?:今天|昨天|前天|上次|這次|剛剛|剛|終於|週末|第一次|又|再次|特地|專程|跑|我們?|大家|一起)*(?:(?:來到|來|去到|去|跑到|回到|到|在|吃|喝|住|逛|訪)了?)+(\S{2,16})$/),e=digest(m?pr(m[1]):tidyTalk(l.trim(),{}),true).E[0];if(e?.n&&(e.sure||m)&&!e.act&&!e.tbd&&e.n.length<16&&!/^(?:今天|昨天|前天|明天|剛剛|終於)/.test(e.n)&&!JUNK.test(e.n)&&!bad(pkey(e.n))&&!DISH.test(simp(e.n)))out.push({name:e.n,z:pkey(e.n),i:0})}
  // 「面對渡月橋」「信義威秀旁邊」是在講位置，有別的店就不收
  const only=out.filter(o=>!new RegExp('(?:面對|對面是|樓下(?:就)?是|走路到)\\s*'+(o.p?.n||o.name).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).test(raw));if(only.length)out.splice(0,99,...only);out.sort((a,b)=>a.i-b.i);
  // 地址配給寫在它前面的那一家；只有一家的話，寫在前面後面都算
  for(const a of ads){const z=pkey(text.slice(0,a.i)).length,own=out.length===1?out[0]:out.filter(o=>o.i<z).at(-1);if(own&&!own.ad)own.ad=a.s}
  return out.slice(0,15)}

/* 地圖連結或店家頁的截圖：店名、地址、城市都有，直接帶入 */
const CARD=/^(餐廳|住宿|地點)：(.{2,40}?)(?:（([^（）]*[路街道巷村里段][^（）]*號[^（）]*)）)?$/gm;
async function shopsIn(say,M,C){const S=[];let lim=false,list=false;const add=async(L,url,back)=>{const q=await linkPlace(L,back);if(!S.some(x=>x.n===q.p.n&&x.p.ad===q.p.ad))S.push({n:q.p.n,p:q.p,link:q.p,cid:q.c?.id||back?.id||'',url})};
  for(const[i,u]of M.entries()){say(M.length>1?`正在讀第 ${i+1}/${M.length} 個地圖連結…`:'正在讀地圖連結，大約要幾秒…');const r=await readLink(u);lim||=r.lim;list||=r.list;if(r.map&&(r.map.full||r.map.ad||r.map.lat!=null))await add(r.map,u)}
  const T0=hub?null:T();C.sort((a,b)=>!a[3]-!b[3]);for(const c of C){const id=S.find(x=>x.cid)?.cid||(c[3]?'':T0?cityOf(T0,day).id:'');await add({full:c[2],ad:c[3]||'',desc:{餐廳:'餐廳',住宿:'住宿 飯店'}[c[1]]||''},'',id?city(id):null)}
  return{S,why:list?'這是整份清單的連結，讀不到裡面有哪些店。請打開想存的那一家，再複製它的連結。':(lim?'今天免費讀連結的次數用完了。':'這個連結讀不到內容。')+'請在 Google 地圖打開這家店，截一張圖，回上一步按「選截圖」，店名和地址就會自動帶入。'}}
async function findSpots(say){await lib('parse.js');const tw=await toTrad(saveText);if(tw!==saveText&&$('#sx'))$('#sx').value=saveText=tw;const M=mapUrls(saveText).slice(0,5),C=[...saveText.matchAll(CARD)].slice(0,8),G=M.length||C.length?await shopsIn(say,M,C):null,S1=G?.S||[],all=saveText,only=all.replace(MAPURL,'').replace(CARD,'').trim(),u=getUrl(only);
  if(!$('#sx'))return;const left=only.split('\n').map(l=>l.trim()).filter(l=>l&&!S1.some(x=>l.includes(x.n)||tidyAd(l)===x.p.ad));
  // 只有店家：直接確認，附帶的一兩句話放備註
  if(G&&!u&&left.length<3)return confirmSpots(S1,{url:M[0]||'',src:M.length?SRC(M[0]):'',title:'',city:'',note:S1.length===1?left.join('，').slice(0,200):'',why:G.why,map:1});
  let L={src:'',text:''};if(u){say(`正在讀 ${SRC(u)} 連結…`);L=await readLink(u)}
  const mine=only.replace(u,'').trim(),txt=await toTrad([mine,L.text].filter(Boolean).join('\n'));if(!$('#sx'))return;
  say('正在找裡面的地點…');const T0=hub?null:T(),cid=topCity(cityVotes(txt.split(/[\n，,、。！!？?|｜・]/).map(s=>s.trim()).filter(s=>s.length>1&&s.length<16),txt))||cityByPick(txt)||S1.find(x=>x.cid)?.cid||[...txt.matchAll(POSTAD)].map(m=>cityByAd(tidyAd(m[0]))).find(Boolean)||await cityBySpotName(txt),c=cid?city(cid):null;
  // 沒收錄的店，貼文有寫地址就用地址定位
  let S=[];for(const h of await spotsIn(txt,c)){if(h.p&&(!h.ad||sameRoad(h.p.ad,h.ad))){S.push({n:h.p.n,p:h.p});continue}h.name||=h.p.n;const k=h.p?.k||guessKind(h.name,txt);if(!h.ad){S.push({n:h.name,k});continue}const q=await linkPlace({full:h.name,ad:h.ad},c);S.push({n:h.name,k:q.p.sure?q.p.k:k,p:{...q.p,n:h.name},link:{...q.p,n:h.name},cid:q.c?.id||cid})}
  // 沒有對到收錄的地點，但自己打的很短，就當作店名
  const typed=mine.split('\n').map(s=>s.replace(/(\S)\s*[#＃]\S.*$/u,'$1').trim()).filter(Boolean);if(!S.length&&!S1.length&&typed.length===1&&!/^(?:今天|昨天|前天|明天|剛剛|終於)/.test(typed[0])&&typed[0].length<=20&&!/[，,。！!？?嗎吗]/.test(typed[0])&&!(JUNK.test(typed[0])&&typed[0].length>7)){let n=typed[0];if(c)for(const z of c.zh.split(/[・（）]/)){const k=z.replace(/[市縣]$/,'');if(n.startsWith(k)&&n.length>k.length+1)n=n.slice(n.startsWith(z)?z.length:k.length).trim()}S=[{n}]}
  if(!$('#sx'))return;S=[...S1,...S.filter(x=>!S1.some(y=>y.n===x.n)).map(x=>({...x,...(S1.length?{cid}:{})}))];confirmSpots(S,{url:u,src:L.src,title:(L.title||'').split('\n')[0].slice(0,60),city:cid||T0&&cityOf(T0,day).id||'',sure:!!cid,ig:L.src==='IG'&&!mine,why:mine?'':L.lim?'今天免費讀連結的次數用完了。':u&&!L.text&&L.src!=='IG'?`這個 ${L.src} 連結讀不到內容。`:''})}

/* ── 確認 ── */
const SK={...KIND,o:'其他'};
/* 地址裡已經有城市名，就不用再寫一次 */
const cityIn=(ad,id)=>!!ad&&city(id).zh.split(/[・（）]/).some(z=>z.length>1&&ad.includes(z.replace(/[市縣]$/,'')));
function confirmSpots(S,o){const none=!S.length;if(none)S=[{n:'',blank:1}];const ids=[...new Set(S.map(x=>x.cid).filter(Boolean))],link=S.some(x=>x.link);let cid=o.city||(ids.length===1?ids[0]:'');
  openDlg(`<form id="vf"><div class="hd"><h2>${none?'這是哪裡？':`找到 ${S.length} 個地方`}</h2>${X}</div><p class="mute sm" style="margin-top:6px">${none?(o.ig?'IG 不讓外面讀貼文內容。打上店名，或回去選一張這則貼文的截圖，連結會一起存。':o.why?o.why+(o.map?'也可以直接打上店名。':'打上店名，或回去選一張截圖，連結會一起存。'):'沒有認出店名。打上名稱，之後排行程才能建議你去；也可以先只存連結。'):link?'店名和地址都帶進來了，沒錯就按「存起來」。':'不要的取消勾選，名稱可以直接改。'}</p>${o.title?`<p class="sm" style="margin-top:8px">來源：${esc(o.title)}</p>`:''}
<label class="f">城市<button type="button" class="btn full" id="vc">${cid?esc(city(cid).zh):ids.length>1?'每個地方各自依地址判斷':'選擇城市'}</button></label><div class="rvs" id="vl"></div><button type="button" class="btn full" id="vm" style="margin-top:10px">${ic('plus')}再加一個地方</button><label class="f">備註<input id="vo" maxlength="200" placeholder="想吃什麼、誰推薦的" value="${esc(o.note||'')}"></label><div class="rb"><button type="button" class="btn" id="vb">上一步</button><button class="btn main">存起來</button></div></form>`);
  const row=x=>{const el=document.createElement('fieldset');el.className='rv';el.innerHTML=`<div class="row"><input type="checkbox" class="rc" checked aria-label="收藏這個地方"><input class="rn grow" maxlength="80" aria-label="名稱" placeholder="店名或景點" value="${esc(x.n)}"><select class="rk" aria-label="類型" style="width:104px;flex:none">${['a','f','c','s','h','o'].map(k=>`<option value="${k}">${SK[k]}</option>`).join('')}</select></div><p class="sm rp mute"></p>`;$('#vl').append(el);el.x=x;
    const show=()=>{const p=x.p,r=$('.rp',el);r.className='sm rp'+(p?'':' mute');r.innerHTML=p?`${ic('near')}<span class="grow">${[x.cid&&x.cid!==cid&&!cityIn(p.ad,x.cid)?city(x.cid).zh:'',p.ad||(cid?city(cid).zh:''),tname(p.t,$('.rk',el).value||p.k)].filter(Boolean).map(esc).join('・')}</span>`:'';if(p&&!cid&&!x.cid)$('.grow',r).append('。這個城市還沒收錄，一樣可以存');if(!p&&$('.rn',el).value.trim())r.textContent=cid?'沒有對到收錄的地點，會用名稱開 Google 地圖。':'選了城市，才能對到地圖位置。'};
    el.locate=async()=>{const n=$('.rn',el).value.trim();x.p=x.link?{...x.link,n}:null;if(x.link)return show();if(n&&cid){$('.rp',el).textContent='正在對地圖…';const p=await findPlace([n],city(cid));if(!el.isConnected||$('.rn',el).value.trim()!==n)return;x.p=p;if(p){$('.rn',el).value=p.n;$('.rk',el).value=p.k}}show()};
    $('.rn',el).onchange=el.locate;$('.rc',el).onchange=e=>el.classList.toggle('no',!e.target.checked);$('.rk',el).value=x.k||x.p?.k||kindOf(simp(x.n))||'a';if($('.rk',el).selectedIndex<0)$('.rk',el).value='a';if(x.n&&!x.p)el.locate();else show();return el};
  S.forEach(row);$('#vm').onclick=()=>$('.rn',row({n:''})).focus();$('#vb').onclick=()=>saveDlg();
  $('#vc').onclick=()=>{const now=$$('#vl .rv').map(el=>({n:$('.rn',el).value.trim(),k:$('.rk',el).value,blank:el.x.blank,...(el.x.link?{link:el.x.link,url:el.x.url,p:{...el.x.link,n:$('.rn',el).value.trim()}}:{})})).filter(x=>x.n),note=$('#vo').value;cityDlg('在哪個城市？',id=>confirmSpots(now,{...o,note,city:id,sure:true}))};
  $('#vf').onsubmit=e=>{e.preventDefault();const note=$('#vo').value.trim(),add=[];let dup=0;
    for(const el of $$('#vl .rv')){if(!$('.rc',el).checked)continue;const n=$('.rn',el).value.trim();if(!n)continue;const p=el.x.p&&el.x.p.n===n?el.x.p:null,x={id:uid(),n,k:$('.rk',el).value,city:el.x.cid||cid,lat:p?.lat??null,lon:p?.lon??null,ad:p?.ad||'',ph:p?.ph||'',web:p?.web||'',url:el.x.url||o.url||'',note,u:Date.now()},old=isSaved(x);
      if(old){dup++;if(x.url)old.url=x.url;if(note)old.note=note;old.u=x.u}else add.push(x)}
    if(!add.length&&!dup){if(!o.url)return toast('先打上名稱');add.push({id:uid(),n:o.title||SRC(o.url)+' 貼文',k:'o',city:cid,lat:null,lon:null,ad:'',ph:'',web:'',url:o.url,note,u:Date.now(),raw:1})}
    saved.push(...add);keepSaved();saveText='';savedDlg('');render();toast(add.length?`已收藏 ${add.length} 個地方`:'原本就收藏過，已更新連結和備註')}}

/* ── 清單 ── */
let svKind='';
function savedDlg(cid){const all=[...saved].sort((a,b)=>b.u-a.u),C=[...new Set(all.map(x=>x.city))].filter(Boolean),inC=cid?savedIn(city(cid)):all,ids=new Set(inC.map(x=>x.id)),K=['a','f','c','s','h','o'].filter(k=>inC.some(x=>x.k===k));if(!K.includes(svKind))svKind='';
  const L=all.filter(x=>ids.has(x.id)&&(!svKind||x.k===svKind)),t=hub?null:T();if(cid&&!C.includes(cid))C.unshift(cid);
  openDlg(`<div class="in"><div class="hd"><h2>收藏的地方</h2>${X}</div><button class="btn main full" id="va" style="margin-top:12px">${ic('plus')}加收藏</button>${all.length?`<select id="vs" aria-label="城市" style="margin-top:12px"><option value="">全部城市（${all.length}）</option>${C.map(i=>`<option value="${esc(i)}" ${i===cid?'selected':''}>${esc(city(i).zh)}（${savedIn(city(i)).length}）</option>`).join('')}</select>`:''}${K.length>1?`<div class="chips">${['',...K].map(k=>`<button data-vk="${k}" aria-pressed="${svKind===k}">${k?SK[k]:'全部'}</button>`).join('')}</div>`:''}
<ul class="svl">${L.map(x=>`<li><div class="nr"><div class="grow"><strong>${esc(x.n)}</strong><p class="sm"><span class="tag">${SK[x.k]||'其他'}</span><span class="mute">${[x.city&&!cityIn(x.ad,x.city)?city(x.city).zh:'',x.ad].filter(Boolean).map(esc).join('・')||'還沒設定城市'}</span></p></div>${shot(x)?tile(x,60):''}</div>${x.note?`<p class="sm">${esc(x.note)}</p>`:''}${t&&live(t.items).some(i=>i.n===x.n)?'<p class="sm mute">已在這趟行程裡</p>':''}<div class="acts">${t&&!x.raw?`<button class="btn main" data-vp="${x.id}">${ic('plus')}加入行程</button>`:''}${mapUrls(x.url||'').length?ext(x.url,esc(SRC(x.url))):(/^https?:/.test(x.url||'')?ext(x.url,'看 '+esc(SRC(x.url))):'')+(x.raw?'':ext(gmap(x.n,x.ad||(x.city?city(x.city).zh:'')),'Google 地圖'))}<button class="btn" data-ve="${x.id}">編輯</button></div></li>`).join('')}</ul>${L.length?'':`<p class="empty">${all.length?'這裡還沒有收藏。':'還沒有收藏。看到想去的，複製連結或截圖丟進來就好。'}</p>`}
<div class="two" style="margin-top:18px">${all.length?'<button class="btn" id="vx">分享或備份收藏</button>':''}<button class="btn${all.length?'':' full'}" id="vi">匯入收藏</button></div></div>`);
  $('#va').onclick=()=>saveDlg('');if($('#vs'))$('#vs').onchange=e=>{svKind='';savedDlg(e.target.value)};
  $$('[data-vk]').forEach(b=>b.onclick=()=>{svKind=b.dataset.vk;savedDlg(cid)});
  $$('[data-vp]').forEach(b=>b.onclick=()=>{const x=saved.find(s=>s.id===b.dataset.vp);placeDlg(x)});
  $$('[data-ve]').forEach(b=>b.onclick=()=>editSaved(b.dataset.ve,cid));
  if($('#vx'))$('#vx').onclick=()=>{const u=location.origin+location.pathname+'?openExternalBrowser=1#c='+packAll([],saved),n=saved.length;if(!WEB)return copy('JTZS:'+u.split('#c=')[1],'已複製，到另一台按「匯入收藏」貼上');navigator.share?navigator.share({title:'收藏的地方',text:`【揪團走】${n} 個收藏的地方`,url:u}).catch(()=>{}):copy(u,'已複製連結，點開就會加進收藏')};
  $('#vi').onclick=()=>{openDlg(`<form id="vq"><div class="hd"><h2>匯入收藏</h2>${X}</div><button type="button" class="btn main full tall" id="vj" style="margin-top:14px">${ic('link')}貼上連結</button><label class="f">沒反應的話，在這裡長按貼上<textarea id="vt" rows="3"></textarea></label><button class="btn full" style="margin-top:14px">匯入</button></form>`);
    const put2=async()=>{const s=$('#vt').value;if(!s.trim())return toast('先貼上收藏的連結');let r;try{r=await unpackAll(s)}catch{return toast('連結不完整，請重新複製一次')}if(!r.saved.length)return toast('這個連結裡沒有收藏');const n=addSaved(r.saved);savedDlg('');render();toast(n?`已加入 ${n} 個收藏`:'這些都收藏過了')};
    $('#vq').onsubmit=e=>{e.preventDefault();put2()};$('#vj').onclick=async()=>{let s='';try{s=await navigator.clipboard.readText()}catch{}if(!$('#vt'))return;if(!s.trim()){$('#vt').focus();return toast('在框框裡長按，選「貼上」')}$('#vt').value=s;put2()}}}

function editSaved(id,back){const x=saved.find(s=>s.id===id);if(!x)return savedDlg(back);let cid=x.city;
  openDlg(`<form id="vg"><div class="hd"><h2>編輯收藏</h2>${X}</div><label class="f">名稱<input id="v1" required maxlength="80" value="${esc(x.n)}"></label><div class="two"><label class="f">類型<select id="v2">${['a','f','c','s','h','o'].map(k=>`<option value="${k}" ${k===x.k?'selected':''}>${SK[k]}</option>`).join('')}</select></label><label class="f">城市<select id="v3"><option value="">未設定</option>${IDX.cities.map(c=>`<option value="${c.id}" ${c.id===cid?'selected':''}>${esc(c.zh)}</option>`).join('')}</select></label></div><label class="f">備註<input id="v4" maxlength="200" value="${esc(x.note)}"></label><button class="btn main full" style="margin-top:16px">儲存</button><div class="acts"><button type="button" class="btn" id="v6">返回收藏</button><button type="button" class="btn hot" id="v5">刪除</button></div></form>`);
  $('#v6').onclick=()=>savedDlg(back);
  $('#v5').onclick=()=>{saved=saved.filter(s=>s!==x);keepSaved();savedDlg(back);render();undo('已刪除「'+x.n+'」',()=>{saved.push(x);keepSaved();render();if($('.svl'))savedDlg(back)})};
  $('#vg').onsubmit=async e=>{e.preventDefault();const n=$('#v1').value.trim(),c=$('#v3').value;if(!n)return;const k=$('#v2').value,note=$('#v4').value.trim(),moved=n!==x.n||c!==x.city;
    if(moved){await lib('parse.js');const p=c?await findPlace([n],city(c)):null;Object.assign(x,{n:p?.n||n,lat:p?.lat??null,lon:p?.lon??null,ad:p?.ad||'',ph:p?.ph||'',web:p?.web||''})}
    if(n!=='')delete x.raw;Object.assign(x,{city:c,k,note,u:Date.now()});keepSaved();savedDlg(back);render();toast('已儲存')}}
