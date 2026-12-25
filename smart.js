/* 用說的、用截圖或貼文字，整理成行程。需要時才載入；OCR 在自己的裝置上跑，圖片不會上傳。 */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const lib=u=>lib[u]||(lib[u]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>{delete lib[u];s.remove();no(new Error(u))};document.head.append(s)}));
let smartText='',smartNew=false,rec=null;
const stopRec=()=>{const r=rec;rec=null;try{r?.stop()}catch{}};
$('#dlg').addEventListener('close',stopRec);

function smartDlg(isNew,shot){smartNew=isNew;stopRec();
  openDlg(`<div class="in"><div class="hd"><h2>用說的或截圖加行程</h2>${X}</div>
<div class="two smart" style="margin-top:14px">${WEB&&SR?`<button type="button" class="btn big2" id="sm" aria-pressed="false">${ic('mic')}<span>開始說</span></button>`:''}${WEB?`<label class="btn big2" id="sl">${ic('pic')}<span>選截圖</span><input type="file" id="si" accept="image/*" multiple class="vh"></label>`:''}</div>
<p class="sm" id="st" role="status" style="margin-top:10px;min-height:22px"></p>
<label class="f" style="margin-top:4px">說的內容或辨識出的文字，可以直接改<textarea id="sx" rows="6" placeholder="第一天早上十點去赤崁樓，十二點吃度小月，下午三點到五點安平古堡">${esc(smartText)}</textarea></label>
<button class="btn main full" id="sg" style="margin-top:14px">整理成行程</button>
<p class="mute sm" style="margin-top:12px">${WEB?'按「開始說」沒反應時，點一下文字框，再按鍵盤上的麥克風說也可以。截圖只在你的手機上辨識，不會上傳；語音由手機系統的語音服務辨識。':'點一下文字框，按鍵盤上的麥克風就能用說的，也可以貼上朋友傳來的行程文字。'}</p></div>`);
  const say=(s,hot)=>{const e=$('#st');if(e){e.textContent=s;e.style.color=hot?'var(--hot)':''}},x=$('#sx');
  x.oninput=()=>{smartText=x.value};
  $('#sg').onclick=()=>{stopRec();smartText=x.value;if(!smartText.trim()){x.focus();return say('先說一段、選一張截圖，或把文字貼進來。',1)}smartGo(say)};
  if($('#sm'))$('#sm').onclick=()=>rec?stopRec():listen(x,say);
  if($('#si'))$('#si').onchange=e=>{const F=[...e.target.files];e.target.value='';if(F.length)readShots(F,x,say)};
  if(shot&&$('#si'))say('選一張有行程的截圖。')}

/* ── 語音 ── */
function listen(x,say){const btn=$('#sm'),android=/Android/.test(navigator.userAgent);let base=x.value.trim();if(base)base+='\n';
  const ui=on=>{if(!btn.isConnected)return;btn.setAttribute('aria-pressed',on);btn.querySelector('span').textContent=on?'說完了':'開始說'};
  const start=()=>{const r=new SR();rec=r;r.lang='zh-TW';r.interimResults=true;r.continuous=!android;let got='';
    r.onstart=()=>{ui(true);say('正在聽，例如「第一天早上十點去赤崁樓」。')};
    r.onresult=e=>{if(!x.isConnected)return;let s='';for(let i=0;i<e.results.length;i++)s+=e.results[i][0].transcript+(e.results[i].isFinal?'，':'');got=s;x.value=base+s;smartText=x.value};
    r.onerror=e=>{if(e.error==='aborted')return;const again=e.error==='no-speech';rec=null;ui(false);
      if(again)return say('沒有聽到聲音，再按一次試試。',1);
      say(e.error==='not-allowed'?'沒有麥克風權限。可以點文字框，改按鍵盤上的麥克風來說。':'這裡用不了語音按鈕。請點文字框，改按鍵盤上的麥克風來說。',1);x.focus()};
    // Android 說完一句會自己停，還在聽就接著開始下一句
    r.onend=()=>{if(got)base=x.value.replace(/，?$/,'，');if(rec===r&&android){try{start();return}catch{}}if(rec===r)rec=null;ui(false);if(x.value.trim()&&$('#st')&&!$('#st').style.color)say('說完了。確認文字沒問題，就按「整理成行程」。')};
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
async function readShots(F,x,say,then=smartGo){stopRec();const go=$('#sg'),inp=$('#si');go.disabled=inp.disabled=true;let out='';
  try{for(let i=0;i<F.length;i++){const tag=F.length>1?`第 ${i+1}/${F.length} 張，`:'';say(tag+'準備辨識，第一次要下載約 6 MB…');
      ocrSay=m=>{if($('#st'))say(m.status==='recognizing text'?`${tag}辨識中 ${Math.round(m.progress*100)}%`:tag+'準備辨識，第一次要下載約 6 MB…')};
      const{c,h,phone}=await prep(F[i]),w=await ocrWorker(),r=await w.recognize(c,{},{text:true,blocks:true});
      const L=(r.data.blocks||[]).flatMap(b=>b.paragraphs).flatMap(p=>p.lines).filter(l=>!(phone&&l.bbox.y1<h*.055)&&l.confidence>25);
      out+=(out?'\n':'')+(L.length?byRow(L):r.data.text)}
  }catch(e){console.warn(e);if($('#st'))say('這張圖讀不出來。請確認網路後再試，或在相簿長按圖片上的文字複製，再貼到文字框。',1);return}
  finally{if(go.isConnected)go.disabled=inp.disabled=false}
  if(!x.isConnected)return;out=out.replace(/([\u3040-\u9fff）、，。：])[ \t]+(?=[\u3040-\u9fff（、，。：])/g,'$1').replace(/\n{2,}/g,'\n').trim();
  if(!out)return say('圖片裡沒有讀到文字，換一張清楚一點的試試。',1);
  x.value=smartText=(smartText.trim()?smartText.trim()+'\n':'')+out;then(say)}
/* 時間在左、地點在右的版面會被拆成兩塊，依高度排回同一行 */
function byRow(L){const A=L.map(l=>({t:l.text.trim(),x:l.bbox.x0,y:(l.bbox.y0+l.bbox.y1)/2,h:l.bbox.y1-l.bbox.y0})).filter(l=>l.t).sort((a,b)=>a.y-b.y),R=[];
  for(const l of A){const r=R.at(-1);if(r&&Math.abs(l.y-r.y)<Math.min(l.h,r.h)*.55)r.a.push(l);else R.push({y:l.y,h:l.h,a:[l]})}
  return R.map(r=>r.a.sort((a,b)=>a.x-b.x).map(l=>l.t).join(' ')).join('\n')}

/* ── 整理 ── */
/* 語音可能出簡體，畫面統一用繁體 */
const SIMP_ONLY=/[这们个点时间开车东门馆楼对边园区乐华兴冈县国图园场块头学宝实尔层岛庙广庄应张归强总战户报护择换据损断无旧时显机杂权条来极构标样树桥梦楼横欢步汉汤没泽济浅测渔温湾满灯灵点热爱狮猫环现电画盐监盖盘着矿码确离种积稳竞笔签简红纪纯纸线组细终经结绕给统绿缘网罗义习职联肠胜脏脚脸腊艺节芦苏药莲营萧蓝虾蛋见观视觉览认让议记讲许设访证评识词试诗话详语误说请读课调谈谢谷货质贵买费贺赏赛赤车轨转轮软轻载输边达过运还这进远连迟适选逊递遥邮郑酱释钟钢钱铁银锅锦镇长门间闻阳阴阶际陈险随隐难雾静韩页顶项顺须顾顿预领频题颜风飞饭饮饰饼馆马驻骑鱼鲁鲜鸟鸡鸭鹅鹿麦黄齐龙龟]/;
async function toTrad(s){if(!SIMP_ONLY.test(s))return s;
  try{await lib('lib/cn2t.js');return OpenCC.Converter({from:'cn',to:'tw'})(s)}catch{return s}}
const guessCity=s=>{const z=simp(s);let best=null;for(const c of IDX.cities)for(const n of c.zh.split(/[・（）]/)){const k=simp(n).replace(/[市县]$/,'').replace(/^本岛$/,'');if(k.length<2)continue;const i=z.indexOf(k);if(i>=0&&(!best||i<best.i))best={i,id:c.id}}return best?.id||''};
async function smartGo(say){await lib('parse.js');const today=ds(new Date()),t=smartNew?null:T(),txt=await toTrad(smartText);
  const R=parsePlan(txt,t?{start:t.start,days:t.days,day,today}:{today,day:0});
  // 「去京都」這種只講城市的不算一站
  const drop=L=>L.filter(x=>!(x.auto&&IDX.cities.some(c=>c.zh.split(/[・（）]/).some(z=>pkey(z).replace(/[市县]$/,'')===pkey(x.n).replace(/[市县]$/,'')))));R.items=drop(R.items);
  if(!R.items.length)return say('看不出行程。試著把時間和地點寫在一起，例如「10:00 赤崁樓」。',1);
  if(t)return reviewDlg(R.items);
  // 還沒有行程：先用讀到的城市和日期填好，確認後再對時間
  const D=[...new Set([...R.dates,...R.items.map(x=>x.date).filter(Boolean)])].sort(),c=guessCity(txt),span=D.length?Math.round((pd(D.at(-1))-pd(D[0]))/864e5)+1:0,n=Math.max(1,span,...R.items.map(x=>(x.day??0)+1));
  draft={name:c?city(c).zh.replace(/[市縣]$/,'')+(n>1?n+'日':'一日')+'遊':'',city:c,start:D[0]||ds(new Date(Date.now()+7*864e5)),days:Math.min(60,n),mem:''};
  tripNext=()=>{const t=T();reviewDlg(drop(parsePlan(txt,{start:t.start,days:t.days,day:0,today}).items))};tripDlg()}

/* ── 對地圖 ── */
const GENERIC=/^(早餐|午餐|晚餐|宵夜|下午茶|咖啡厅|咖啡|饭店|酒店|民宿|旅馆|餐厅|自由活动|休息|集合|出发|退房|入住|回家|机场|车站|高铁|火车|夜市|老街)$/;
/* 差一個字：同音字、辨識時看錯、多一個或少一個字 */
const near1=(a,b)=>{if(Math.min(a.length,b.length)<3||Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;return a.slice(i+(a.length>=b.length))===b.slice(i+(b.length>=a.length))};
async function loadPlaces(c){let A=[];try{A=await places(c.lat,c.lon,c.r)}catch{}for(const p of A)p.z=[pkey(p.n),pkey(p.alt)].filter(Boolean);return A}
async function findPlace(names,c,A){A??=await loadPlaces(c);
  const good=p=>p.star||p.x,top=L=>L.sort((a,b)=>rank(b,c.r)-rank(a,c.r))[0];
  const Q=[...new Set(names.map(pkey))].filter(q=>q.length>1&&!GENERIC.test(q)&&!/^(搭|坐)/.test(q));
  for(const f of[(q,z)=>z===q,(q,z,p)=>z.startsWith(q)&&(q.length>2||good(p)),(q,z,p)=>good(p)&&z.length>2&&q.startsWith(z),(q,z,p)=>good(p)&&q.length>2&&z.includes(q),(q,z,p)=>good(p)&&near1(q,z)])
    for(const q of Q){const L=A.filter(p=>p.z.some(z=>f(q,z,p)));if(L.length)return top(L)}
  return null}

/* ── 確認 ── */
const isAddr=s=>/^\S{0,14}[路街道巷]\S{0,10}\d+(號|号)?\S{0,6}$/.test((s||'').trim());
async function reviewDlg(S){const t=T();S=S.map(x=>({...x,day0:(x.day??0)+1,day:Math.min(t.days-1,Math.max(0,x.day??0)),off:x.date||x.day>=t.days}));
  openDlg(`<form id="rf"><div class="hd"><h2>確認 ${S.length} 站</h2>${X}</div><p class="mute sm" style="margin-top:6px">時間、地點都可以直接改，不要的取消勾選。</p><div class="rvs">${S.map((x,i)=>`<fieldset class="rv" data-i="${i}"><div class="row"><input type="checkbox" class="rc" checked aria-label="加入這一站"><input class="rn grow" maxlength="80" aria-label="地點" value="${esc(x.n)}"></div><div class="rt"><select class="rd" aria-label="第幾天">${Array.from({length:t.days},(_,d)=>`<option value="${d}" ${d===x.day?'selected':''}>第 ${d+1} 天</option>`).join('')}</select><input type="time" class="r1" required aria-label="開始" value="${hm(x.a)}"><input type="time" class="r2" required aria-label="結束" value="${hm(x.b)}"></div>${x.off?`<p class="sm" style="color:var(--hot)">${x.date?esc(x.date.slice(5).replace('-','/')):`第 ${x.day0} 天`}不在這趟行程的日期裡，先放在第 ${x.day+1} 天。</p>`:''}${x.auto||x.guess?'<p class="mute sm">沒有聽到明確時間，這是先排的。</p>':''}<p class="sm rp mute">正在對地圖…</p>${x.note?`<p class="mute sm rnote">備註：${esc(x.note)}</p>`:''}</fieldset>`).join('')}</div><div class="rb"><button type="button" class="btn" id="rk">改文字</button><button class="btn main">加入行程</button></div></form>`);
  const F=$$('.rv'),form=$('#rf');
  const locate=async(i,names)=>{const x=S[i],el=F[i],c=cityOf(t,+$('.rd',el).value),n=x.seq=(x.seq||0)+1,p=await findPlace(names,c);if(!el.isConnected||x.seq!==n)return;x.p=p;const o=$('.rp',el),nt=$('.rnote',el);if(nt)nt.hidden=!!p&&isAddr(x.note);
    if(!p){o.className='sm rp mute';o.textContent='沒有對到收錄的地點，會用名稱開 Google 地圖。';return}
    if($('.rn',el).value.trim()===names.at(-1)||names.length>1)$('.rn',el).value=p.n;o.className='sm rp';o.innerHTML=`${ic('near')}<span class="grow">${esc(p.ad||c.zh)}・${esc(tname(p.t,p.k))}</span><button type="button" class="ru">不是這裡</button>`;
    $('.ru',o).onclick=()=>{x.p=null;x.seq++;if($('.rnote',el))$('.rnote',el).hidden=false;if(p.n!==x.n)$('.rn',el).value=x.n;o.className='sm rp mute';o.textContent='已取消，會用名稱開 Google 地圖。'}};
  F.forEach((el,i)=>{$('.rc',el).onchange=e=>el.classList.toggle('no',!e.target.checked);$('.rn',el).onchange=e=>{S[i].n=e.target.value.trim();if(S[i].n)locate(i,[S[i].n])};$('.rd',el).onchange=()=>{const v=$('.rn',el).value.trim();if(v)locate(i,S[i].p?[S[i].n,...(S[i].V||[])]:[v])}});
  $('#rk').onclick=()=>smartDlg(false);
  form.onsubmit=e=>{e.preventDefault();const out=[];
    for(const[i,el]of F.entries()){if(!$('.rc',el).checked)continue;const n=$('.rn',el).value.trim(),a=$('.r1',el).value,b=$('.r2',el).value;if(!n){$('.rn',el).focus();return toast('有一站沒有名稱')}if(mins(b)<mins(a)){$('.r2',el).focus();return toast(`「${n}」的結束時間要晚於開始時間`)}
      const x=S[i],p=x.p&&x.p.n===n?x.p:null;out.push({n,day:+$('.rd',el).value,t1:a,t2:b,k:x.k==='t'||x.k==='h'?x.k:p?.k||x.k||'a',bk:x.bk||'',meet:'',note:(p&&isAddr(x.note)?'':x.note||'').slice(0,400),...(p?{lat:p.lat,lon:p.lon,ad:p.ad||'',ph:p.ph||'',web:p.web||''}:{})})}
    if(!out.length)return toast('至少要勾選一站');out.forEach(o=>put('items',o));smartText='';day=Math.min(...out.map(o=>o.day));closeDlg();go('plan');
    undo(`已加入 ${out.length} 站`,()=>{out.forEach(o=>kill('items',o.id));render()})};
  for(let i=0;i<S.length;i++)locate(i,[...new Set([S[i].n,...(S[i].V||[])])])}
