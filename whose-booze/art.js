// Whose Booze? - pixel art. Every glass is shaded row by row from a profile, dithered to a few shades.
const SW=48,SH=64,BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const DRINKS=['STOUT','LAGER','ESPRESSO MARTINI','BLUE LAGOON','RED WINE','WHISKY','CHAMPAGNE','TEQUILA SUNRISE','CIDER AND BLACK','ABSINTHE'];
const SPRITES=(()=>{
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function sprite(spec){
  const c=document.createElement('canvas');c.width=SW;c.height=SH;
  const g=c.getContext('2d'),im=g.createImageData(SW,SH),D=im.data,cx=spec.cx||24;
  const put=(x,y,col,a=1)=>{x|=0;y|=0;if(x<0||y<0||x>=SW||y>=SH)return;const o=(y*SW+x)*4,A=D[o+3]?1:0;
    for(let i=0;i<3;i++)D[o+i]=A?D[o+i]*(1-a)+col[i]*a:col[i];D[o+3]=255};
  const P=spec.glass,hw=y=>{if(y<P[0][0]||y>P[P.length-1][0])return 0;for(let i=1;i<P.length;i++)if(y<=P[i][0]){
    let t=(y-P[i-1][0])/(P[i][0]-P[i-1][0]);t=t*t*(3-2*t)*.5+t*.5;return P[i-1][1]+(P[i][1]-P[i-1][1])*t}return 0};
  const lit=(u,x,y,n=6)=>{let l=.18+.82*Math.max(0,Math.cos((u+.32)*1.45));if(Math.abs(u+.55)<.1)l+=.35;
    return Math.min(1.25,Math.floor(l*n+BAYER[(y&3)*4+(x&3)]/16)/n)};
  const tone=(col,l)=>l<=1?mix(mix(col,[10,6,30],.72),col,l):mix(col,[255,255,255],(l-1)*2);
  const api={put,hw,cx,hex,
    disc(x,y,r,col,ry=r){for(let j=-ry;j<=ry;j++)for(let i=-r;i<=r;i++)if(i*i/(r*r+.3)+j*j/(ry*ry+.3)<=1)put(x+i,y+j,tone(hex(col),lit((i+j*.6)/r*.8,x+i,y+j)))},
    line(x0,y0,x1,y1,col,w=1){const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));for(let i=0;i<=n;i++)for(let k=0;k<w;k++)
      put(x0+(x1-x0)*i/n+k,y0+(y1-y0)*i/n,hex(col).map(v=>k?v*.7:v))},
    ice(x,y,s){for(let j=0;j<s;j++)for(let i=0;i<s;i++){const e=!i||!j||i==s-1||j==s-1;put(x+i+(j>>2),y+j,e?[255,255,255]:[205,238,250],e?.85:.45)}},
    citrus(x,y,r,rind,flesh){for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const d=Math.hypot(i,j);if(d>r+.3)continue;
      const a=((Math.atan2(j,i)+7)*6/6.283)%1;put(x+i,y+j,hex(d>r-1?rind:d>r-2||a<.16?'#fffbd0':flesh))}}};
  spec.before&&spec.before(api);
  const pale=hex('#a9d3d8');
  for(let y=P[0][0];y<=P[P.length-1][0];y++){const w=hw(y);
    for(let x=Math.ceil(-w);x<=w;x++){const u=w?x/w:0,X=cx+x,l=lit(u,X,y);
      const inL=y>=spec.top&&y<=spec.bot&&Math.abs(x)<=w-(spec.wall||1);
      if(!inL){put(X,y,tone(pale,l),D[((y*SW+X)*4)+3]?.35:1);continue}
      let col;const hd=spec.head||0;
      if(y<spec.top+hd)col=hex(spec.foam);
      else{const t=(y-spec.top-hd)/Math.max(1,spec.bot-spec.top-hd)*(spec.liq.length-1),i=Math.min(spec.liq.length-2,t|0);
        col=mix(hex(spec.liq[i]),hex(spec.liq[i+1]),Math.min(1,Math.max(0,t-i+(BAYER[(y&3)*4+(X&3)]/16-.5)*.25)))}
      put(X,y,tone(col,spec.dark&&y>=spec.top+hd?l*.9+.1:Math.max(.25,l)))}}
  // rim and liquid surface
  const ell=(y,w,ry,col,fill)=>{for(let j=-ry;j<=ry;j++)for(let i=-Math.ceil(w);i<=w;i++){const d=i*i/(w*w)+j*j/((ry+.4)**2);if(d<=1&&(fill||d>.62))put(cx+i,y+j,col,fill||1)}};
  if(!spec.flat){if(spec.top>P[0][0]+1)ell(spec.top,hw(spec.top)-1,1.5,mix(hex(spec.head?spec.foam:spec.liq[0]),[255,255,255],.35),1);
    ell(P[0][0],hw(P[0][0]),2,[232,250,250])}
  spec.after&&spec.after(api);
  // dark outline
  const src=new Uint8ClampedArray(D);
  for(let y=0;y<SH;y++)for(let x=0;x<SW;x++){const o=(y*SW+x)*4;if(src[o+3])continue;
    if([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>{const X=x+a,Y=y+b;return X>=0&&Y>=0&&X<SW&&Y<SH&&src[(Y*SW+X)*4+3]})){D[o]=14;D[o+1]=8;D[o+2]=16;D[o+3]=255}}
  g.putImageData(im,0,0);return c}
const JSI=['1110111011100','0100100001000','0100111001000','0100001001000','1100111011100'];
return [
 {glass:[[5,14],[14,15],[27,14],[44,10],[56,11],[61,12]],top:5,bot:57,head:9,foam:'#fbe8c4',liq:['#4a2416','#2a1510','#24110e'],dark:1,flat:1,
  after(a){const r=['111','010','010','010','110'],s=['111','100','111','001','111'],i=['111','010','010','010','111'];
   [r,s,i].forEach((G,n)=>G.forEach((row,y)=>[...row].forEach((b,x)=>b==='1'&&a.put(18+n*4+x,24+y,[255,205,90]))))}},
 {glass:[[10,13],[30,14],[58,14],[61,13]],cx:20,top:10,bot:56,head:10,foam:'#fffdf0',liq:['#ffce3a','#ffb515','#f08c0a'],flat:1,wall:2,
  before(a){for(let y=20;y<=48;y++)for(let x=30;x<46;x++){const d=((x-32)/11)**2+((y-34)/14)**2;if(d<1&&d>.42)a.put(x,y,x>40?[120,170,180]:[205,236,238])}},
  after(a){for(let y=25;y<54;y+=9)for(let x=11;x<31;x+=9)a.disc(x,y,2.5,'#fff0a0');a.disc(10,9,3,'#fffdf0');a.disc(18,8,4,'#fffdf0');a.disc(27,9,4,'#fffdf0')}},
 {glass:[[12,21],[14,20],[37,2],[40,1.2],[55,1.2],[58,9],[61,11]],top:16,bot:36,head:3,foam:'#e8c090',liq:['#8a4a22','#5a2a12'],
  after(a){[[18,16],[24,18],[29,15]].forEach(([x,y])=>{a.disc(x,y,2.5,'#6b3216',1.5);a.line(x-1,y,x+1,y,'#1c0a04')})}},
 {glass:[[14,14],[58,13],[61,13]],top:20,bot:56,liq:['#8a3ce0','#4a5cf0','#18b8f0','#30f0f0'],
  after(a){a.ice(15,30,10);a.ice(25,39,10);a.line(33,2,22,54,'#ff5aa8',2);a.citrus(38,15,8,'#3faa28','#b8ee4a')}},
 {glass:[[7,11],[20,16],[30,13],[37,3],[40,1.2],[55,1.2],[58,9],[61,11]],top:18,bot:36,liq:['#d8143c','#a00a2c','#6a0420']},
 {glass:[[27,17],[57,15],[61,15]],top:37,bot:55,liq:['#ffb02e','#e87a10','#b84a08'],wall:2,after(a){a.ice(12,33,12);a.ice(25,37,11)}},
 {glass:[[3,6],[14,8],[34,6],[42,1.5],[55,1.2],[58,8],[61,10]],top:9,bot:40,head:2,foam:'#fffbe0',liq:['#fff0a0','#ffe070','#f0c040'],
  after(a){[[22,36],[25,31],[21,27],[26,23],[23,19],[25,15],[21,14]].forEach(([x,y])=>a.put(x,y,[255,255,255]))}},
 {glass:[[12,13],[24,10],[38,13],[50,5],[54,3],[58,9],[61,11]],top:16,bot:51,liq:['#ffd030','#ff9a20','#ff4a20','#e01030'],
  after(a){a.line(14,2,22,40,'#fff2f2',2);for(let y=0;y<8;y++)for(let x=-y*1.6;x<=y*1.6;x++)a.put(35+x,3+y,((x+20)/4|0)%2?[255,80,150]:[255,220,60]);a.line(35,11,31,26,'#c08a50');
   a.disc(15,11,3,'#f01030');a.line(15,8,18,4,'#4a9030')}},
 {glass:[[6,15],[56,11],[61,11]],top:6,bot:57,head:7,foam:'#ffb8dc',liq:['#c01878','#8a0c60','#5a0648'],flat:1},
 {glass:[[24,10],[36,10],[45,4],[49,3],[54,3],[58,9],[61,10]],top:29,bot:46,liq:['#c8ff50','#60e030','#18a020'],
  after(a){a.line(8,21,40,21,'#d8dce8',2);a.line(8,22,40,22,'#8088a0');a.disc(24,16,3.5,'#ffffff');for(let i=0;i<5;i++)a.put(20+i*2,23,[60,60,80])}}
].map(sprite)})();
