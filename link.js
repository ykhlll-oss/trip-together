/* 揪團走：分享連結。
   行程直接寫在網址 # 後面，瀏覽器不會把 # 後面的內容傳給任何伺服器，所以不用雲端也能分享。
   代價是網址會變長，這個檔案負責把它壓短：先寫成一行一筆的文字，再逐位元預測下一個字，猜得越準就越短。
   格式 2 一旦有人分享出去就不能改，改了舊連結會打不開。要改就另外做格式 3。 */

/* ── 壓縮：做法和 lpaq 一樣，全部用整數計算，每支手機算出來才會一模一樣 ── */
const LKT=[1,2,3,6,10,16,27,45,73,120,194,310,488,747,1101,1546,2047,2549,2994,3348,3607,3785,3901,3975,4022,4050,4068,4079,4085,4089,4092,4093,4094];
const lkSq=d=>{if(d>2047)return 4095;if(d<-2047)return 1;const w=d&127,i=(d>>7)+16;return Math.max(1,(LKT[i]*(128-w)+LKT[i+1]*w+64)>>7)};
const lkSt=new Int16Array(4096);{let p=0;for(let x=-2047;x<=2047;x++)for(const v=lkSq(x);p<=v;p++)lkSt[p]=x;for(;p<4096;p++)lkSt[p]=2047}
const lkRate=Array.from({length:31},(_,n)=>Math.trunc(65536/(n+1.6)));
/* next() 猜下一個位元是 1 的機會（1–4095），learn() 告訴它答案。
   看前面 1、2、3、4、6 個位元組，也看這一行是哪一種、第幾欄、欄裡第幾個字 */
function lkModel(){const B=18,S=1<<B,K=8,N=K+2,P=new Uint16Array(K*S).fill(32768),C=new Uint8Array(K*S),I=new Int32Array(K),H=new Int32Array(K),X=new Int32Array(N),W=new Int32Array(N*96).fill(15000),A=new Uint16Array(256*33),h=[],M=new Int32Array(65536);
  for(let i=0;i<256;i++)for(let j=0;j<33;j++)A[i*33+j]=lkSq((j-16)*128)*16;
  let c=1,pr=2048,w=0,mp=0,ml=0,ai=0,ty=0,col=0,at=0;
  const next=()=>{for(let k=0;k<K;k++){const i=I[k]=k*S+(Math.imul(H[k]^Math.imul(c,0x9E3779B1),0x2545F491)>>>32-B);X[k]=C[i]?lkSt[P[i]>>4]:0}
    let m=0;if(ml>0){const b=h[mp]|256,s=Math.clz32(c)-23;if(b>>s===c)m=Math.min(ml,28)*(b>>s-1&1?64:-64);else ml=0}X[K]=m;X[K+1]=256;
    w=N*(Math.min(col,15)+(ty?16:0)+32*(ml>15?2:ml>0?1:0));let s=0;for(let k=0;k<N;k++)s+=X[k]*W[w+k];pr=lkSq(Math.max(-2047,Math.min(2047,Math.trunc(s/65536))));
    const t=lkSt[pr]+2048,f=t&127;ai=c*33+(t>>7);const q=A[ai]*(128-f)+A[ai+1]*f>>11;ai+=f>>6;return Math.max(1,Math.min(4095,pr+3*q+2>>2))};
  const learn=y=>{const e=((y<<12)-pr)*20,t=y?65535:0;for(let k=0;k<N;k++)W[w+k]+=Math.trunc((X[k]*e+32768)/65536);
    for(let k=0;k<K;k++){const i=I[k],n=C[i];P[i]+=Math.trunc((t-P[i])*lkRate[n]/65536);if(n<30)C[i]=n+1}
    A[ai]+=t-A[ai]>>6;c=c<<1|y;if(c<256)return;
    const b=c&255;c=1;h.push(b);const L=h.length,z=j=>h[L-j]||0;if(b===10)ty=col=at=0;else if(b===9){col++;at=0}else{if(!col&&!at)ty=b;at++}
    if(ml>0&&h[mp]===b){ml++;mp++}else ml=0;const a=z(1),b2=a|z(2)<<8,b3=b2|z(3)<<16,b4=b3|z(4)<<24,g=(Math.imul(b4,0x2F0B4C47)^Math.imul(z(5),0x5bd1e995))>>>16;if(!ml&&M[g]){mp=M[g];while(ml<32&&mp>ml&&h[mp-1-ml]===z(1+ml))ml++}M[g]=L;
    const f=ty*32+col,G=0x9E3779B1;H[0]=a*977+1;H[1]=Math.imul(b2,G)+2;H[2]=Math.imul(b3,G)+3;H[3]=Math.imul(b4,G)+4;H[4]=(Math.imul(b4,G)^Math.imul(z(5)|z(6)<<8,0x5bd1e995))+5;H[5]=Math.imul(f,0x01000193)+6;H[6]=Math.imul(f*256+a,0x01000193)+7;H[7]=Math.imul(f*64+Math.min(at,63),0x5bd1e995)+8;for(let k=0;k<K;k++)H[k]^=H[k]>>>15};
  // 先讀一段範本暖身，短短的行程也猜得準
  for(const b of new TextEncoder().encode(LKPRE()))for(let i=7;i>=0;i--){next();learn(b>>i&1)}
  return{next,learn}}
const lkMid=(l,r,p)=>{const d=r-l;return l+Math.floor(d/4096)*p+Math.floor(d%4096*p/4096)};
function lkEnc(u){const M=lkModel(),o=[];let l=0,r=0xffffffff;
  for(const b of[...u,0])for(let i=7;i>=0;i--){const y=b>>i&1,m=lkMid(l,r,M.next());if(y)r=m;else l=m+1;M.learn(y);while(!((l^r)&0xff000000)){o.push(r>>>24);l=l<<8>>>0;r=(r<<8|255)>>>0}}
  // 收尾只留夠用的位元組
  for(let n=1;n<=4;n++){const s=2**(32-8*n),v=Math.ceil(l/s)*s;if(v+s-1<=r||n===4){for(let i=0;i<n;i++)o.push(Math.floor((n===4?l:v)/2**(24-8*i))&255);break}}return o}
function lkDec(s){const M=lkModel(),o=[];let l=0,r=0xffffffff,x=0,p=0;const more=()=>p<s.length?s[p++]:(p++,0);for(let i=0;i<4;i++)x=(x<<8|more())>>>0;
  for(;;){let b=0;for(let i=0;i<8;i++){const m=lkMid(l,r,M.next()),y=x<=m?1:0;if(y)r=m;else l=m+1;M.learn(y);b=b<<1|y;while(!((l^r)&0xff000000)){l=l<<8>>>0;r=(r<<8|255)>>>0;x=(x<<8|more())>>>0}}
    if(!b)return Uint8Array.from(o);o.push(b);if(o.length>3e5||p>s.length+8)throw 0}}
/* 範本：常見的詞、有名的景點和行程的寫法。和格式 2 綁在一起，一個字都不能改 */
const LKPRE=()=>`d|美食 海鮮 小吃 牛肉麵 咖啡館 休閒農場 料理 中心 專賣店 步道 有限公司 文化 自行車道 博物館 觀光工廠 大飯店 公園 餐廳 民宿 咖啡 夜市 老街 車站 市場 會館 工作室 小吃店 花園 故事館 早午餐 遊客中心 文化園區 汽車旅館 海鮮餐廳 火鍋 燒肉 拉麵 壽司 居酒屋 早餐店 豆花 冰店 飲料店 茶館 烘焙 甜點 百貨 商圈 書店 瀑布 溫泉 海水浴場 燈塔 森林遊樂區 國家風景區 美術館 紀念館 文創園區 國立 森林 農場 牧場 水族館 動物園 遊樂園 觀景台 寺 神社 廟 宮 教堂 天后宮 古蹟 吊橋 碼頭 漁港 機場 高鐵站 火車站 捷運站 轉運站 旅館 飯店 酒店 青年旅館 Hotel Cafe Coffee Restaurant House
d|雲林縣斗六市 新竹縣竹北市 新竹市東區 基隆市中正區 苗栗縣苗栗市 桃園市中壢區 彰化縣彰化市 彰化縣鹿港鎮 嘉義市西區 嘉義市東區 南投縣埔里鎮 南投縣魚池鄉 屏東縣恆春鎮 屏東縣屏東市 澎湖縣馬公市 金門縣金城鎮 台東縣台東市 花蓮縣花蓮市 花蓮縣吉安鄉 宜蘭縣宜蘭市 宜蘭縣羅東鎮 宜蘭縣礁溪鄉 新北市板橋區 新北市淡水區 新北市瑞芳區 高雄市左營區 高雄市前金區 高雄市鹽埕區 高雄市苓雅區 台中市西區 台中市北區 台中市中區 台中市西屯區 台北市中山區 台北市大安區 台北市信義區 台北市中正區 台北市萬華區 台北市士林區 台南市安平區 台南市北區 台南市東區 台南市中西區
d|台灣大道 光明路 更生路 延平路 和平路 共和路 四維路 新生路 大同路 信義路 三民路 博愛路 林森路 成功路 中央路 光復路 仁愛路 忠孝路 文化路 復興路 民生路 民權路 民族路 中興路 中華路 公園路 建國路 自由路 中正路 中山路 忠孝東路四段 南京東路 敦化南路一段 二段 三段 1號 2號 10號 25號 100巷 3樓 1F
t|my2le49mm3dse|台南 3 天 2 夜|tw-tainan|2027-02-14|3|tpc5h5|ja
m|我|m0|0
m|媽媽|m1|0
m|爸爸|m2|0
m|小美|m3|0
i|0|0930|90|a|淺草寺|東京都台東区浅草２丁目３−１|3571480|13979670|0|usbmf||||
i|0|1130|60|f|一蘭 上野店|東京都台東区上野７丁目１−１|-290|-1960|61|gmitq|need
i|0|1400|120|a|東京晴空塔|東京都墨田区押上１丁目１−２|-185|3361|c2|2gq11|done
i|0|1530|60|s|心齋橋筋商店街|大阪府大阪市中央区心斎橋筋２丁目|-104000|-430900|i3|oax8c
i|0|1700|90|a|清水寺|京都府京都市東山区清水１丁目２９４|32270|28370|iv|6dftk
i|0|1900|90|f|廣藏市場|서울특별시 종로구 창경궁로 88|257500|-878200|ow|s7n0v
i|0|1000|120|a|大皇宮|Na Phra Lan Rd, Phra Nakhon, Bangkok 10200|-2382000|-2650800|ux|e1u86
i|1|0900|90|a|太魯閣國家公園|花蓮縣秀林鄉富世村291號|1040800|2113000|10y|zw1fh
i|1|1100|60|a|日月潭|南投縣魚池鄉中山路599號|-29500|-70400|11q|hyk0p
i|1|1200|60|f|宮原眼科|台中市中區中山路20號|27300|-22800|16z|lq8ms|||記得先訂位
i|1|1400|90|a|國立自然科學博物館|台中市北區館前路1號|2000|-1760|17r|3sr80
i|1|1530|60|s|草悟道|台中市西區|-900|-250|1ds|pmyfb
i|1|1800|90|f|逢甲夜市|台中市西屯區文華路|2640|-1660|1jt|bh5mm|||帶現金
i|1|1500|30|h|台中大飯店|台中市中區自由路二段1號|-3900|3350|1kl|tjo7u|done|1
i|2|0930|60|a|國立故宮博物院|台北市士林區至善路二段221號|94600|86200|1pu|xbctx
i|2|1130|60|f|鼎泰豐 信義店|台北市大安區信義路二段194號|-6890|-1870|1qm|fdvf5|need
i|2|1300|60|s|誠品生活松菸店|台北市信義區菸廠路88號|1110|3190|1vq|k30zd
i|2|1430|90|a|台北101觀景台|台北市信義區信義路五段7號|-1080|300|1zz|8wq2r|need|||信義路口 14:15
i|2|1830|120|f|士林夜市|台北市士林區基河路101號|5440|-3990|20k|0v7hc
i|3|0900|60|a|赤崁樓|台南市中西區民族路二段212號|-209080|-132200|24d|u5xap|||停車場在後面|台南火車站前站 08:30
i|3|1030|45|c|孔廟旁冰店|台南市中西區府前路一段122號|-820|80|26s|9jt4e
i|3|1130|60|f|國華街小吃|台南市中西區國華街三段|650|-450|28f|m1c6k|||早點去排隊
i|3|1330|90|a|安平古堡|台南市安平區國勝路82號|390|-3760|2a7|yq83n
i|3|1500|30|h|安平老街民宿|台南市安平區延平街60號|-20|100|2bz|d72lw|need|1
i|3|1700|60|a|漁光島|台南市安平區漁光路|-1900|-900|2dm|r4gv0
i|3|1830|90|f|花園夜市|台南市北區海安路三段533號|3090|4490|2f1|6kzs9
e|晚餐|1200|TWD|0|0123|5k|5k|7fk2p
e|計程車|350|TWD|1|0123|9c|9c|q08ds
e|民宿|3600|TWD|0|0123|b1|b1|z4m1c
e|門票|2000|JPY|2|0123|c4|c4|35xvd
p|證件・護照|p0|0
p|手機與充電器|p1|0
p|行動電源|p2|0
p|健保卡|p3|0
p|常備藥|p4|0
p|換洗衣物|p5|0
p|雨具|p6|0
p|盥洗用品|p7|0
p|現金|p8|0
p|信用卡|p9|0
`.replaceAll('|','\t');

/* ── 行程寫成文字：一行一筆，欄位用定位字元隔開，沒看過的欄位用 JSON 放在最後 ── */
const LKL={i:'items',e:'exp',m:'members',p:'pack'};
const lkQ=s=>String(s).replace(/[\\\n\t]/g,c=>c==='\\'?'\\\\':c==='\n'?'\\n':'\\t').replaceAll('\0','');
const lkU=s=>s.replace(/\\(.)/g,(_,c)=>c==='n'?'\n':c==='t'?'\t':c);
function lkText(t){const U=[];for(const k of Object.values(LKL))for(const x of t[k])if(x.u>0)U.push(x.u);if(t.u>0)U.push(t.u);
  const b=U.length?Math.floor(U.reduce((a,c)=>Math.min(a,c))/1000):0,s=u=>(Math.floor(u/1000)-b).toString(36),mi=new Map(t.members.map((m,i)=>[m.id,i])),out=[];
  // take：拿走認得的欄位，剩下的留在 r，最後用 JSON 寫
  const line=(ty,x,f)=>{const r={...x},take=(k,ok)=>{const v=r[k];if(v===undefined||v===null||!ok(v)){if(v===null)delete r[k];return''}delete r[k];return v},S=k=>take(k,v=>typeof v==='string'),N=k=>take(k,Number.isFinite),T=k=>{const v=take(k,v=>v>0);return v===''?'':s(v)};
    const a=[ty,...f({S,N,T,take,r})];a.push(Object.keys(r).length?JSON.stringify(r):'');const q=a.map(lkQ);while(q.at(-1)==='')q.pop();out.push(q.join('\t'))};
  const obj=v=>v&&typeof v==='object'&&!Array.isArray(v),J=v=>v===''||!Object.keys(v).length?'':JSON.stringify(v);
  const {items,exp,members,pack,...head}=t;line('t',head,({S,N,T,take})=>[S('id'),S('name'),S('city'),S('start'),N('days'),b.toString(36),T('u'),J(take('dc',obj)),J(take('rate',obj))]);
  const gone=(ty,x)=>x.del?(line('x',{id:x.id,u:x.u},({S,T})=>[ty,S('id'),T('u')]),1):0;
  for(const m of members)line('m',m,({S,T})=>[S('n'),S('id'),T('u')]);
  let la=0,lo=0;const hh=/^\d\d:\d\d$/;
  for(const x of[...items].sort((a,b)=>(a.day||0)-(b.day||0)||String(a.t1||'').localeCompare(String(b.t1||''))))gone('i',x)||line('i',x,({S,N,T,take,r})=>{const day=N('day'),t=hh.test(r.t1)&&hh.test(r.t2)?[r.t1.replace(':',''),mins(r.t2)-mins(r.t1)]:['',''];if(t[0]){delete r.t1;delete r.t2}
    let y='',z='';if(Number.isFinite(r.lat)&&Number.isFinite(r.lon)){const p=Math.round(r.lat*1e5),q=Math.round(r.lon*1e5);y=p-la;z=q-lo;la=p;lo=q;delete r.lat;delete r.lon}
    return[day,...t,S('k'),S('n'),S('ad'),y,z,T('u'),S('id'),S('bk'),N('nights'),S('note'),S('meet')]});
  for(const e of exp)gone('e',e)||line('e',e,({S,N,T,take})=>{const w=take('by',v=>mi.get(v)<36),f=take('for',v=>Array.isArray(v)&&v.length&&v.every(i=>mi.get(i)<36)),d=i=>mi.get(i).toString(36);return[S('n'),N('amt'),S('cur'),w===''?'':d(w),f===''?'':f.map(d).join(''),T('at'),T('u'),S('id')]});
  for(const p of pack)gone('p',p)||line('p',p,({S,N,T,take})=>[S('n'),S('id'),T('u'),take('ok',v=>v===1||v===true)?1:'']);
  return out.join('\n')+'\n'}
function lkRead(s){const out=[],saved=[];let t=null,b=0,la=0,lo=0;const num=v=>v===''||v===undefined?undefined:+v,D=v=>v?(parseInt(v,36)+b)*1000:v===''||v===undefined?undefined:0,hm2=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  const mk=(o,rest)=>{for(const k in o)if(o[k]===undefined)delete o[k];return rest?Object.assign(o,JSON.parse(rest)):o},str=v=>v||undefined;
  for(const l of s.split('\n')){if(!l)continue;const[ty,...f]=l.split('\t').map(lkU);
    if(ty==='t'){b=parseInt(f[5]||'0',36);la=lo=0;t=mk({id:f[0],name:f[1]||'',city:f[2],start:f[3],days:num(f[4]),u:D(f[6]),dc:f[7]?JSON.parse(f[7]):{},rate:f[8]?JSON.parse(f[8]):{},items:[],exp:[],members:[],pack:[]},f[9]);out.push(t)}
    else if(ty==='s')saved.push(JSON.parse(f[0]));else if(!t)throw 0;
    else if(ty==='x'){if(LKL[f[0]])t[LKL[f[0]]].push(mk({id:f[1],del:1,u:D(f[2])}))}
    else if(ty==='m')t.members.push(mk({id:f[1],n:f[0]||'',u:D(f[2])},f[3]));
    else if(ty==='i'){const p=f[6]!==''&&f[6]!==undefined;if(p){la+=+f[6];lo+=+f[7]}const m=f[1]?+f[1].slice(0,2)*60+ +f[1].slice(2):0;t.items.push(mk({id:f[9],n:f[4]||'',day:num(f[0]),t1:f[1]?hm2(m):undefined,t2:f[1]?hm2(m+ +f[2]):undefined,k:str(f[3]),u:D(f[8]),lat:p?la/1e5:undefined,lon:p?lo/1e5:undefined,ad:str(f[5]),bk:str(f[10]),nights:num(f[11]),note:str(f[12]),meet:str(f[13])},f[14]))}
    else if(ty==='e'){const M=i=>t.members[parseInt(i,36)]?.id;t.exp.push(mk({id:f[7],n:f[0]||'',amt:num(f[1]),cur:str(f[2]),by:f[3]?M(f[3]):undefined,for:f[4]?[...f[4]].map(M):undefined,at:D(f[5]),u:D(f[6])},f[8]))}
    else if(ty==='p')t.pack.push(mk({id:f[1],n:f[0]||'',u:D(f[2]),ok:f[3]?1:undefined},f[4]))}
  return{trips:out,saved}}

/* ── 連結 ── */
const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.slice(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
// 檢查碼：連結被聊天軟體截斷時要認得出來
const lkSum=u=>{let h=0x811c9dc5;for(const b of u)h=Math.imul(h^b,0x01000193);return(h^h>>>16)&65535};
const packText=s=>{const u=new TextEncoder().encode(s),c=lkSum(u);return'2'+b64([c>>8,c&255,...lkEnc(u)])};
const packTrip=t=>packText(lkText(t));
const packAll=(trips,saved)=>packText(trips.map(lkText).join('')+saved.map(x=>'s\t'+lkQ(JSON.stringify(x))+'\n').join(''));
function readPack(s){const u=unb64(s.slice(1)),d=lkDec(u.subarray(2));if(lkSum(d)!==(u[0]<<8|u[1]))throw 0;return lkRead(new TextDecoder().decode(d))}
/* 貼上的可能是連結、代碼，或整段訊息。舊連結（0、1 開頭）也要能開 */
const findCode=s=>{s=s.trim();const m=s.match(/#[tc]=([\w-]+)/)||s.match(/JTZS?:([\w-]+)/)||s.match(/^([\w-]{40,})$/);if(!m)throw 0;return m[1]};
async function unpackAll(s){s=findCode(s);if(s[0]==='2')return readPack(s);const u=unb64(s.slice(1)),v=s[0]==='1'?new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()):u,d=JSON.parse(new TextDecoder().decode(v));return Array.isArray(d.saved)?{trips:[],saved:d.saved}:{trips:[d],saved:[]}}
async function unpack(s){const t=(await unpackAll(s)).trips[0];if(!okTrip(t))throw 0;return t}
