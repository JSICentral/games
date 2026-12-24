{
// ---------- rules, easy to tweak ----------
const DN=5, // drinks in play, taken from the top of the list in art.js: 5 for testing, 10 for the full game
  LIVES=3,WIN=5,MAXP=3,SPIN=3000,HOLD=1000,CY=SPIN+HOLD,FR=100,DEAL=2300,COUNT=3000,RESULT=3000,GAP=400,
  BIAS=.4; // chance that a stop is somebody's drink
const COL=['#e8323c','#ffb52e','#2f9bff'],KEYS=['KeyA','Space','KeyL'],KN=['A','SPACE','L'];
const $=s=>document.querySelector(s),now=()=>performance.now(),rnd=n=>Math.random()*n|0;
const name=(s,d)=>(typeof s==='string'?s:'').toUpperCase().replace(/[^A-Z0-9 !?.-]/g,'').trim().slice(0,8)||d;
let S=null,start=0,host=true,net=null,mine=[],lock=[0,0,0],candidates=[],decide=0,cpu=[],tapN=0,peersNow=[],seqs=[],lastF=-1,lastC=-1,code='',lostAt=0,seen=[],flash=[];
const store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};

// ---------- host: owns the game ----------
const alive=()=>S.p.filter(p=>!p.o);
const push=()=>{S.v++;S.t=now()-start;if(net)net.set({s:JSON.parse(JSON.stringify(S))});render()};
const phase=ph=>{S.ph=ph;S.e++;start=now();candidates=[];decide=0;cpu=[];push()};
const mk=(id,n,c)=>({id,n,c:c?1:0,l:LIVES,s:0,d:0,o:0,k:0,m:'',mt:0});
function begin(){S.p.forEach(p=>Object.assign(p,{l:LIVES,s:0,o:0,m:''}));S.r=0;S.w=null;round()}
function round(){S.r++;S.w=null;S.p.forEach(p=>{p.d=rnd(DN);p.m=''});
  const theirs=alive().map(p=>p.d);let last=-1;S.f=[];
  for(let i=0;i<30;i++){let d;do d=Math.random()<BIAS?theirs[rnd(theirs.length)]:rnd(DN);while(d===last&&(theirs.length<1||Math.random()<.95));if(d===last)d=(d+1)%DN;S.f.push(last=d)}
  phase('deal')}
function lose(p,m){p.l--;p.m=m;p.mt++;if(p.l<=0){p.l=0;p.o=1;p.m='out'}
  if(alive().length<2)finish(S.p.indexOf(alive()[0]));else push()}
function finish(i){S.w={i,ms:S.w?S.w.ms:0,d:0};phase('over')}
function apply(i,t){const p=S.p[i];if(S.ph!=='play'||t.e!==S.e||p.o)return;
  const cur=(now()-start)/CY|0;
  if(t.hit){if(S.f[t.i]!==p.d||Math.abs(cur-t.i)>1||!(t.ms>=0&&t.ms<=HOLD)||candidates.some(c=>c.i===i))return;
    candidates.push({i,ms:t.ms});p.m='hit';p.mt++;
    const all=alive().filter(q=>q.d===p.d);
    if(all.length===candidates.length||!net)settle();else if(!decide){decide=now()+GAP;push()}}
  else{if(candidates.some(c=>S.p[c.i].d===p.d))return;lose(p,t.late?'late':'wrong')}}
function settle(){candidates.sort((a,b)=>a.ms-b.ms);const c=candidates[0];S.p[c.i].s++;S.w={i:c.i,ms:Math.round(c.ms),d:S.p[c.i].d,tie:candidates.length>1?1:0};phase('result')}
function hostTick(){if(!S||!host)return;
  if(net){let ch=0;S.p.forEach(p=>{if(p.id==='host')return;const q=peersNow.find(x=>x.id===p.id);
      if(q){p.gone=0;const a=q.d.tap;if(a&&a.k!==p.k&&S.ph==='play'){p.k=a.k;apply(S.p.indexOf(p),a)}}
      else if(!p.gone)p.gone=now();else if(now()-p.gone>6000&&!p.o&&S.ph!=='lobby'&&S.ph!=='over'){p.o=1;p.l=0;p.m='gone';p.mt++;ch=1}});
    if(S.ph==='lobby'||S.ph==='over'){const ps=S.p.filter(p=>p.id==='host'||peersNow.some(x=>x.id===p.id));
      for(const q of peersNow)if(q.d.n&&ps.length<MAXP&&!ps.some(p=>p.id===q.id)&&S.ph==='lobby')ps.push(mk(q.id,name(q.d.n,(ps.length+1)+'UP')));
      if(S.ph==='lobby'&&ps.length!==S.p.length){S.p=ps;push()}}
    if(ch){if(alive().length<2)return finish(S.p.indexOf(alive()[0]));push()}}
  const t=now()-start; // read after the taps above, which can start a new phase
  if(S.ph==='deal'&&t>DEAL+COUNT)phase('play');
  else if(S.ph==='play'){if(decide&&now()>decide)return settle();
    const i=t/CY|0,o=t%CY;if(i>=S.f.length)return round();
    S.p.forEach((p,n)=>{if(!p.c||p.o)return;if(!cpu[n]||cpu[n].i!==i){const m=S.f[i]===p.d;cpu[n]={i,m,at:SPIN+(m?(Math.random()<.12?1100:380+Math.random()*560):(Math.random()<.05?450:9e9))}}
      if(o>=cpu[n].at||(cpu[n].m&&cpu[n].at>CY&&o>CY-60)){const c=cpu[n];c.at=9e9;c.m=0;const ms=o-SPIN;apply(n,S.f[i]===p.d&&ms<900?{e:S.e,i,ms,hit:1}:{e:S.e,i,late:S.f[i]===p.d})}})}
  else if(S.ph==='result'&&t>RESULT){const w=S.w.i;S.p[w].s>=WIN?finish(w):round()}}
setInterval(hostTick,40);

// ---------- everyone: timing, buttons ----------
function seq(i){if(!seqs[i]){let v=S.f[i-1]??0,h=S.r*7919+i*104729+13;const prev=v,end=S.f[i],a=[],n=SPIN/FR;
  for(let k=0;k<n;k++){h=(h*1103515245+12345)&0x7fffffff;let x=(v+1+(h>>8)%(DN-1))%DN;if(k===n-1)while(x===end||x===v)x=(x+1)%DN;a.push(v=x)}seqs[i]=a}return seqs[i]}
function press(n){if(!S||S.ph!=='play'||!S.p[n]||S.p[n].o||S.p[n].c)return;const T=now();if(T<lock[n])return;
  const t=T-start,i=Math.min(S.f.length-1,t/CY|0),o=t%CY,d=S.p[n].d,hit=o>=SPIN&&S.f[i]===d;
  const late=!hit&&o<900&&i>0&&S.f[i-1]===d;lock[n]=T+(hit?1500:900);
  const tap={k:++tapN,e:S.e,i,hit:hit?1:0,late:late?1:0,ms:hit?o-SPIN:0};
  if(hit)SND.hit();flash[n]=T;if(host)apply(n,tap);else net.set({tap})}
function receive(s){if(!s||typeof s!=='object'||!Array.isArray(s.p)||s.p.length>MAXP||!Array.isArray(s.f))return;
  if(S&&s.v===S.v&&s.g===S.g)return;const fresh=!S||s.e!==S.e||s.g!==S.g;
  s.p.forEach((p,i)=>{p.n=name(p.n,(i+1)+'UP');p.d=Math.min(9,Math.max(0,p.d|0));p.l=Math.min(LIVES,Math.max(0,p.l|0));p.s|=0});s.f=s.f.map(x=>Math.min(9,Math.max(0,x|0)));
  if(fresh)start=now()-Math.min(1e6,Math.max(0,+s.t||0));S=s;mine=[s.p.findIndex(p=>p.id===net.id())];render()}

// ---------- drawing ----------
const draw=(c,d)=>{if(c.dataset.d==d)return;c.dataset.d=d;const g=c.getContext('2d');g.clearRect(0,0,SW,SH);if(d>=0)g.drawImage(SPRITES[d],0,0)};
const cards=[0,1,2].map(i=>{const b=document.createElement('button');b.className='card';b.id='p'+(i+1);b.style.setProperty('--c',COL[i]);
  b.innerHTML=`<span class="msg"></span><canvas width="${SW}" height="${SH}"></canvas><span class="plate"><b></b><span class="lives"></span><i></i></span><span class="btn"></span>`;
  b.addEventListener('pointerdown',e=>{e.preventDefault();if(net||mine.length===1)press(mine[0]);else press(i)});$('#cards').append(b);return b});
$('#cards').addEventListener('pointerdown',e=>{if(e.target.id==='cards'&&mine.length===1)press(mine[0])});
addEventListener('keydown',e=>{if(e.repeat||/INPUT/.test(e.target.tagName)||!S)return;const k=KEYS.indexOf(e.code);
  if(k<0||S.ph!=='play')return;e.preventDefault();if(mine.length===1)press(mine[0]);else press(k)});
const MSG={late:'TOO LATE!',wrong:'NOT YOURS!',out:'BARRED!',gone:'GONE HOME',hit:'CHEERS!'};
let shownE='';
function render(){if(!S)return;const key=S.g+'.'+S.e;
  if(key!==shownE){shownE=key;seqs=[];lastF=lastC=-1;if(S.ph==='deal'){seen=S.p.map(p=>p.mt);lock=[0,0,0];SND.deal()}
    if(S.ph==='result')SND.win();if(S.ph==='over')SND.over()}
  document.body.dataset.ph=S.ph;SND.music(S.ph==='lobby'||S.ph==='over'&&0);
  S.p.forEach((p,i)=>{if((seen[i]??p.mt)!==p.mt&&['late','wrong','out','gone'].includes(p.m)){SND.lose();const c=cards[i];c.classList.remove('shake');void c.offsetWidth;c.classList.add('shake')}seen[i]=p.mt});
  $('#cards').dataset.n=S.p.length;
  cards.forEach((c,i)=>{const p=S.p[i];c.hidden=!p;if(!p)return;draw(c.querySelector('canvas'),S.ph==='lobby'?-1:p.d);
    c.classList.toggle('out',!!p.o);c.classList.toggle('me',mine.length===1&&mine[0]===i&&S.p.length>1);
    c.classList.toggle('won',!!S.w&&S.w.i===i);
    c.querySelector('b').textContent=p.n;c.querySelector('.msg').textContent=S.w&&S.w.i===i?'CHEERS!':MSG[p.m]||'';
    c.querySelector('.msg').dataset.m=S.w&&S.w.i===i?'hit':p.m;
    c.querySelector('.lives').innerHTML='<u></u>'.repeat(p.l)+'<u class="e"></u>'.repeat(LIVES-p.l);
    c.querySelector('i').textContent=p.s+'/'+WIN;c.setAttribute('aria-label',p.n+', '+DRINKS[p.d]+', '+p.l+' lives');
    c.querySelector('.btn').textContent=p.c?'CPU':matchMedia('(hover:hover)').matches?(mine.length===1?'SPACE':KN[i]):'HIT!'});
  const lob=S.ph==='lobby',ov=S.ph==='over';
  if(lob)show('lobby');else if(ov)setTimeout(()=>{if(S&&S.ph==='over')show('over')},1400);else show('');
  if(lob){$('#code').textContent=code;$('#who').textContent=S.p.map((p,i)=>(i+1)+'UP '+p.n).join('   ');$('#go').hidden=!host;$('#go').disabled=S.p.length<2;
    $('#lobmsg').textContent=S.p.length<2?'WAITING FOR ANOTHER DRINKER...':host?'READY WHEN YOU ARE':'WAITING FOR THE HOST TO START...'}
  if(ov&&S.w){const w=S.p[S.w.i];$('#champ').textContent=w?w.n+' WINS!':'LAST ORDERS!';draw($('#champd'),w?w.d:0);
    $('#overmsg').textContent=w&&w.s>=WIN?WIN+' DRINKS SUNK. SAME AGAIN?':'LAST ONE STANDING. SAME AGAIN?';$('#again').hidden=!host;$('#overwait').hidden=host}}
function frame(){requestAnimationFrame(frame);if(!S)return;const t=now()-start,win=$('#win');let d=-1,big='',cap='',stop=0;
  if(S.ph==='deal'){if(t<DEAL)cap=mine.length===1?'YOUR BOOZE: '+DRINKS[(S.p[mine[0]]||S.p[0]).d]:'CHECK YOUR BOOZE!';
    else{const c=3-((t-DEAL)/1000|0);big=c>0?c:'';cap='GET READY';if(c!==lastC&&c>0){lastC=c;SND.count(1)}}}
  else if(S.ph==='play'){const i=Math.min(S.f.length-1,t/CY|0),o=t%CY;let F;
    if(o>=SPIN){d=S.f[i];F=i*100+99;stop=1;cap=DRINKS[d]}else{const k=o/FR|0;d=seq(i)[k];F=i*100+k;cap='WHOSE BOOZE?'}
    if(F!==lastF){lastF=F;stop?SND.stop():SND.tick(F)}}
  else if(S.ph==='result'){d=S.w.d;stop=1;const w=S.p[S.w.i];cap=(w?w.n:'')+(S.w.tie?' WAS QUICKEST: ':' SINKS IT: ')+(S.w.ms/1000).toFixed(2)+' SEC'}
  else if(S.ph==='over'){const w=S.p[S.w.i];d=w?w.d:-1;stop=1;cap='TIME AT THE BAR!'}
  draw($('#spin'),d);if($('#big').textContent!=big)$('#big').textContent=big;if($('#cap').textContent!==cap)$('#cap').textContent=cap;win.classList.toggle('stop',!!stop);
  cards.forEach((c,i)=>c.classList.toggle('down',T(flash[i])));
  if(net&&!host){if(peersNow.some(p=>p.d.s))lostAt=0;else if(!lostAt)lostAt=now();else if(now()-lostAt>6000)quit('THE HOST HAS LEFT THE PUB')}}
const T=x=>!!x&&now()-x<160;requestAnimationFrame(frame);

// ---------- menus ----------
function show(id){for(const s of document.querySelectorAll('.screen'))s.hidden=s.id!==id;document.body.classList.toggle('menu',!!id)}
const state=()=>({g:Math.random().toString(36).slice(2,8),v:0,e:0,ph:'lobby',r:0,f:[],p:[],w:null,t:0});
const pname=()=>{const n=name($('#name').value,'');store.set('wb-name',n);return n};
function local(n,bots){host=true;net=null;S=state();const me=pname();for(let i=0;i<n;i++)S.p.push(mk('l'+i,bots&&i?['','BAZ','SHAZ'][i]:(i||!bots?(i+1)+'UP':me||'1UP'),bots&&i));mine=bots?[0]:[...Array(n).keys()];SND.music(false);begin()}
const note=m=>{$('#note').textContent=m||''};
async function online(asHost){const want=$('#join').value.toUpperCase().replace(/[^A-Z]/g,'');
  if(!asHost&&want.length!==4)return note('TYPE THE 4 LETTER CODE FIRST');
  code=asHost?Array.from({length:4},()=>'BCDFGHJKLMNPRSTVWXZ'[rnd(19)]).join(''):want;note('CONNECTING...');busy(true);peersNow=[];lostAt=0;
  let found=false;const mineTry=online.n=(online.n||0)+1;
  try{const n=await NET.open(code,asHost,ps=>{if(online.n!==mineTry)return;peersNow=ps;if(!asHost&&net){const h=ps.find(p=>p.d.s&&p.d.s.p);if(h){const s=JSON.parse(JSON.stringify(h.d.s));
        if(!found){if(s.ph!=='lobby'&&!s.p.some(p=>p.id===net.id()))return quit('THAT GAME HAS ALREADY STARTED');found=true;busy(false);note('')}
        if(s.ph==='lobby'&&s.p.length>=MAXP&&!s.p.some(p=>p.id===net.id()))return quit('THAT TABLE IS FULL');receive(s)}}},m=>{if(online.n===mineTry)quit(m||'CONNECTION LOST')});
    if(online.n!==mineTry)return n.leave();net=n;host=asHost;
    if(asHost){busy(false);note('');S=state();S.p=[mk('host',pname()||'1UP')];mine=[0];start=now();push()}
    else{net.set({n:pname()||'GUEST'});setTimeout(()=>{if(!found&&net===n)quit('NO GAME WITH THAT CODE')},12000)}
  }catch(e){if(online.n===mineTry){net=null;busy(false);note(e.message&&e.message===e.message.toUpperCase()?e.message:'COULD NOT CONNECT. TRY AGAIN.')}}}
const busy=b=>document.querySelectorAll('#title button').forEach(x=>x.disabled=b);
function quit(m){online.n=(online.n||0)+1;if(net)net.leave();net=null;S=null;host=true;mine=[];peersNow=[];busy(false);note(m);document.body.dataset.ph='title';shownE='';show('title');SND.music(true)}
const click=(s,f)=>$(s).addEventListener('click',()=>{SND.unlock();f()});
click('#bots',()=>local(3,true));click('#two',()=>local(2));click('#three',()=>local(3));click('#create',()=>online(true));click('#dojoin',()=>online(false));
click('#go',()=>{if(S&&host&&S.p.length>1)begin()});click('#again',()=>{if(!S||!host)return;if(net){S.p=S.p.filter(p=>p.id==='host'||peersNow.some(q=>q.id===p.id));S.p.forEach(p=>{p.l=LIVES;p.s=0;p.o=0;p.m=''});if(S.p.length<2)return phase('lobby')}begin()});
click('#leave1',()=>quit());click('#leave2',()=>quit());click('#x',()=>quit());
click('#snd',()=>{$('#snd').textContent='SOUND '+(SND.toggle()?'ON':'OFF')});
addEventListener('pointerdown',()=>{SND.unlock();if(!S)SND.music(true)});
$('#name').value=store.get('wb-name')||'';if(NET.inClaude())$('#sharetip').hidden=false;
$('#parade').append(...[...SPRITES,...SPRITES].map(s=>{const c=document.createElement('canvas');c.width=SW;c.height=SH;c.getContext('2d').drawImage(s,0,0);return c}));

// ---------- the pub, painted at low resolution ----------
function pub(){const c=$('#bg'),W=c.width=Math.ceil(innerWidth/3),H=c.height=Math.ceil(innerHeight/3),g=c.getContext('2d');let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  const dith=(x0,y0,w,h,cols)=>{const im=g.createImageData(w,h);const C=cols.map(h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)));for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=Math.min(C.length-1,Math.max(0,Math.floor(y/h*(C.length-1)+BAYER[(y&3)*4+(x&3)]/16)));im.data.set([...C[i],255],(y*w+x)*4)}g.putImageData(im,x0,y0)};
  const bar=H*.66|0;dith(0,0,W,bar,['#0a2a24','#0e3a2e','#14513a','#1d6844']);
  g.fillStyle='rgba(0,0,0,.16)';for(let x=0;x<W;x+=22)g.fillRect(x,0,11,bar);
  for(const y of[bar*.52|0,bar*.94|0]){for(let x=3;x<W;){const w=5+r()*5|0,h=17+r()*13|0,k=['#7a2a1c','#2f6e3a','#b8862c','#33507e','#6a2f58','#a8b8ac'][r()*6|0];g.globalAlpha=.62;g.fillStyle=k;g.fillRect(x,y-h*.68|0,w,h*.68+1|0);g.fillRect(x+w/2-1|0,y-h,2,h);g.fillStyle='#fff1cf';g.fillRect(x+1,y-h*.42|0,w-2,4);g.globalAlpha=.4;g.fillRect(x+1,y-h*.64|0,1,h*.5);g.globalAlpha=1;x+=w+2+(r()<.15?8:0)}
    g.fillStyle='#8a4a22';g.fillRect(0,y,W,2);g.fillStyle='#3a1a10';g.fillRect(0,y+2,W,3)}
  dith(0,bar,W,5,['#ffd58a','#c8742c','#7a3a18']);dith(0,bar+5,W,H-bar-5,['#6a2c16','#4e1e10','#34120c','#200a08']);
  g.fillStyle='rgba(0,0,0,.22)';for(let i=0;i<W*H/500;i++)g.fillRect(r()*W,bar+7+r()*(H-bar),6+r()*24,1);
  g.fillStyle='#ffcf66';g.fillRect(0,bar+12,W,1);g.fillStyle='#a8651e';g.fillRect(0,bar+13,W,2)}
pub();addEventListener('resize',pub);
window.WB={get S(){return S},press,get start(){return start},get t(){return now()-start}};
show('title');
}
