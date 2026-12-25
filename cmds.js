/* 用說的改行程：刪掉、改時間、換到別天、換成別的。行程裡找得到那一站才算數，加上確認畫面才會真的改。
   parse.js 先載入；比對一律用 simp() 轉過的簡體。 */
const CDEL='(?:删掉|删除|删去|删了|取消掉?|拿掉|去掉|移除|砍掉|划掉)',CNOT='(?:先?不要了|先不要|不去了|不吃了|不看了|不逛了|不玩了|不住了|不打了|不用了|不排了)';
const CNEG='不(?:想|要)?(?:去|吃|看|打|住|逛|玩)|不要',CSET='(?:往后(?:延|移|挪)?|往前(?:移|挪)?|延后|延迟|延到|推迟|顺延|提前|提早|改|换|移|挪|调整?|搬|延)',CEND='(?:了|吧|好了|喔|哦|啊|可以吗|谢谢)*$';
const CMEAL=/^(?:早餐|早午餐|午餐|午饭|中餐|下午茶|晚餐|晚饭|[宵消]夜)$/,CSTAY=/^(?:住宿|住的地方|饭店|酒店|民宿|旅馆|旅店)$/;
const minsOf=(g,n)=>{let h,m;if(g['h'+n]!=null){h=+g['h'+n];m=+g['m'+n]}else if(g['H'+n]!=null){h=cnum(g['H'+n]);m=g['q'+n]?{半:30,一刻:15,三刻:45}[g['q'+n]]:g['M'+n]?cnum(g['M'+n].replace(/[分零]/g,'')||'0'):0}else return null;
  return h<=24&&m<60?{t:h*60+m,p:g['p'+n]||g['s'+n]||''}:null};
/* 沒說上午下午，就挑離原本時間最近的 */
const nearTo=(A,ref)=>{if(/下午|傍晚|晚|pm/.test(A.p))return A.t<720?A.t+720:Math.min(A.t,1439);if(A.p==='中午')return A.t<240?A.t+720:A.t;if(A.p)return A.t>=720&&/凌晨|半夜|am/.test(A.p)?A.t-720:A.t;
  return[A.t,A.t+720].filter(t=>t<1440).sort((a,b)=>Math.abs(a-ref)-Math.abs(b-ref))[0]??1439};
const cutOut=(p,m)=>cat(sub(p,0,m.index),sub(p,m.index+m[0].length));
const minsLong=z=>{const g=z.match(DUR)?.groups;return g?g.hh?30:/分钟/.test(g.u)?+g.n||cnum(g.n):Math.round((+g.n||cnum(g.n))*60)+(g.half||g.half2?30:0):null};
/* 「禮拜六晚上的電影」→ 哪一天、大概幾點、名稱 */
function whichOf(p,dayAt){let day=null,at=null,part='';const D=[...p.z.matchAll(DAY())][0];if(D){day=dayAt(sub(p,D.index,D.index+D[0].length).s);if(/今晚|明晚/.test(D[0]))part='晚上';p=cutOut(p,D)}
  const M=[...p.z.matchAll(TIME())][0];if(M){at=minsOf(M.groups,1);p=cutOut(p,M)}
  const P=p.z.match(/^[的\s，,]*(早上|上午|中午|下午|傍晚|晚上)/);if(P){part=P[1];p=sub(p,P[0].length)}
  p=drop(p,/^()(?:的|那个|这个|那家|那间|那一?[站场]|原本的?|本来的?|要去|去|[\s，,])+/g);p=drop(p,/()(?:的?(?:时间|行程|活动|安排|部分)|那个|这个|[那这]一?[站场]|的|整个|[\s，,])+$/g);
  return{day,at,part,q:pkey(p.s),all:/^(?:全部|所有|整天|一整天|全天|通通|都|的|行程|活动|安排|东西)*$/.test(p.z)&&(day!=null||/全部|所有|通通/.test(p.z))}}
function stopsFor(t,w,prefer){const L=live(t.items).filter(x=>w.day==null||x.day===w.day),inPart=x=>{const m=mins(x.t1);return!w.part||(/早|上午/.test(w.part)?m<720:w.part==='中午'?m>=660&&m<840:w.part==='下午'?m>=720&&m<1080:m>=1020)};
  if(w.all)return L.filter(inPart);if(w.q.length<2)return[];const q=w.q,meal=CMEAL.test(q)&&q.replace('午饭','午餐').replace('中餐','午餐').replace('晚饭','晚餐').replace('消夜','宵夜');
  const S=L.map(x=>{const z=pkey(x.n),v=look(x);let s=0;if(meal)s=z===meal?100:v.l&&pkey(v.l)===meal?90:0;else if(CSTAY.test(q))s=x.k==='h'?80:0;else if(z===q)s=100;else if(z.includes(q))s=80;else if(z.length>1&&q.includes(z)&&q.length-z.length<4)s=70;else if((x.alts||[]).some(a=>pkey(a.n).includes(q)))s=60;else if(pkey(x.note||'').includes(q))s=50;else if(q.length>2&&z.length>2&&Math.abs(z.length-q.length)<2&&[...q].filter(c=>!z.includes(c)).length<2)s=40;
    if(!s)return null;if(w.at){const d=Math.abs(nearTo(w.at,mins(x.t1))-mins(x.t1));s+=d<=45?12:d>150?-40:0}if(!inPart(x))s-=30;return{x,s}}).filter(o=>o&&o.s>=40);
  const top=Math.max(0,...S.map(o=>o.s));return S.filter(o=>o.s===top).map(o=>o.x).sort((a,b)=>(b.day===prefer)-(a.day===prefer)||a.day-b.day||mins(a.t1)-mins(b.t1))}
/* 一小句。回傳 null：不是要改行程；{miss}：是要改，但行程裡沒有這一站 */
function readCmd(p,t,dayAt,was,prefer){p=drop(p,new RegExp('^()[\\s，,]*(?:'+HELP+'|我们?(?:要|想)?|想要?|要|先|再|也|就)*(?=\\S)','g'));
  // 「禮拜天不去爬山了」換成「不去禮拜天爬山」
  const d0=[...p.z.matchAll(DAY())][0];if(d0?.index===0){const r=sub(p,d0[0].length),k=r.z.match(new RegExp(`^((?:早上|上午|中午|下午|傍晚|晚上|[\\s，,])*)(?:就|先|都|也)*(${CDEL}|${CNEG})(?=[^了\\s，,]{2})`));if(k)p=cat(sub(r,k[0].length-k[2].length,k[0].length),sub(p,0,d0[0].length),sub(r,0,k[1].length),sub(r,k[0].length))}
  let z=p.z,m,del=false,strong=false,who=null,after=null,verb='';
  if(m=z.match(new RegExp(`^(把|将)?(.{1,30}?)(?:给|也|都|先|就|一起)*(?:(${CDEL})|${CNOT})${CEND}`))){del=true;strong=!!m[3]&&(!!m[1]||m[3]!=='取消');who=sub(p,(m[1]||'').length,(m[1]||'').length+m[2].length)}
  else if(m=z.match(new RegExp(`^(${CDEL}|${CNEG})(?!了|太)(.{1,30}?)${CEND}`))){del=strong=true;const i=m[0].indexOf(m[2],m[1].length);who=sub(p,i,i+m[2].length)}
  else if(m=z.match(new RegExp(`^(把|将)?(.{1,30}?)(?:的?时间)?(?:也|都|先|就)*(${CSET})(成|到|为|至|在|去|吃|看|住|喝)?(.{1,30})$`))){verb=m[3]+(m[4]||'');who=sub(p,(m[1]||'').length,(m[1]||'').length+m[2].length);after=sub(p,z.length-m[5].length)}
  if(!who)return null;let w=whichOf(who,dayAt);if(!w.all&&!w.q&&was?.q)w={...w,q:was.q};else if(w.all&&was?.q&&/的$/.test(who.z.trim()))w={...w,all:false,q:was.q};if(w.day==null&&was?.day!=null&&!w.all){const k=stopsFor(t,{...w,day:was.day},prefer);if(k.length)w={...w,day:was.day}}
  let L=stopsFor(t,w,prefer);const many=w.all;
  // 「籃球比賽跟薑母鴨」：一次說好幾站
  if(!L.length&&/跟|和|与|、|还有/.test(who.z)){const each=who.z.split(/跟|和|与|、|还有/).map(q=>stopsFor(t,{...whichOf(pr(q),dayAt),...(w.day!=null?{day:w.day}:{})},prefer));if(each.length>1&&each.every(k=>k.length))L=each.map(k=>k[0]),w.all=true}
  if(!L.length)return strong?{miss:who.s.trim()}:null;const E=[],S=[],off=i=>!w.all&&!many&&i>0;
  if(del)return{E:L.map((x,i)=>({op:'del',id:x.id,off:off(i)})),S,w};
  const rel=/延后|延迟|推迟|顺延|往后|^延/.test(verb)?1:/提前|提早|往前/.test(verb)?-1:0,left0=after.z.replace(DUR,'').replace(/[\s，,了吧好的左右]/g,'');
  if(rel&&!/到$/.test(verb)&&DUR.test(after.z)&&!left0){const k=minsLong(after.z)*rel;if(!k)return null;return{E:L.map((x,i)=>{const a=Math.min(1425,Math.max(0,mins(x.t1)+k)),len=(mins(x.t2)-mins(x.t1)+1440)%1440;return{op:'set',id:x.id,off:off(i),t1:hm(a),t2:hm(Math.min(1439,a+len))}}),S,w}}
  // 改成幾點、改到哪一天、換成什麼
  const D=[...after.z.matchAll(DAY())][0];let to=null,A=null,B=null;if(D){to=dayAt(sub(after,D.index,D.index+D[0].length).s);after=cutOut(after,D);if(to==null||to<0||to>=t.days)return{miss:p.s.trim(),why:'那天不在這趟行程裡'}}
  const M=[...after.z.matchAll(TIME())][0];if(M){A=minsOf(M.groups,1);B=minsOf(M.groups,2);const pre=after.z.slice(0,M.index).match(/(早上|上午|中午|下午|傍晚|晚上)[^，,]{0,3}$/);if(A&&!A.p&&pre)A.p=pre[1];after=cutOut(after,M)}
  const name=trail(drop(after,/()(?:开始|左右|好了|吧|才|再|那天|的?时候|早上|上午|中午|下午|傍晚|晚上|就好)+$|^()(?:早上|上午|中午|下午|傍晚|晚上|的|在|就|再|才|[\\s，,])+/g));
  if(name.z.replace(/[^\p{L}\p{N}]/gu,'').length>1){if(/移|挪|搬|延|推|提|调/.test(verb))return null;const v=/[去吃看住喝]$/.test(verb)?pr(verb.slice(-1)):pr(''),e=digest(cat(v,name),true).E[0];if(!e||!e.n&&!e.tbd)return null;const x=L[0],a=A?nearTo(A,mins(x.t1)):mins(x.t1),len=(mins(x.t2)-mins(x.t1)+1440)%1440||60,b=B?nearTo(B,a+len):Math.min(1439,a+len);
    const food=/^[fc]$/.test(x.k||'')&&!e.act&&(!e.k||e.k==='a');return{E:[{op:'del',id:x.id,swap:1}],S:[{n:e.n||e.tbd,V:e.V||[],k:food?'f':e.k,tbd:e.n?'':e.tbd,alts:e.alts,act:!!e.act,day:to??x.day,a,b:b>a?b:Math.min(1439,a+60),note:(e.note||[]).join('，'),with:[],more:[],bk:'',src:p.s.trim()}],w}}
  if(!A&&to==null)return null;
  return{E:L.map((x,i)=>{const a=A?nearTo(A,mins(x.t1)):mins(x.t1),len=(mins(x.t2)-mins(x.t1)+1440)%1440,b=B?nearTo(B,a+len):Math.min(1439,a+len);return{op:'set',id:x.id,off:off(i),t1:hm(a),t2:hm(b>a?b:Math.min(1439,a+len)),...(to!=null?{day:to}:{})}}),S,w}}
/* 整段話：把要改行程的句子挑出來，剩下的照一般內容排進去。
   Ts：可能的行程（主頁來的有好幾趟，整段都是要改的才算） */
function readCmds(text,Ts,hub){const today=ds(new Date());let p=pr(text);p=drop(p,new RegExp(`((?:把|将)[^，,。；;\\n]{1,24}?${CDEL}(?:了|吧|好了)?)(?=[^，,。；;\\s了吧掉好])`,'g'),'，');p=drop(p,new RegExp('('+CSET+'(?:成|到|为)?(?:'+TIME().source+'))(?=把|将|第.天|礼拜|星期|早餐|午餐|晚餐|宵夜)','g'),'，');
  const parts=[];let last=0;for(const m of p.z.matchAll(/[，,。；;！!？?\n]|然后(?=\S)|接着|还有(?=把|将)|再(?=把|将)/g)){parts.push([last,m.index,m.index+m[0].length]);last=m.index+m[0].length}parts.push([last,p.z.length,p.z.length]);
  const run=t=>{const E=[],S=[],miss=[],keep=[];let was=null,held=null;const dayAt=s=>{const x=parsePlan(s+' 10:00 測試地點',{start:t.start,days:t.days,day,today,cities:[]}).items[0];return x?x.date?dayGap(t.start,x.date):x.day??null:null};
    for(const[a,b,c]of parts){let q=sub(p,a,b);for(const[re,by]of FILL)q=drop(q,re,by);q=drop(q,/^()[\s，,]+|[\s，,]+$/g);const only=q.z&&!q.z.replace(DAY(),'').replace(/[\s的，,]/g,'');
      const r=q.z&&!only&&q.z.length<48?readCmd(q,t,dayAt,held?{day:held.day}:was,day):null;
      if(r?.E){for(const e of r.E)if(!E.some(o=>o.id===e.id&&o.op===e.op&&(e.op==='del'||JSON.stringify(o)===JSON.stringify(e)))){const o=E.find(o=>o.id===e.id&&o.op==='set'&&e.op==='set');if(o)Object.assign(o,e);else E.push(e)}S.push(...r.S);was={q:r.w.q,day:r.w.day??held?.day};held=null}
      else if(r?.miss)miss.push(r);else{if(held)keep.push(held.t);held=null;if(only){held={day:dayAt(q.s),t:sub(p,a,c).s}}else keep.push(sub(p,a,c).s)}}
    if(held)keep.push(held.t);return{t,E,S,miss,rest:keep.join('')}};
  const bare=s=>!pr(s).z.replace(/[^\p{L}\p{N}]/gu,'')||NOTHING.test(pr(s).z);
  const R=Ts.map(run).filter(r=>(r.E.length||r.miss.length)&&(!hub||bare(r.rest))).sort((a,b)=>b.E.length-a.E.length||(b.t.start>=today)-(a.t.start>=today)||a.t.start.localeCompare(b.t.start));
  const r=R[0];if(!r)return null;if(bare(r.rest))r.rest='';return r}
