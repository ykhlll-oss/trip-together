/* 把一段話（語音、截圖辨識或貼上的文字）整理成行程。純文字處理，不連網。字彙在 words.js。 */
const CN={零:0,'〇':0,一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9};
const cnum=s=>{if(/^\d+$/.test(s))return+s;const i=s.indexOf('十');if(i<0)return CN[s[0]]??NaN;return(i?CN[s[0]]:1)*10+(s[i+1]?CN[s[i+1]]:0)};
const C='零〇一二两三四五六七八九十',P='凌晨|清晨|早晨|早上|上午|中午|下午|傍晚|晚上|晚间|夜晚|半夜|am|pm';
const HH=`(?:\\d{1,2}|[二]?十[一二三四五六七八九]?|[一二两三四五六七八九])`;
const MM=`(?:(?:\\d{1,2}|[二三四五]?十[一二三四五六七八九]?|零?[一二三四五六七八九])分(?!钟)|\\d{2}(?!\\d|点|个|小时)|(?:[二三四五]?十[一二三四五六七八九]?)(?![${C}点个小天]))`;
const TM=n=>`(?<p${n}>${P})?(?:的|约|快|\\s)*(?:(?<h${n}>\\d{1,2})\\s*:\\s*(?<m${n}>\\d{2})(?!\\d)|(?<H${n}>${HH})点(?!心|餐(?!厅)|了没)(?:钟|整)?(?:(?<q${n}>半|一刻|三刻)|(?<M${n}>${MM}))?)(?:多|左右|前后|出头|许(?!愿))?\\s*(?<s${n}>am|pm)?(?![a-z])`;
const SEP='\\s*(?:-|–|—|~|～|∼|→|到|至)\\s*';
const TIME=()=>new RegExp(`(?:(?<px>${P})?\\s*(?<hx>${HH})${SEP}(?=${HH}点))?${TM(1)}(?:${SEP}${TM(2)})?`,'g');
const WD='[(（]?(?:星期|周|礼拜)?[一二三四五六日天][)）]|(?:星期|周|礼拜)[一二三四五六日天]';
const DAY=()=>new RegExp(`(?:第\\s*(?<n>\\d{1,2}|[一二三四五六七八九十]{1,3})\\s*天|\\bday\\s*(?<d>\\d{1,2})|\\bd(?<d2>\\d{1,2})\\b|(?:(?<y>20\\d\\d)\\s*[/.年-]\\s*)?(?<mo>\\d{1,2}|十[一二]?|[一二三四五六七八九])\\s*(?:\\/|月)\\s*(?<da>\\d{1,2}|[二三]?十[一二三四五六七八九]?|[一二三四五六七八九])(?!\\d|\\/|:)\\s*(?:日|号)?|(?<nm>下个?月|这个?月|本月)(?<nmd>\\d{1,2}|[二三]?十[一二三四五六七八九]?|[一二三四五六七八九])(?:号|日)|(?<r>大后天|后天|明天|今天|今晚|明早|明晚)|(?<ld>最后一天)|(?<nd>隔天|隔日|翌日)|(?<dd>3[01]|[12]\\d|[1-9])[号日](?=[\\s，,]*(?:早|上午|中午|下午|傍晚|晚|凌晨|\\d{1,2}\\s*[点:：]|[一二三四五六七八九十两]{1,2}点))|(?<fe>平安夜|圣诞节|耶诞节|元旦|跨年夜|(?:大年)?初(?:十|[一二三四五六七八九])|小年夜|除夕夜?(?!大餐|聚餐)|元宵节|清明节?|端午节|七夕(?!大餐)|中秋节|双十节?|国庆日|万圣节)(?=[\\s，,早上中下傍晚去我要会跟和回全在吃看]|$)|(?<nx>下+个?|这个?|本)?(?:(?:星期|周|礼拜)(?<w>[一二三四五六日天])(?!边)|(?<we>周末)))\\s*(?:${WD})?`,'g');
const DUR=new RegExp(`(?:停留|预计|大概|大约|约|待|玩|逛)*\\s*(?:(?<hh>半)个?(?:小时|钟头)|(?<n>\\d+(?:\\.\\d)?|[${C}]{1,3})个?(?<half>半)?(?<u>小时|钟头|分钟)(?<half2>半)?)`);
const pad=n=>String(n).padStart(2,'0'),iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const LEAD=/^(?:我们|我想|我要|我|大家|一起|想要|想|要|会(?!安)|就|先|再|又|也|还有|还|然后|接着|之后|最后|大概|大约|差不多|左右|开始|出发(?!点)|前往|抵达|到达|去|到|参观|逛|玩|看|吃|喝|在|从|的|是|有|有空|安排|行程|时间|[\s\-–—~:,.、|→>*•●○◆◇▶✓()\[\]【】"'“”]+)/;
const TAIL=/(?:(?:去|来)?(?:吃饭|吃(?:个)?(?:早餐|早饭|午餐|午饭|中餐|中饭|晚餐|晚饭|宵夜|消夜|东西|小吃)|用餐|早餐|午餐|晚餐|宵夜|喝(?:个)?(?:咖啡|下午茶|茶|饮料)|买东西|买伴手礼|拍照|逛街|看夕阳|看夜景|散步|集合|参观|走走|逛逛|走一走|逛一逛|办理入住|入住|check ?in|check ?out|退房|出发|玩|吃|逛)|左右|那边|那里|附近|吧|哦|喔|了|的|[\s\-–—~:,.、|(\[【"'“”]+)$/;
const TRAVEL=/车程|步行|走路|开车约|搭车约|路程|直线/;
const KW=[['t',/高铁|台铁|火车|捷运|地铁|航班|飞机|机场|搭车|客运|公车|巴士|租车|还车|接驳|渡轮|搭船|新干线|车站/],['h',/入住|check ?in|饭店|酒店|民宿|旅馆|旅店|退房|check ?out/],['c',/咖啡|下午茶|甜点|冰店|豆花|饮料|奶茶/],['f',/早餐|午餐|晚餐|早饭|午饭|晚饭|中餐|宵夜|吃|餐厅|夜市|小吃|火锅|烧肉|牛肉汤|居酒屋|拉面/],['s',/买|逛街|市集|百货|商场|商圈|老街|outlet|伴手礼|超市/]];
const kindOf=s=>{const z=s.trim();return DISH.test(z)||DISHEND.test(z)?SWEET.test(z)?'c':'f':KW.find(k=>k[1].test(s))?.[0]||actIn(z)?.k};
const DLEN={a:90,f:60,c:60,s:90,h:30,t:60,o:60};

/* ── 口語 ──
   原文 s 和比對用的簡體 z 一個字對一個字，拿掉贅字時兩邊一起拿，標題才會是原本的字 */
const pr=s=>({s,z:simp(s)}),sub=(p,a,b)=>({s:p.s.slice(a,b),z:p.z.slice(a,b)}),cat=(...A)=>({s:A.map(p=>p.s).join(''),z:A.map(p=>p.z).join('')});
/* 拿掉 re 對到的字，補上 by；第一個群組是要留下的開頭 */
function drop(p,re,by=''){let s='',z='',i=0;for(const m of p.z.matchAll(re)){const a=m.index+(m[1]?.length||0);s+=p.s.slice(i,a)+by;z+=p.z.slice(i,a)+by;i=m.index+m[0].length}return{s:s+p.s.slice(i),z:z+p.z.slice(i)}}
const PUN='，,。.、！!？?；;\\s',HEAD=`(^|[${PUN}])`,STOP=`(?=[${PUN}]|$)`;
const TALKY=/[我你咱]|就是|然后|那个|的话|帮|应该|可能|大概|反正|比如|或是|或者|还是|呃|嗯|啊|嘛|吧|觉得|记得|左右|[看吃打逛玩]完|不对|要去|会去|打算|跟|一起|改[成到去吃看]|不(?:想|要)?[去看打吃玩逛]/;
const FILL=[
 [/()(?:对不对|好不好|行不行|可以吗|好吗|是吧|懂吗|知道吗|谢谢你?|感谢|麻烦你?了|拜托你?了?|辛苦了)/g],
 [/()(?:让?我)?(?:再)?想(?:一下|想看?)(?=[，,。\s喔哦啊]|$)/g],[/()(?:等我一下|等一下(?=[，,。\s喔哦啊]))/g],
 [/()我?(?:跟|和)你们?(?:说|讲)一?下?/g],[/()我们?(?:要|想)?(?:改|调整|更新|修改)一下/g],[/()(?:都|还)*没(?:有)?(?:决定|想好|选好?|订)(?:要?(?:去|吃|住)?哪[^，,。\s]{0,3})(?=[，,。\s]|$)/g],
 [/()(?:呃+|嗯+|唔+|欸+|诶+|哎+[呀哟]?|喔+|哦+|噢+|啊+|齁+)/g],
 [new RegExp(HEAD+'(?:(?:对+|好+|ok|okay|没错|是)[呀了的吧]*|那+|就+|嘿+|哈+)'+STOP,'g')],
 [/()我们?(?:就|是)?(?:觉得|记得|想说|是说|感觉|猜|在想|的意思是|印象中)/g],
 [/()(?:你知道(?:吗|的)?|想说(?=[，,\s我你去吃看就先再]|$)|叫(?:做)?什么(?:来着|名字|的)?|什么来着|怎么说呢?|也就是说?|就是说?|反正|其实|基本上|原则上|理论上|总之|或许|也许|搞不好|说不定|不知道|不晓得|应该(?:就)?是?|可能(?:就)?是?|大概(?:就)?是?|大约|差不多(?:就)?是?|好像(?:就)?是?|感觉上?|到时候|的时候|的话|那个(?:什么|谁)?|这个(?!周|礼|星|月)|什么的|之类的?|比如说?|比方说?|例如|譬如说?|像是说?|举例来说|这样子?|真的|当天|那一?天|同一天|的部分|这部分|一整天|整天|整个)/g],
 [/([^酒网茶拉司啡氧助])吧(?=[，,。.、！!？?；;\s]|$|[我你那]|然后)/g],
 [/()[嘛啦咧呀耶吗呢哩](?=[，,。.、！!？?；;\s]|$|[我你他她那就再]|然后|所以)/g],
 [/()那(?=[我你他她]|大家|早上|上午|中午|下午|傍晚|晚上|今|明天|后天|礼拜|星期|周|第|就|么|然后|要|会|[\d一二三四五六七八九十]+点)/g],
 [/(结束|完了?|下课|下班|放学|起床|睡醒|小时|分钟)(?:之后|以后|过后|后)/g,'，'],
 [/()(?:然后(?:呢|再|就)?|接着|接下来|再来(?=[，,就是去])|另外|还有(?!一)|而且|所以说?|因为|但是|不过|可是|虽然|如果|要是|最后(?!一)|首先|之后|以后|过后|随后)/g,'，'],
 [/((?:一个|一趟|一份))[，,\s]+/g],[/()先?空(?:下来|出来|起来|着)/g],
 [/(集合)(?=[搭坐去开出吃])/g,'，'],[/([^，,。\s上午天晚夜去要想会就再先后我们在间])(?=(?:入)?住(?:在)?\S{0,6}?(?:饭店|酒店|民宿|旅馆|旅店|hotel))/g,'，'],
 // 重複的字：幫我，幫我、或是或是、我，我
 [/(帮我|或是|或者是?|我们|我|你|是|就|要|去|会|再|先|有|在|的|到|跟|和|想|可以)(?:[，,\s]*\1)+/g],
 [/([\u4e00-\u9fff]{2,6}?)\1+/g],[/([\u4e00-\u9fff]{2,6}?)(?:[，,\s]+\1)+(?!半|[\d一二三四五六七八九十])/g,'，']];
const startsWith=(z,R)=>z.match(new RegExp('^(?:'+R.source+')'));
/* 「六點，不對，七點」只留後面那個 */
function fixUp(p){p=drop(p,/()对不对/g);p=drop(p,/([^，,。\s\d点半分])(?:的?时间)?改(?:成|到|为)(?=[^，,]{0,4}?[\d一二两三四五六七八九十]+点)/g);p=drop(p,/(点(?:钟|半|\d+分?)?|分)(?:好了|吧)(?=[，,。\s]|$)/g);p=drop(p,new RegExp('()(?:(?:'+P+')?(?:\\d{1,2}|['+C+']{1,3})点(?:钟|整)?[，,\\s]+)(?=(?:'+P+')?(?:\\d{1,2}|['+C+']{1,3})点(?:半|\\d))','g'));const re=/[，,、\s]*(?:(?:呃|啊|喔|欸|哎|哦)+[，,\s]*)?(?:不对[，,]?不对|不对|不是(?=[，,\s]+是)|我?[说讲打]错了?|更正|改成)[，,、\s]*(?:应该是|是|改成|要)*[，,\s]*/;
  for(let k=0;k<6;k++){const m=p.z.match(re);if(!m)break;const a=m.index,b=a+m[0].length,tail=p.z.slice(b);let from=-1;
    for(const R of[TIME(),DAY()]){const o=[...p.z.slice(0,a).matchAll(R)].at(-1),n=startsWith(tail,R);if(o&&n&&a-o.index-o[0].length<3){from=o.index+(o.groups.p1&&!n.groups.p1?o.groups.p1.length:0);break}}
    if(from<0){const h=p.z.slice(0,a),cut=Math.max(...[...h.matchAll(/[，,。\n]/g)].map(x=>x.index+1),0),t=[...h.slice(cut).matchAll(TIME())].at(-1),d=[...h.slice(cut).matchAll(DAY())].at(-1);from=cut+Math.max(t?t.index+t[0].length:0,d?d.index+d[0].length:0)}
    p=cat(sub(p,0,from),sub(p,b))}
  return p}
/* 對 App 說的話，不是行程：幫我建一個…行程、丟截圖給你、把餐廳放進去 */
const HELP='(?:請|请|麻烦|拜托|可不可以|能不能|可以|能)*[你您]?(?:就|再|先|可以|直接|也|要)*(?:帮|替)(?:我们?|忙)?';
const MADE=new RegExp(`(?:${HELP}|我们?|想|要|打算|准备|来)*(?:(?:建立|新增|创建|安排|规划|设计)(?:一下|一个|个|一份|一趟|了|出)*|(?:建|开|做|弄|列|排|计划|设定|写)(?:(?:一下|一个|个|一份|一趟|出)+|(?=(?:[一二两三四五六七八九十]|\\d{1,2})[天日])))([^，,。\\n]{0,30}?)的?(?:行程|旅程|旅行|旅游|计划|计画)(?:表|安排)?`);
const SHOT=/()(?:[我你]们?|等一下|等等|待会|晚点|会|要|再|先|可以|直接|就)*(?:丢|传|给|贴|附上?|发|上传|提供|分享)(?:一?[个张些]|了|上)?[，,\s]*[^，,。]{0,16}?(?:截图|照片|图片|连结|链接|网址|link|google ?maps?|google ?地图|地图)(?:给你|上去|上来|进来|进去|过来|到这里)*/g;
const PUTIN=new RegExp(`(?:${HELP})?把([^，,。]{1,16}?)(?:用|放|加|填|写|排|弄|塞|输入|带|记|标|安排|存|丢|贴)(?:进去|进来|上去|出来|好|到[^，,。]{0,6}行程(?:里面?)?|一下|起来)`);
const ASK=new RegExp(`()${HELP}(?:再|先)?(?:记(?:录|得|一下)?|写(?:上|一下)?|加(?:上|一个|入)?|排(?:上|一个|一下|进去)?|(?:安排|规划|计划|设计)(?:一个|一下|一趟)?|标(?:上|出来|一下)?|放(?:上)?|预留|留)?`,'g');
const TOKENS=z=>z.replace(DAY(),'').replace(TIME(),'');
const NOTHING=/^(?:早上|上午|中午|下午|傍晚|晚上|这|那|以上|全部|目前|我们?|你|的|是|了|就|也|行程表?|安排|计划|内容|部分|结束|完成|完毕|而已|大概|样子?|都|有|要|会|没有?|其他|别的|礼拜|星期|从|到|开始|出发|或是|或者|进去|上去|给|把|用|丢|传|一个|google ?maps?|google ?地图|截图|连结|链接|睡到|好了?|可以|就好|想|[，,。\s])*$/;
function meta(p,R){
  for(let k=0;k<3;k++){const m=p.z.match(MADE);if(!m)break;const g=m[1],i=m.index+m[0].indexOf(g,m[0].length-g.length-8<0?0:m[0].length-g.length-8),G=sub(p,i,i+g.length),core=g.replace(/^(?:去|一起|的)+/,'');
    if(actIn(core)||DISH.test(core)||MEALONLY.test(core)){p=cat(sub(p,0,m.index),G,sub(p,m.index+m[0].length));break}
    const real=[...g.matchAll(DAY())].some(m=>m.groups.mo||m.groups.r||m.groups.w),hasDay=real,t=drop(drop(real?drop(G,new RegExp('()(?:'+DAY().source+')','g')):G,new RegExp('()(?:'+TIME().source+')','g')),/()(?:从|到|至|开始|出发|的|为止|我们?|一个|个|去|关于)/g).s.trim();
    const dt=t.match(/^((?:[一二兩两三四五六七八九十]|\d{1,2})[天日](?:(?:[一二兩两三四五六七八九]|\d{1,2})夜)?)(?!遊|游)(\D{2,})$/),T=dt?dt[2]+(/^[一1][天日]$/.test(dt[1])?'一日遊':dt[1]):t;
    if(T.length>1&&T.length<14&&!R.title)R.title=T;p=cat(sub(p,0,m.index),pr('，'),hasDay?G:pr(''),pr(hasDay?'，':''),sub(p,m.index+m[0].length))}
  if(p.z.match(SHOT)){R.shot=true;p=drop(p,SHOT)}
  for(let k=0;k<4;k++){const m=p.z.match(PUTIN);if(!m)break;const i=m.index+m[0].indexOf('把')+1;p=cat(sub(p,0,m.index),sub(p,i,i+m[1].length),pr('，'),sub(p,m.index+m[0].length))}
  return drop(p,ASK)}
const RIDEW='高铁|火车|台铁|自强号?|普悠玛|太鲁阁号|区间车|捷运|地铁|新干线|飞机|班机|客运|公车|巴士|渡轮|船|车(?![位票站库厢展])';
function reword(p){let m;
  // 「原本要去爬山，但下雨，改成去看電影」只留後面；「原本要去爬山，取消了」整段不要
  for(let k=0;k<3&&(m=p.z.match(/(?:原本|本来|原先)([^，,。；;\n]{0,10}?)(?:是)?(?:要|想|打算|预计|计划|说)[^。；;\n]{1,40}?(?:改成|改去|改到|换成|改为|变成|换去|(取消|不去|没办法去)了?)/));k++){const i=m.index+m[0].indexOf(m[1],2);p=cat(sub(p,0,m.index),m[2]?pr(''):sub(p,i,i+m[1].length),sub(p,m.index+m[0].length))}
  p=drop(p,/((?:吃饭|早午餐|早餐|午餐|晚餐|宵夜|消夜|聚餐|住宿|住))的?(?:地方|地点|店家?|餐厅)(?:我们?|大家|目前|现在|都|还|是|也)*(?:没有?|不)(?:决定|想好?|想到|确定|知道|订|找到?|选)(?:好|到|了)?(?:要?(?:去|吃|住)*(?:哪里?|哪边|哪一?[间家]|什么))?/g);
  p=drop(p,/()(?:不要|不想|不)(?:去|吃|看)[^，,。；;\n]{1,10}?了?[，,\s]*(?:而是|我们?|就|要)*(?:改|换)(?:成|为)?(?=去|到|吃|看|搭|坐)/g);
  // 「有訂一間餐廳」是已經訂好了
  p=drop(p,/(^|[^没])(?:已经|早就|有)+(?:先|事先|提前|都)?(?:订|预订|预约)(?:了|好了?|到了?)?(?:位子?|座位)?(?![单阅房])/g,'订好了');
  if(m=p.z.match(new RegExp('(?:我们?|大家|已经|有|先|都)*(?:订|预订|预约)(?:了|好了?|到了?)[，,\\s]*((?:(?:'+DAY().source+')|(?:'+TIME().source+')|[\\s，,])+)的?(?=[^\\s，,的]{2})'))){const i=m.index+m[0].indexOf(m[1]);if(/\S/.test(m[1]))p=cat(sub(p,0,m.index),sub(p,i,i+m[1].length),pr('订好了'),sub(p,m.index+m[0].length))}
  for(let k=0;k<4&&(m=p.z.match(new RegExp('(搭|坐|乘|赶)(?:'+TIME().source+')(?:的|那一?班)*(?='+RIDEW+')')));k++){const i=m.index,v=m[1].length,e=i+m[0].length,t=e-m[0].match(/(?:的|那一?班)*$/)[0].length;p=cat(sub(p,0,i),sub(p,i+v,t),sub(p,i,i+v),sub(p,e))}
  p=drop(p,new RegExp('((?:'+TIME().source+'))的(?=(?:'+RIDEW+'))','g'),'搭');
  // 「吃早午餐，大概十點半，然後…」：時間是前面那件的，留一個看不見的記號
  p=drop(p,new RegExp('((?:'+TIME().source+')(?:左右|的样子)?[吧喔哦啊]?)(?=[，,\\s]*(?:然后|接着|之后|再来|后来))','g'),'\ufeff');
  return drop(p,/((?:吃|用)(?:个|顿|一下)?(?:早午餐|早餐|早饭|午餐|午饭|中餐|中饭|晚餐|晚饭|宵夜|消夜|饭|东西))(?:之?后)?(?:就|再|才)?(?=(?:去|回|搭|坐|开车)[\u4e00-\u9fff])/g,'，')}
/* 整行的口語先清乾淨；表格、截圖那種一行一站的不動 */
/* 口語，還是截圖那種一行一站的表格 */
const PARTS=/早上|上午|中午|下午|傍晚|晚上|下班|放学/g,parts=z=>(z.replace(TIME(),'#').match(new RegExp(PARTS.source+'|#','g'))||[]).length;
const isTalk=z=>TALKY.test(z)||/[，,]/.test(z)&&/(?:^|[，,\s点早午上晚])(?:先|再|就|要|带)?(?:去|回|带)(?=[\u4e00-\u9fff]{2})/.test(z)&&!/\d[:：]\d\d|[（(:：｜|→]/.test(z)||!/^\s*(?:\d{1,2}[:：]\d\d|day ?\d)/.test(z)&&((z.match(/[，,]/g)||[]).length>1&&/[去吃看逛到]/.test(z)||parts(z)>1&&/[去吃看逛到搭坐住回玩]|开车/.test(z));
function tidyTalk(line,R){let p=pr(line);if(!isTalk(p.z))return parts(p.z)>1?drop(p,/([^，,。\s\d])\s*(?=(?:早上|上午|中午|下午|傍晚|晚上)(?![的快约\s]*(?:\d|[一二两三四五六七八九十]+点)))/g,'，'):p;p=drop(p,/(跨年)(?:夜?那一?天|当天|那晚|当晚|(?=晚上))/g,'夜');p=fixUp(reword(p));for(const[re,by]of FILL)p=drop(p,re,by);p=meta(p,R);
  p=drop(p,/()(?:先)?(?:看看|看一下)(?=[^，,。]{0,8}(?:有没有|会不会)下雨)/g);p=drop(p,/()(?:有没有|会不会)下雨/g);p=drop(p,/()(?:没有?|不)下雨(?:就|的?话?就?)?(?=去|看|到|吃)/g);p=drop(p,/()[，,\s]*(?:有)?下雨(?:就|的?话?就?)?(?=去|看|到|吃)/g,'或是');
  p=drop(p,/()(?:等)?(?:跨完年|倒数完|跨年完)(?:了)?/g,'，隔天凌晨十二点半');
  p=drop(p,/([一二三四五六七八九])[二三四五六七八九十](?=点)/g); // 六七點
  // 沒有標點的長句，在「早上、下午、晚上」前面斷開
  return drop(p,/([^，,。\s\d])(?=(?:早上|上午|中午|下午|傍晚|晚上)(?![的快约\s]*(?:\d|[一二两三四五六七八九十]+点)))/g,'，')}

/* ── 一件事 ── */
let CITIES=new Set();const TOWN=/^(?:台[北中南东湾]|新北|桃园|新竹|苗栗|彰化|南投|云林|嘉义|高雄|屏东|宜兰|花莲|澎湖|金门|马祖|基隆|小琉球|绿岛|兰屿|垦丁|恒春|礁溪|罗东|日本|韩国|泰国|越南|香港|澳门|新加坡|马来西亚|印尼|菲律宾)[市县]?$/;
const isTown=z=>TOWN.test(z)||CITIES.has(z.replace(/[市县]$/,''));
const AREA=/^(?:公馆|东区|西区|西门町|西门|永康街|师大|中山|天母|淡水|北投|九份|士林|内湖|南港|信义区|信义|大安|板桥|三峡|莺歌|乌来|平溪|深坑|阳明山|逢甲|一中|草悟道|勤美|审计新村|安平|旗津|驳二|左营|垦丁|道顿堀|心斋桥|难波|梅田|新宿|涩谷|池袋|原宿|银座|浅草|上野|秋叶原|六本木|明洞|弘大|江南|梨泰院|东大门|暹罗|考山路|尖沙咀|旺角|铜锣湾|中环|祇园|河原町|岚山)$/;
const PLAIN=/^(?:老街|夜市|海边|海滩|沙滩|码头|渔港|渔人码头|市场|商圈|车站|火车站|温泉街)$/;
const isArea=z=>isTown(z)||AREA.test(z)||/^.{1,3}[区乡镇]$/.test(z);
const ONCE=/^(?:等一下|等等(?=去|到|吃|看|要|再)|待会儿?|晚点|稍后|慢慢地?|悠闲地?|轻松地?|早早|早点|赶紧|我们|我|咱们|大家|你们|你|他们|她们|他|她|想要|想|打算|准备|预计|计划|决定|需要|必须|可以|会(?![安馆场议计])|改(?=[去吃看到搭坐])|要|有空|有(?![名事春马])|是|就(?!是)|先(?!麦)|再(?![发来])|又|也|都(?!会)|还有|还|才|直接|一起|一定|继续|下班(?=就|去|直接|再|来)|出发(?=去|到|前往)|约好?了?(?=[去要吃看])|来(?=[去吃看逛玩喝打])|去(?!夜店|教会|污)|到(?!家)|前往|抵达|到达|参观|在(?![欉家])|的|时间|看(?:是|是要|要|情况|心情|天气)(?=[去打看吃玩])|或是|或者是?|(?:起床|睡醒)(?=[去看吃爬到])|[\s\-–—~:,.、，。|→>*•●○◆◇▶✓()\[\]【】"'“”]+)/;
const LASTLY=/(?:就好了?|好了|就可以了?|看看|试试看?|一下|左右|那边|那里|这边|这里|附近|里面|而已|之类|了|的?行程|的|或是|或者|[\s，,.、。]+)$/;
const trail0=p=>{const m=p.z.match(/[\s，,]+$/);return m?sub(p,0,m.index):p};
const lead=p=>{for(let k=0;k<16;k++){const m=p.z.match(ONCE);if(!m||!m[0])break;p=sub(p,m[0].length)}return p};
const trail=p=>{for(let k=0;k<8;k++){const m=p.z.match(LASTLY);if(!m||!m.index)break;p=sub(p,0,m.index)}return p};
/* 店名前面的形容：附近的、那家很有名的、上次朋友說的 */
const SUCH=/^(?:(?:那|这|某|另外?)?一?[家间个些种顿份碗杯](?![常乐人])|那(?!霸)|这|附近的?|旁边的?|隔壁的?|当地的?|在地的?|周边的?|里面的?|(?:很|超级?|最|蛮|非常|比较|有点|特别|好)*(?:有名|好吃|出名|厉害|道地|便宜|高级|好喝|漂亮|好玩|知名|推荐|不错|特别|传统|新开|美|远|近|大|小)的|(?:我们?|他们?|朋友|女朋友|男朋友|老婆|老公|同事|网友|网络上?|网路上?|ig|之前|上次|昨天|刚刚|一直)+[^的，,]{0,8}的|叫做?|名叫|什么|是|的|\s)/;
const such=p=>{for(let k=0;k<8;k++){const m=p.z.match(SUCH);if(!m||!m[0]||m[0].length>=p.z.length)break;p=sub(p,m[0].length)}const c=p.z.match(/^.{0,12}?(?:叫做?|名叫)(?=\S{2})/);return c?sub(p,c[0].length):p};
const WHO='(?:我的?|他的?|双方的?)?(?:大学|高中|国中|国小|小学|公司|社团|以前的?|前)?(?:女朋友|男朋友|女友|男友|老婆|太太|老公|未婚妻|未婚夫|全家人?|家人|爸妈|爸爸|妈妈|父母|老爸|老妈|婆婆|公公|公婆|岳父|岳母|爷爷|奶奶|外公|外婆|阿公|阿嬷|阿妈|阿姨|舅舅|叔叔|姑姑|小孩子?|小朋友|孩子|宝宝|儿子|女儿|姐姐|姊姊|妹妹|哥哥|弟弟|[表堂][哥弟姐姊妹]|好?朋友|同事|同学|闺蜜|室友|兄弟|球队|队友|学[长姐姊弟妹]|老师|客户|老板|主管|亲戚|邻居|仲介|家长|长辈|厂商|朋友们|妈|爸)们?(?:的人)?';
const WHOS=`${WHO}(?:(?:跟|和|与|、|还有|以及)${WHO})*`;
const WITH=new RegExp(`(?:有|会|要|想|就|再|先|都)*(跟|和|与|找|约|陪|带|揪)[着了我]?(${WHOS}|[\\u4e00-\\u9fff]{1,5}的(?:朋友|同学|同事|家人|伙伴|客户|人)们?|[她他]们?|小[\\u4e00-\\u9fff](?=去|到|吃|看|一起|约|见)|[\\u4e00-\\u9fff]{2,3}?(?=一起|见面|碰面|有约|约好))(?:[两三四五六]个人?)?[都也]?(有约好?了?|约好?了?|约|一起)*`);
/* 跟阿明吃飯：名字認不得，看後面接什麼 */
const WITH2=/(?:有|会|要|想|就|再|先|都)*(跟|约|找|陪)((?!我|你|他|她|大家)[\u4e00-\u9fff]{2,3}?)(?=吃饭|聚餐|吃[早午晚中宵]|喝[咖酒茶下]|看电影|打球|逛街)/;
const ALSO=new RegExp(`(${WHOS})(?:[也都]+(?:会|要|想|可以)*(?:一起|跟着?|陪)*(?:去|来|到|参加|在)?|(?:会|要)*一起(?:去|来|参加))(?=[${PUN}]|$|去|吃|看)`);
const DONE=/^(?:等到?|大家|我们?|\s)*(?:(?:比赛|球赛|电影|表演|活动|考试|会议|[看吃打逛玩喝唱爬泡买拍做洗忙弄上开跑游骑采拜赏听])?完了?[^，,]{0,12}?|[^，,]{0,10}?(?:结束|散场))(?=(?:就|再|会|要|可以|直接|一起|大家|我们)*(?:去|来|到|回|吃|喝|看|逛|打|搭|坐|开车|找|买|唱|玩|住)\S)/;
const OVER=/^(?:\S{0,8}?)(?:结束|散场|离开|打烊|收工|解散|[看吃打逛玩喝唱爬泡忙]完)了?$/;
const EITHER=/[，,\s]*(?:或者是?|或是|还是(?:说)?|或(?!许)|不然就是?|要不然|不然|要嘛|要么)[，,\s]*/;
const PLACEEND=/(?:馆|楼|堡|寺|庙|宫|塔|桥|山|湖|潭|溪|瀑布|岛|湾|港|园|农场|牧场|街|路|市场|夜市|商圈|百货|广场|站|机场|步道|海滩|沙滩|海边|教堂|神社|城|村|镇|乡|屋|店|坊|舍|居|院|中心|大厦|球场|巨蛋|码头|影城|学校|大学|公司)$/;
const VAGUE=/^(?:家|家里|我家|他家|外面|饭店|酒店|民宿|旅馆|公司|学校|车上|飞机上|高铁上|机场|楼下|路上|球场|现场|会场|百货公司|商场|附近|旁边|周边|那边|这边|那里|这里|里面|外头)(?:里面?|内)?$/;
const EATV='吃|喝|享用|品尝|尝尝?';
const cap=s=>s.replace(/^[a-z]{2,4}$/i,m=>m.toUpperCase());
const plain=p=>drop(p,/(看|听|打|踢|玩|吃|喝|唱)(?:了|一?[场个部次下趟顿])/g);
/* 舊的整理方式：去頭去尾，V 是由長到短的幾種寫法，用來對地圖 */
const clean=raw=>{let s=raw.trim(),z=simp(s),note='',V=[s];for(let k=0;k<14;k++){const m=z.match(LEAD);if(!m||!m[0])break;s=s.slice(m[0].length);z=z.slice(m[0].length);if(s)V.push(s)}
  for(let k=0;k<8;k++){const m=z.match(TAIL);if(!m)break;const cut=s.slice(m.index),act=/餐|饭|宵夜|消夜|咖啡|茶|集合|拍照|夕阳|夜景|伴手礼|入住|check|退房/.test(simp(cut));if(!act&&m.index<2)break;if(act&&m.index===1)break;if(act)note=cut.replace(/^[去來来]/,'')+(note?' '+note:'');s=s.slice(0,m.index);z=z.slice(0,m.index);if(s)V.push(s)}
  if(!s&&note){s=note.replace(/^[吃喝]個?/,'');note='';V.push(s)}if(!s){const o=raw.trim();if(/出发|集合|退房|回家/.test(simp(o))){s=o;V.push(s)}}return{name:s,note,V:[...new Set(V)].reverse()}};
/* 用餐：店家、想吃的東西，或只知道要吃飯 */
function eat(p,force){let z=p.z;const meal=mealIn(z);let q=p;
  if(meal)q=drop(p,/()[（(【\[]?\s*(?:[吃用买]个?|享用|当)?(?:早午餐|早餐|早饭|早点|午餐|午饭|中餐|中饭|晚餐|晚饭|年夜饭|[宵消]夜|下午茶|brunch)(?:时间)?\s*[）)】\]]?[:：\s]*/g,'\u0001');
  let party='';{const m=q.z.match(/(?:公司|部门|家庭|家族|班上|社团|同学|同事|朋友|亲友|闺蜜|姐妹|圣诞|耶诞|平安夜|生日|庆生|跨年|新年|除夕|过年|尾牙|春酒|欢送|迎新|毕业|谢师|年终|感恩节)(?:节|会)?的?(?:聚餐|大餐|晚宴|餐会)/);if(m){party=sub(q,m.index,m.index+m[0].length).s;q=cat(sub(q,0,m.index),pr('\u0001'),sub(q,m.index+m[0].length))}}
  const general=!!party||/吃饭(?!店|团)|用餐|聚餐/.test(q.z);if(general)q=drop(q,/()(?:吃饭(?!店|团)|用餐|聚餐)/g,'\u0001');
  const v=q.z.match(new RegExp(EATV));if(!meal&&!general&&!v&&!force&&!DISH.test(q.z)&&!/^(?:餐厅|餐馆)/.test(q.z))return null;
  const mark=p=>drop(p,/()\u0001+/g),tidy=p=>{let r=trail(such(lead(mark(p))));return such(r)};
  let left,obj;if(v){let L=lead(mark(sub(q,0,v.index)));L=drop(L,/()(?:随便|随意|简单|稍微|快速|顺便|先|再|各自|自己)+$/g);const near=!meal&&L.z.match(/^(\S{2,10}?)(?:附近|旁边|周边|那边|一带)$/);left=near?pr(''):tidy(L);var nearBy=near&&!VAGUE.test(near[0])?trail(L).s+'附近':'';obj=sub(q,v.index+v[0].length);obj={s:obj.s,z:obj.z};obj=drop(obj,/^()(?:到|一下|[点些个])/g);obj=trail(such(mark(obj)))}
  else{const i=q.z.indexOf('\u0001');if(i>0&&!tidy(sub(q,i)).z){left=tidy(sub(q,0,i));obj=pr('')}else{left=i>0?tidy(sub(q,0,i)):pr('');obj=tidy(i>0?sub(q,i):q)}}
  {const at=!left.z&&obj.z.match(/^(\S{1,10}?)(?:就)?在(\S{2,16})$/);if(at&&(DISH.test(at[1])||/^(?:饭|东西)$/.test(at[1]))){left=such(sub(obj,obj.z.length-at[2].length));obj=sub(obj,0,at[1].length)}}
  // 後面還有別的事：吃火鍋看電影
  let more=null;const cutAt=obj.z.slice(1).search(/去|再|[看打逛唱](?=\S{2})/);if(cutAt>0&&(DISH.test(obj.z.slice(0,cutAt+1))||/^去|^再/.test(obj.z.slice(cutAt+1)))){more=sub(obj,cutAt+1);obj=trail(sub(obj,0,cutAt+1))}
  if(!meal&&/^喝/.test(v?.[0]||'')&&/^(?:酒|一杯|两杯)/.test(obj.z))return null;
  let also='';if(!v&&(meal||general)&&obj.z&&actIn(obj.z)&&actIn(obj.z).k!=='f'){also=obj.s;obj=pr('')}
  const none=z=>!z||/^(?:什么|吃的)?(?:都|还|再)*(?:没(?:有)?(?:决定|想|定|想好|想到|确定)|再说|再看|决定|说|看|随便|都可以|都行|都好|不知道|待定|不一定)/.test(z)||/^(?:饭|餐|东西|好料|大餐|美食|餐厅|饭馆|餐馆|什么|店|小店|好吃|美味|馆子|好吃的|个饭|一餐)$/.test(z);
  const note=[party,nearBy,also].filter(Boolean);let n=null,V;const drink=/^喝/.test(v?.[0]||'')||meal==='下午茶';
  if(VAGUE.test(left.z)){if(!/^(?:外|路上|附近|旁边|周边|那|这|里面)/.test(left.z))note.push('在'+left.s);left=pr('')}
  if(isTown(left.z)){if(none(obj.z)){note.push(left.s);left=pr('')}else{obj=cat(left,obj);left=pr('')}}
  if(!meal&&left.z.length>1&&left.z.length<6&&DISH.test(obj.z)&&(AREA.test(left.z)||!PLACEEND.test(left.z)&&!p.went)&&!DISH.test(left.z)&&!/[我你他她家]/.test(left.z)&&!drink)return[{n:left.s+obj.s,V:[left.s+obj.s],k:SWEET.test(obj.z)?'c':'f',note:[]},...(more&&one(more)||[])];
  if(!none(left.z)&&left.z.length>1){const c=clean(left.s);n=left.s;V=[...new Set([left.s,...c.V])];if(!none(obj.z)&&!(drink&&/咖啡|茶/.test(left.z)))note.push((drink?'喝':'吃')+obj.s)}
  else if(!none(obj.z)&&obj.z.length>1){n=obj.s;V=[...new Set([obj.s,...clean(obj.s).V])]}
  const sweet=z=>DISH.test(z)&&SWEET.test(z),k=drink||n&&sweet(simp(n))||!meal&&sweet(obj.z)?'c':'f',o=n?{n,V,k,note,meal}:{n:'',V:[],k,note,tbd:meal||'餐'};
  return[o,...(more&&one(more)||[])]}
/* 一件事：去哪裡、吃什麼、做什麼。看不出來就回傳空的 */
function one(p,talk=true){const went=/^[^吃喝]*(?:去|到|在)(?=[^吃喝]{3,}[吃喝])/.test(p.z);p=trail(lead(p));if(p.z.replace(/[^\p{L}\p{N}]/gu,'').length<2)return[];
  let bk='';for(const[re,v]of[[/()(?:已经?|有)?(?:订好了?|订了位?|订到了?|有订位?|订位了|预约好了?|预约了|票?买好票?了?|买了票)/g,'done'],[/()(?:要|先|记得|需要|还没|得|再)*(?:订位|预约|预订|订票|买票|订(?=\S{2}))(?!单)/g,'need']])if(p.z.match(re)){p=trail(lead(drop(p,re)));bk=v;break}
  const mk=(n,k,x={})=>[{n:cap(n.trim()),V:[n.trim()],k,note:[],bk,sure:1,...x}],z=p.z;if(bk&&z.length<2)return[{bkOnly:bk}];
  let m;
  if(m=z.match(/^看(\S{2,8}?(?:园|馆|港|湖|山|桥|塔|城|场|101))的?((?:跨年)?(?:烟火|夜景|樱花|花|灯会|灯光秀|圣诞树|灯|展览?|表演))$/)){const n=sub(p,1,1+m[1].length).s;return mk(n,'a',{V:[n],note:['看'+sub(p,p.z.length-m[2].length).s]})}
  if(m=z.match(/^看(\S{2,8}?)的?(跨年(?:烟火|晚会|演唱会|灯光秀))$/)){const n=sub(p,1,1+m[1].length).s;return mk(n,'a',{V:[n],note:['看'+sub(p,z.length-m[2].length).s]})}
  if(m=z.match(/^(?:去|来|参加|有个?|办|开|一个|一场|个|场)*(\S{0,8}(?:派对|晚会|舞会|聚会|同学会|party|轰趴|婚礼|喜宴|婚宴|尾牙|春酒))$/))return mk(sub(p,z.length-m[1].length).s,'o',{act:1,len:150});
  let a=actIn(z);if(a)return mk(plain(p).s,a.k,{act:1,len:a.len});
  if(/^(?:随便|到处|四处|在?附近|出去|出门)*(?:逛逛|走走|晃晃|绕绕|逛一逛|走一走|逛一下)$/.test(z))return mk(p.s,'o',{act:1,len:90});
  if(/^退房|^check ?out/.test(z))return mk(p.s,'h',{act:1,len:30});
  m=z.match(/^(?:搭|坐|乘|转|赶)(?:[^，,]{0,6}?)(?:高铁|火车|台铁|自强号?|普悠玛|太鲁阁号|区间车|捷运|地铁|电车|新干线|飞机|班机|客运|公车|巴士|游览车|计程车|出租车|taxi|uber|小黄|渡轮|船|缆车|接驳车?|机捷|轻轨|车)/);
  if(m||(m=z.match(/^(?:开车|骑车|骑机车|包车|自驾|走路|步行)/))){const rest=lead(drop(sub(p,m[0].length),/^()(?:去|到|回|往|下|上)(?!去|来)/g)),d=trail(rest);if(/^(?:过|回|上|下|进|出)[去来]$|^出发$/.test(d.z))return mk(p.s,'t',{act:1,len:60});
    if(!d.z||isTown(d.z.replace(/玩$/,''))||/站$|机场|码头|港$|回家|^家$/.test(d.z))return mk(d.z?sub(p,0,p.z.indexOf(d.z,m[0].length)+d.z.length).s.replace(/玩$/,''):p.s.slice(0,m[0].length),'t',{act:1,len:60});
    const r=one(d,talk);if(r?.length){r[0].note.push(p.s.slice(0,m[0].length));return r}
    // 搭火車去瑞芳：說的是上車的時間，留著當交通
    if(/高铁|火车|台铁|自强|普悠玛|太鲁阁号|区间车|新干线|飞机|班机|客运|船|渡轮/.test(m[0])&&/^[去到往]/.test(sub(p,m[0].length).z)&&d.z.length>1&&d.z.length<5&&!PLACEEND.test(d.z)&&!/[我你他]/.test(d.z))return mk(sub(p,0,p.z.indexOf(d.z,m[0].length)+d.z.length).s,'t',{act:1,len:60,dest:d.s});
    const f=/^[去到往]/.test(sub(p,m[0].length).z)&&d.z.length>1&&d.z.length<16&&!/[我你他]/.test(d.z)&&fallback(d,talk);if(f){f.note.push(p.s.slice(0,m[0].length));return[{...f,V:[d.s,...f.V],sure:1,weak:false}]}}
  if((m=z.match(/^(?:搭|坐|乘)[^，,]{1,10}?[到去回](\S{2,6})$/))&&isTown(m[1]))return mk(p.s,'t',{act:1,len:60});
  if(/^从?.{0,10}(?:出发|出门)/.test(z)&&z.length<16)return mk(p.s,'t',{act:1,len:30});
  if(m=z.match(/^从(.{2,8}?)(?:开车|骑车|搭车|坐车|自驾)(?:过去|下去|上去|南下|北上|去|出发|前往)?$/)){const o=sub(p,1,1+m[1].length);return mk('從'+o.s+'出發','t',{act:1,len:60})}
  if(m=z.match(/^回(?:到)?(\S{2,4}?)(?=[吃喝去找看逛])/))if(isTown(m[1])){const q=sub(p,m[0].length),r=one(q,talk);if(r?.length)return r;const f=fallback(q,talk);if(f)return[{...f,sure:1}]}
  if(/^回[来去]$/.test(z))return mk('回程','o',{act:1,len:60});
  if(/^返?回(?:到)?.{0,6}家里?(?:跟.{1,6})?(?:吃|围炉).{0,8}$/.test(z))return mk(p.s,'f',{act:1,len:60});
  if((m=z.match(/^返?回(?:到)?(.{1,8})$/))&&!actIn(z))return/饭店|酒店|民宿|旅馆/.test(m[1])?mk(p.s,'h',{act:1,len:30}):isTown(m[1])?mk(p.s,'t',{act:1}):mk(p.s,'o',{act:1});
  if(m=z.match(/^(?:住的地方|住宿的?地方)(.{2,})$/)){const r=one(sub(p,z.length-m[1].length),talk);if(r?.length)return r}
  if((m=z.match(/^飞(?:到|去|往|回)?(\S{2,6})$/))&&isTown(m[1]))return mk(p.s,'t',{act:1,len:180,town:m[1]});
  if(m=z.match(/^(?:入住|住进|住在|住|下榻|睡在|睡|check ?in)(?:到|了|在)?/)){let o=trail(such(sub(p,m[0].length))),add=[],ni=0;const nt=sub(p,m[0].length).z.match(/^(\S*?)(?:住)?([一两二三四五六七]|\d{1,2})[晚夜]$/);if(nt){ni=cnum(nt[2]);o=trail(such(sub(p,m[0].length,m[0].length+nt[1].length)))}const N=ni>1?{nights:ni}:{};const h=o.z.match(/^(.{2,}?(?:酒店|饭店|民宿|旅馆|旅店|会馆|山庄|度假村|villa|hotel))(?=\S{2,}$)/);if(h&&!/^(?:店|馆)/.test(o.z.slice(h[0].length))){const t=lead(sub(o,h[0].length));if(actIn(t.z)||/^[看吃泡玩]/.test(t.z)){add=[t.s];o=sub(o,0,h[0].length)}}const g=!o.z||VAGUE.test(o.z);if(/^睡/.test(m[0])&&!o.z)return[];
    if(g)return mk(o.z?'住'+o.s:'住宿','h',{len:30,stay:1,...N});return mk(/民宿|饭店|酒店|旅馆|旅店|hotel|villa|会馆|山庄|青旅|家$/.test(o.z)||o.z.length>4?o.s:'住'+o.s,'h',{V:[o.s,...clean(o.s).V],len:30,stay:1,note:add,...N})}
  // 句子裡的活動：去大安森林公園野餐、看電影阿凡達
  let best=null;for(const A of ACTS){const h=A.re.exec(z);if(h&&(!best||h[0].length>best.h[0].length||h[0].length===best.h[0].length&&h.index<best.h.index))best={A,h}}
  const eats=new RegExp(`${EATV}|用餐|聚餐|餐厅|餐馆|早餐|午餐|晚餐|早饭|午饭|晚饭|中餐|[宵消]夜`),fi=z.search(eats);
  if(best&&!(fi>=0&&fi<best.h.index&&!actIn(z.slice(0,best.h.index)))){const{A,h}=best,R0=sub(p,h.index+h[0].length),L0=sub(p,0,h.index);
    if(!NOTACT.test(R0.z)&&(talk||!R0.z.trim())&&(L0.z!==''||R0.z===''||talk)){
      if(/^[^了去玩的吧喔]$/.test(R0.z)&&A.k!=='f')return mk(sub(p,h.index).s,A.k,{act:1,len:A.len});
      const act=cap(plain(sub(p,h.index,h.index+h[0].length)).s),L=trail(such(lead(L0))),inAt=R0.z.match(/^(?:在|去|到)(?=\S{2})/);let place=L,R=trail(inAt?sub(R0,1):lead(R0)),note=[],tailE=[];
      if(/^一?[个场次堂节家间]$/.test(place.z))place=pr('');if(inAt&&!L.z&&!R.z.match(eats)&&!actIn(R.z)){place=such(R);R=pr('')}
      if(actIn(L.z))return mk(plain(L).s+'、'+act,A.k,{act:1,len:A.len+60});
      if(R.z.length>1&&A.all.test(R.z)&&!L.z)return mk(act+R.s,A.k,{act:1,len:A.len});
      if(/^给[^，,]{1,8}$/.test(R0.z.trim())&&!L.z)return mk(act,A.k,{act:1,len:A.len,note:[R0.s.trim()]});
      if(R.z.length>1){const more=one(R0,talk);if(more?.length&&more[0].sure)tailE=more;else if(R.z.length<13&&!/[我你他]/.test(R.z))note.push(R.s)}
      if(A.i==='car'&&/^(?:去|到|回)\S{1,10}$/.test(trail(R0).z)&&!L.z)return mk(act+trail(R0).s,A.k,{act:1,len:A.len});
      const c=clean(place.s);let r;if(place.z.length<2||VAGUE.test(place.z))r=mk(act,A.k,{act:1,len:A.len,note:place.z.length>1&&!/^外面/.test(place.z)?['在'+place.s,...note]:note});
      else if(isArea(place.z)||A.i==='car')r=mk(place.s+act,A.k,{act:1,len:A.len,note});else if(place.z.length>12&&!PLACEEND.test(place.z))r=mk(act,A.k,{act:1,len:A.len,note});
      else r=mk(place.s,/^[os]$/.test(A.k)?A.k==='s'?'s':'a':A.k,{V:[...new Set([place.s,...c.V])],len:A.len,note:[act,...note]});
      return[...r,...tailE]}}
  if(talk&&(m=z.match(/^(\S{1,8}?[^交转兑更包])(买|讨论|谈|聊|拿|领|借|还|换|办|缴|寄|申请)(\S{1,6})$/))&&!isArea(m[1])&&!/[我你他]/.test(m[1])&&!actIn(z)&&!new RegExp(EATV).test(m[1])){const i=m[1].length,n=trail(sub(p,0,i)).s;return mk(n,m[2]==='买'?DISH.test(m[3])?SWEET.test(m[3])?'c':'f':'s':kindOf(simp(n))||'o',{V:[n],note:[sub(p,i).s]})}
  if(talk&&(m=z.match(/^(\S{2,8}?)看(\S{2,6})$/))&&!isArea(m[1])&&!PLACEEND.test(z)&&!/[我你他]|[吃喝]|聚餐|用餐/.test(m[1])){const i=m[1].length,n=trail(sub(p,0,i)).s;return mk(n,'a',{V:[n],note:[sub(p,i).s]})}
  p.went=went;const e=eat(p,!!bk);if(e){e[0].bk||=bk;e.forEach(x=>{x.sure=1});return e}
  return null}
/* 認不出來的長句，留最後一個動作 */
const squeeze=p=>{const q=trail(such(lead(p)));if(q.z.length<=12&&!/[我你他]|觉得|怎么/.test(q.z))return q;const m=[...q.z.matchAll(/(?:去|到|看|打|玩|做|参加|找|拿|买|办|接|送|练|学|上|听|拍|逛|喝|吃)(?=[^去到]{2,12}$)/g)][0];return m?trail(such(sub(q,m.index+(/去|到|逛/.test(m[0])?1:0)))):q};

/* 一段話 → {E:[事情],who:[跟誰],done:前一件事做完} */
function digest(p,talk){const o={E:[],who:[],note:[],done:false,bk:''};if(NOTHING.test(p.z)||talk&&/^[\s，,]*(?:我们?|大家|就|也|都|先)*不(?:想|要)?(?:去|看|打|吃|住|玩|逛)(?=\S)/.test(p.z))return o;
  if(talk){let m=p.z.match(/(?:订位|预约|预订|订房)(?:的|时)?(?:名字|姓名|大名|名|人)?(?:是用|是|用|叫|写|留)([^\s，,]{1,10})$/);if(m){o.note.push('訂位：'+sub(p,m.index+m[0].length-m[1].length).s);o.bk='done';return o}
    m=p.z.match(new RegExp(`^[\\s，,]*(?:我们?的?)?(${WHO})(?:说|讲|提议|建议|想|吵着|一直|也|就)*(?:要|想|说)(?:要|想)*(?=\\S{2})`));if(m){const i=m.index+m[0].indexOf(m[1]);o.who.push(sub(p,i,i+m[1].length).s);p=sub(p,m.index+m[0].length)}
    m=p.z.match(/([一二两三四五六七八九十\d]+)(?:个人|位)(?!份|于)/);if(m){o.note.push(sub(p,m.index,m.index+m[0].length).s);p=cat(sub(p,0,m.index),sub(p,m.index+m[0].length))}
    if(m=p.z.match(/^[\s，,]*(?:我们?|再|就)*(全家人?|一家人|一家[一二两三四五六七八九十\d]+口|大家)(?:要|会|再|就|都)*一起(?=[\u4e00-\u9fff])/)){const i=m.index+m[0].indexOf(m[1]);if(m[1]!=='大家')o.who.push(sub(p,i,i+m[1].length).s);p=sub(p,m.index+m[0].length)}
    if(m=p.z.match(ALSO)){const i=m.index+m[0].indexOf(m[1]);o.who.push(sub(p,i,i+m[1].length).s);p=cat(sub(p,0,m.index),pr('，'),sub(p,m.index+m[0].length))}
    if((m=p.z.match(WITH)||p.z.match(WITH2))&&!/^[跟和与]团/.test(m[0])){const i=m.index+m[0].indexOf(m[2]),who=sub(p,i,i+m[2].length).s,rest=cat(sub(p,0,m.index),sub(p,m.index+m[0].length));
      const bare=trail(lead(rest)).z.replace(/[^\p{L}\p{N}]/gu,'').length<2;
      if(/^[他她]们?$/.test(sub(p,i,i+m[2].length).z)){p=rest}else if(bare&&(m[3]||/[找约陪]/.test(m[1])))o.E.push({n:m[3]&&/约/.test(m[3])?`和${who.replace(/^我的?/,'')}有約`:m[1]==='找'?'找'+who.replace(/^我的?/,''):'和'+who.replace(/^我的?/,'')+'碰面',V:[],k:'o',note:[],act:1,len:120,sure:1,soft:[who]});else o.who.unshift(who);p=rest}
    o.who=o.who.flatMap(w=>w.split(/跟|和|與|与|、|還有|还有|以及/)).map(w=>w.replace(/^[我他]的?/,'')).filter(Boolean);
    if(/^[\s，,]*(?:我们?)?\S?完了?[^去到回看逛玩买住搭坐开]{0,6}[\s，,]*$/.test(p.z)&&!/[去吃]/.test(p.z.replace(/^[\s，,]*吃完/,''))){o.done=true;return o}
    if(m=p.z.match(DONE)){o.done=true;const ate=mealIn(m[0]);if(ate&&/吃/.test(m[0]))o.ate=ate;p=sub(p,m.index+m[0].length)}}
  if(o.E.length)return o;
  let extra='';const by=p.z.search(/顺便|顺路/);if(by>=0){const x=trail(lead(sub(p,by+2)));if(trail(lead(sub(p,0,by))).z.length>1){extra=x.s;p=sub(p,0,by)}else p=sub(p,by+2)}
  // 二選一
  const parts=[];let q=p;for(let k=0;k<4;k++){const m=q.z.match(EITHER);if(!m)break;parts.push(sub(q,0,m.index));q=sub(q,m.index+m[0].length)}parts.push(q);
  if(parts.length>1){const A=parts.map(x=>first(x,talk)).filter(x=>x&&x.n);
    if(A.length>1){A.forEach(x=>{x.k||=A[0].k});o.E=[{n:A.map(x=>x.n).join(' 或 '),V:[],k:A.every(x=>x.k===A[0].k)?A[0].k:'o',note:[...new Set(A.flatMap(x=>x.note))],bk:A.find(x=>x.bk)?.bk||'',len:Math.max(...A.map(x=>x.len||90)),act:1,sure:1,alts:A.map(x=>({n:x.n,k:x.k||'a'}))}];return o}
    if(A.length===1){o.E=[A[0]];return o}p=parts.find(x=>x.z.trim())||p}
  // 看電影+吃火鍋
  const plus=p.z.split(/\s*[+＋&＆]\s*/);if(plus.length===2&&plus.every(z=>actIn(z)||DISH.test(z)||MEALONLY.test(z))){const i=p.z.search(/\s*[+＋&＆]/),j=i+p.z.slice(i).match(/^\s*[+＋&＆]\s*/)[0].length;o.E=[first(sub(p,0,i),talk),first(sub(p,j),talk)].filter(Boolean);o.plus=1;return o}
  const two=talk&&trail(lead(p)),tm=two&&two.z.match(/^(\S{2,9}?)(?:跟|还有|以及|、|和(?=\S{3}))(\S{2,10})$/);if(tm&&!/[我你他她们]|朋友|同事|同学|一起/.test(two.z)&&!DISH.test(two.z)&&(tm[0].includes('和')?PLACEEND.test(tm[1]):true)){const j=two.z.length-tm[2].length,A=[first(sub(two,0,tm[1].length),talk),first(sub(two,j),talk)];if(A.every(x=>x&&x.n&&x.n.length>1)){A.forEach(x=>{x.sure=true});o.E=A;return o}}
  const r=one(p,talk);if(r){o.E=r.filter(x=>!x.bkOnly);o.bk=r.find(x=>x.bkOnly)?.bkOnly||''}
  else{const x=fallback(p,talk);if(x)o.E=[x]}
  if(extra&&o.E[0])o.E[0].note.push(extra);return o}
const first=(p,talk)=>{const r=one(p,talk);return r?r.find(x=>x.n||x.tbd):fallback(p,talk)};
/* 沒有特別的動詞，就是地點或活動的名稱 */
function fallback(p,talk){const moved=/^(?:(?:我们?|大家|要|会|想|再|就|先|也|又|都|还|一起|下班|直接|出发|[\s，,])*)(?:去|到|回|逛|参观|前往|抵达|返回|搭|坐)/.test(p.z),sq=talk?squeeze(p):p,see=talk&&/^看(?=\S{2})/.test(sq.z)&&!PLACEEND.test(sq.z),c=clean(sq.s);let n=c.name;
  if(see&&n&&!n.startsWith('看'))n=trail(sq).s;if(!n)return null;const z=simp(n);
  if(moved&&isTown(z)){const v=p.z.match(/[去到回](?=[^去到回]*$)/);return{n:(v?v[0]:'到')+n,V:[n],k:'t',note:[],sure:true,town:z,len:60}}
  return{n,V:[...new Set([...(talk?[trail(p).s,sq.s]:[]),...c.V])].filter(v=>v.length<40),k:kindOf(z)||null,note:/餐|饭|宵夜/.test(simp(c.note))?[]:c.note?[c.note]:[],sure:moved,weak:talk&&!moved,meet:/集合$/.test(simp(c.note))}}

/* ctx：{start:'2026-12-28',days:2,day:0,today:'2026-12-25',now:分鐘,cities:[簡體城市名]}；start 可以沒有（還沒建立行程）。
   回傳 items：day 是第幾天，或 date 是還沒對到行程的日期 */
/* 行事曆的活動頁是名稱在上、日期時間在下，換成「日期 時間 名稱」再拆 */
function eventCard(text){const L=text.split('\n').map(l=>l.trim()).filter(Boolean),Z=L.map(simp),left=z=>z.replace(DAY(),'').replace(TIME(),'').replace(/开始|结束|全天|\d+ ?(?:位|人)|大人|小孩|[^\p{L}]|年/gu,'');
  const pure=Z.map(z=>[...z.matchAll(DAY())].some(m=>m.groups.mo)&&!left(z)),p=pure.indexOf(true),e=pure.lastIndexOf(true);
  if(p<1||p>3||pure.slice(p,e).includes(false)||Z.some((z,i)=>!pure[i]&&TIME().test(z)))return text;
  const D=Z.slice(p,e+1).join(' '),tm=[...D.matchAll(TIME())].map(m=>m[0].trim());if(!tm.length&&e<L.length-1)return text;
  const d=[...D.matchAll(DAY())].find(m=>m.groups.mo)[0].trim();
  return[`${d} ${tm.slice(0,2).join('-')} ${L[0]}`,...L.slice(1,p),...L.slice(e+1)].join('\n')}
/* 「餐廳：鼎泰豐 信義店（地址）」：從截圖或 Google 地圖連結來的店家 */
const SPOT=/^\s*(餐厅|咖啡厅|店名|店家|地点|景点|住宿|民宿|饭店)\s*[:：]\s*(\S.{0,38}?)\s*(?:[（(]([^（）()]{4,60})[）)])?\s*$/;
const HOURS=/营业|打烊|开放时间|公休|店休(?!息)|最后点餐|last ?order|电话|订位专线|^\s*(?:tel|地址)/;
const INN=/饭店|酒店|民宿|旅馆|旅店|会馆|度假村|山庄|青旅|温泉旅|hotel|hostel|resort|villa|\binn\b/;
/* 只是心情或原因，不用提醒他沒排進去 */
const MOOD=/年纪|不要太|别太|不用太|慢慢来|轻松一?点|(?:行程|时间|步调)(?:要|不要|别)?.{0,3}(?:赶|松|累|满)|^[\s，,]*(?:有点|很|太|比较|好)?(?:累|远|热|冷|贵|下雨|懒)(?:了|一点)?[\s，,]*$/;
const NOTEY=/^\s*(?:记得|要先|需要|已经?|不用|要订|要预约|可以|提醒|注意|小心|别忘|不要|带(?!小孩|孩子)|穿)|(?:订位|预约|买票)|停车|集合时间|预算|代号|密码/;
/* 節日是哪一天。農曆的用查表：初一、端午、七夕、中秋 */
const LUNAR={2026:'217 619 819 925',2027:'206 609 808 915',2028:'126 528 826 1003',2029:'213 616 816 922',2030:'203 605 805 912',2031:'123 624 824 1001',2032:'211 612 812 919',2033:'131 601 801 908',2034:'219 620 820 927',2035:'208 610 810 916',2036:'128 530 828 1004'};
function festival(name,y){const f=name.replace(/^大年|[节夜日]$/g,''),D=(m,d)=>new Date(y,m-1,d),fix={平安:[12,24],圣诞:[12,25],耶诞:[12,25],元旦:[1,1],跨年:[12,31],双十:[10,10],国庆:[10,10],万圣:[10,31]}[f];if(fix)return D(...fix);
  if(f==='清明')return D(4,Math.floor(y%100*.2422+4.81)-Math.floor(y%100/4));const L=LUNAR[y]?.split(' ').map(n=>D(Math.floor(n/100),n%100));if(!L)return null;
  const i=['端午','七夕','中秋'].indexOf(f);if(i>=0)return L[i+1];const n=f==='除夕'?-1:f==='小年'?-2:f==='元宵'?14:/^初/.test(f)?cnum(f[1])-1:null;if(n==null)return null;L[0].setDate(L[0].getDate()+n);return L[0]}
function parsePlan(text,ctx){CITIES=new Set(ctx.cities||[]);text=text.replace(/https?:\/\/\S+/g,' ');text=eventCard(text);
  const today=new Date(ctx.today+'T00:00:00'),plus=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
  // 截圖辨識常見的錯字與多餘空白
  text=text.replace(/\r/g,'').replace(/^(\s*)((?!202\d)(?:[01]\d|2[0-3]))([0-5]\d)(?=\s|-|~|$)/gm,'$1$2:$3').replace(/(\d)\s*[：:]\s*(\d)/g,'$1:$2').replace(/([01]?\d|2[0-4]):([Oo０]{2}|[Oo]\d|\d[Oo])/g,m=>m.replace(/[Oo０]/g,'0'));
  text=text.replace(/((\d{1,2}|十[一二]?|[一二兩两三四五六七八九])月(?:\d{1,2}|[二三]?十[一二三四五六七八九]?|[一二三四五六七八九])[號号日]?\s*(?:到|至|-|–|—|~|～)\s*)(?=(?:\d{1,2}|[二三]?十[一二三四五六七八九]?|[一二三四五六七八九])[號号日])/g,'$1$2月').replace(/(^|[^\d/])((\d{1,2})\/\d{1,2}\s*(?:-|–|—|~|～|到|至)\s*)(?=\d{1,2}(?![\d/:：.點点月]))/g,'$1$2$3/');
  text=text.replace(/\*\*|__|`/g,'').replace(/^\s*(?:#{1,6}|>|[-*•‧・◦▪▫●○]|\d{1,2}[.)、](?!\d))\s+/gm,'').replace(/^([^\p{L}\p{N}\n]*)(早|午|晚)(?=\s*[\s:：｜|\/、])/gmu,(m,a,b)=>a+{早:'早上',午:'中午',晚:'晚上'}[b]);
  const all=simp(text),hasTime=TIME().test(all),is24=/(?:^|\D)(?:0\d|1[3-9]|2[0-3]):\d\d/.test(all);
  const items=[],dates=[],R={items,dates,title:'',len:0,shot:false,left:[],towns:[],heads:[]},spots=[];let cur={day:ctx.day||0},pend=null,carry=null,talk=false,NEXT=null,said=!!ctx.fixed;
  const nd=all.match(/(?:^|[^第\d一二三四五六七八九十])([一二两三四五六七八九十]|\d{1,2})天(?:[一二两三四五六七八九\d]{1,2}夜)?/);if(nd)R.len=cnum(nd[1]);
  const at=i=>plus(new Date(ctx.start+'T00:00:00'),i),inTrip=d=>{const s=iso(d);dates.push(s);if(ctx.start){const i=Math.round((d-new Date(ctx.start+'T00:00:00'))/864e5);if(i>=0&&i<ctx.days)return{day:i}}return{date:s}};
  const dayOf=g=>{said=true;if(g.n||g.d||g.d2)return{day:cnum(g.n||g.d||g.d2)-1};let d;
    if(g.nd){if(cur.date)return inTrip(plus(new Date(cur.date+'T00:00:00'),1));return{day:cur.day+1}}
    if(g.ld){if(ctx.start)return{day:ctx.days-1};const L=[...dates].sort().at(-1);return L?{date:L}:null}
    if(g.nm){d=new Date(today.getFullYear(),today.getMonth()+(/下/.test(g.nm)?1:0),cnum(g.nmd));return inTrip(d)}
    if(g.dd){if(ctx.start)for(let i=0;i<ctx.days;i++)if(at(i).getDate()===+g.dd)return{day:i};d=new Date(today);while(d.getDate()!==+g.dd)d=plus(d,1);return inTrip(d)}
    if(g.r)d=plus(today,{今天:0,今晚:0,明天:1,明早:1,明晚:1,后天:2,大后天:3}[g.r]);
    else if(g.fe){const base=ctx.start?new Date(ctx.start+'T00:00:00'):today;d=festival(g.fe,base.getFullYear());if(d&&today-d>30*864e5)d=festival(g.fe,base.getFullYear()+1);if(!d)return null}
    else if(g.w||g.we){const w=g.we?6:'日一二三四五六'.indexOf(g.w==='天'?'日':g.w),next=/^下/.test(g.nx||'')?(g.nx.match(/下/g)||[]).length:0;
      if(!next&&ctx.start)for(let i=0;i<ctx.days;i++)if(at(i).getDay()===w)return{day:i};
      d=next?plus(today,(w||7)-(today.getDay()||7)+7*next):plus(today,(w-today.getDay()+7)%7);
      if(!g.nx&&cur.date){const c=new Date(cur.date+'T00:00:00'),n=plus(c,(w-c.getDay()+7)%7);if(n-c<Math.abs(c-d))d=n}}
    else{const mo=cnum(g.mo),da=cnum(g.da);if(!(mo>=1&&mo<=12&&da>=1&&da<=31))return null;let y=+g.y||(ctx.start?+ctx.start.slice(0,4):today.getFullYear());d=new Date(y,mo-1,da);if(!g.y){const base=ctx.start?new Date(ctx.start+'T00:00:00'):today;if(base-d>60*864e5)d=new Date(y+1,mo-1,da)}}
    return inTrip(d)};
  const same=x=>x&&x.day===cur.day&&x.date===cur.date,prev=()=>{const x=items.at(-1);return same(x)?x:null};
  const isToday=()=>cur.date?cur.date===ctx.today:!!ctx.start&&iso(at(cur.day))===ctx.today;
  const clock=(g,n,inherit)=>{let p=g['p'+n]||g['s'+n]||'',h,m;if(g['h'+n]!=null){h=+g['h'+n];m=+g['m'+n]}else{h=cnum(g['H'+n]);m=g['q'+n]?{半:30,一刻:15,三刻:45}[g['q'+n]]:g['M'+n]?cnum(g['M'+n].replace(/[分零]/g,'')||'0'):0}
    if(!(h<=24&&m<60))return null;const own=p;p=p||inherit||'';
    if(/下午|傍晚|晚|pm/.test(p)){if(h<12&&!(!own&&h<5&&/晚/.test(p)))h+=12;else if(h===12&&/晚/.test(p))h=24}
    else if(p==='中午'){if(h<4)h+=12}else if(/凌晨|半夜|am/.test(p)){if(h===12)h=0}
    else if(!p&&!is24&&h>=1&&h<=5)h+=12;
    return{t:Math.min(1439,h*60+m),p}};
  /* 沒說上午下午：晚餐、看電影多半在晚上；今天已經過去的時間也是 */
  const EVE=/下班|晚餐|晚饭|宵夜|消夜|夜市|夜景|酒吧|喝酒|唱歌|ktv|演唱会|烟火|跨年/,NIGHT=/吃饭|聚餐|餐厅|火锅|烧肉|姜母鸭|热炒|居酒屋|牛排|电影|比赛|球赛|约会/;
  const pastTense=(t,p,z)=>{if(p||is24||t+720>=1440)return t;const x=items.filter(same).filter(x=>x.a!=null).at(-1);if(x?.guess&&x.a<=720&&t>=330&&t<=x.a&&x.a-t<200&&!EVE.test(z)&&!NIGHT.test(z)){x.a=t-Math.min(60,x.len||60);return t}if(x&&t<x.a&&t+720>x.a)return t+720;if(t>=300&&EVE.test(z)||t>=300&&t<480&&!x&&/吃(?!完)|聚一?聚/.test(z)&&!/早|粥|豆浆|蛋饼|吐司|饭团|牛肉汤|三明治|麦当劳/.test(z)||t>=360&&t<540&&NIGHT.test(z)&&!/早/.test(z))return t+720;if(ctx.now&&isToday()&&t<ctx.now&&t+720>ctx.now&&!(x&&x.a<=t&&x.a<720))return t+720;return t};
  const mix=(x,o)=>{if(!o)return;x.with=[...new Set([...(x.with||[]),...(o.who||[])])];for(const n of o.note||[])if(n&&!x.more.includes(n))x.more.push(n);if(o.bk)x.bk=o.bk};
  const add=(p,tm,o)=>{o??=digest(p,talk);if(o.plus&&tm?.b!=null&&o.E.length===2)o.E=[{...o.E[0],n:p.s.trim(),V:[p.s.trim()],k:o.E[0].k==='f'?'f':'o',tbd:'',act:1,note:[],len:tm.b-tm.a}];const E=o.E.filter(e=>e.tbd||e.n.length>1&&e.n.length<=40&&/[\u3040-\u9fff\uac00-\ud7afa-z]/i.test(e.n));
    if(o.done){const x=prev();if(x&&tm?.a!=null&&x.b==null&&x.a<tm.a)x.b=tm.a}
    if(o.ate&&!items.some(x=>same(x)&&(x.tbd||x.k==='f')&&(x.tbd===o.ate||x.a==null||Math.abs(x.a-GUESS[simp(o.ate)])<150))){const y={...cur,n:'',V:[],k:'f',tbd:o.ate,more:[],with:o.who,bk:'',a:null,b:null,src:'',act:false};if(pend&&!tm){y.a=pend.a;y.b=pend.b;pend=null}items.push(y)}
    if(!E.length){if(o.who.length||o.note.length||o.bk){const x=prev();if(x&&!tm)mix(x,o);else carry={who:[...(carry?.who||[]),...o.who],note:[...(carry?.note||[]),...o.note],bk:o.bk||carry?.bk||''}}return false}
    E.forEach((e,i)=>{const t=i?null:tm,way=simp(e.n).split(/\s*(?:→|➜|-|–|—|~|～|\/|、|到|至|\s)\s*/).filter(Boolean);if(!t&&way.length>1&&way.every(isTown)){R.towns.push({...cur,n:way.at(-1)});return}const town=e.town||(isTown(simp(e.n))?simp(e.n):'');if(town||isArea(simp(e.n)))R.towns.push({...cur,n:town||simp(e.n)});
      if(town&&!t&&!e.act){R.town||=town;return}
      if(PLAIN.test(simp(e.n))&&!e.act){const x=prev(),z=x?simp(x.n):'';if(x?.dest&&isArea(simp(x.dest)))e={...e,n:x.dest+e.n,V:[x.dest+e.n]};if(x&&!x.act&&!x.alts&&isArea(z)&&!isTown(z)&&!x.k0){if(!t||x.a==null||x.a===t.a){if(t&&x.a==null){x.a=t.a;x.b=t.b}x.n+=e.n;x.V=[x.n];x.k=e.k;x.k0=1;mix(x,{who:o.who,note:e.note,bk:e.bk});return}e={...e,n:x.n+e.n,V:[x.n+e.n]}}}
      // 同一餐講了兩次：六點那個餐廳…八點餐廳結束
      const x=prev();if(e.tbd&&x&&x.k==='f'&&x.a!=null&&(!t||t.a>=x.a&&t.a-x.a<=180||x.guess&&x.tbd&&Math.abs(t.a-x.a)<=180)&&(x.tbd||!t)&&!(e.tbd!=='餐'&&x.tbd&&x.tbd!=='餐'&&x.tbd!==e.tbd)){if(t&&x.guess){x.a=t.a;x.b=t.b;x.guess=false}else if(t&&t.a>x.a&&x.b==null)x.b=t.a;if(e.tbd!=='餐'&&x.tbd)x.tbd=e.tbd;mix(x,{who:o.who,note:e.note,bk:e.bk});return}
      const inAt=x&&t&&x.a==null&&!x.alts&&!e.tbd&&!e.act&&!e.alts&&!e.note.length&&/^[\s，,]*(?:就|是|约|地点|都)*在(?=\S{2})/.test(p.z);
      if(inAt&&x.tbd==='餐'){Object.assign(x,{n:e.n,V:e.V,tbd:'',a:t.a,b:t.b});mix(x,{who:o.who,note:e.note,bk:e.bk});return}
      if(inAt&&x.act&&/[oa]/.test(x.k||'')&&!/[fct]/.test(e.k||'')){if(VAGUE.test(simp(e.n)))x.more.push('在'+e.n);else{x.more.unshift(x.n);Object.assign(x,{n:e.n,V:e.V,act:false,k:'a'})}x.a=t.a;x.b=t.b;mix(x,{who:o.who,bk:e.bk});return}
      if(x&&x.tbd&&!e.tbd&&e.k==='f'&&(!t||t.a===x.a)&&!x.auto0){Object.assign(x,{n:e.n,V:e.V,tbd:'',alts:e.alts});mix(x,{who:o.who,note:e.note,bk:e.bk});return}
      if(x&&e.alts&&!t&&e.k==='f'&&x.k==='f'&&!x.tbd&&!x.alts&&DISH.test(simp(x.n))){x.more.unshift(x.n);Object.assign(x,{n:e.n,V:[],alts:e.alts});return}
      if(x&&x.soft&&!t&&!e.tbd){const w=x.soft;Object.assign(x,{n:e.n,V:e.V,k:e.k,alts:e.alts,act:!!e.act,len:e.len,soft:null});mix(x,{who:[...w,...o.who].flatMap(v=>v.split(/跟|和|與|与|、/)).map(v=>v.replace(/^[我他]的?/,'')),note:[...e.note,...o.note],bk:e.bk});return}
      const y={...cur,said,soft:e.soft||null,n:e.n,V:e.V,k:e.k,tbd:e.tbd||'',alts:e.alts,act:!!e.act,stay:!!e.stay,...(e.nights?{nights:e.nights}:{}),...(e.dest?{dest:e.dest}:{}),len:e.len,more:[...e.note],with:[],bk:e.bk||'',a:t?t.a:null,b:t?t.b:null,weak:!!e.weak,src:p.s.trim()};
      const ad=!talk&&y.n.match(/^(\S{2,})\s+(\S*[路街道巷]\S*\d+\s*[號号]?.*)$/);if(ad){y.n=ad[1];y.V.unshift(ad[1]);y.more.push(ad[2])}
      if(e.meet){y.more=['集合'];y.k??='t'}mix(y,{who:o.who,note:o.note});if(carry&&!i){mix(y,carry);carry=null}items.push(y)});return true};
  const minor=(p,z)=>{const x=prev();if(!x){if(talk&&!MOOD.test(z))R.left.push(p.s.trim());return}
    if(/(?:要|记得|先|需要?).{0,3}(?:订|预约|买票)/.test(z)&&!/不用|不需/.test(z))x.bk='need';else if(/(?:已|订好|预约好|买好)/.test(z)&&/订|预约|票/.test(z))x.bk='done';
    const t=p.s.trim().replace(/^[，,、\s]+/,'');if(/订|预约|买票|买好/.test(z)&&t.length<9)return;if(talk&&!NOTEY.test(z)){if(t.length>1&&!/[玩逛待]到$/.test(z.trim())&&!MOOD.test(z))R.left.push(t);return}if(t.length>1&&(x.more.join(' ')+t).length<160)x.more.push(t)};
  /* 「赤崁樓-安平古堡-花園夜市」「大皇宮臥佛寺」：拆成一站一站 */
  const SPOTS=new Set(ctx.spots||[]),known=n=>{const z=simp(n);return isArea(z)||PLACEEND.test(z)&&z.length>2&&z.length<13||SPOTS.has(pkey(n))};
  const NAMES=(ctx.spots||[]).filter(n=>n.length>2).sort((a,b)=>b.length-a.length).map(n=>n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),JOINED=NAMES&&new RegExp(`(${NAMES})(?=${NAMES})`,'g');
  const chain=raw=>{let p=pr(raw);if(!TIME().test(p.z)){const G=/([\u3040-\u9fff）)])\s*(?:->|=>|[-–—→➜➔＞>])\s*(?=[\u3040-\u9fff（(])/g,L=p.z.replace(new RegExp('^[^\\p{L}\\p{N}]*(?:'+DAY().source+')[\\s:：｜|]*','u'),'').split(new RegExp(G.source.replace('([\\u3040-\\u9fff）)])',''))),n=L.length;
      if(n>1&&L.every(x=>x.trim().length>1&&x.length<14)&&!L.every(x=>isTown(x.trim()))&&(n>2||!/^[吃看买拍逛玩喝]|参观|体验|享/.test(L[1].trim())))p=drop(p,G,'、')}
    return(JOINED?drop(p,JOINED,'、'):p).s};
  /* 班機、車次：「10:35 桃園機場 → 14:30 成田機場」「桃園 08:50 - 成田 13:15」是一站，不是兩站 */
  const FLY=p=>{const M=[...p.z.matchAll(TIME())];if(M.length!==2||M.some(m=>m.groups.h2!=null||m.groups.H2!=null))return false;const e=i=>M[i].index+M[i][0].length,ends=/\s*(?:→|➜|➔|⇒|->|=>|-|–|—|~|～|至|到|飞|飞往|抵达)\s*$/,starts=/^\s*(?:→|➜|➔|⇒|->|=>|-|–|—|~|～|至|到|飞|飞往|抵达)\s*/;
    const D=[...p.z.slice(0,M[0].index).matchAll(DAY())].at(-1),h=sub(p,D?D.index+D[0].length:0,M[0].index),mid=sub(p,e(0),M[1].index),t=sub(p,e(1)),bare=q=>q.s.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N})）]+$/gu,'');let A,B;
    if(ends.test(mid.z)){A=bare({s:mid.s.replace(ends,'')});B=bare(t);if(!A)A=bare(h)}else if(starts.test(mid.z)&&bare(h)){A=bare(h);B=bare({s:mid.s.replace(starts,'')})}else return false;
    const port=s=>/机场|航厦|车站|高铁|[站港]$|\([a-z]{3}\)|（[a-z]{3}）/i.test(simp(s))||isTown(simp(s));if(!A||!B||A.length>24||B.length>24||!port(A)||!port(B))return false;
    if(D){const q=dayOf(D.groups);if(q)cur=q}const x=clock(M[0].groups,1),y=clock(M[1].groups,1);if(!x||!y)return false;pend=null;
    items.push({...cur,said:true,n:`${A} → ${B}`,V:[A,B],k:'t',tbd:'',act:true,len:60,more:D&&bare(h)&&bare(h)!==A?[bare(h)]:[],with:[],bk:'',a:x.t,b:y.t>x.t?y.t:null,src:p.s.trim()});return true};
  const clause=p=>{const z=p.z;if(FLY(p))return;const D=[...z.matchAll(DAY())].filter(m=>!(m.groups.mo&&/[:：]/.test(z[m.index+m[0].length]||''))&&!(m.groups.dd&&/[\d路街巷弄段之楼月年第-]/.test(z[m.index-1]||'')));
    if(!D.length)return clause2(p);const end=m=>m.index+m[0].length;
    // 範圍：12/28–12/30 是整趟的日期；「從今天晚上六點開始到禮拜日」順便記下第一站的時間
    if(D.length>1){const mid=z.slice(end(D[0]),D[1].index),t=[...mid.matchAll(TIME())][0];
      if(/^\s*(?:-|–|—|~|～|到|至)\s*$/.test(mid.replace(TIME(),'').replace(new RegExp(`开始|出发|的|${P}`,'g'),''))&&(D[0].groups.mo||D[0].groups.r||D[0].groups.w||D[0].groups.fe)){
        const q=dayOf(D[0].groups),q2=dayOf(D[1].groups);const H=trail(lead(sub(p,end(D[1]))));if(q&&q2&&!TIME().test(H.z)&&INN.test(H.z)&&H.z.length<40){const n=q.date&&q2.date?Math.round((new Date(q2.date)-new Date(q.date))/864e5):q.day!=null&&q2.day!=null?q2.day-q.day:1;if(n>0){cur=q;const h=lead(drop(H,/^()(?:住宿|饭店|酒店|民宿|旅馆|入住|住)\s*[:：]?\s*(?=\S{2})/g));items.push({...cur,said:true,n:h.s,V:[h.s,...clean(h.s).V],k:'h',tbd:'',act:false,stay:true,nights:n,len:30,more:[],with:[],bk:'',a:null,b:null,src:p.s.trim()});return}}if(!talk)return;if(q)cur=q;pend=null;if(t){const A=clock(t.groups,1);if(A)pend={a:A.t,b:null}}const rest=sub(p,end(D[1])),n0=items.length;if(!NOTHING.test(rest.z))clause2(rest);if(items.length>n0&&/第\s*[一1]\s*天|\bday ?1/.test(all)&&!TIME().test(rest.z)){R.heads.push(...items.splice(n0).map(x=>x.n));if(!R.title)R.title=trail(lead(rest)).s.trim().slice(0,20)}return}}
    let head=sub(p,0,D[0].index);if(!/[\p{L}\p{N}]/u.test(head.z))head=pr('');if(TIME().test(head.z)||/\d天|[一二两三四五六七八九十]天/.test(head.z)&&TRIP.test(head.z)){clause2(head);head=pr('')}
    if(cur.day!=null&&items.length&&(D[0].groups.n||D[0].groups.d||D[0].groups.d2)&&head.z.trim()&&!NOTHING.test(head.z)&&/[\p{L}\p{N}]{2}/u.test(sub(p,end(D[0]),D[1]?.index).z)){clause2(head);head=pr('')}
    D.forEach((m,i)=>{const q=dayOf(m.groups);if(q){if(!same({...q,day:q.day,date:q.date}))pend=null;cur=q}
      let t=sub(p,end(m),D[i+1]?.index);if(!t.z.replace(/[\s（）()的是，,]/g,'')&&i<D.length-1)return;const pre=/今晚|明晚/.test(m[0])?'晚上':/明早/.test(m[0])?'早上':/^跨年/.test(m.groups.fe||'')?'晚上':'';
      if(head.z.trim()&&!NOTHING.test(head.z)){t=cat(t.z.trim()&&TIME().test(t.z)&&!startsWith(t.z.trim(),TIME())?t:cat(head,pr(' '),t));if(t.z.startsWith(head.z)&&TIME().test(t.z)){/* 名稱在日期前面 */}}
      head=pr('');clause2(cat(pr(pre),t))})};
  const GUESS={早上:540,上午:600,中午:720,下午:840,下午茶:900,傍晚:1050,晚上:1110,早餐:480,早午餐:630,午餐:720,午饭:720,中餐:720,晚餐:1110,晚饭:1110,宵夜:1260,消夜:1260,下班:1110,放学:960,起床:540,睡醒:540};
  const TRIP=/^(?:[\s，,]|我们?|大家|全家|这次|这趟|这回|下次|今年|明年|年底|过年|春节|暑假|寒假|连假|会|计划|预计|决定|安排|要|想|打算|准备|一起|去|到|飞)*(\S{2,12}?)(?:玩|旅行|旅游|度假|自由行|跟团|出差)?(?:[一二两三四五六七八九十\d]{1,3}天(?:[一二两三四五六七八九\d]{1,2}夜)?)?(?:玩|旅行|旅游|度假|自由行)?[\s，,]*$/;
  let dated=false;
  /* 「我們這次要去沖繩五天四夜」→「沖繩五天四夜」 */
  const titleOf=p=>{const q=trail(lead(p));for(let i=0;i<q.z.length-1;i++)for(const n of[4,3,2])if(isTown(q.z.slice(i,i+n)))return sub(q,i).s.trim();return q.s};
  const clause2=p=>{const dn=p.z.match(/^[\s，,]*((?:[一二两三四五六七八九十]|\d{1,2})天(?:(?:[一二两三四五六七八九]|\d{1,2})夜)?)的(\S{2,6}?)(?:之旅|旅行|行程|旅游)?[\s，,]*$/);if(dn&&isTown(dn[2])){const i=p.z.indexOf(dn[1]),j=p.z.indexOf(dn[2],i+dn[1].length);R.town=dn[2];R.towns.push({...cur,n:dn[2],all:true});if(!R.title)R.title=sub(p,j,j+dn[2].length).s+sub(p,i,i+dn[1].length).s;return}
    if((talk||/[\d一二两三四五六七八九十]天/.test(p.z))&&!TIME().test(p.z)&&/天|玩|旅|度假|自由行/.test(p.z)){const m=drop(p,new RegExp('()'+WITH.source,'g')).z.match(TRIP);if(m){let z=m[1],T=[];for(let k=0;k<3&&z;k++){const n=[4,3,2].find(n=>z.length>=n&&isTown(z.slice(0,n)));if(!n)break;T.push(z.slice(0,n));z=z.slice(n).replace(/^[跟和、的]/,'')}if(!z&&T.length){R.town=T.at(-1);T.forEach(n=>R.towns.push({...cur,n,all:/天/.test(p.z)}));if(!R.title&&/天/.test(p.z))R.title=titleOf(p);return}}}
    const ar=talk&&p.z.match(/^[\s，,]*(?:我们?|大家|会|大概)*(早上|上午|中午|下午|傍晚|晚上)(?:才|就|会|大概)*(?:到|抵达|到达)(?:了|那边|那里|当地)?[\s，,]*$/);if(ar){pend={a:GUESS[ar[1]],b:null,guess:1};return}
    const dep=talk&&p.z.match(/^[\s，,]*(?:我们?|大家|会|大概)*(早上|上午|中午|下午|傍晚|晚上)(?:才|就|再|会|大概|准时|一起|要)*(?:出发|出门)[\s，,]*$/);if(dep){const a=GUESS[dep[1]];if(a<720)pend={a,b:null,guess:1};else{pend=null;add(p,{a,b:null},{E:[{n:'出發',V:[],k:'t',note:[],act:1,sure:1,len:30}],who:[],note:[]});items.at(-1).guess=true}return}
    if(!p.z.replace(/[\s,.、。，]/g,'')||NOTHING.test(TOKENS(p.z))&&!TIME().test(p.z))return;let z=p.z;if(HOURS.test(z))return;if(TRAVEL.test(z)&&!TIME().test(z)&&!(talk&&/去|到/.test(z)))return;
    const dm=z.match(DUR);let dur=null;if(dm&&!TRAVEL.test(z)){const g=dm.groups;dur=g.hh?30:/分钟/.test(g.u)?(+g.n||cnum(g.n)):Math.round((+g.n||cnum(g.n))*60)+(g.half||g.half2?30:0);if(dur>=10&&dur<=900){p=cat(sub(p,0,dm.index),sub(p,dm.index+dm[0].length));z=p.z}else dur=null}
    const M=[...z.matchAll(TIME())].filter(m=>!(/[吃喝快早晚有买多差]$/.test(z.slice(0,m.index))&&/^一点(?!\S*[去到])/.test(m[0])));
    if(!M.length){if(!z.replace(/[\s,.、。，]/g,'')){if(dur&&prev())prev().b=prev().a==null?null:prev().a+dur;return}
      // 「…吃飯，在國賓飯店」「KTV，在錢櫃」：補上前一件事的地點
      const at=talk&&prev()&&z.match(/^[\s，,]*(?:就|是|地点|都)*在(?=\S{2})/);if(at&&!actIn(z.slice(at[0].length))&&!new RegExp(EATV).test(z)){const x=prev(),q=trail(such(sub(p,at[0].length)));if(q.z.length>1&&q.z.length<16){if(VAGUE.test(q.z)||isArea(q.z)||/附近|旁边/.test(z)&&!x.tbd)mix(x,{note:['在'+q.s]});else if(x.tbd||(x.act||DISH.test(simp(x.n)))&&!x.alts){if(!x.tbd&&!q.z.includes(simp(x.n)))x.more.unshift(x.n);x.n=q.s;x.V=[q.s,...clean(q.s).V];x.tbd='';x.act=false;if(x.k==='o')x.k='a'}else mix(x,{note:['在'+q.s]});return}}
      const o=digest(p,talk);
      if(pend&&!/^[\s，,]*(?:我们?|大家)?(?:早上|上午|中午|下午|傍晚|晚上)/.test(z)){const n=items.length,g=pend.guess;if(add(p,{a:pend.a,b:pend.b??(dur?pend.a+dur:null)},o)){pend=null;if(g&&items.length>n)items[n].guess=true}return}
      const g0=z.match(/^[\s，,]*(?:我们|我|大家|要|会|就|再)*\s*(早上|上午|中午|下午茶|下午|傍晚|晚上|早午餐|早餐|午餐|午饭|中餐(?![厅馆])|晚餐|晚饭|宵夜|消夜|下班|放学|起床|睡醒)/);
      if(g0){if(pend?.guess)pend=null;const meal=/餐|茶|宵|消|饭/.test(g0[1]),w=sub(p,g0[0].length-(meal?g0[1].length:0)),o=digest(w,talk);let a=GUESS[g0[1]];
        const ate=talk&&{早上:'早餐',中午:'午餐',晚上:'晚餐'}[g0[1]];if(ate&&/^[\s，,]*(?:我们?|大家)?吃完了?(?:个|顿)?饭/.test(w.z)){if(!items.some(x=>same(x)&&x.tbd===ate)){add(pr(''),{a,b:null},{E:[{n:'',V:[],k:'f',tbd:ate,note:[]}],who:[],note:[]});items.at(-1).guess=true}if(o.E.length)add(w,null,{...o,done:false,ate:''});return}
        if(/^[\s，,]*(?:我们?|大家|一起|就|再|才|准时)*(?:出发|出门)[\s，,]*$/.test(w.z)){add(w,{a,b:null},{E:[{n:'出發',V:[],k:'t',note:[],act:1,sure:1,len:30}],who:[],note:[]});items.at(-1).guess=true;return}
        // 「下班後，開車去宜蘭」：時間留給下一件事
        if(!meal&&!o.E.length&&/下班|放学/.test(g0[1])&&NOTHING.test(w.z)){pend={a,b:null,guess:1};return}
        if(o.E[0]?.stay&&a>=1050)a=1260;else if(/^[宵消]夜$/.test(simp(o.E[0]?.meal||o.E[0]?.tbd||''))&&a>=1050)a=1260;else if(o.E[0]?.tbd&&g0[1]==='晚上')a=1080;const x=prev(),e=x&&(x.b??(x.a==null?null:x.a+(x.len||60)));if(e>a&&!(meal&&e-a>150))a=Math.min(1380,Math.ceil(e/10)*10);const n=items.length;
        if(add(w,{a,b:dur?a+dur:null},o)){if(items.length>n)items[n].guess=true;return}if(!meal&&!o.E.length&&!trail(lead(w)).z.trim()){pend=null;return}}
      // 「逢甲吃晚餐」「度小月（午餐）」：沒說幾點，照那一餐的時間
      const gm=o.E.length===1&&GUESS[simp(o.E[0].meal||o.E[0].tbd||'')];if(gm&&!(gm===1260&&prev()?.a>1200)){const n=items.length,x=prev(),e=x&&x.a!=null?x.b??x.a+(x.len||DLEN[x.k]||90):null,a=e>gm&&e-gm<=150?Math.ceil(e/10)*10:gm;if(add(p,{a,b:dur?a+dur:null},o)){if(items.length>n)items[n].guess=true;return}}
      const occ=!o.E.some(e=>e.sure)&&talk&&z.match(/(?:结婚|交往|认识)?(?:.{0,2}周年)?纪念日|(?:结婚|交往|在一起)?[一二三四五六七八九十\d]{1,3}周年|生日|情人节|母亲节|父亲节/);if(occ){const n=sub(p,occ.index,occ.index+occ[0].length).s,x=prev();if(x)mix(x,{note:[n],who:o.who});else carry={who:[...(carry?.who||[]),...o.who],note:[...(carry?.note||[]),n],bk:''};return}
      if(talk&&o.who.length&&/约/.test(z)&&o.E.length===1&&!o.E[0].sure){carry={who:[...(carry?.who||[]),...o.who],note:[...(carry?.note||[]),'約在'+o.E[0].n],bk:''};return}
      if(talk&&/^[\s，,]*(?:要|是|会|去|我们?)*(?:跨年|圣诞节?|耶诞节?|元旦|新年|过年|连假|平安夜|情人节|中秋节?|端午节?)[\s，,]*$/.test(z)&&o.E.length){const n=items.length;if(add(p,null,o)&&items[n])items[n].head=1;return}
      if(!o.E.length){add(p,null,o);if(!o.who.length&&!o.note.length&&!o.bk&&!o.done&&!NOTHING.test(z)&&!OVER.test(z.trim()))minor(p,z);return}
      if(talk&&/^[\s，,]*看(?!完)/.test(z)&&!o.E[0].act&&!o.E[0].tbd&&/^看/.test(simp(prev()?.n||''))){mix(prev(),{note:[o.E[0].n.replace(/^看/,'')]});return}
      const spot0=talk&&hasTime&&said&&!o.E[0].sure&&(!prev()||prev().spot0)&&known(o.E[0].n);
      if(NOTEY.test(z)&&!(o.E[0].sure&&!/^\s*(?:记得|要先|已经?|不用|提醒|注意|别忘|不要)/.test(z))||hasTime&&!o.E[0].sure&&!(dated&&!talk)&&!spot0){minor(p,z);return}
      const n=items.length,H=hasTime&&dated&&!talk&&!o.E[0].sure;if(add(p,null,o)){if(dur&&items[n])items[n].len=dur;if(spot0&&items[n])items[n].spot0=1;if(H)for(const x of items.slice(n))x.head=1}return}
    const ev=q=>digest(q,talk).E.length>0,first0=sub(p,0,M[0].index),lastEnd=M.at(-1).index+M.at(-1)[0].length,after=sub(p,lastEnd);
    // 吃到八點、一直到九點：是前一站的結束時間
    const until=first0.z.match(/^(.*?)(?:[吃玩逛待看打聊喝睡走忙唱泡])?(?:一直)?到\s*$/);
    if(M.length===1&&until&&M[0].groups.h2==null&&M[0].groups.H2==null&&!ev(after)){const A=clock(M[0].groups,1,prev()?.a>=1020?'晚上':'');const q=sub(p,0,until[1].length);if(ev(q))clause2(q);const x=prev(),y=items.filter(same).filter(v=>v!==x&&v.a!=null).at(-1);if(A&&x){let t=A.t;if(x.a==null&&y){if(t<=y.a)t=Math.min(1439,t+720);x.b=t}else{if(x.a==null)x.a=Math.max(0,t-(x.len||DLEN[x.k]||90));if(t<=x.a&&t+720<=1440)t=Math.min(1439,t+720);if(t>x.a)x.b=t}}else if(A&&/睡/.test(first0.z))pend={a:A.t,b:null};return}
    const go=talk&&M.length===1&&!first0.z.replace(/[^\p{L}\p{N}]/gu,'')&&after.z.match(/^[\s，,]*(?:就|要|会|我们?|大家|一起|准时)*(集合|出发|出门)[\s，,]*$/),gx=go&&prev();
    if(gx&&(gx.a==null||gx.guess)&&!gx.tbd&&!gx.alts&&!/[hf]/.test(gx.k||'')){const A=clock(M[0].groups,1),t=A&&(gx.a==null?pastTense(A.t,A.p,z+gx.n):[A.t,A.t+720].find(t=>Math.abs(t-gx.a)<=240));if(t!=null){gx.a=t;gx.guess=false;if(go[1]!=='集合'&&!gx.act&&!/^爬/.test(simp(gx.n))){gx.dest=gx.n;gx.n='出發去'+gx.n;gx.V=[];gx.k='t';gx.act=true;gx.len=60}else gx.more.unshift(sub(p,z.indexOf(go[1]),z.indexOf(go[1])+2).s);return}}
    if(talk&&M.length===1&&!first0.z.replace(/[^\p{L}\p{N}]/gu,'')&&NOTHING.test(after.z)&&!/出发/.test(after.z)){let x=prev();const g=M[0].groups,A=clock(g,1),B=g.h2!=null||g.H2!=null?clock(g,2,A?.p):null;
      if(!x&&A&&items.length&&items.at(-1).a==null&&!items.at(-1).said){x=items.at(-1);delete x.day;delete x.date;Object.assign(x,cur,{said:true})}
      const near=x&&x.a!=null&&x.guess&&A?[A.t,A.t+720].find(t=>Math.abs(t-x.a)<=240):null,own=NEXT&&!/\ufeff/.test(z)&&!TIME().test(NEXT.z)&&!DAY().test(NEXT.z)&&!/^[\s，,]*(?:就)?(?:在|早上|上午|中午|下午|傍晚|晚上)/.test(NEXT.z)&&(o=>!o.done&&o.E.some(e=>e.sure||e.tbd))(digest(NEXT,talk));
      const came=x&&x.a==null&&/^[\s，,]*(?:就|会|大概|可以)*(?:抵达|到达|到)(?:了|那边|那里)?[\s，,]*$/.test(after.z);
      if(x&&A&&(x.a==null||near!=null)&&(B||!own||came)){x.a=near??pastTense(A.t,A.p,z+x.n+(x.tbd?x.tbd+'吃饭':''));x.guess=false;if(B){let t=B.t;while(t<=x.a&&t+720<1440)t+=720;if(t>x.a)x.b=t}else if(came&&x.act&&/^[搭坐乘开转]/.test(simp(x.n))){const y=items.filter(same).filter(v=>v!==x&&v.a!=null).at(-1);if(!y||y.a<x.a){x.b=x.a;x.a=null}}else if(dur)x.b=x.a+dur;return}}
    const f0=digest(first0,talk);if(!f0.E.length&&(f0.who.length||f0.note.length)){const x=prev();if(x&&OVER.test(trail(lead(after)).z))mix(x,f0);else carry={who:[...(carry?.who||[]),...f0.who],note:[...(carry?.note||[]),...f0.note],bk:f0.bk||carry?.bk||''}}
    let lead0=ev(first0)&&!(talk&&M.length===1&&NOTHING.test(first0.z))?first0:null;
    // 前後都有事情，時間是後面那件的：吃完早餐，十點去赤崁樓
    if(talk&&lead0&&M.length===1&&digest(after,talk).E.some(e=>e.sure)&&digest(drop(first0,/^()[\s，,]*(?:早上|上午|中午|下午|傍晚|晚上)/g),talk).E.some(e=>e.sure)){clause2(first0);lead0=null}
    const nameFirst=lead0&&(M.length>1?!ev(after):true),segs=[];
    M.forEach((m,i)=>{const s=m.index+m[0].length,e=M[i+1]?.index??p.z.length,a=i?sub(p,M[i-1].index+M[i-1][0].length,m.index):first0;segs.push({m,txt:nameFirst&&M.length>1?a:cat(i?pr(''):lead0||pr(''),sub(p,s,e))})});
    const far=talk&&!M[0].groups.p1&&!M[0].groups.px?(first0.z.match(/(早上|上午|中午|下午|傍晚|晚上)[^，,\d]{0,7}$/)||[])[1]:'';
    for(const{m,txt}of segs){const g=m.groups;let A=clock(g,1,m===M[0]?far:''),B=null;
      if(g.hx){const x=clock({p1:g.px,H1:g.hx},1,g.p1);B=A;A=x}else if(g.h2!=null||g.H2!=null)B=clock(g,2,A?.p);
      if(!A)continue;
      // 八點結束
      if(OVER.test(trail(lead(txt)).z)&&!B){const x=prev();if(x){let t=A.t;if(x.a!=null&&t<=x.a&&t+720<1440)t+=720;if(x.a==null)x.a=Math.max(0,t-(x.len||90));if(t>x.a)x.b=t}pend=null;continue}
      if(talk&&A.t<360&&/凌晨|半夜/.test(A.p)&&items.filter(same).filter(x=>x.a!=null).at(-1)?.a>=1080)cur=dayOf({nd:1});
      A.t=pastTense(A.t,A.p,z);if(!B&&/出发/.test(txt.z)&&!trail(lead(txt)).z.replace(/出发/g,'').trim()){add(txt,{a:A.t,b:null},{E:[{n:'出發',V:[],k:'t',note:[],act:1,sure:1,len:30}],who:[],note:[]});continue}
      if(talk&&!B&&/^[\s，,]*(?:我们?)?(?:下班|放学|下课|起床|睡醒)[\s，,]*$/.test(txt.z)){pend={a:A.t,b:null};continue}let b=B?B.t:null;if(b!=null&&b<=A.t)b=b+720>A.t&&b+720<1440?b+720:A.t>=1200?1439:null;if(b==null&&dur)b=Math.min(1439,A.t+dur);
      pend=null;const o=digest(txt,talk);if(!add(txt,{a:A.t,b},o)){pend={a:A.t,b};if(talk&&!o.who.length&&!NOTHING.test(txt.z)&&!txt.z.match(/^[\s，,]*$/)&&trail(lead(txt)).z.length>1)R.left.push(txt.s.trim())}}};
  for(const raw of text.split('\n').map(chain)){const S=simp(raw).match(SPOT);if(S){const i=simp(raw).search(/[:：]/)+1,body=raw.slice(i),n=body.slice(simp(body).indexOf(S[2])).slice(0,S[2].length).trim(),ad=S[3]?raw.slice(simp(raw).lastIndexOf(S[3])).slice(0,S[3].length):'',k=/餐厅|店/.test(S[1])&&S[1]!=='饭店'?'f':S[1]==='咖啡厅'?'c':/住宿|民宿|饭店/.test(S[1])?'h':'';const sp={n,ad,k,after:items.length,cur:{...cur}};if(pend){add(pr(n),{a:pend.a,b:pend.b},{E:[{n,V:[n],k:k||null,note:ad?[ad]:[],sure:1}],who:[],note:[]});pend=null}else spots.push(sp);continue}
    talk=isTalk(simp(raw));dated=!talk&&new RegExp('^[^\\p{L}\\p{N}]*(?:'+DAY().source+')','u').test(simp(raw));let p=tidyTalk(raw,R);if(talk&&CITIES.size)p=drop(p,new RegExp('((?:去|到|抵达|飞到?)(?:'+[...CITIES].join('|')+'))(?=(?:先|再|就|直接|马上)(?:去|到|吃|看|逛))','g'),'，');let last=0;const cuts=[],re=/[。；;!！?？|]|[，、]|,(?!\d{3})|然后|接着|最后(?!一)|之后(?=再?[去到])|再(?=[去到搭])/g;let m;
    while(m=re.exec(p.z)){if(m.index===last&&/[一-龥]/.test(m[0]))continue;cuts.push([last,m.index]);last=/[一-龥]/.test(m[0])?m.index:m.index+m[0].length}
    cuts.push([last,p.z.length]);
    // 「或者是去泡溫泉」自己一段時，接回前一段
    const J=[];for(const[a,b]of cuts){const c=sub(p,a,b);if(!c.z.trim())continue;if(J.length&&/^\s*(?:或者|或是|还是|不然|要不然)/.test(c.z)&&!TIME().test(c.z)&&!DAY().test(c.z))J[J.length-1]=cat(J.at(-1),c);else if(talk&&J.length&&/(?:[去到想要]吃|[去到想要]喝|[要想就先]去|去看|去逛|去买|住在)[\s，,]*$/.test(J.at(-1).z)&&!/^(?:吃完|看完|逛完)/.test(c.z)&&!TIME().test(c.z)&&!DAY().test(c.z))J[J.length-1]=cat(trail0(J.at(-1)),c);else J.push(c)}
    J.forEach((c,i)=>{NEXT=J[i+1]||null;clause(c)});
    // 時間最後才說：「去朋友婚禮，中午十二點」
    if(talk&&pend){const x=prev();if(x&&x.a==null){x.a=pend.a;x.b=pend.b;pend=null}}}
  if(pend){const x=prev();if(x&&x.a==null){x.a=pend.a;x.b=pend.b}}
  // 店家截圖填進還沒決定的那一餐；沒有的話自己成為一站
  for(const s of spots){const x=(s.k==='h'?items.find(x=>x.k==='h'&&x.stay0!==1&&!/[\u4e00-\u9fff]{4}/.test(x.n)):items.find(x=>x.tbd))||(!s.k&&items[s.after-1]?.act&&!items[s.after-1].spot?items[s.after-1]:null);
    if(x){if(x.act&&!x.tbd&&x.k!=='h')x.more.unshift(x.n);Object.assign(x,{n:s.n,V:[s.n],tbd:'',spot:1,ad:s.ad});if(s.k&&x.k!=='h')x.k=s.k}else items.push({...s.cur,n:s.n,V:[s.n],k:s.k||null,more:[],with:[],bk:'',a:null,b:null,ad:s.ad,spot:1,src:''})}
  for(let i=items.length-1;i>=0;i--){const x=items[i],n=simp(x.n);if(x.a==null&&!x.act&&!x.tbd&&n.length<5&&!items.slice(0,i).some(y=>y.day===x.day&&y.date===x.date)){const y=items.slice(i+1).find(y=>y.day===x.day&&y.date===x.date&&simp(y.n).startsWith(n)&&y.n.length>x.n.length);if(y){y.with=[...new Set([...(x.with||[]),...(y.with||[])])];items.splice(i,1)}}}
  // 「Day 2 古都巡禮」是標題：那天另外有寫時間的站，就不當成一站
  for(let i=items.length-1;i>=0;i--){const x=items[i];if(x.head&&items.some(y=>y!==x&&!y.head&&!y.nights&&y.day===x.day&&y.date===x.date)){R.heads.push(x.n);items.splice(i,1)}}
  // 沒說時間的排在前一站之後；沒說結束的抓預設長度，但不壓到下一站
  items.forEach(x=>{x.auto=x.a==null});
  // 連著幾站沒說時間，後面那站有時間：塞得進去才照順序排，塞不下就往前挪、縮短
  items.forEach((x,i)=>{const mate=y=>y.day===x.day&&y.date===x.date,p=items.slice(0,i).filter(mate).at(-1);if(!x.auto||p?.auto&&p.a==null||x.a!=null)return;const G=[];let j=i;for(;j<items.length&&(!mate(items[j])||items[j].auto);j++)if(mate(items[j]))G.push(items[j]);const n=items[j];if(!n)return;
    const len=y=>y.len||(y.tbd?90:DLEN[y.k])||90,sum=G.reduce((v,y)=>v+len(y)+15,0),from=p?(p.b??p.a+len(p)):Math.max(480,Math.min(600,n.a-sum)),room=n.a-from;if(room<30*G.length||from+sum<=n.a&&p)return;const k=Math.min(1,room/sum);let t=from;for(const y of G){y.a=Math.ceil(t/10)*10;t+=(len(y)+15)*k;y.b=Math.max(y.a+20,Math.floor((t-15*k)/10)*10);y.gb=1}});
  items.forEach((x,i)=>{let p=items.slice(0,i).filter(y=>y.day===x.day&&y.date===x.date).at(-1)||null;if(x.a==null&&p&&p.a>=1380&&!x.stay&&(x.date||!ctx.start||x.day+1<ctx.days)){if(x.date)x.date=iso(plus(new Date(x.date+'T00:00:00'),1));else x.day++;x.a=30;p=null}if(x.auto&&!p&&/自然醒/.test(x.n)){x.a=480;x.b=630}if(x.a==null&&x.stay&&!items.slice(i+1).some(y=>y.day===x.day&&y.date===x.date))x.a=Math.max(1200,p?Math.min(1380,p.b+30):0);if(x.a==null&&!x.act&&/夜市|夜景|酒吧|居酒屋/.test(simp(x.n)))x.a=Math.min(1320,Math.max(1110,p?p.b+30:0));if(x.a==null&&x.b!=null&&x.k==='t'&&p&&p.a<x.b-20){if(/集合$/.test(p.n)||p.more?.includes('集合'))p.b=Math.min(p.b,p.a+30);x.a=Math.max(Math.min(p.b,x.b-20),x.b-(x.len||90))}if(x.a==null)x.a=p?Math.min(1380,Math.ceil((p.b+30)/10)*10):x.b!=null?Math.max(0,x.b-(x.len||90)):600;
    const n=items.slice(i+1).find(y=>y.day===x.day&&y.date===x.date&&y.a!=null&&y.a>x.a);x.noEnd=x.b==null||!!x.gb;if(x.b==null){x.b=x.a+(x.len||(x.tbd?90:DLEN[x.k])||90);if(n&&x.b>n.a)x.b=Math.max(x.a+15,n.a)}x.b=Math.min(1439,x.b);
    if(x.tbd)x.n=x.tbd==='餐'?mealAt(x.a,'f').replace('點心','用餐'):x.tbd;x.V||=[];x.note=[...x.more,...(x.with?.length?['和'+x.with.join('、')]:[])].join('，')});
  return R}
