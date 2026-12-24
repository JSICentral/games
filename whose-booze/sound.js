// Chip sounds and an original pub jig, all made on the fly with Web Audio.
const SND=(()=>{let ac,out,mus,on=true,timer,next=0,pos=0;
const f=n=>440*2**((n-69)/12);
function tone(n,t,d,type='square',v=.12,to=out,slide){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f(n),t);
  if(slide!=null)o.frequency.exponentialRampToValueAtTime(f(slide),t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(to);o.start(t);o.stop(t+d+.02)}
let nb;function noise(t,d,v,hp,to=out){if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const a=nb.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
  const s=ac.createBufferSource(),g=ac.createGain(),q=ac.createBiquadFilter();s.buffer=nb;q.type='highpass';q.frequency.value=hp;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(q).connect(g).connect(to);s.start(t,Math.random()*.5,d)}
// 6/8 jig in D, 8 bars of 6
const TUNE=[74,78,81,83,81,78, 74,78,81,86,85,83, 76,79,83,85,83,79, 81,83,81,79,78,76,
            74,78,81,83,81,78, 86,85,83,81,78,74, 79,83,79,78,81,78, 76,79,76,74,0,69];
const ROOT=[38,38,40,45,38,35,43,38],ST=.145;
function sched(){while(next<ac.currentTime+.25){const s=pos%48,b=ROOT[s/6|0],n=TUNE[s],rep=(pos/48|0)%2;
  if(n){tone(n+(rep?12:0)-(rep?0:0),next,.15,'square',rep?.045:.07,mus);tone(n-12,next,.12,'triangle',.08,mus)}
  if(s%6==0)tone(b,next,.24,'triangle',.24,mus);if(s%6==3)tone(b+12,next,.16,'triangle',.18,mus);
  if(s%3==2){tone(b+19,next,.07,'square',.03,mus);noise(next,.04,.05,6000,mus)}if(s%6==0)noise(next,.06,.07,1500,mus);next+=ST;pos++}}
const go=fn=>(...a)=>{if(ac&&on)fn(ac.currentTime,...a)};
return{unlock(){if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();out=ac.createGain();out.gain.value=on?.8:0;const c=ac.createDynamicsCompressor();out.connect(c).connect(ac.destination);mus=ac.createGain();mus.connect(out)}if(ac.state!=='running')ac.resume()},
music(p){if(!ac)return;if(p&&!timer){next=ac.currentTime+.05;pos=0;mus.gain.setValueAtTime(1,ac.currentTime);timer=setInterval(sched,60)}
  if(!p&&timer){clearInterval(timer);timer=0;mus.gain.setTargetAtTime(0,ac.currentTime,.05)}},
toggle(){on=!on;if(out)out.gain.value=on?.8:0;return on},
tick:go((t,i)=>{tone([62,66,69,74,69,66][i%6]+(i%12>5?5:0),t,.05,'square',.045);if(i%3==0)tone(38,t,.09,'triangle',.2)}),
stop:go(t=>{tone(86,t,.3,'square',.09);tone(81,t,.3,'triangle',.18);noise(t,.05,.12,3000)}),
count:go((t,n)=>tone(n?69:81,t,n?.16:.4,'square',.13)),
deal:go(t=>[62,66,69,74].forEach((n,i)=>tone(n,t+i*.07,.12,'square',.08))),
hit:go(t=>{tone(93,t,.12,'square',.1);noise(t,.12,.12,2500)}),
lose:go(t=>{tone(55,t,.45,'sawtooth',.14,out,34);for(let i=0;i<5;i++)noise(t+i*.05,.12,.2/(i+1),3500);[98,103,95].forEach((n,i)=>tone(n,t+.04+i*.05,.12,'triangle',.08))}),
win:go(t=>[74,78,81,86,81,86,90].forEach((n,i)=>{tone(n,t+i*.09,.16,'square',.09);tone(n-24,t+i*.09,.16,'triangle',.16)})),
over:go(t=>[74,74,78,81,0,78,81,86,86,90].forEach((n,i)=>{if(n){tone(n,t+i*.13,.22,'square',.09);tone(n-7,t+i*.13,.2,'square',.05);tone(n-24,t+i*.13,.22,'triangle',.18)}}))}})();
