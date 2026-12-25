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
<p class="mute sm" style="margin-top:12px">${!isNew&&T()&&live(T().items).length?'也可以改行程，例如「把第一天的午餐刪掉」「晚餐改成七點」。<br>':''}${IOS||!WEB?'用說的：點一下文字框，再按鍵盤上的麥克風，通常在右下角。':'按「開始說」沒反應時，點一下文字框，再按鍵盤上的麥克風說也可以。'}${WEB?'<br>'+PICNOTE:''}</p></div>`);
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
/* 精選景點以外，常被說到的商圈、地區和機場 */
const AREAS={'tw-taipei':'西門町 永康街 信義區 大稻埕 寧夏夜市 饒河夜市 通化夜市 臨江街夜市 師大夜市 公館夜市 天母 貓空 象山 北投 木柵動物園 台北小巨蛋 台北大巨蛋 國父紀念館 四四南村 行天宮','tw-newtaipei':'九份 十分瀑布 十分老街 淡水 野柳 平溪 烏來 鶯歌 三峽 猴硐 八里 金瓜石 福隆 深坑 瑞芳 板橋','tw-keelung':'廟口夜市 潮境公園 正濱漁港','tw-taoyuan':'大溪老街 拉拉山 華泰名品城 石門水庫','tw-hsinchuc':'內灣 北埔 司馬庫斯 尖石','tw-miaoli':'南庄 三義 大湖草莓 泰安溫泉 通霄 苑裡','tw-taichung':'逢甲 一中街 勤美 草悟道 高美濕地 彩虹眷村 審計新村 宮原眼科 台中歌劇院 武陵農場 谷關 第二市場 第四信用合作社','tw-changhua':'鹿港 八卦山','tw-nantou':'日月潭 清境 九族 溪頭 集集 埔里 合歡山 杉林溪 武嶺','tw-yunlin':'北港 西螺 虎尾 斗六 古坑 劍湖山','tw-chiayic':'阿里山 奮起湖','tw-tainan':'安平 神農街 國華街 大東夜市 武聖夜市 四草 七股 關子嶺 烏山頭水庫 井仔腳 藍晒圖','tw-kaohsiung':'駁二 旗津 新堀江 美濃 西子灣 愛河 夢時代 衛武營 佛光山 瑞豐夜市 六合夜市','tw-pingtung':'墾丁 恆春 小琉球 東港 海生館 鵝鑾鼻 後壁湖','tw-yilan':'礁溪 羅東 幾米公園 傳藝中心 太平山 龜山島 頭城 外澳 五峰旗 冬山河 南方澳','tw-hualien':'太魯閣 七星潭 清水斷崖 東大門夜市 鯉魚潭 瑞穗 六十石山 赤科山','tw-taitung':'三仙台 伯朗大道 池上 鹿野 鐵花村 知本 都蘭','tw-penghu':'吉貝 七美 雙心石滬','tw-matsu':'南竿 北竿 東引 芹壁',
tokyo:'新宿 澀谷 池袋 原宿 銀座 淺草 上野 秋葉原 六本木 台場 表參道 築地 晴空塔 迪士尼 迪士尼樂園 迪士尼海洋 豐洲 teamlab 吉祥寺 下北澤 中目黑 成田機場 羽田機場',osaka:'道頓堀 心齋橋 難波 梅田 天王寺 黑門市場 環球影城 通天閣 關西機場 臨空城',kyoto:'祇園 嵐山 伏見稻荷 河原町 二年坂 三年坂 宇治 哲學之道 貴船 渡月橋',kobe:'三宮 有馬溫泉 六甲山',sapporo:'狸小路 薄野 新千歲機場',naha:'國際通 美國村 美麗海水族館 古宇利島 瀨長島 那霸機場',fukuoka:'博多 太宰府 中洲 福岡機場',nagoya:'大須 中部機場 中部國際機場',seoul:'弘大 江南 梨泰院 東大門 聖水洞 汝矣島 南怡島 漢江 仁川機場 金浦機場',busan:'海雲台 甘川洞 南浦洞 金海機場',bangkok:'暹羅 洽圖洽 水門市場 喬德夜市 美功鐵道市場 丹嫩莎朵 蘇凡納布機場 廊曼機場',chiangmai:'尼曼',hcmc:'范五老街',hongkong:'尖沙咀 旺角 銅鑼灣 中環 蘭桂坊 大嶼山 維多利亞港 香港機場',macau:'大三巴',singapore:'烏節路 克拉碼頭 樟宜機場',kl:'雙子星',bali:'烏布 庫塔 水明漾 金巴蘭'};
/* 同一個地方的其他叫法 */
const CALLED={kk:'沙巴 亞庇',bali:'巴里島 巴厘島',cebu:'宿務',jeju:'濟州',phuket:'普吉',samui:'蘇美',boracay:'長灘',luangprabang:'琅勃拉邦',siemreap:'吳哥窟',hcmc:'西貢',pattaya:'芭提雅 帕塔雅'};
/* 字一樣，但不是在說那個城市：會安排、高山茶、大城市 */
const NOTCITY={会安:/^[排静全]/,高山:/^[茶症青族植火杜]/,大城:/^[市堡]/,长滩:/^[路街]/};
/* 大家習慣的簡稱 → 精選景點的正式名稱 */
const NICK={傳藝中心:'傳統藝術中心',傳藝:'傳統藝術中心',海生館:'國立海洋生物博物館',科博館:'國立自然科學博物館',國美館:'臺灣美術館',故宮:'國立故宮博物院',故宮博物院:'國立故宮博物院',101:'台北101','101大樓':'台北101',台中歌劇院:'臺中國家歌劇院',歌劇院:'臺中國家歌劇院',木柵動物園:'臺北市立動物園',台北動物園:'臺北市立動物園',駁二:'駁二藝術特區',饒河夜市:'饒河街夜市',奇美:'奇美博物館',佛陀紀念館:'佛光山佛陀紀念館',九族:'九族文化村',清境:'清境農場',溪頭:'溪頭自然教育園區',宮原:'宮原眼科',華山文創:'華山1914文創園區',松菸:'松山文創園區',廟口夜市:'基隆廟口夜市',環球:'日本環球影城',USJ:'日本環球影城',金閣:'金閣寺',南山塔:'N首爾塔',洽圖洽:'恰圖恰週末市集',金沙酒店:'濱海灣金沙',迪士尼樂園:'東京迪士尼樂園',迪士尼海洋:'東京迪士尼海洋',合掌村:'白川鄉合掌村',華山文創園區:'華山1914文創園區',華山1914:'華山1914文創園區',天文館:'臺北市立天文科學教育館',北投圖書館:'臺北市立圖書館北投分館',兒童新樂園:'臺北市立兒童新樂園',臨江街夜市:'臨江街觀光夜市',通化夜市:'臨江街觀光夜市',通化街夜市:'臨江街觀光夜市',海科館:'國立海洋科技博物館',羅東林場:'羅東林業文化園區',夢時代:'夢時代購物中心',向山遊客中心:'向山行政暨遊客中心',五峰旗瀑布:'五峰旗風景區',池上大坡池:'大坡池',古坑華山:'華山咖啡大街',小瑞士花園:'清境小瑞士花園',紅毛城:'淡水紅毛城',一中街:'一中街商圈',剝皮寮:'剝皮寮歷史街區',水晶教堂:'北門水晶教堂',北門水晶教堂:'水晶教堂',台南美術館:'臺南市美術館2館',南美館:'臺南市美術館2館',原宿:'原宿竹下通',上野公園:'上野恩賜公園',築地市場:'築地場外市場',teamLab:'teamLab Borderless',伏見稻荷:'伏見稻荷大社',別府地獄:'別府海地獄',別府地獄巡禮:'別府海地獄',地獄巡禮:'別府海地獄',美瑛青池:'白金青池',青池:'白金青池',函館夜景:'函館山',杯麵博物館:'合味道紀念館',嚴島神社:'嚴島神社',松島纜車:'松島海上纜車',海雲台膠囊列車:'海雲台藍線公園',膠囊列車:'海雲台藍線公園',洽圖洽週末市集:'恰圖恰週末市集',雙龍寺:'素帖寺',澳門塔:'澳門旅遊塔',倫敦人:'澳門倫敦人',巴黎人:'澳門巴黎人',新葡京:'新葡京酒店',漢市場:'韓市場',胡志明陵:'胡志明紀念堂',粉紅教堂:'峴港大教堂（粉紅教堂）',佛手橋:'黃金佛手橋',牧志公設市場:'第一牧志公設市場',沖繩水族館:'美麗海水族館',臨空城:'臨空城 Outlet',御殿場:'御殿場 Outlet',哈利波特影城:'東京哈利波特影城',迪士尼:'東京迪士尼樂園',陽明山:'陽明山國家公園',大坑步道:'大坑風景區',金車咖啡:'金車伯朗咖啡城堡',伯朗咖啡城堡:'金車伯朗咖啡城堡',白廟:'清萊白廟',藝術村:'清邁藝術村（Baan Kang Wat）',大象保護區:'大象自然公園',中國城:'曼谷中國城',金巴蘭:'金巴蘭海灘',樂高樂園:'名古屋樂高樂園',五六島:'五六島天空步道',西貢:'西貢市中心',鐵道市場:'美功鐵道市場',星空圖書館:'星空圖書館',柳川遊船:'柳川',中洲屋台:'中洲屋台街',川越:'川越小江戶',UNIVERSALSTUDIOSJAPAN:'日本環球影城',DOTONBORI:'道頓堀',知念岬:'知念岬公園'};
let HINTS=null;const hints=()=>HINTS??=(()=>{const E=(o,f)=>Object.entries(o).flatMap(([id,s])=>s.split(' ').map(n=>({id,k:f(n)})));return{
  spot:[...IDX.cities.flatMap(c=>c.pick.flatMap(p=>[p[0],p[1]]).map(n=>({id:c.id,k:pkey(n)}))),...E(AREAS,pkey),...Object.entries(NICK).map(([k,v])=>({k:pkey(k),id:picks().find(p=>p.n===v)?.city}))].filter(h=>h.id&&h.k.length>1),
  name:[...IDX.cities.flatMap(c=>c.zh.split(/[・（）]/).map(n=>({id:c.id,k:simp(n).replace(/[市县]$/,'')}))),...E(CALLED,simp)].filter(h=>h.k.length>1&&h.k!=='本岛')}})();
/* 每個城市有多像這段話要去的地方。認得的景點最可靠；「從台北出發」「搭高鐵回台北」「桃園機場」是路過，不算 */
function cityVotes(names,txt){const V={},add=(id,w)=>{V[id]=(V[id]||0)+w},z=simp(txt),H=hints();
  for(const{id,k}of H.name)for(let i=z.indexOf(k);i>=0;i=z.indexOf(k,i+k.length)){const a=z.slice(Math.max(0,i-3),i),b=z.slice(i+k.length,i+k.length+8);if(NOTCITY[k]?.test(b))continue;
    if(/(?:回|回到|回去|返回|从|由|自)$/.test(a)||/^(?:市|县)?(?:的?家|出发|(?:火|高铁)?车站|高铁站|转运站|[\u4e00-\u9fff]{0,4}机场|集合|上车|搭|坐|开车|\s*[(（][a-z]{3})/.test(b))continue;
    add(id,/(?:去|到|在|飞|玩|游|逛|住|往|抵达)$/.test(a)||/^(?:市|县)?(?:[\d一二三四五六七八九十两]+[天日夜]|玩|旅|之旅|自由行|行程|行|游)/.test(b)?4:2)}
  for(const n of new Set(names.map(pkey))){if(n.length<2)continue;const got=new Set();for(const h of H.spot)if(h.k===n||h.k.startsWith(n)&&(n.length>2||h.k.length<6)||n.length>2&&h.k.endsWith(n)||(h.k.length>2?n.includes(h.k):n.startsWith(h.k)))got.add(h.id);for(const id of got)add(id,3/Math.sqrt(got.size))}
  return V}
/* 同分時台灣優先，再來是先收錄的 */
const topCity=V=>IDX.cities.filter(c=>V[c.id]>0).sort((a,b)=>V[b.id]-V[a.id]||(b.cc==='TW')-(a.cc==='TW'))[0]?.id||'';
/* 整趟的主要城市，和每一天在哪裡；key 是日期或第幾天 */
const dayKey=x=>x.date||x.day||0;
function whereTo(txt,S,towns=[],main=''){const names=L=>L.flatMap(x=>[x.n,...(x.alts||[]).map(a=>a.n)]);main||=topCity(cityVotes(names(S),txt));const D={};
  for(const k of new Set([...S,...towns.filter(t=>!t.all)].map(dayKey))){const L=S.filter(x=>dayKey(x)===k),V=cityVotes(names(L),[...L.map(x=>x.src||''),...towns.filter(t=>!t.all&&dayKey(t)===k).map(t=>'去'+t.n)].join('，')),b=topCity(V);if(b&&V[b]>=3&&(!main||V[b]>(V[main]||0)))D[k]=b;else if(V[main]>=2)D[k]=main}
  return{main,D}}
/* 精選景點和城市名都沒提到時，看全台和亞洲的景點名單猜是哪裡 */
async function cityBySpots(S){const L=(await Promise.all(['spots','asia'].map(f=>load(f).catch(()=>[])))).flat(),V={};
  for(const n of new Set(S.flatMap(x=>[x.n,...(x.V||[])]).map(pkey))){if(n.length<2)continue;const G=new Set(L.filter(p=>zOf(p).some(z=>z===n||n.length>3&&(z.startsWith(n)||z.endsWith(n)))).map(cityAt).filter(Boolean));for(const id of G)V[id]=(V[id]||0)+1/G.size}
  return topCity(V)}
const CITYZ=()=>IDX.cities.flatMap(c=>c.zh.split(/[・（）]/)).map(z=>pkey(z).replace(/[市县]$/,'')).filter(z=>z.length>1&&!/^(?:富士山|吴哥窟)$/.test(z));
/* 沒有排進去的幾行，列出來讓人知道漏了什麼；只有日期、時間或「台南兩天一夜」這種標題不算 */
const leftover=(txt,S,H=[])=>{const K=[...S.flatMap(x=>[x.n,x.note,...(x.V||[])]),...H].map(pkey).filter(k=>k.length>1),C=new RegExp(CITYZ().join('|'),'g');
  return[...new Set(txt.split('\n').map(l=>l.trim()))].filter(l=>{const z=pkey(l);return z.length>1&&!K.some(k=>z.includes(k)||k.includes(z))&&simp(l).replace(DAY(),'').replace(TIME(),'').replace(C,'').replace(/[\d一二三四五六七八九十两]+[天日夜][游夜]?|之旅|旅行|旅游|自由行|行程/g,'').replace(/[^\p{L}]/gu,'').length>1})};
/* 貼上的 Google 地圖連結換成店名 */
/* 文字裡的地圖連結換成店名；讀到的地址和位置先記著，確認時直接用 */
const linkP={},zhAd=ad=>/[\u4e00-\u9fff][路街道巷村里段]/.test(ad)&&!/[a-z]{3}/i.test(ad)?`（${ad}）`:'';
async function mapLinks(txt,say){for(const u of mapUrls(txt).slice(0,5)){say('正在讀地圖連結，大約要幾秒…');const r=await readLink(u);if(!r.map||!r.map.full&&!r.map.ad&&r.map.lat==null)continue;const{p}=await linkPlace(r.map);linkP[pkey(p.n)]=p;txt=txt.replace(u,()=>`\n地點：${p.n}${zhAd(p.ad)}\n`)}return txt}
const clockNow=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
async function smartGo(say){await lib('parse.js');const t=smartNew?null:T(),today=ds(new Date()),txt=await mapLinks(await toTrad(smartText),say),x=$('#sx');if(!x)return;if(txt!==smartText)x.value=smartText=txt;
  // 「把禮拜六的電影刪掉」「晚餐改成七點」：改已經排好的，不是新的一站
  let ch=null,body=txt;if(/[删消掉移改换挪延推提调搬不往]/.test(simp(txt))){const Ts=t?[t]:Object.values(trips).filter(o=>!o.gone&&!isDemo(o));if(Ts.length){await lib('cmds.js');try{ch=readCmds(txt,Ts,!t)}catch(e){console.error(e)}if(ch)body=ch.rest}}
  const lost=(ch?.miss||[]).map(m=>`${m.miss}（${m.why||'行程裡找不到這一站'}）`);
  if(ch&&!body){if(ch.E.length)return reviewDlg(ch.S,null,lost,[],{},ch);return say(ch.miss[0].why?ch.miss[0].why+'，先到「行程」頁改日期。':`行程裡找不到「${ch.miss[0].miss}」。換個說法，或直接點那一站修改。`,1)}
  const C=CITYZ();let R;try{R=parsePlan(body,{...(t?{start:t.start,days:t.days,day}:{day:0}),today,now:clockNow(),cities:C,spots:[...new Set(hints().spot.map(h=>h.k))]})}catch(e){console.error(e);return say('這段整理不出來。試著分成幾行，每行寫一個時間和地點。',1)}const seen=new Set();
  // 「去京都」這種只講城市的不算一站；同樣的內容貼了兩次也只留一份
  const S=R.items.filter(x=>{const n=pkey(x.n),id=[x.date||x.day,x.a,n].join();if(x.auto&&C.includes(n.replace(/[市县]$/,''))||seen.has(id))return false;seen.add(id);return true});
  if(!S.length&&ch?.E.length)return reviewDlg(ch.S,null,[...R.left,...lost],[],{},ch);
  if(!S.length)return say(R.shot?'只聽到要丟截圖。請按上面的「選截圖」，或說出時間和地點。':'看不出行程。試著把時間和地點寫在一起，例如「10:00 赤崁樓」。',1);
  const known=n=>Object.keys(cityVotes([n],'')).length>0,rest=[...new Set([...leftover(body,S,R.heads),...R.left,...R.heads.filter(known),...lost])];if(t)return reviewDlg([...(ch?.S||[]),...S],null,rest,[],whereTo(body,S,R.towns,t.city).D,ch||{});
  // 從主頁來的還沒有行程：用讀到的城市和日期先填好
  const D=[...new Set([...R.dates,...S.map(x=>x.date).filter(Boolean)])].sort(),n=Math.max(1,R.len||0,D.length?dayGap(D[0],D.at(-1))+1:0,...S.map(x=>(x.day??0)+1));
  const W=whereTo(body,S,R.towns);if(!W.main){say('正在找是哪個城市…');W.main=await cityBySpots(S);if(!$('#sx'))return}reviewDlg(S,{name:R.title,city:W.main,start:D[0]||plusDay(today,7),days:Math.min(60,n)},rest,[],W.D)}
/* 以前存下來、標題像一整句話的站：重新整理一次再換掉 */
async function tidyTrip(){await lib('parse.js');const t=T(),B=messy(t).sort((a,b)=>a.day-b.day||mins(a.t1)-mins(b.t1));if(!B.length)return;const S=[];
  for(const d of new Set(B.map(x=>x.day))){const cut=s=>s.replace(/(?:從\s*)?(?:開始\s*)?[到至](?:這|下)?個?(?:禮拜|星期|週|周)[一二三四五六日天]/g,'').trim();
    const txt=md(dayDate(t,d))+' '+B.filter(x=>x.day===d).map(x=>`${x.t1} ${cut(x.n)}${x.note?'，'+x.note:''}`).join('，');S.push(...parsePlan(txt,{start:t.start,days:t.days,day:d,today:ds(new Date()),cities:CITYZ()}).items)}
  if(!S.length)return toast('這幾站看不出重點，請點進去直接改名稱');smartText='';reviewDlg(S,null,[],B.map(x=>x.id))}

/* ── 對地圖 ── */
const GENERIC=/^(早餐|午餐|晚餐|宵夜|下午茶|咖啡厅|咖啡|饭店|酒店|民宿|旅馆|餐厅|自由活动|休息|集合|出发|退房|入住|回家|机场|车站|高铁|火车|夜市|老街)$/;
/* 差一個字：同音字、辨識時看錯、多一個或少一個字 */
const near1=(a,b,star)=>{if(Math.min(a.length,b.length)<(star?3:4)||Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;return i>0&&a.slice(i+(a.length>=b.length))===b.slice(i+(b.length>=a.length))};
let lastP={};
function loadPlaces(c){if(lastP.id!==c.id){const me=lastP={id:c.id,p:places(c.lat,c.lon,c.r).then(A=>{for(const p of A)p.z=[pkey(p.n),pkey(p.alt)].filter(Boolean);return A},()=>{if(lastP===me)lastP={};return[]})}}return lastP.p}
/* 名稱開頭相同，還要看後面多的字：鼎泰豐信義店可以，赤崁樓便當不行 */
const SPOTEND=/(?:馆|楼|堡|寺|庙|宫|塔|桥|山|湖|潭|溪|瀑布|岛|湾|港|园|农场|牧场|林场|码头|古城|部落|温泉|灯塔|园区|老街|市场|夜市|商圈|广场|站|机场|步道|海滩|沙滩|教堂|神社|城|村)$/,BRANCH=/^.{0,8}(?:店|馆|门市|园区|院区|馆区|入口)$/;
/* 台灣各縣市常有同名的廟和公園，不能只看名字就跳到別的縣市 */
const COMMON=/(?:宫|庙|寺|市场|公园|博物馆|老街|教堂|大佛|夜市)$/;
/* 全台觀光署景點、亞洲常用地名：名字一樣就收；只有一部分一樣，要在同縣市或附近 */
const zOf=p=>p.z??=[pkey(p.n),pkey(p.alt)].filter(Boolean);
async function wideSpot(Q,c,area){const S=await load(c.cc==='TW'?'spots':'asia').catch(()=>[]);S.forEach(zOf);
  const own=p=>p.d<45||c.cc==='TW'&&p.ad.startsWith(c.zh.slice(0,2)),pickOne=L=>L.map(p=>({...p,d:dist(c.lat,c.lon,p.lat,p.lon)})).filter(p=>p.d<150);
  for(const[f,any]of[[(q,z,p)=>z===q,1],[(q,z,p)=>p.t!=='town'&&!area(q)&&z.startsWith(q)],[(q,z,p)=>p.t!=='town'&&!area(q)&&q.length>2&&z.endsWith(q)],[(q,z,p)=>p.t!=='town'&&!area(q)&&q.length>2&&z.includes(q)]])
    for(const q of Q){const L=pickOne(S.filter(p=>p.z.some(z=>f(q,z,p)))).filter(p=>own(p)||any&&(c.cc!=='TW'||!COMMON.test(q)));if(L.length)return L.sort((a,b)=>own(b)-own(a)||a.n.length-b.n.length||a.d-b.d)[0]}
  return null}
const INNISH=/酒店|饭店|旅馆|旅店|民宿|会馆|山庄|行馆|hotel|hostel|villa/i;
/* 直接寫另一個城市的名字（鎌倉、富士山、台中）：有這個地標就用地標，不然放在那個城市的中心 */
async function cityPlace(names,c,k){if(/[fcht]/.test(k||''))return null;const bare=z=>pkey(z).replace(/[市县]$/,'');
  for(const q of names.map(bare)){let z;const o=IDX.cities.find(x=>x.id!==c.id&&x.cc===c.cc&&(z=x.zh.split(/[・（）]/).find(z=>z&&bare(z)===q)));if(!o)continue;
    const p=(await load(c.cc==='TW'?'spots':'asia').catch(()=>[])).find(p=>zOf(p).includes(q))||{n:z,alt:'',k:'a',t:'town',lat:o.lat,lon:o.lon,ad:(c.cc==='TW'?'':CC[o.cc]?.n||'')+o.zh.split(/[・（）]/)[0]};return{...p,d:dist(c.lat,c.lon,p.lat,p.lon)}}
  return null}
async function findPlace(names,c,A,k){A??=await loadPlaces(c);const all=A;if(k==='h')A=A.filter(p=>p.k==='h');
  const towns=new Set(CITYZ()),town=q=>towns.has(q.replace(/[市县]$/,'')),cut=q=>{for(const t of towns)if(q.length-t.length>1&&q.startsWith(t))return q.slice(t.length).replace(/^[市县](?=..)/,'');return''};
  const good=p=>p.star||p.x||p.top,top=L=>L.sort((a,b)=>rank(b,c.r)-rank(a,c.r))[0],area=q=>typeof isArea==='function'&&isArea(q);
  const nick=q=>pkey(Object.entries(NICK).find(([k])=>pkey(k)===q)?.[1]||'');
  const Q=[...new Set(names.map(pkey).flatMap(q=>[q,nick(q),cut(q),nick(cut(q))]))].filter(q=>q.length>1&&!GENERIC.test(q)&&!/^(搭|坐)/.test(q)&&(!town(q)||picks().some(p=>pkey(p.n)===q)));if(!Q.length)return cityPlace(names,c,k);
  const hit=(L,F)=>{for(const f of F)for(const q of Q){const M=L.filter(p=>p.z.some(z=>f(q,z,p)));if(M.length)return top(M)}return null};let r;
  if(r=hit(A,[(q,z,p)=>p.star&&z===q,(q,z,p)=>z===q&&(!area(q)||good(p))]))return r;
  if(k==='h'){if(r=hit(all,[(q,z)=>z===q&&INNISH.test(q)]))return{...r,k:'h',t:'hotel'}}
  const spot=k==='h'||c.cc==='TW'&&/[fc]/.test(k||'')?async()=>null:()=>wideSpot(Q,c,area);
  if(r=hit(A,[(q,z,p)=>p.star&&q.length>2&&!area(q)&&(z.startsWith(q)||z.endsWith(q))]))return r;
  if(r=await spot())return r;
  if(r=hit(A,[(q,z,p)=>!area(q)&&(p.k!=='h'||k==='h')&&z.startsWith(q)&&(q.length>2||good(p))&&(!SPOTEND.test(q)||good(p)||BRANCH.test(z.slice(q.length))),(q,z,p)=>good(p)&&z.length>2&&q.startsWith(z),(q,z,p)=>good(p)&&q.length>2&&!area(q)&&z.includes(q),(q,z,p)=>p.k==='a'&&q.length>2&&!area(q)&&z.endsWith(q),(q,z,p)=>good(p)&&near1(q,z,p.star),(q,z)=>k==='h'&&q.length>3&&z.includes(q)]))return r;
  // 不在這個城市的範圍裡，但名字就是某個精選景點：高美濕地、日月潭
  if(k!=='h')for(const q of Q){if(q.length<3)continue;const L=picks().filter(p=>[p.n,p.alt].some(n=>{const z=pkey(n);return z===q||q.length>3&&(z.startsWith(q)||z.endsWith(q))})).map(p=>({...p,d:dist(c.lat,c.lon,p.lat,p.lon)})).filter(p=>p.city===c.id||p.d<150&&(!COMMON.test(q)||c.cc!=='TW'&&[p.n,p.alt].some(n=>pkey(n).startsWith(q)))).sort((a,b)=>a.d-b.d);if(L[0])return L[0]}
  return cityPlace(names,c,k)}

/* ── 確認 ── */
const isAddr=s=>/^\S{0,14}[路街道巷]\S{0,10}\d+(號|号)?\S{0,6}$/.test((s||'').trim());
const iso2=(s,d)=>plusDay(s,d);
const dayGap=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
const citySel=v=>`<option value="">選擇城市</option>${['TW',...Object.keys(CC).filter(k=>k!=='TW')].map(k=>`<optgroup label="${CC[k].n}">${IDX.cities.filter(c=>c.cc===k).map(c=>`<option value="${c.id}" ${c.id===v?'selected':''}>${esc(c.zh)}</option>`).join('')}</optgroup>`).join('')}`;
const kindFor=(x,p)=>x.k==='f'&&p?.k==='c'?'c':x.k&&(/[tfch]/.test(x.k)||x.act||!p)?x.k:p?.k||x.k||'a';
/* S：要確認的幾站；N：從主頁來的新行程草稿（城市、日期），已經在某一趟裡就是 null；rest：沒排進去的文字；CH：要刪掉或改時間的（見 cmds.js） */
function reviewDlg(S,N,rest,swap=[],DC={},CH={}){let t=N?null:CH.t||T(),E=CH.E||[],cid=N?.city||'',len=N?.days,named=false;
  const own=N?Object.values(trips).filter(o=>!o.gone&&!isDemo(o)).sort((a,b)=>b.start.localeCompare(a.start)):[],D=S.map(x=>x.date).filter(Boolean);
  // 日期剛好落在某一趟裡，就先選那一趟
  if(D.length)t??=own.find(o=>D.every(d=>{const i=dayGap(o.start,d);return i>=0&&i<o.days}))||null;
  const title=()=>{if(N.name){const n=N.name.slice(0,40);return cid&&/^(?:[一二兩两三四五六七八九十]|\d{1,2})天(?:(?:[一二兩两三四五六七八九]|\d{1,2})夜)?$/.test(n)?city(cid).zh.split(/[・（]/)[0].replace(/[市縣]$/,'')+n:n}const a=md(pd(N.start)),b=md(pd(plusDay(N.start,len-1)));return cid?city(cid).zh.split(/[・（]/)[0].replace(/[市縣]$/,'')+(len>1?` ${len} 日遊`:'一日遊'):(a===b?a:a+'–'+b)+' 行程'};
  const chRow=(e,i)=>{const x=t.items.find(v=>v.id===e.id),on=d=>`第 ${d+1} 天 ${md(dayDate(t,d))}`,mv=e.day!=null&&e.day!==x.day,was=`${x.t1}–${x.t2}`,to=e.op==='set'?`${e.t1}–${e.t2}`:'';
    return`<fieldset class="rv rcm ${e.off?'no':''}" data-e="${i}"><div class="row"><input type="checkbox" class="rc" ${e.off?'':'checked'} aria-label="要改這一站"><span class="rn grow">${e.op==='del'?e.swap?'換掉':'刪掉':mv?'換天':'改時間'}「${esc(x.n)}」</span></div><p class="sm mute">${on(x.day)}　${was}${e.op==='set'?` → <b>${mv?on(e.day)+(to===was?'':'　'+to):to}</b>`:''}</p></fieldset>`};
  openDlg(`<form id="rf" novalidate><div class="hd"><h2>${swap.length?'整理成':'確認'} ${S.length+E.filter(e=>!e.swap).length} 站</h2>${X}</div><p class="mute sm" style="margin-top:6px">${E.length?`${t===T()&&!smartNew?'':`改的是「${esc(t.name)}」。`}${E.some(e=>e.off)?'有名稱很像的，請勾選要改的那一站。':'不要改的取消勾選。'}按最下面的按鈕才會改。`:swap.length?`會換掉原本標題很長的 ${swap.length} 站。時間、名稱都可以直接改。`:'時間、名稱都可以直接改，不要的取消勾選。按最下面的按鈕才會存起來。'}</p>
${N?`${own.length?`<label class="f">加到哪一趟<select id="ga"><option value="">建立新行程</option>${own.map(o=>`<option value="${esc(o.id)}" ${o===t?'selected':''}>${esc(o.name)}（${md(dayDate(o,0))}）</option>`).join('')}</select></label>`:''}<div id="gg"><label class="f">行程名稱<input id="gn" maxlength="40" value="${esc(title())}"></label><label class="f">城市<select id="gc" class="${cid?'':'need'}">${citySel(cid)}</select></label><div class="two"><label class="f">開始日期<input id="gs" type="date" value="${esc(N.start)}"></label><label class="f">結束日期<input id="ge" type="date" value="${plusDay(N.start,len-1)}"></label></div></div>`:''}
<p class="sm" id="gd" style="margin-top:10px" hidden></p>
${E.length?`<div class="rvs">${E.map(chRow).join('')}</div>`:''}<div class="rvs">${S.map((x,i)=>`<fieldset class="rv" data-i="${i}"><div class="row"><input type="checkbox" class="rc" checked aria-label="加入這一站"><span class="ri"></span><input class="rn grow" maxlength="80" aria-label="地點" value="${esc(x.n)}"></div><p class="sm mute rdup" hidden>這一站已經在行程裡，先不勾選。</p><div class="rt"><select class="rd" aria-label="第幾天"></select><input type="time" class="r1" aria-label="開始" value="${hm(x.a)}"><input type="time" class="r2" aria-label="結束" value="${hm(x.b)}"></div><p class="sm ro" style="color:var(--hot)" hidden></p>${x.auto||x.guess?'<p class="mute sm">沒有寫明確時間，這是先排的。</p>':''}<p class="sm rp mute"></p>${x.note?`<p class="mute sm rnote">備註：${esc(x.note)}</p>`:''}</fieldset>`).join('')}</div>
${rest.length?`<details class="rest"><summary>有 ${rest.length} 行沒排進去</summary><p class="mute sm">沒有看到時間，或不是地點。需要的話按「改文字」補上時間。</p><ul class="sm">${rest.map(l=>`<li>${esc(l)}</li>`).join('')}</ul></details>`:''}
<div class="rb"><button type="button" class="btn" id="rk">${swap.length?'取消':'改文字'}</button><button class="btn main" id="rz"></button></div></form>`);
  const F=$$('.rv[data-i]'),G=$$('.rv[data-e]'),out0=new Set([...swap,...E.filter(e=>e.op==='del').map(e=>e.id)]),form=$('#rf'),span=()=>$('#gs').value&&$('#ge').value?dayGap($('#gs').value,$('#ge').value)+1:0;
  /* 哪幾天在別的城市。沒提到城市的那天，跟著前一天；已經排好地點的日子不動 */
  const dcOf=b=>{const o={},own=t?.dc||{};let last='';if(!b.city)return o;for(let d=0;d<b.days;d++){const k=DC[iso2(b.start,d)]||DC[d]||'';if(k)last=k;const now=own[d]||b.city;if(t&&(own[d]||live(t.items).some(x=>x.day===d&&x.lat!=null&&!out0.has(x.id))||!S.some((x,i)=>+$('.rd',F[i]).value===d)))continue;if(last&&last!==now)o[d]=last}return o};
  const base=()=>{const b=t||{start:$('#gs').value||N.start,days:Math.min(60,Math.max(1,span())),city:cid};return{start:b.start,days:b.days,city:b.city,dc:{...t?.dc,...extra}}};let extra={};
  const towns=()=>{const b=base();extra=dcOf(b);const G={};for(const d in extra)(G[extra[d]]??=[]).push(+d+1);const e=$('#gd');e.hidden=!Object.keys(G).length;e.innerHTML=ic('near')+Object.entries(G).map(([id,L])=>`第 ${L.join('、')} 天在${esc(city(id).zh)}`).join('，')+'，會用那裡的地圖對店家。'};
  const seen=i=>{const x=S[i],el=F[i],v=look({n:$('.rn',el).value,k:kindFor(x,x.p),t1:$('.r1',el).value,note:x.note,alts:x.alts,lat:x.p?.lat});$('.ri',el).innerHTML=icoOf(v)+(v.l?`<span class="vh">${v.l}</span>`:'');return v};
  /* 已經在行程裡的先不勾，免得同一張截圖加兩次 */
  const dup=i=>{const el=F[i],n=pkey($('.rn',el).value),d=+$('.rd',el).value,hit=!!t&&live(t.items).some(k=>!out0.has(k.id)&&k.day===d&&pkey(k.n)===n),w=$('.rdup',el),c=$('.rc',el);if(w.hidden!==hit)return;w.hidden=!hit;c.checked=!hit;el.classList.toggle('no',hit)};
  const days=()=>{const b=base();F.forEach((el,i)=>{const x=S[i],d=x.pick??(x.date?dayGap(b.start,x.date):x.day??0),v=Math.min(b.days-1,Math.max(0,d)),o=$('.ro',el);
      $('.rd',el).innerHTML=Array.from({length:b.days},(_,k)=>`<option value="${k}" ${k===v?'selected':''}>第${k+1}天 ${md(dayDate(b,k))}</option>`).join('');
      o.hidden=d===v;o.textContent=d===v?'':`${x.date?md(pd(x.date)):`第 ${d+1} 天`}不在這趟行程的日期裡，先放在 ${md(dayDate(b,v))}。`;dup(i)})};
  const locate=async(i,other)=>{const x=S[i],el=F[i],b=base(),id=other||b.dc?.[+$('.rd',el).value]||b.city,n=x.seq=(x.seq||0)+1,o=$('.rp',el),nt=$('.rnote',el),inp=$('.rn',el);
    const none=m=>{x.p=null;if(nt)nt.hidden=false;o.className='sm rp mute';o.textContent=m;seen(i);dup(i)};if(x.p&&inp.value===x.p.n)inp.value=x.n;x.p=null;
    const v=seen(i),w=v.l?v.l+'，':'';if(v.pick)return none(w+'還沒決定去哪個，加入後再選。');if(v.tbd)return none('還沒選餐廳，加入後可以挑附近的，或用截圖帶入。');if(v.q)return none(`${w}還沒選${v.l?'店家':v.q==='住宿'?'住哪一家':'地點'}，加入後可以再挑。`);if(!v.to||x.k==='t'&&/→/.test(x.n))return none('');
    if(!id)return none('選了城市，才能對到地圖上的店家。');o.className='sm rp mute';o.textContent='正在對地圖…';
    const c=city(id),p=linkP[pkey(x.n)]||(x.ad?(await linkPlace({full:x.n,ad:x.ad},c)).p:await findPlace([...new Set([v.to,x.n,...(x.V||[])])],c,null,kindFor(x)));if(!el.isConnected||x.seq!==n)return;x.miss='';if(!p){if(!other&&x.k!=='t')x.miss=id;return none(x.k==='t'?'':'沒有對到收錄的地點，會用名稱開 Google 地圖。')}
    // 「返回福岡」對到福岡：位置用福岡的，標題照原本寫的
    x.p=p.t==='town'&&pkey(x.n)!==pkey(p.n)&&pkey(x.n).includes(pkey(p.n).replace(/[市县]$/,''))?{...p,n:x.n}:p;inp.value=x.p.n;if(nt)nt.hidden=isAddr(x.note);const v2=seen(i);o.className='sm rp';o.innerHTML=`${ic('near')}<span class="grow">${v2.l?v2.l+'・':''}${esc(p.ad||c.zh)}・${esc(tname(p.t,p.k))}</span><button type="button" class="ru">不是這裡</button>`;
    $('.ru',o).onclick=()=>{x.seq++;inp.value=x.n;none('已取消，會用名稱開 Google 地圖。')};dup(i)};
  const all=()=>{$('#rz').textContent=swap.length?'換成這樣':E.length?S.length>E.filter(e=>e.swap).length?'加入並修改':'確定修改':t?'加入行程':'建立行程並加入';if(N)$('#gg').hidden=!!t;days();towns();Promise.all(F.map((_,i)=>locate(i))).then(again)};
  /* 沒對到的，到同一天其他站所在的縣市再找一次：早上在台中、下午到日月潭 */
  const again=()=>F.forEach((el,i)=>{const x=S[i];if(!x.miss||!el.isConnected)return;const d=$('.rd',el).value,o=S.map((y,j)=>y.p?.lat!=null&&$('.rd',F[j]).value===d&&cityAt(y.p)).find(id=>id&&id!==x.miss);if(o)locate(i,o)});
  G.forEach(el=>{$('.rc',el).onchange=e=>el.classList.toggle('no',!e.target.checked)});
  F.forEach((el,i)=>{$('.rc',el).onchange=e=>el.classList.toggle('no',!e.target.checked);
    $('.rn',el).onchange=e=>{const v=e.target.value.trim();S[i].p=null;if(!v)return;S[i].n=v;S[i].V=[];S[i].alts=null;S[i].act=false;locate(i)};$('.r1',el).onchange=()=>seen(i);
    $('.rd',el).onchange=e=>{S[i].pick=+e.target.value;$('.ro',el).hidden=true;const was=JSON.stringify(extra);towns();if(Object.keys(base().dc).length||JSON.stringify(extra)!==was)F.forEach((_,j)=>{if(j===i||JSON.stringify(extra)!==was)locate(j)});else dup(i)}});
  if(N){const auto=()=>{if(!named){N.start=$('#gs').value||N.start;$('#gn').value=title()}};$('#gn').oninput=()=>{named=true};
    if($('#ga'))$('#ga').onchange=e=>{t=trips[e.target.value]||null;S.forEach(x=>{x.pick=null});all()};
    $('#gc').onchange=e=>{cid=e.target.value;e.target.className=cid?'':'need';auto();towns();F.forEach((_,i)=>locate(i))};
    // 文字裡寫了頭尾兩個日期，改開始日期時就不動結束日期
    pairDates($('#gs'),$('#ge'),new Set(D).size>1,()=>{const d=span();if(d>0&&d<=60)len=d;auto();days();towns()})}
  $('#rk').onclick=()=>swap.length?closeDlg():smartDlg(smartNew);
  form.onsubmit=e=>{e.preventDefault();const stop=(el,m)=>{el.focus();toast(m)},out=[];
    if(!t){if(!cid)return stop($('#gc'),'請先選城市');if(!$('#gn').value.trim())return stop($('#gn'),'請填行程名稱');const d=span();if(d<1)return stop($('#ge'),'結束日期要在開始日期之後');if(d>60)return stop($('#ge'),'一趟最多 60 天')}
    for(const[i,el]of F.entries()){if(!$('.rc',el).checked)continue;const n=$('.rn',el).value.trim(),a=$('.r1',el).value,b=$('.r2',el).value;if(!n)return stop($('.rn',el),'有一站沒有名稱');if(!a||!b)return stop($(a?'.r2':'.r1',el),`「${n}」的時間沒有填`);if(badEnd(mins(a),mins(b),S[i].k))return stop($('.r2',el),`「${n}」的結束時間要晚於開始時間`);
      const x=S[i],p=x.p&&x.p.n===n?x.p:null;out.push({n,day:+$('.rd',el).value,t1:a,t2:b,k:kindFor(x,p),bk:x.bk||'',meet:'',note:(p&&isAddr(x.note)?'':x.note||'').slice(0,400),...(p?{...(p.lat!=null?{lat:p.lat,lon:p.lon}:{}),ad:p.ad||'',ph:p.ph||'',web:p.web||''}:{}),...(x.ad&&!p?{ad:x.ad}:{}),...(x.nights>1?{nights:x.nights}:{}),...(x.alts?{alts:x.alts}:{})})}
    const ed=E.filter((_,i)=>$('.rc',G[i]).checked);if(!out.length&&!ed.length)return toast('至少要勾選一站');
    const text=smartText,b=base(),made=t?null:newTrip({name:$('#gn').value.trim(),city:cid,start:b.start,days:b.days},['我']);const was=t&&{...t.dc};if(Object.keys(extra).length){(t||made).dc={...(t||made).dc,...extra};save(t||made)}if(t&&cur!==t.id){cur=t.id;near.at=null;near.slot=null}
    const old=e=>t.items.find(x=>x.id===e.id&&!x.del),sets=ed.filter(e=>e.op==='set'&&old(e)).map(e=>({...old(e)})),olds=[...swap,...ed.filter(e=>e.op==='del'&&old(e)).map(e=>e.id)].map(id=>kill('items',id));for(const e of ed)if(e.op==='set'&&old(e))put('items',{...old(e),t1:e.t1,t2:e.t2,...(e.day!=null?{day:e.day}:{})});
    out.forEach(o=>put('items',o));smartText='';day=Math.min(...out.map(o=>o.day),...ed.map(e=>e.day??[...sets,...olds].find(x=>x.id===e.id)?.day??day));closeDlg();go('plan');
    const cut=ed.filter(e=>e.op==='del'&&!e.swap).length,add=out.length-ed.filter(e=>e.swap).length,done=[cut&&`刪掉 ${cut} 站`,sets.length+ed.filter(e=>e.swap).length&&`修改 ${sets.length+ed.filter(e=>e.swap).length} 站`,add>0&&`加入 ${add} 站`].filter(Boolean).join('、');
    undo(made?`已建立「${made.name}」，加入 ${out.length} 站`:swap.length?'標題已整理好':'已'+done,()=>{smartText=text;if(was)t.dc=was;[...olds,...sets].forEach(o=>put('items',o));if(made){dropTrip(made.id);goHub()}else{out.forEach(o=>kill('items',o.id));render()}})};
  all()}

/* ── 幫還沒決定的那一餐、那個活動挑一家 ── */
function pickDlg(id){const t=T(),x=t.items.find(i=>i.id===id);if(!x)return;const v=look(x),c=cityOf(t,x.day),L=items(t,x.day).filter(y=>y===x||!nightsOf(y)),b=before(L,L.findIndex(y=>y.id===id)),at=b||mid(c),re=v.tbd&&v.q==='餐廳'?null:wants(v.q),what=v.tbd?x.n+'吃哪一家？':v.l?`去哪一家吃${x.n.replace(/^吃/,'')}？`:v.q==='住宿'?'住哪裡？':`${x.n}要去哪裡？`;let V=[],own=null,no=0;
  openDlg(`<div class="in"><div class="hd"><h2 class="pn">${esc(what)}</h2>${X}</div><div class="search" style="margin-top:12px"><input id="kq" type="search" autocomplete="off" placeholder="店名，或貼上 Google 地圖連結" aria-label="店名，或貼上 Google 地圖連結"></div>
<div class="two" style="margin-top:10px">${WEB?`<label class="btn" id="sl">${ic('pic')}<span>用截圖帶入</span><input type="file" id="ki" accept="image/*" class="vh"></label>`:''}${ext(gmap((b?b.n+'附近 ':c.zh+' ')+v.q),ic('map')+'Google 地圖找')}</div>
<p class="sm" id="ks" role="status" style="margin-top:12px"></p><ul class="pl" id="kl"></ul><p class="mute sm" style="margin-top:12px">在 Google 地圖看到喜歡的，截圖，或按「分享」複製連結，回到這裡帶入就好。</p></div>`);
  const say=(m,hot)=>{const e=$('#ks');if(e){e.textContent=m;e.style.color=hot?'var(--hot)':''}};
  const use=p=>{const old={...x},dish=v.q&&!v.tbd&&!simp(p.n).includes(simp(x.n))?x.n:'',o={...x,n:p.n,k:v.l||v.tbd?(p.k==='c'?'c':'f'):x.k==='h'?'h':x.k==='o'?'a':x.k,note:[dish,x.note].filter(Boolean).join('，').slice(0,400),ad:p.ad||'',ph:p.ph||'',web:p.web||''};if(p.lat!=null){o.lat=p.lat;o.lon=p.lon}else{delete o.lat;delete o.lon}put('items',o);closeDlg();render();undo('已選「'+p.n+'」',()=>{put('items',old);render()})};
  const draw=()=>{const ul=$('#kl');if(!ul)return;ul.innerHTML=V.map((p,i)=>`<li><div class="row"><button class="grow kp" data-i="${i}"><strong>${esc(p.n)}</strong><span class="sm mute">${[p.sv?'收藏過':'',p.t?esc(tname(p.t,p.k)):'',p.d!=null?km(p.d):'',esc(p.ad||'')].filter(Boolean).join('・')}</span></button>${ext(gmap(p.n,p.ad||c.zh),ic('map')+`<span class="vh">在 Google 地圖看 ${esc(p.n)}</span>`,'gm')}<button class="btn main kp" data-i="${i}">選</button></div></li>`).join('');$$('.kp',ul).forEach(e=>e.onclick=()=>use(V[e.dataset.i]))};
  const near1st=(p,q)=>{const z=pkey(p.n),k=pkey(q);return z===k?0:z.startsWith(k)?1:z.includes(k)?2:3};
  const list=async()=>{const me=++no,q=simp($('#kq').value.trim());let A;try{A=await places(at.lat,at.lon,q?c.r:b?5:Math.min(c.r,12))}catch{return say('地點資料讀不到，請確認網路，或用上面的 Google 地圖找。',1)}if(q&&!v.l&&!v.tbd&&x.k!=='h')A=[...A,...await far(q,c,A)];if(me!==no||!$('#kl'))return;
    const txt=p=>simp(p.n+' '+(p.alt||'')+' '+tname(p.t,p.k)),kinds=v.l||v.tbd?'fc':x.k==='h'||v.q==='住宿'?'h':'';let M=withSaved(A,at,q?c.r:12).filter(p=>q?txt(p).includes(q):(!kinds||kinds.includes(p.k))&&(re?re.test(txt(p)):p.k===(x.k==='c'?'c':'f')));
    M.sort((a,b)=>!!b.sv-!!a.sv||(q?near1st(a,q)-near1st(b,q):0)||rank(b,3)-rank(a,3));V=[...(own?[own]:[]),...M.slice(0,15)];draw();
    say(own?'':V.length?(q?`找到 ${M.length} 個${M.length>V.length?'，先看這些':''}：`:`${b?b.n:at.mid||c.zh.replace(/[市縣]$/,'')+'市中心'}附近的${v.tbd?'餐廳':x.n.replace(/^吃/,'')}，先看這些：`):q?'沒有收錄這一家。可以按「Google 地圖找」，再把連結貼回來。':'附近沒有收錄，請用「Google 地圖找」，再截圖或貼連結帶入。')};
  const take=async L=>{const{p}=await linkPlace(L,c);own={...p,k:p.sure?p.k:x.k||'f',d:null};if(!$('#kl'))return;V=[own];draw();say('讀到這一家，沒錯就按「選」：')};
  let w;$('#kq').oninput=e=>{clearTimeout(w);own=null;const s=e.target.value.trim(),u=getUrl(s);w=setTimeout(async()=>{if(!u)return list();no++;V=[];draw();say('正在讀連結…');const r=await readLink(u),L=r.map||{full:(await toTrad(r.text||'')).split('\n')[0].slice(0,40)};if(!$('#kq'))return;L.full||L.lat!=null?take(L):say(`${r.list?'這是整份清單的連結，請打開想去的那一家再複製。':r.lim?'今天免費讀連結的次數用完了。':'這個連結讀不到店名。'}也可以在 Google 地圖打開那家店，截圖後按「用截圖帶入」。`,1)},u?50:300)};
  if($('#ki'))$('#ki').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;no++;V=[];draw();const first='準備讀圖，第一次要下載約 6 MB…';say(first);ocrSay=m=>say(m.status==='recognizing text'?`讀圖中 ${Math.round(m.progress*100)}%`:first);
    try{const r=await readPic(f);if(!$('#kl'))return;if(r.card)return take({full:r.card.n,ad:r.card.ad});const l=r.text.split('\n').map(s=>s.trim()).filter(s=>s.length>1&&s.length<26);let hit=null;for(const s of l.slice(0,20)){hit=await findPlace([s],c);if(hit&&(v.l||v.tbd?/[fc]/.test(hit.k):1))break;hit=null}
      if(hit){own={...hit,d:null};V=[own];draw();return say('讀到這一家，沒錯就按「選」：')}say(l.length?'看不出是哪一家，請在上面打店名。讀到：'+l.slice(0,3).join('、'):'圖片裡沒有讀到文字，換一張清楚一點的試試。',1)}catch{say('這張圖讀不出來，請確認網路後再試，或直接打店名。',1)}};
  list()}
