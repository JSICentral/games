// Networking. Each device shares one small object of absolute state; the host's object holds the whole game.
// On claude.ai it uses the artifact's live rooms. Anywhere else (GitHub Pages) it uses PeerJS, phone to phone.
const NET=(()=>{
const clean=d=>d&&typeof d==='object'?d:{};
async function roomNet(code,host,onPeers,onLost){
  const room=await window.claude.use('room');if(!room)throw Error('ONLINE PLAY IS NOT AVAILABLE HERE. SIGN IN TO CLAUDE, OR ASK FOR AN INVITE.');
  const r=await room.join('wb-'+code.toLowerCase());
  const me=()=>(r.peers().find(p=>p.sameTab)||{}).peer;
  r.onPeers(c=>onPeers(c.peers.filter(p=>!p.sameTab).map(p=>({id:p.peer,d:clean(p.presence)}))),()=>onLost());
  return{id:me,set:o=>r.presence(o).catch(()=>{}),leave:()=>r.leave().catch(()=>{})}}
const lib=()=>window.Peer?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');
  s.src=window.PEER_LIB||'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';s.onload=ok;s.onerror=()=>no(Error('COULD NOT LOAD THE NETWORK CODE'));document.head.append(s)});
async function peerNet(code,host,onPeers,onLost){
  await lib();const pre='jsi-whosebooze-',opt=window.PEER_OPT||{};
  const peer=host?new Peer(pre+code.toLowerCase(),opt):new Peer(opt);
  const links=new Map();let mine={},gone=false;
  const tell=()=>onPeers([...links].filter(([,l])=>Date.now()-l.at<5000).map(([id,l])=>({id,d:l.d})));
  const wire=c=>{c.on('open',()=>{links.set(c.peer,{c,d:{},at:Date.now()});c.send(mine);tell()});
    c.on('data',d=>{const l=links.get(c.peer);if(l){l.at=Date.now();if(d!==0){l.d=clean(d);tell()}}});
    c.on('close',()=>{links.delete(c.peer);tell()})};
  // a phone that dies never says goodbye, so everyone pings and silent links drop out
  const beat=setInterval(()=>{for(const l of links.values())try{l.c.send(0)}catch(e){}tell()},1200);
  await new Promise((ok,no)=>{const t=setTimeout(()=>no(Error('NO ANSWER FROM THE NETWORK. TRY AGAIN.')),15000);
    peer.on('open',()=>{clearTimeout(t);ok()});
    peer.on('error',e=>{clearTimeout(t);no(Error(e.type==='unavailable-id'?'THAT CODE IS TAKEN. TRY AGAIN.':'COULD NOT CONNECT. TRY AGAIN.'));if(e.type==='peer-unavailable')onLost('NO GAME WITH THAT CODE')})});
  peer.on('disconnected',()=>{if(!gone)setTimeout(()=>{try{!gone&&peer.reconnect()}catch(e){}},1000)});
  if(host)peer.on('connection',wire);else wire(peer.connect(pre+code.toLowerCase(),{reliable:true}));
  return{id:()=>peer.id,set:o=>{mine={...mine,...o};for(const l of links.values())try{l.c.send(mine)}catch(e){}},leave:()=>{gone=true;clearInterval(beat);peer.destroy()}}}
return{open:(...a)=>window.claude&&window.claude.use?roomNet(...a):peerNet(...a),inClaude:()=>!!(window.claude&&window.claude.use)}})();
