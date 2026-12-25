/* 用說的、用截圖或貼文字，整理成行程。需要時才載入；OCR 在自己的裝置上跑，圖片不會傳出去。 */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let smartText='',smartNew=false,rec=null;
const stopRec=()=>{const r=rec;rec=null;try{r?.stop()}catch{}};
$('#dlg').addEventListener('close',stopRec);

/* 文字框：跟著內容長高，貼上的簡體立刻轉成繁體。打字、說話時只記內容，不動框裡的字 */
const BOX=(label,hint,v)=>`<div class="row" style="margin-top:4px"><label class="grow sm" for="sx" style="font-weight:600">${label}</label><button type="button" class="ru" id="sc">清空</button></div><textarea id="sx" rows="6" placeholder="${hint}">${esc(v)}</textarea>`;
function textBox(say,keep){const x=$('#sx'),max=()=>innerHeight*.46,sync=()=>{keep(x.value);x.style.height='auto';x.style.height=Math.min(max(),Math.max(150,x.scrollHeight+4))+'px';$('#sc').hidden=!x.value};
  // 打字、說話時只長高，不重排，免得打斷鍵盤的語音輸入
  const grow=()=>{keep(x.value);$('#sc').hidden=!x.value;if(x.scrollHeight>x.clientHeight+2&&x.offsetHeight<max())x.style.height=Math.min(max(),x.scrollHeight+4)+'px'};
  x.oninput=()=>{grow();if(isHans(x.value))say('收到簡體字，整理時會自動轉成繁體。')};x.onchange=sync;
  x.onpaste=()=>setTimeout(async()=>{const v=x.value,t=await toTrad(v);if(t!==v&&x.value===v){x.value=t;sync();say('已轉成繁體。')}});
  $('#sc').onclick=()=>{stopRec();x.value='';sync();say('')};sync();return sync}
const sayer=(s,hot)=>{const e=$('#st');if(e){e.textContent=s;e.style.color=hot?'var(--hot)':''}};
const PICNOTE='選照片時 iPhone 會跳出隱私提醒，意思是 App 只看得到你選的那幾張，照常選就好。圖片留在你的手機裡，別人看不到。';

function smartDlg(isNew){smartNew=isNew;stopRec();
  openDlg(`<div class="in"><div class="hd"><h2>用說的或截圖加行程</h2>${X}</div>
<div class="two smart" style="margin-top:14px">${WEB&&(SR||IOS)?`<button type="button" class="btn big2" id="sm" aria-pressed="false">${ic('mic')}<span>${IOS?'用說的':'開始說'}</span></button>`:''}${WEB?`<label class="btn big2" id="sl">${ic('pic')}<span>選截圖</span><input type="file" id="si" accept="image/*" multiple class="vh"></label>`:''}</div>
<p class="sm" id="st" role="status" style="margin-top:10px;min-height:22px"></p>
${BOX('說的內容或讀到的文字，可以直接改','第一天早上十點去赤崁樓，十二點吃度小月，下午三點到五點安平古堡',smartText)}
<button class="btn main full" id="sg" style="margin-top:14px">整理成行程</button>
<p class="mute sm" style="margin-top:12px">${IOS||!WEB?'用說的：點一下文字框，再按鍵盤上的麥克風，通常在右下角。':'按「開始說」沒反應時，點一下文字框，再按鍵盤上的麥克風說也可以。'}${WEB?'<br>'+PICNOTE:''}</p></div>`);
  const x=$('#sx'),sync=textBox(sayer,v=>{smartText=v}),go=$('#sg');
  go.onclick=async()=>{stopRec();smartText=x.value;if(!smartText.trim()){x.focus();return sayer('先說一段、選截圖，或在這裡打字。',1)}go.disabled=true;try{await smartGo(sayer)}finally{go.disabled=false}};
  if($('#si'))$('#si').onchange=e=>{const F=[...e.target.files];e.target.value='';if(F.length)readShots(F,x,sayer,sync,'整理成行程')};
  if($('#sm'))$('#sm').onclick=()=>IOS?byKeyboard(x,sayer,sync):rec?stopRec():listen(x,sayer,sync)}

/* ── 語音 ── */
/* iPhone 的網頁語音辨識會整個卡住（WebKit 321436、225298），主畫面 App 尤其嚴重，所以不呼叫它，改用鍵盤內建的麥克風。
   focus 一定要在點按的當下呼叫，鍵盤才會跳出來 */
function byKeyboard(x,say,sync){const v=x.value.trimEnd();x.value=v?v+'\n':'';sync();x.placeholder='按鍵盤上的麥克風開始說，例如：第一天早上十點去赤崁樓，下午三點到五點安平古堡';x.focus();x.setSelectionRange(x.value.length,x.value.length);x.scrollTop=x.scrollHeight;
  say('鍵盤出來後，按鍵盤上的麥克風（通常在右下角）就可以說。說完按「整理成行程」。')}
function listen(x,say,sync){const btn=$('#sm'),android=/Android/.test(navigator.userAgent);let base=x.value.trim();if(base)base+='\n';
  const ui=on=>{if(!btn.isConnected)return;btn.setAttribute('aria-pressed',on);btn.querySelector('span').textContent=on?'說完了':'開始說'};
  const start=()=>{const r=new SR();rec=r;
    // 叫了沒反應就放掉，不要一直卡在這裡
    const dog=setTimeout(()=>{if(rec!==r)return;rec=null;try{r.abort()}catch{}ui(false);say('語音沒有反應。請點文字框，改按鍵盤上的麥克風來說。',1);x.focus()},5000);r.lang='zh-TW';r.interimResults=true;r.continuous=!android;let got='';
    r.onstart=()=>{clearTimeout(dog);if(rec!==r)return;ui(true);say('正在聽，例如「第一天早上十點去赤崁樓」。')};
    r.onresult=e=>{if(!x.isConnected)return;let s='';for(let i=0;i<e.results.length;i++)s+=e.results[i][0].transcript+(e.results[i].isFinal?'，':'');got=s;x.value=base+s;sync()};
    r.onerror=e=>{clearTimeout(dog);if(e.error==='aborted'||rec!==r)return;const again=e.error==='no-speech';rec=null;ui(false);
      if(again)return say('沒有聽到聲音，再按一次試試。',1);
      say(e.error==='not-allowed'?'沒有麥克風權限。可以點文字框，改按鍵盤上的麥克風來說。':'這裡用不了語音按鈕。請點文字框，改按鍵盤上的麥克風來說。',1);x.focus()};
    // Android 說完一句會自己停，還在聽就接著開始下一句
    r.onend=()=>{clearTimeout(dog);if(got)base=x.value.replace(/，?$/,'，');if(rec===r&&android){try{start();return}catch{}}if(rec===r)rec=null;ui(false);if(!x.isConnected)return;const v=x.value;toTrad(v).then(t=>{if(t!==v&&x.value===v){x.value=t;sync()}});if(v.trim()&&!$('#st').style.color)say('說完了。確認文字沒問題，就按「整理成行程」。')};
    r.start()};
  try{start()}catch{rec=null;say('這裡用不了語音按鈕。請點文字框，改按鍵盤上的麥克風來說。',1);x.focus()}}

/* ── 截圖辨識 ── */
let ocr=null,ocrSay=()=>{};
async function ocrWorker(){if(ocr)return ocr;const base=new URL('lib/ocr/',location.href).href;
  ocr=(async()=>{await lib('lib/ocr/tesseract.min.js');const w=await Tesseract.createWorker('chi_tra',1,{workerPath:base+'worker.min.js',corePath:base,langPath:base,workerBlobURL:false,logger:m=>ocrSay(m)});await w.setParameters({preserve_interword_spaces:'1',user_defined_dpi:'200'});return w})();
  ocr.catch(()=>{ocr=null});return ocr}
/* 深色截圖反白、縮到適合辨識的大小 */
async function prep(file){const url=URL.createObjectURL(file);try{const im=new Image();im.src=url;await im.decode();const k=Math.min(2,Math.max(.4,1300/im.naturalWidth)),w=Math.round(im.naturalWidth*k),h=Math.min(9000,Math.round(im.naturalHeight*k)),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(im,0,0,w,im.naturalHeight*k);
    const d=g.getImageData(0,0,w,h),p=d.data;let sum=0;for(let i=0;i<p.length;i+=4){const v=p[i]*.3+p[i+1]*.59+p[i+2]*.11;p[i]=v;sum+=v}const inv=sum/(p.length/4)<115;for(let i=0;i<p.length;i+=4){const v=inv?255-p[i]:p[i];p[i]=p[i+1]=p[i+2]=v}g.putImageData(d,0,0);return{c,h,phone:h/w>1.9}}finally{URL.revokeObjectURL(url)}}
async function readPic(file){const{c,h,phone}=await prep(file),w=await ocrWorker(),r=await w.recognize(c,{},{text:true,blocks:true});
  const L=(r.data.blocks||[]).flatMap(b=>b.paragraphs).flatMap(p=>p.lines).filter(l=>!(phone&&l.bbox.y1<h*.055)&&l.confidence>25);return{card:placeCard(L,h),text:tidy(L.length?byRow(L):r.data.text)}}
/* Google 地圖的店家頁：有評分和「路線、致電、總覽」這些按鈕，字最大的那行就是店名 */
const PAGEWORD=/規劃路線|路線|開始|致電|通話|儲存|分享|網站|訂位|預訂|總覽|菜單|評論|相片|關於|營業中|已打烊|即將打烊|休息中|新增照片|附近地點/g;
const fixCJK=s=>s.replace(/([\u3040-\u9fff（）「」・]) +(?=[\u3040-\u9fff（）「」・])/g,'$1').replace(/^[^\p{L}\p{N}「『]+|[^\p{L}\p{N}）)」』]+$/gu,'').trim();
function placeCard(L,h){const A=[];for(const l of L.map(l=>({t:l.text.trim(),x:l.bbox.x0,y:l.bbox.y0,b:l.bbox.y1})).filter(l=>l.t).sort((a,b)=>a.y+a.b-b.y-b.b)){const r=A.at(-1);if(r&&Math.abs(l.y+l.b-r.y-r.b)/2<Math.min(l.b-l.y,r.b-r.y)*.55){r.c.push(l);r.y=Math.min(r.y,l.y);r.b=Math.max(r.b,l.b)}else A.push({c:[l],y:l.y,b:l.b})}
  for(const r of A)r.t=fixCJK(r.c.sort((a,b)=>a.x-b.x).map(l=>l.t).join(' '));const all=A.map(l=>l.t).join('\n');
  const kinds=new Set(all.match(PAGEWORD)||[]),ri=A.findIndex(l=>/(?:^|\D)[1-5][.,]\d(?!\d).{0,12}[（(]?\s*\d[\d,.]*\s*[）)]?/.test(l.t)&&!/公里|公尺|km/i.test(l.t.slice(0,6))||kinds.size>4&&/^\S{0,4}\s*[（(]\s*\d[\d,.]*\s*[）)]/.test(l.t));
  if(kinds.size<3||ri<0||kinds.size<4&&!/營業中|打烊|休息中/.test(all))return null;
  // 店名在評分那行上面；兩行的店名接起來
  const up=A.slice(0,ri).filter(l=>A[ri].y-l.b<h*.12&&/[\p{L}]{2}/u.test(l.t)&&!/^\d|搜尋|在這裡搜尋/.test(l.t)&&!(l.t.match(PAGEWORD)));if(!up.length)return null;const top=Math.max(...up.map(l=>l.b-l.y)),N=up.filter(l=>l.b-l.y>top*.72);
  let n=N.map(l=>l.t).join(' ');n=fixCJK(MISREAD.reduce((s,[a,b])=>s.replace(a,b),n)).slice(0,40);if(n.replace(/[^\p{L}\p{N}]/gu,'').length<2)return null;
  const ad=A.slice(ri).map(l=>l.t.replace(/\s/g,'')).find(t=>/[路街道巷村里段]\S{0,12}\d+(?:之\d+)?號/.test(t))||'',near=A.slice(ri,ri+4).map(l=>l.t).join(' ');
  return{n,ad:ad.replace(/^[^\p{L}\p{N}]+/u,'').replace(/^\d{3,6}(?=\p{L})/u,'').slice(0,60),w:/飯店|旅館|民宿|酒店|住宿|青年旅/.test(near)?'住宿':/餐|料理|小吃|鍋|咖啡|甜|麵|飯|燒|烤|壽司|酒|食|冰|茶|菜單/.test(near+(kinds.has('菜單')?'菜單':''))?'餐廳':'地點'}}
/* 讀完留在原畫面，先讓人看讀到什麼，按了按鈕才往下一步 */
async function readShots(F,x,say,sync,next){stopRec();const go=$('#sg'),inp=$('#si'),out=[];let bad=0;go.disabled=inp.disabled=true;
  try{for(let i=0;i<F.length;i++){const tag=F.length>1?`第 ${i+1}/${F.length} 張，`:'';say(tag+'準備讀圖，第一次要下載約 6 MB…');
      ocrSay=m=>{if(x.isConnected)say(m.status==='recognizing text'?`${tag}讀圖中 ${Math.round(m.progress*100)}%`:tag+'準備讀圖，第一次要下載約 6 MB…')};
      try{const r=await readPic(F[i]),t=r.card?`${r.card.w}：${r.card.n}${r.card.ad?`（${r.card.ad}）`:''}`:r.text;if(t)out.push(t)}catch(e){console.warn(e);bad++}}}
  finally{if(go.isConnected)go.disabled=inp.disabled=false}
  if(!x.isConnected)return;if(bad===F.length)return say('這張圖讀不出來。請確認網路後再試，或在相簿長按圖片上的文字複製，再貼到文字框。',1);
  if(!out.length)return say('圖片裡沒有讀到文字，換一張清楚一點的試試。',1);
  const old=x.value.trim(),add=[...new Set(out)].filter(t=>!old.includes(t));if(!add.length)return say('這張截圖剛才讀過了，文字就在下面。');
  x.value=[old,...add].filter(Boolean).join('\n');sync();
  // iPhone 有時不會重畫剛放進去的文字，前幾行會空白，藏起來再顯示就會重畫
  requestAnimationFrame(()=>{x.style.display='none';void x.offsetHeight;x.style.display='';x.scrollTop=old?x.scrollHeight:0});
  say(`讀到 ${add.join('\n').split('\n').length} 行文字${bad?`，有 ${bad} 張讀不出來`:''}。有錯字可以直接改，沒問題就按「${next}」。要再加其他截圖也可以。`)}
/* 拿掉截圖裡的直線、圖示、農曆和多餘空白，一行一件事；後面是常見的看錯字 */
const MISREAD=[[/[董芊芋薑]母[鴨鳴罩鳶四]/g,'薑母鴨'],[/蚵仔[前好]/g,'蚵仔煎'],[/([照名圖影])乒/g,'$1片'],[/([\d一二兩三四五六七八九十幾])仿/g,'$1份']];
/* 行事曆畫面上的按鈕和欄位名稱 */
const UIWORD=new Set('全天 開始 結束 通知 提醒 標籤 重複 行事曆 日曆 受邀者 參與者 網址 備註 附件 附加檔案 取消 完成 儲存 編輯 加入 新增 刪除 返回 更多 位置 位置或視訊通話 視訊通話 新增視訊通話 旅程時間 交通時間 無 永不 私人 公開 顏色 分享 刪除行程 刪除活動 新增行程 編輯行程'.split(' '));
const tidy=t=>MISREAD.reduce((s,[a,b])=>s.replace(a,b),t.split('\n').map(l=>l.replace(/[\t　|｜¦│]/g,'   ').replace(/([\u3040-\u9fff）、，。：]) {1,2}(?=[\u3040-\u9fff（、，。：])/g,'$1').replace(/ ["'“”‘’•·*]+(?= )/g,' ').replace(/\s+/g,' ').replace(/(\d) ?[:：] ?(\d)/g,'$1:$2').replace(/([\u3400-\u9fff]) ?[:：] ?(?=[\u3400-\u9fff])/g,'$1：')
    .replace(/^[^\p{L}\p{N}（(「『【#+]+/u,'').replace(/^全天(?=[^\s候])/,'全天 ').replace(/(?: +[^\p{L}\p{N}\s]+)+$/u,'').trim()).filter(l=>!/^農曆|^全天? ?[【\[（(]|:\/\/|^(?:您的)?(?:訂位|預約|預訂)(?:已?成功|已?完成|已?確認|資訊|明細|內容)|^感謝您/.test(l)&&!UIWORD.has(l.replace(/ /g,''))&&!l.split(' ').every(w=>UIWORD.has(w))&&l.replace(/[^\p{L}\p{N}]/gu,'').length>1).join('\n'));
/* 時間在左、地點在右的版面會被拆成兩塊，依高度排回同一行 */
function byRow(L){const A=L.map(l=>({t:l.text.trim(),x:l.bbox.x0,y:(l.bbox.y0+l.bbox.y1)/2,h:l.bbox.y1-l.bbox.y0})).filter(l=>l.t).sort((a,b)=>a.y-b.y),R=[];
  for(const l of A){const r=R.at(-1);if(r&&Math.abs(l.y-r.y)<Math.min(l.h,r.h)*.55)r.a.push(l);else R.push({y:l.y,h:l.h,a:[l]})}
  return R.map(r=>r.a.sort((a,b)=>a.x-b.x).map(l=>l.t).join(' ')).join('\n')}

/* ── 整理 ── */
const guessCity=s=>{const z=simp(s);let best=null;for(const c of IDX.cities)for(const n of c.zh.split(/[・（）]/)){const k=simp(n).replace(/[市县]$/,'').replace(/^本岛$/,'');if(k.length<2)continue;const i=z.indexOf(k);if(i>=0&&(!best||i<best.i))best={i,id:c.id}}return best?.id||''};
const CITYZ=()=>IDX.cities.flatMap(c=>c.zh.split(/[・（）]/)).map(z=>pkey(z).replace(/[市县]$/,'')).filter(z=>z.length>1);
/* 沒有排進去的幾行，列出來讓人知道漏了什麼；只有日期、時間或「台南兩天一夜」這種標題不算 */
const leftover=(txt,S)=>{const K=S.flatMap(x=>[x.n,x.note,...(x.V||[])]).map(pkey).filter(k=>k.length>1),C=new RegExp(CITYZ().join('|'),'g');
  return[...new Set(txt.split('\n').map(l=>l.trim()))].filter(l=>{const z=pkey(l);return z.length>1&&!K.some(k=>z.includes(k)||k.includes(z))&&simp(l).replace(DAY(),'').replace(TIME(),'').replace(C,'').replace(/[\d一二三四五六七八九十两]+[天日夜][游夜]?|之旅|旅行|旅游|自由行|行程/g,'').replace(/[^\p{L}]/gu,'').length>1})};
/* 貼上的 Google 地圖連結換成店名 */
/* 文字裡的地圖連結換成店名；讀到的地址和位置先記著，確認時直接用 */
const linkP={},zhAd=ad=>/[\u4e00-\u9fff][路街道巷村里段]/.test(ad)&&!/[a-z]{3}/i.test(ad)?`（${ad}）`:'';
async function mapLinks(txt,say){for(const u of mapUrls(txt).slice(0,5)){say('正在讀地圖連結，大約要幾秒…');const r=await readLink(u);if(!r.map||!r.map.full&&!r.map.ad&&r.map.lat==null)continue;const{p}=await linkPlace(r.map);linkP[pkey(p.n)]=p;txt=txt.replace(u,()=>`\n地點：${p.n}${zhAd(p.ad)}\n`)}return txt}
const clockNow=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
async function smartGo(say){await lib('parse.js');const t=smartNew?null:T(),today=ds(new Date()),txt=await mapLinks(await toTrad(smartText),say),x=$('#sx');if(!x)return;if(txt!==smartText)x.value=smartText=txt;
  const C=CITYZ(),R=parsePlan(txt,{...(t?{start:t.start,days:t.days,day}:{day:0}),today,now:clockNow(),cities:C}),seen=new Set();
  // 「去京都」這種只講城市的不算一站；同樣的內容貼了兩次也只留一份
  const S=R.items.filter(x=>{const n=pkey(x.n),id=[x.date||x.day,x.a,n].join();if(x.auto&&C.includes(n.replace(/[市县]$/,''))||seen.has(id))return false;seen.add(id);return true});
  if(!S.length)return say(R.shot?'只聽到要丟截圖。請按上面的「選截圖」，或說出時間和地點。':'看不出行程。試著把時間和地點寫在一起，例如「10:00 赤崁樓」。',1);
  const rest=[...new Set([...leftover(txt,S),...R.left])];if(t)return reviewDlg(S,null,rest);
  // 從主頁來的還沒有行程：用讀到的城市和日期先填好
  const D=[...new Set([...R.dates,...S.map(x=>x.date).filter(Boolean)])].sort(),n=Math.max(1,R.len||0,D.length?dayGap(D[0],D.at(-1))+1:0,...S.map(x=>(x.day??0)+1));
  reviewDlg(S,{name:R.title,city:guessCity(R.town||'')||guessCity(txt)||cityByPick(txt),start:D[0]||plusDay(today,7),days:Math.min(60,n)},rest)}
/* 以前存下來、標題像一整句話的站：重新整理一次再換掉 */
async function tidyTrip(){await lib('parse.js');const t=T(),B=messy(t).sort((a,b)=>a.day-b.day||mins(a.t1)-mins(b.t1));if(!B.length)return;const S=[];
  for(const d of new Set(B.map(x=>x.day))){const cut=s=>s.replace(/(?:從\s*)?(?:開始\s*)?[到至](?:這|下)?個?(?:禮拜|星期|週|周)[一二三四五六日天]/g,'').trim();
    const txt=md(dayDate(t,d))+' '+B.filter(x=>x.day===d).map(x=>`${x.t1} ${cut(x.n)}${x.note?'，'+x.note:''}`).join('，');S.push(...parsePlan(txt,{start:t.start,days:t.days,day:d,today:ds(new Date()),cities:CITYZ()}).items)}
  if(!S.length)return toast('這幾站看不出重點，請點進去直接改名稱');smartText='';reviewDlg(S,null,[],B.map(x=>x.id))}

/* ── 對地圖 ── */
const GENERIC=/^(早餐|午餐|晚餐|宵夜|下午茶|咖啡厅|咖啡|饭店|酒店|民宿|旅馆|餐厅|自由活动|休息|集合|出发|退房|入住|回家|机场|车站|高铁|火车|夜市|老街)$/;
/* 差一個字：同音字、辨識時看錯、多一個或少一個字 */
const near1=(a,b)=>{if(Math.min(a.length,b.length)<3||Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;return a.slice(i+(a.length>=b.length))===b.slice(i+(b.length>=a.length))};
let lastP={};
function loadPlaces(c){if(lastP.id!==c.id){const me=lastP={id:c.id,p:places(c.lat,c.lon,c.r).then(A=>{for(const p of A)p.z=[pkey(p.n),pkey(p.alt)].filter(Boolean);return A},()=>{if(lastP===me)lastP={};return[]})}}return lastP.p}
async function findPlace(names,c,A){A??=await loadPlaces(c);
  const good=p=>p.star||p.x,top=L=>L.sort((a,b)=>rank(b,c.r)-rank(a,c.r))[0];
  const Q=[...new Set(names.map(pkey))].filter(q=>q.length>1&&!GENERIC.test(q)&&!/^(搭|坐)/.test(q));
  for(const f of[(q,z)=>z===q,(q,z,p)=>z.startsWith(q)&&(q.length>2||good(p)),(q,z,p)=>good(p)&&z.length>2&&q.startsWith(z),(q,z,p)=>good(p)&&q.length>2&&z.includes(q),(q,z,p)=>good(p)&&near1(q,z)])
    for(const q of Q){const L=A.filter(p=>p.z.some(z=>f(q,z,p)));if(L.length)return top(L)}
  return null}

/* ── 確認 ── */
const isAddr=s=>/^\S{0,14}[路街道巷]\S{0,10}\d+(號|号)?\S{0,6}$/.test((s||'').trim());
const dayGap=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
const citySel=v=>`<option value="">選擇城市</option>${['TW',...Object.keys(CC).filter(k=>k!=='TW')].map(k=>`<optgroup label="${CC[k].n}">${IDX.cities.filter(c=>c.cc===k).map(c=>`<option value="${c.id}" ${c.id===v?'selected':''}>${esc(c.zh)}</option>`).join('')}</optgroup>`).join('')}`;
const kindFor=(x,p)=>x.k==='f'&&p?.k==='c'?'c':x.k&&(/[tfch]/.test(x.k)||x.act||!p)?x.k:p?.k||x.k||'a';
/* S：要確認的幾站；N：從主頁來的新行程草稿（城市、日期），已經在某一趟裡就是 null；rest：沒排進去的文字 */
function reviewDlg(S,N,rest,swap=[]){let t=N?null:T(),cid=N?.city||'',len=N?.days,named=false;
  const own=N?Object.values(trips).filter(o=>!o.gone&&!isDemo(o)).sort((a,b)=>b.start.localeCompare(a.start)):[],D=S.map(x=>x.date).filter(Boolean);
  // 日期剛好落在某一趟裡，就先選那一趟
  if(D.length)t??=own.find(o=>D.every(d=>{const i=dayGap(o.start,d);return i>=0&&i<o.days}))||null;
  const title=()=>{if(N.name)return N.name.slice(0,40);const a=md(pd(N.start)),b=md(pd(plusDay(N.start,len-1)));return cid?city(cid).zh.replace(/[市縣]$/,'')+(len>1?` ${len} 日遊`:'一日遊'):(a===b?a:a+'–'+b)+' 行程'};
  openDlg(`<form id="rf" novalidate><div class="hd"><h2>${swap.length?'整理成':'確認'} ${S.length} 站</h2>${X}</div><p class="mute sm" style="margin-top:6px">${swap.length?`會換掉原本標題很長的 ${swap.length} 站。時間、名稱都可以直接改。`:'時間、名稱都可以直接改，不要的取消勾選。按最下面的按鈕才會存起來。'}</p>
${N?`${own.length?`<label class="f">加到哪一趟<select id="ga"><option value="">建立新行程</option>${own.map(o=>`<option value="${esc(o.id)}" ${o===t?'selected':''}>${esc(o.name)}（${md(dayDate(o,0))}）</option>`).join('')}</select></label>`:''}<div id="gg"><label class="f">行程名稱<input id="gn" maxlength="40" value="${esc(title())}"></label><label class="f">城市<select id="gc" class="${cid?'':'need'}">${citySel(cid)}</select></label><div class="two"><label class="f">開始日期<input id="gs" type="date" value="${esc(N.start)}"></label><label class="f">結束日期<input id="ge" type="date" value="${plusDay(N.start,len-1)}"></label></div></div>`:''}
<div class="rvs">${S.map((x,i)=>`<fieldset class="rv" data-i="${i}"><div class="row"><input type="checkbox" class="rc" checked aria-label="加入這一站"><span class="ri"></span><input class="rn grow" maxlength="80" aria-label="地點" value="${esc(x.n)}"></div><p class="sm mute rdup" hidden>這一站已經在行程裡，先不勾選。</p><div class="rt"><select class="rd" aria-label="第幾天"></select><input type="time" class="r1" aria-label="開始" value="${hm(x.a)}"><input type="time" class="r2" aria-label="結束" value="${hm(x.b)}"></div><p class="sm ro" style="color:var(--hot)" hidden></p>${x.auto||x.guess?'<p class="mute sm">沒有寫明確時間，這是先排的。</p>':''}<p class="sm rp mute"></p>${x.note?`<p class="mute sm rnote">備註：${esc(x.note)}</p>`:''}</fieldset>`).join('')}</div>
${rest.length?`<details class="rest"><summary>有 ${rest.length} 行沒排進去</summary><p class="mute sm">沒有看到時間，或不是地點。需要的話按「改文字」補上時間。</p><ul class="sm">${rest.map(l=>`<li>${esc(l)}</li>`).join('')}</ul></details>`:''}
<div class="rb"><button type="button" class="btn" id="rk">${swap.length?'取消':'改文字'}</button><button class="btn main" id="rz"></button></div></form>`);
  const F=$$('.rv'),form=$('#rf'),span=()=>$('#gs').value&&$('#ge').value?dayGap($('#gs').value,$('#ge').value)+1:0;
  const base=()=>t||{start:$('#gs').value||N.start,days:Math.min(60,Math.max(1,span())),city:cid};
  const seen=i=>{const x=S[i],el=F[i],v=look({n:$('.rn',el).value,k:kindFor(x,x.p),t1:$('.r1',el).value,note:x.note,alts:x.alts,lat:x.p?.lat});$('.ri',el).innerHTML=icoOf(v)+(v.l?`<span class="vh">${v.l}</span>`:'');return v};
  /* 已經在行程裡的先不勾，免得同一張截圖加兩次 */
  const dup=i=>{const el=F[i],n=pkey($('.rn',el).value),d=+$('.rd',el).value,hit=!!t&&live(t.items).some(k=>!swap.includes(k.id)&&k.day===d&&pkey(k.n)===n),w=$('.rdup',el),c=$('.rc',el);if(w.hidden!==hit)return;w.hidden=!hit;c.checked=!hit;el.classList.toggle('no',hit)};
  const days=()=>{const b=base();F.forEach((el,i)=>{const x=S[i],d=x.pick??(x.date?dayGap(b.start,x.date):x.day??0),v=Math.min(b.days-1,Math.max(0,d)),o=$('.ro',el);
      $('.rd',el).innerHTML=Array.from({length:b.days},(_,k)=>`<option value="${k}" ${k===v?'selected':''}>第${k+1}天 ${md(dayDate(b,k))}</option>`).join('');
      o.hidden=d===v;o.textContent=d===v?'':`${x.date?md(pd(x.date)):`第 ${d+1} 天`}不在這趟行程的日期裡，先放在 ${md(dayDate(b,v))}。`;dup(i)})};
  const locate=async i=>{const x=S[i],el=F[i],b=base(),id=b.dc?.[+$('.rd',el).value]||b.city,n=x.seq=(x.seq||0)+1,o=$('.rp',el),nt=$('.rnote',el),inp=$('.rn',el);
    const none=m=>{x.p=null;if(nt)nt.hidden=false;o.className='sm rp mute';o.textContent=m;seen(i);dup(i)};if(x.p&&inp.value===x.p.n)inp.value=x.n;x.p=null;
    const v=seen(i),w=v.l?v.l+'，':'';if(v.pick)return none(w+'還沒決定去哪個，加入後再選。');if(v.tbd)return none('還沒選餐廳，加入後可以挑附近的，或用截圖帶入。');if(v.q)return none(`${w}還沒選${v.l?'店家':'地點'}，加入後可以再挑。`);if(!v.to)return none('');
    if(!id)return none('選了城市，才能對到地圖上的店家。');o.className='sm rp mute';o.textContent='正在對地圖…';
    const c=city(id),p=linkP[pkey(x.n)]||(x.ad?(await linkPlace({full:x.n,ad:x.ad},c)).p:await findPlace([...new Set([v.to,x.n,...(x.V||[])])],c));if(!el.isConnected||x.seq!==n)return;if(!p)return none('沒有對到收錄的地點，會用名稱開 Google 地圖。');
    x.p=p;inp.value=p.n;if(nt)nt.hidden=isAddr(x.note);const v2=seen(i);o.className='sm rp';o.innerHTML=`${ic('near')}<span class="grow">${v2.l?v2.l+'・':''}${esc(p.ad||c.zh)}・${esc(tname(p.t,p.k))}</span><button type="button" class="ru">不是這裡</button>`;
    $('.ru',o).onclick=()=>{x.seq++;inp.value=x.n;none('已取消，會用名稱開 Google 地圖。')};dup(i)};
  const all=()=>{$('#rz').textContent=swap.length?'換成這樣':t?'加入行程':'建立行程並加入';if(N)$('#gg').hidden=!!t;days();F.forEach((_,i)=>locate(i))};
  F.forEach((el,i)=>{$('.rc',el).onchange=e=>el.classList.toggle('no',!e.target.checked);
    $('.rn',el).onchange=e=>{const v=e.target.value.trim();S[i].p=null;if(!v)return;S[i].n=v;S[i].V=[];S[i].alts=null;S[i].act=false;locate(i)};$('.r1',el).onchange=()=>seen(i);
    $('.rd',el).onchange=e=>{S[i].pick=+e.target.value;$('.ro',el).hidden=true;if(t?.dc&&Object.keys(t.dc).length)locate(i);else dup(i)}});
  if(N){const auto=()=>{if(!named){N.start=$('#gs').value||N.start;$('#gn').value=title()}};$('#gn').oninput=()=>{named=true};
    if($('#ga'))$('#ga').onchange=e=>{t=trips[e.target.value]||null;S.forEach(x=>{x.pick=null});all()};
    $('#gc').onchange=e=>{cid=e.target.value;e.target.className=cid?'':'need';auto();F.forEach((_,i)=>locate(i))};
    $('#gs').onchange=()=>{if($('#gs').value)$('#ge').value=plusDay($('#gs').value,len-1);auto();days()};
    $('#ge').onchange=()=>{const d=span();if(d>0&&d<=60)len=d;auto();days()}}
  $('#rk').onclick=()=>swap.length?closeDlg():smartDlg(smartNew);
  form.onsubmit=e=>{e.preventDefault();const stop=(el,m)=>{el.focus();toast(m)},out=[];
    if(!t){if(!cid)return stop($('#gc'),'請先選城市');if(!$('#gn').value.trim())return stop($('#gn'),'請填行程名稱');const d=span();if(d<1)return stop($('#ge'),'結束日期要在開始日期之後');if(d>60)return stop($('#ge'),'一趟最多 60 天')}
    for(const[i,el]of F.entries()){if(!$('.rc',el).checked)continue;const n=$('.rn',el).value.trim(),a=$('.r1',el).value,b=$('.r2',el).value;if(!n)return stop($('.rn',el),'有一站沒有名稱');if(!a||!b)return stop($(a?'.r2':'.r1',el),`「${n}」的時間沒有填`);if(badEnd(mins(a),mins(b),S[i].k))return stop($('.r2',el),`「${n}」的結束時間要晚於開始時間`);
      const x=S[i],p=x.p&&x.p.n===n?x.p:null;out.push({n,day:+$('.rd',el).value,t1:a,t2:b,k:kindFor(x,p),bk:x.bk||'',meet:'',note:(p&&isAddr(x.note)?'':x.note||'').slice(0,400),...(p?{...(p.lat!=null?{lat:p.lat,lon:p.lon}:{}),ad:p.ad||'',ph:p.ph||'',web:p.web||''}:{}),...(x.ad&&!p?{ad:x.ad}:{}),...(x.alts?{alts:x.alts}:{})})}
    if(!out.length)return toast('至少要勾選一站');
    const text=smartText,b=base(),made=t?null:newTrip({name:$('#gn').value.trim(),city:cid,start:b.start,days:b.days},['我']);if(t&&cur!==t.id){cur=t.id;near.at=null;near.slot=null}
    const olds=swap.map(id=>kill('items',id));out.forEach(o=>put('items',o));smartText='';day=Math.min(...out.map(o=>o.day));closeDlg();go('plan');
    undo(made?`已建立「${made.name}」，加入 ${out.length} 站`:olds.length?'標題已整理好':`已加入 ${out.length} 站`,()=>{smartText=text;olds.forEach(o=>put('items',o));if(made){dropTrip(made.id);goHub()}else{out.forEach(o=>kill('items',o.id));render()}})};
  all()}

/* ── 幫還沒決定的那一餐、那個活動挑一家 ── */
function pickDlg(id){const t=T(),x=t.items.find(i=>i.id===id);if(!x)return;const v=look(x),c=cityOf(t,x.day),L=items(t,x.day).filter(y=>y===x||!nightsOf(y)),b=before(L,L.findIndex(y=>y.id===id)),at=b||c,re=v.tbd&&v.q==='餐廳'?null:wants(v.q),what=v.tbd?x.n+'吃哪一家？':v.l?`去哪一家吃${x.n.replace(/^吃/,'')}？`:v.q==='住宿'?'住哪裡？':`${x.n}要去哪裡？`;let V=[],own=null,no=0;
  openDlg(`<div class="in"><div class="hd"><h2>${esc(what)}</h2>${X}</div><div class="search" style="margin-top:12px"><input id="kq" type="search" autocomplete="off" placeholder="店名，或貼上 Google 地圖連結" aria-label="店名，或貼上 Google 地圖連結"></div>
<div class="two" style="margin-top:10px">${WEB?`<label class="btn" id="sl">${ic('pic')}<span>用截圖帶入</span><input type="file" id="ki" accept="image/*" class="vh"></label>`:''}${ext(gmap((b?b.n+'附近 ':c.zh+' ')+v.q),ic('map')+'Google 地圖找')}</div>
<p class="sm" id="ks" role="status" style="margin-top:12px"></p><ul class="pl" id="kl"></ul><p class="mute sm" style="margin-top:12px">在 Google 地圖看到喜歡的，截圖，或按「分享」複製連結，回到這裡帶入就好。</p></div>`);
  const say=(m,hot)=>{const e=$('#ks');if(e){e.textContent=m;e.style.color=hot?'var(--hot)':''}};
  const use=p=>{const old={...x},dish=v.q&&!v.tbd&&!simp(p.n).includes(simp(x.n))?x.n:'',o={...x,n:p.n,k:v.l||v.tbd?(p.k==='c'?'c':'f'):x.k==='h'?'h':x.k==='o'?'a':x.k,note:[dish,x.note].filter(Boolean).join('，').slice(0,400),ad:p.ad||'',ph:p.ph||'',web:p.web||''};if(p.lat!=null){o.lat=p.lat;o.lon=p.lon}else{delete o.lat;delete o.lon}put('items',o);closeDlg();render();undo('已選「'+p.n+'」',()=>{put('items',old);render()})};
  const draw=()=>{const ul=$('#kl');if(!ul)return;ul.innerHTML=V.map((p,i)=>`<li><div class="row"><button class="grow kp" data-i="${i}"><strong>${esc(p.n)}</strong><span class="sm mute">${[p.sv?'收藏過':'',p.t?esc(tname(p.t,p.k)):'',p.d!=null?km(p.d):'',esc(p.ad||'')].filter(Boolean).join('・')}</span></button>${ext(gmap(p.n,p.ad||c.zh),ic('map')+`<span class="vh">在 Google 地圖看 ${esc(p.n)}</span>`,'gm')}<button class="btn main kp" data-i="${i}">選</button></div></li>`).join('');$$('.kp',ul).forEach(e=>e.onclick=()=>use(V[e.dataset.i]))};
  const near1st=(p,q)=>{const z=pkey(p.n),k=pkey(q);return z===k?0:z.startsWith(k)?1:z.includes(k)?2:3};
  const list=async()=>{const me=++no,q=simp($('#kq').value.trim());let A;try{A=await places(at.lat,at.lon,q?c.r:b?5:Math.min(c.r,12))}catch{return say('地點資料讀不到，請確認網路，或用上面的 Google 地圖找。',1)}if(me!==no||!$('#kl'))return;
    const txt=p=>simp(p.n+' '+(p.alt||'')+' '+tname(p.t,p.k)),kinds=v.l||v.tbd?'fc':x.k==='h'||v.q==='住宿'?'h':'';let M=withSaved(A,at,q?c.r:12).filter(p=>q?txt(p).includes(q):(!kinds||kinds.includes(p.k))&&(re?re.test(txt(p)):p.k===(x.k==='c'?'c':'f')));
    M.sort((a,b)=>!!b.sv-!!a.sv||(q?near1st(a,q)-near1st(b,q):0)||rank(b,3)-rank(a,3));V=[...(own?[own]:[]),...M.slice(0,15)];draw();
    say(own?'':V.length?(q?`找到 ${M.length} 個${M.length>V.length?'，先看這些':''}：`:`${b?b.n+'附近':c.zh.replace(/[市縣]$/,'')+'市中心附近'}的${v.tbd?'餐廳':x.n.replace(/^吃/,'')}，先看這些：`):q?'沒有收錄這一家。可以按「Google 地圖找」，再把連結貼回來。':'附近沒有收錄，請用「Google 地圖找」，再截圖或貼連結帶入。')};
  const take=async L=>{const{p}=await linkPlace(L,c);own={...p,k:p.sure?p.k:x.k||'f',d:null};if(!$('#kl'))return;V=[own];draw();say('讀到這一家，沒錯就按「選」：')};
  let w;$('#kq').oninput=e=>{clearTimeout(w);own=null;const s=e.target.value.trim(),u=getUrl(s);w=setTimeout(async()=>{if(!u)return list();no++;V=[];draw();say('正在讀連結…');const r=await readLink(u),L=r.map||{full:(await toTrad(r.text||'')).split('\n')[0].slice(0,40)};if(!$('#kq'))return;L.full||L.lat!=null?take(L):say(`${r.list?'這是整份清單的連結，請打開想去的那一家再複製。':r.lim?'今天免費讀連結的次數用完了。':'這個連結讀不到店名。'}也可以在 Google 地圖打開那家店，截圖後按「用截圖帶入」。`,1)},u?50:300)};
  if($('#ki'))$('#ki').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;no++;V=[];draw();const first='準備讀圖，第一次要下載約 6 MB…';say(first);ocrSay=m=>say(m.status==='recognizing text'?`讀圖中 ${Math.round(m.progress*100)}%`:first);
    try{const r=await readPic(f);if(!$('#kl'))return;if(r.card)return take({full:r.card.n,ad:r.card.ad});const l=r.text.split('\n').map(s=>s.trim()).filter(s=>s.length>1&&s.length<26);let hit=null;for(const s of l.slice(0,20)){hit=await findPlace([s],c);if(hit&&(v.l||v.tbd?/[fc]/.test(hit.k):1))break;hit=null}
      if(hit){own={...hit,d:null};V=[own];draw();return say('讀到這一家，沒錯就按「選」：')}say(l.length?'看不出是哪一家，請在上面打店名。讀到：'+l.slice(0,3).join('、'):'圖片裡沒有讀到文字，換一張清楚一點的試試。',1)}catch{say('這張圖讀不出來，請確認網路後再試，或直接打店名。',1)}};
  list()}
