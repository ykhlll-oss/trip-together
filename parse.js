/* 把一段話（語音、截圖辨識或貼上的文字）整理成行程。純文字處理，不連網。 */
const CN={零:0,'〇':0,一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9};
const cnum=s=>{if(/^\d+$/.test(s))return+s;const i=s.indexOf('十');if(i<0)return CN[s[0]]??NaN;return(i?CN[s[0]]:1)*10+(s[i+1]?CN[s[i+1]]:0)};
const C='零〇一二两三四五六七八九十',P='凌晨|清晨|早晨|早上|上午|中午|下午|傍晚|晚上|晚间|夜晚|半夜|am|pm';
const HH=`(?:\\d{1,2}|[二]?十[一二三四五六七八九]?|[一二两三四五六七八九])`;
const MM=`(?:(?:\\d{1,2}|[二三四五]?十[一二三四五六七八九]?|零?[一二三四五六七八九])分(?!钟)|\\d{2}(?!\\d|点|个|小时)|(?:[二三四五]?十[一二三四五六七八九]?)(?![${C}点个小天]))`;
const TM=n=>`(?<p${n}>${P})?\\s*(?:(?<h${n}>\\d{1,2})\\s*:\\s*(?<m${n}>\\d{2})(?!\\d)|(?<H${n}>${HH})点(?!心|餐|了没)(?:钟|整)?(?:(?<q${n}>半|一刻|三刻)|(?<M${n}>${MM}))?)\\s*(?<s${n}>am|pm)?(?![a-z])`;
const SEP='\\s*(?:-|–|—|~|～|∼|→|到|至)\\s*';
const TIME=()=>new RegExp(`(?:(?<px>${P})?\\s*(?<hx>${HH})${SEP}(?=${HH}点))?${TM(1)}(?:${SEP}${TM(2)})?`,'g');
const WD='[(（]?(?:星期|周|礼拜)?[一二三四五六日天][)）]|(?:星期|周|礼拜)[一二三四五六日天]';
const DAY=()=>new RegExp(`(?:第\\s*(?<n>\\d{1,2}|[一二三四五六七八九十]{1,3})\\s*天|\\bday\\s*(?<d>\\d{1,2})|\\bd(?<d2>\\d{1,2})\\b|(?:(?<y>20\\d\\d)\\s*[/.年-]\\s*)?(?<mo>\\d{1,2}|十[一二]?|[一二三四五六七八九])\\s*(?:\\/|月)\\s*(?<da>\\d{1,2}|[二三]?十[一二三四五六七八九]?|[一二三四五六七八九])(?!\\d|\\/|:)\\s*(?:日|号)?|(?<r>大后天|后天|明天|今天|今晚|明早|明晚)|(?:星期|周|礼拜)(?<w>[一二三四五六日天])(?!边))\\s*(?:${WD})?`,'g');
const DUR=new RegExp(`(?:停留|预计|大概|大约|约|待|玩|逛)*\\s*(?:(?<hh>半)个?(?:小时|钟头)|(?<n>\\d+(?:\\.\\d)?|[${C}]{1,3})个?(?<half>半)?(?<u>小时|钟头|分钟)(?<half2>半)?)`);
const pad=n=>String(n).padStart(2,'0'),iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const LEAD=/^(?:我们|我想|我要|我|大家|一起|想要|想|要|会(?!安)|就|先|再|又|也|还有|还|然后|接着|之后|最后|大概|大约|差不多|左右|开始|出发(?!点)|前往|抵达|到达|去|到|参观|逛|玩|看|吃|喝|在|从|的|是|有|有空|安排|行程|时间|[\s\-–—~:,.、|→>*•●○◆◇▶✓()\[\]【】"'“”]+)/;
const TAIL=/(?:(?:去|来)?(?:吃饭|吃(?:个)?(?:早餐|早饭|午餐|午饭|中餐|中饭|晚餐|晚饭|宵夜|消夜|东西|小吃)|用餐|早餐|午餐|晚餐|宵夜|喝(?:个)?(?:咖啡|下午茶|茶|饮料)|买东西|买伴手礼|拍照|逛街|看夕阳|看夜景|散步|集合|参观|走走|逛逛|走一走|逛一逛|办理入住|入住|check ?in|check ?out|退房|出发|玩|吃|逛)|左右|那边|那里|附近|吧|哦|喔|了|的|[\s\-–—~:,.、|(\[【"'“”]+)$/;
const TRAVEL=/车程|步行|走路|开车约|搭车约|路程|直线/;
const KW=[['t',/高铁|台铁|火车|捷运|地铁|航班|飞机|机场|搭车|客运|公车|巴士|租车|还车|接驳|渡轮|搭船|新干线|车站/],['h',/入住|check ?in|饭店|酒店|民宿|旅馆|旅店|退房|check ?out/],['c',/咖啡|下午茶|甜点|冰店|豆花|饮料|奶茶/],['f',/早餐|午餐|晚餐|早饭|午饭|晚饭|中餐|宵夜|吃|餐厅|夜市|小吃|火锅|烧肉|牛肉汤|居酒屋|拉面/],['s',/买|逛街|市集|百货|商场|商圈|老街|outlet|伴手礼|超市/]];
const kindOf=s=>KW.find(k=>k[1].test(s))?.[0];
const DLEN={a:90,f:60,c:60,s:90,h:30,t:60,o:60};

/* ctx：{start:'2026-12-28',days:2,day:0,today:'2026-12-25'}；start 可以沒有（還沒建立行程）。
   回傳 items：day 是第幾天，或 date 是還沒對到行程的日期 */
/* 行事曆的活動頁是名稱在上、日期時間在下，換成「日期 時間 名稱」再拆 */
function eventCard(text){const L=text.split('\n').map(l=>l.trim()).filter(Boolean),Z=L.map(simp),left=z=>z.replace(DAY(),'').replace(TIME(),'').replace(/开始|结束|全天|[^\p{L}]|年/gu,'');
  const pure=Z.map(z=>[...z.matchAll(DAY())].some(m=>m.groups.mo)&&!left(z)),p=pure.indexOf(true),e=pure.lastIndexOf(true);
  if(p<1||p>3||pure.slice(p,e).includes(false)||Z.some((z,i)=>!pure[i]&&TIME().test(z)))return text;
  const D=Z.slice(p,e+1).join(' '),tm=[...D.matchAll(TIME())].map(m=>m[0].trim());if(!tm.length&&e<L.length-1)return text;
  const d=[...D.matchAll(DAY())].find(m=>m.groups.mo)[0].trim();
  return[`${d} ${tm.slice(0,2).join('-')} ${L[0]}`,...L.slice(1,p),...L.slice(e+1)].join('\n')}
function parsePlan(text,ctx){text=text.replace(/https?:\/\/\S+/g,' ');text=eventCard(text);
  const today=new Date(ctx.today+'T00:00:00'),plus=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
  // 截圖辨識常見的錯字與多餘空白
  text=text.replace(/\r/g,'').replace(/^(\s*)((?!202\d)(?:[01]\d|2[0-3]))([0-5]\d)(?=\s|-|~|$)/gm,'$1$2:$3').replace(/(\d)\s*[：:]\s*(\d)/g,'$1:$2').replace(/([01]?\d|2[0-4]):([Oo０]{2}|[Oo]\d|\d[Oo])/g,m=>m.replace(/[Oo０]/g,'0'));
  const all=simp(text),hasTime=TIME().test(all),is24=/(?:^|\D)(?:0\d|1[3-9]|2[0-3]):\d\d/.test(all);
  const items=[],dates=[];let cur={day:ctx.day||0},pend=null;
  const dayOf=g=>{if(g.n||g.d||g.d2)return{day:cnum(g.n||g.d||g.d2)-1};let d;
    if(g.r)d=plus(today,{今天:0,今晚:0,明天:1,明早:1,明晚:1,后天:2,大后天:3}[g.r]);
    else if(g.w){const w='日一二三四五六'.indexOf(g.w==='天'?'日':g.w);if(ctx.start){const s=new Date(ctx.start+'T00:00:00');for(let i=0;i<ctx.days;i++)if(plus(s,i).getDay()===w)return{day:i}}d=plus(today,(w-today.getDay()+7)%7)}
    else{const mo=cnum(g.mo),da=cnum(g.da);if(!(mo>=1&&mo<=12&&da>=1&&da<=31))return null;let y=+g.y||(ctx.start?+ctx.start.slice(0,4):today.getFullYear());d=new Date(y,mo-1,da);if(!g.y){const base=ctx.start?new Date(ctx.start+'T00:00:00'):today;if(base-d>60*864e5)d=new Date(y+1,mo-1,da)}}
    const s=iso(d);dates.push(s);if(ctx.start){const i=Math.round((d-new Date(ctx.start+'T00:00:00'))/864e5);if(i>=0&&i<ctx.days)return{day:i}}return{date:s}};
  const same=x=>x&&x.day===cur.day&&x.date===cur.date,prev=()=>{const x=items.at(-1);return same(x)?x:null};
  const clock=(g,n,inherit)=>{let p=g['p'+n]||g['s'+n]||'',h,m;if(g['h'+n]!=null){h=+g['h'+n];m=+g['m'+n]}else{h=cnum(g['H'+n]);m=g['q'+n]?{半:30,一刻:15,三刻:45}[g['q'+n]]:g['M'+n]?cnum(g['M'+n].replace(/[分零]/g,'')||'0'):0}
    if(!(h<=24&&m<60))return null;const own=p;p=p||inherit||'';
    if(/下午|傍晚|晚|pm/.test(p)){if(h<12&&!(!own&&h<5&&/晚/.test(p)))h+=12;else if(h===12&&/晚/.test(p))h=24}
    else if(p==='中午'){if(h<4)h+=12}else if(/凌晨|半夜|am/.test(p)){if(h===12)h=0}
    else if(!p&&!is24&&h>=1&&h<=5)h+=12;
    return{t:Math.min(1439,h*60+m),p}};
  const pastTense=(t,p)=>{const x=prev();return!p&&!is24&&x&&t<x.a&&t+720<1440&&t+720>x.a?t+720:t};
  const clean=raw=>{let s=raw.trim(),z=simp(s),note='',V=[s];for(let k=0;k<14;k++){const m=z.match(LEAD);if(!m||!m[0])break;s=s.slice(m[0].length);z=z.slice(m[0].length);if(s)V.push(s)}
    for(let k=0;k<8;k++){const m=z.match(TAIL);if(!m)break;const cut=s.slice(m.index),act=/餐|饭|宵夜|消夜|咖啡|茶|集合|拍照|夕阳|夜景|伴手礼|入住|check|退房/.test(simp(cut));if(!act&&m.index<2)break;if(act&&m.index===1)break;if(/餐|饭|宵夜|咖啡|茶|集合|拍照|夕阳|夜景|伴手礼|入住|check|退房/.test(simp(cut)))note=cut.replace(/^[去來来]/,'')+(note?' '+note:'');s=s.slice(0,m.index);z=z.slice(0,m.index);if(s)V.push(s)}
    const ml=z.match(/^(?:早餐|早饭|午餐|午饭|中餐|晚餐|晚饭|宵夜|消夜|下午茶)[\s:]*(?=\S{2})/);if(ml){note=s.slice(0,ml[0].length).trim()+(note?' '+note:'');s=s.slice(ml[0].length);z=z.slice(ml[0].length);V.push(s)}
    if(!s&&note){s=note.replace(/^[吃喝]個?/,'');note='';V.push(s)}if(!s){const o=raw.trim();if(/出发|集合|退房|回家/.test(simp(o))){s=o;V.push(s)}}return{name:s,note,V:[...new Set(V)].reverse()}};
  const add=(raw,tm)=>{const c=clean(raw);const ad=c.name.match(/^(\S{2,})\s+(\S*[路街道巷]\S*\d+\s*[號号]?.*)$/);if(ad){c.name=ad[1];c.V.unshift(ad[1]);c.note=(c.note?c.note+' ':'')+ad[2]}
    if(c.name.length<2||c.name.length>40||!/[\u3040-\u9fff\uac00-\ud7afa-z]/i.test(c.name))return false;
    const k=kindOf(simp(raw))||null,x={...cur,n:c.name,V:c.V,note:c.note,k,a:tm?tm.a:null,b:tm?tm.b:null};if(/集合$/.test(simp(c.note))){x.note='集合';x.k??='t'}items.push(x);return true};
  const minor=(raw,z)=>{const x=prev();if(!x)return;
    if(/(?:要|记得|需要?|先).{0,3}(?:订|预约|买票)/.test(z)&&!/不用|不需/.test(z))x.bk='need';else if(/(?:已|订好|预约好|买好)/.test(z)&&/订|预约|票/.test(z))x.bk='done';
    const t=raw.trim();if(/订|预约|买票|买好/.test(z)&&t.length<9)return;if(t.length>1&&(x.note+t).length<160)x.note+=(x.note?' ':'')+t};
  const clause=raw=>{let z=simp(raw);
    // 日期：範圍（12/28–12/30）是整趟標題，不當作某一天
    const D=[...z.matchAll(DAY())].filter(m=>!(m.groups.mo&&/[:：]/.test(z[m.index+m[0].length]||'')));
    if(D.length>1&&D.filter(m=>m.groups.mo).length>1&&/^\s*(?:-|–|—|~|到|至)\s*$/.test(z.slice(D[0].index+D[0][0].length,D[1].index))){D.forEach(m=>dayOf(m.groups));return}
    if(D.length){const m=D.find(x=>!x.groups.w)||D[0],before=raw.slice(0,m.index);
      if(before.trim()&&D.length&&TIME().test(simp(before)))clause(before);else if(before.trim()&&clean(before).name)raw=before+raw.slice(m.index);
      const q=dayOf(m.groups);if(q){cur=q;pend=null}
      const nxt=D.find(x=>x.index>m.index&&(x.groups.n||x.groups.mo||x.groups.r||x.groups.d));const end=m.index+m[0].length,rest=raw.slice(end,nxt?nxt.index:undefined),pre=/今晚|明晚/.test(m[0])?'晚上':/明早/.test(m[0])?'早上':'';
      const head=before.trim()&&!TIME().test(simp(before))?before+' ':'';clause2(pre+head+rest);if(nxt)clause(raw.slice(nxt.index));return}
    clause2(raw)};
  const clause2=raw=>{if(!raw.trim())return;let z=simp(raw);if(TRAVEL.test(z)&&!TIME().test(z))return;
    const dm=z.match(DUR);let dur=null;if(dm&&!(TRAVEL.test(z))){const g=dm.groups;dur=g.hh?30:/分钟/.test(g.u)?(+g.n||cnum(g.n)):Math.round((+g.n||cnum(g.n))*60)+(g.half||g.half2?30:0);if(dur>=10&&dur<=900){raw=raw.slice(0,dm.index)+raw.slice(dm.index+dm[0].length);z=simp(raw)}else dur=null}
    const M=[...z.matchAll(TIME())].filter(m=>!(/[吃喝快早晚有买多差]$/.test(z.slice(0,m.index))&&/^一点(?!\S*[去到])/.test(m[0])));
    if(!M.length){if(!z.replace(/[\s,.、。]/g,'')){if(dur&&prev())prev().b=prev().a==null?null:prev().a+dur;return}
      if(pend){if(add(raw,{a:pend.a,b:pend.b??(dur?pend.a+dur:null)}))pend=null;return}
      const g0=z.match(/^\s*(?:我们|我|然后|接着|就|再|最后|大家)*\s*(早上|上午|中午|下午茶|下午|傍晚|晚上|早餐|午餐|晚餐|宵夜)/);if(g0){let a={早上:540,上午:600,中午:720,下午:840,下午茶:900,傍晚:1050,晚上:1110,早餐:480,午餐:720,晚餐:1110,宵夜:1260}[g0[1]];const x=prev(),e=x&&(x.b??(x.a==null?null:x.a+60));if(e>a)a=Math.min(1380,Math.ceil(e/10)*10);const r=raw.replace(new RegExp('^\\s*'+'.{'+(g0[0].trim().length-g0[1].length)+'}'),''),w=/餐|茶|宵/.test(g0[1])?r:r.trim().slice(g0[1].length);if(add(w,{a,b:dur?a+dur:null})){items.at(-1).guess=true;return}}
      const mv=/^\s*(?:我们|我|再|又|也|就|先|然后|接着|之后|最后|想|要)*\s*(?:去|到|回|逛|吃|喝|住|搭|坐|参观|看|玩|买)/.test(z);
      if(/^\s*(?:记得|要先|需要|已经?|不用|要订|要预约|可以)/.test(z)||(hasTime&&!mv)){minor(raw,z);return}
      if(add(raw,null)&&dur)items.at(-1).len=dur;return}
    const segs=[],lead=raw.slice(0,M[0].index),lastEnd=M.at(-1).index+M.at(-1)[0].length,after=raw.slice(lastEnd),nameFirst=clean(lead).name.length>1&&(M.length>1?!clean(after).name:true);
    M.forEach((m,i)=>{const s=m.index+m[0].length,e=M[i+1]?.index??raw.length,a=i?raw.slice(M[i-1].index+M[i-1][0].length,m.index):lead;segs.push({m,txt:nameFirst&&M.length>1?a:(i?'':clean(lead).name.length>1||/餐|饭/.test(simp(lead))?lead:'')+raw.slice(s,e)})});
    for(const{m,txt}of segs){const g=m.groups;let A=clock(g,1),B=null;
      if(g.hx){const x=clock({p1:g.px,H1:g.hx},1,g.p1);B=A;A=x;if(A&&B&&!g.p1&&A.t<B.t-660)A.t+=0}
      else if(g.h2!=null||g.H2!=null)B=clock(g,2,A?.p);
      if(!A)continue;A.t=pastTense(A.t,A.p);let b=B?B.t:null;if(b!=null&&b<=A.t)b=b+720>A.t&&b+720<1440?b+720:A.t>=1200?1439:null;if(b==null&&dur)b=Math.min(1439,A.t+dur);
      pend=null;if(!add(txt,{a:A.t,b}))pend={a:A.t,b}}};
  for(const line of text.split('\n')){const z=simp(line);let last=0;const cuts=[];const re=/[。；;!！?？|]|[，、]|,(?!\d{3})|然后|接着|最后|之后(?=再?[去到])|再(?=[去到搭])/g;let m;
    while(m=re.exec(z)){if(m.index===last&&/[一-龥]/.test(m[0]))continue;cuts.push(line.slice(last,m.index));last=/[一-龥]/.test(m[0])?m.index:m.index+m[0].length}
    cuts.push(line.slice(last));cuts.forEach(c=>c.trim()&&clause(c))}
  // 沒說時間的排在前一站之後；沒說結束的抓預設長度，但不壓到下一站
  items.forEach((x,i)=>{const p=items.slice(0,i).findLast?.(y=>y.day===x.day&&y.date===x.date)||null;x.auto=x.a==null;if(x.a==null)x.a=p?Math.min(1380,Math.ceil((p.b+30)/10)*10):600;
    const n=items.slice(i+1).find(y=>y.day===x.day&&y.date===x.date&&y.a!=null&&y.a>x.a);x.noEnd=x.b==null;if(x.b==null){x.b=x.a+(x.len||DLEN[x.k]||90);if(n&&x.b>n.a)x.b=Math.max(x.a+15,n.a)}x.b=Math.min(1439,x.b)});
  return{items,dates}}
