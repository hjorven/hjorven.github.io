{
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const DPR=Math.min(devicePixelRatio||1,2);
const LIME='#d7ff3c',PALE='#eef7c9';

/* ---------- content ---------- */
const BUILD=[
  ['Browser games','I','Play without installing. Low-poly 3D strategy against the AI, in hotseat or online, in a browser tab.','hex'],
  ['Websites','II','Small sites, one idea each: a binary clock, a full-screen ticker, a wallpaper gallery. Static and framework-free.','grid'],
  ['Apps','III','iPhone and Android. SwiftUI built on GitHub Actions and installed via SideStore, Kotlin with Jetpack Compose.','phone'],
  ['Tools','IV','A browser editor that turns images into 1-bit dither and ASCII art.','dots']
];
const GLYPH={
  hex:'<path d="M50 6 88 28v44L50 94 12 72V28Z"/><path d="M50 30 69 41v22L50 74 31 63V41Z"/>',
  grid:'<path d="M10 10h80v80H10zM10 37h80M10 63h80M37 10v80M63 10v80"/>',
  phone:'<rect x="26" y="8" width="48" height="84" rx="10"/><path d="M42 80h16"/>',
  dots:'<circle cx="25" cy="25" r="9"/><circle cx="55" cy="25" r="6"/><circle cx="80" cy="25" r="3"/><circle cx="25" cy="55" r="6"/><circle cx="55" cy="55" r="3"/><circle cx="25" cy="82" r="3"/>'
};
document.getElementById('tiles').innerHTML=BUILD.map(b=>`<li class="tile"><div>
  <div class="f a"><div class="k"><span>${b[1]}</span><span>&#8594;</span></div><svg class="glyph" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GLYPH[b[3]]}</svg><h3 class="d">${b[0]}</h3></div>
  <div class="f b"><p>${b[2]}</p><div class="k"><span>${b[0]}</span><span>${b[1]}</span></div></div></div></li>`).join('');

const marq=document.getElementById('marq');
const names=['Poly Battle','Binary Clock','Du bleibst','Satisfactory','Listening Stats','Dither Workshop','Wallpapers'];
marq.innerHTML=Array(3).fill(names.map(n=>`<span>${n}</span><i></i>`).join('')).join('');

/* ---------- commands: tabs, copy ---------- */
const cmd=document.getElementById('cmd');
document.querySelectorAll('.tabs button').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('.tabs button').forEach(o=>o.setAttribute('aria-pressed',o===b));
  cmd.textContent=b.dataset.cmd;
}));
function copyText(t){
  if(navigator.clipboard&&window.isSecureContext)return navigator.clipboard.writeText(t);
  const a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.position='fixed';a.style.opacity='0';
  document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}a.remove();
  return ok?Promise.resolve():Promise.reject();
}
document.querySelectorAll('.copy').forEach(b=>b.addEventListener('click',()=>{
  const t=b.parentElement.querySelector('code').textContent;
  copyText(t).then(()=>{b.textContent='Copied'},()=>{b.textContent='Select it'}).finally(()=>setTimeout(()=>{b.textContent='Copy'},1600));
}));

/* ---------- index filter ---------- */
const rows=[...document.querySelectorAll('.werke li')];
document.querySelectorAll('.filters button').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('.filters button').forEach(o=>o.setAttribute('aria-pressed',o===b));
  rows.forEach(r=>{r.hidden=b.dataset.f!=='all'&&r.dataset.k!==b.dataset.f});
}));
// a link to #n4 (or any row) opens that row
function openRow(){const el=location.hash&&document.getElementById(location.hash.slice(1));if(el&&el.matches('.werke li')){el.hidden=false;el.querySelector('details').open=true}}
addEventListener('hashchange',openRow);openRow();
document.querySelectorAll('a[href^="#n"]').forEach(a=>a.addEventListener('click',()=>setTimeout(openRow,0)));

/* ---------- binary clock ---------- */
const bin=document.getElementById('bin'),read=document.getElementById('read');
const MAXB=[2,4,3,4,3,4]; // bits per digit: H tens, H ones, M tens, M ones, S tens, S ones
bin.innerHTML=MAXB.map(n=>`<div class="col">${Array.from({length:4},(_,i)=>`<i class="${i<n?'':'off'}"></i>`).join('')}</div>`).join('');
const cols=[...bin.children];
function tick(){
  const d=new Date(),s=[d.getHours(),d.getMinutes(),d.getSeconds()].map(v=>String(v).padStart(2,'0')).join('');
  [...s].forEach((ch,c)=>{const v=+ch;[...cols[c].children].forEach((dot,b)=>{if(b<MAXB[c])dot.classList.toggle('on',!!(v>>b&1))})});
  read.textContent=`${s.slice(0,2)}:${s.slice(2,4)}:${s.slice(4)}`;
}
tick();setInterval(tick,1000);

/* ---------- signature drawing ---------- */
function drawSig(svg,dur){
  const ps=[...svg.querySelectorAll('path')];
  const lens=ps.map(p=>p.getTotalLength());
  const total=lens.reduce((a,b)=>a+b,0);
  let acc=0;
  ps.forEach((p,i)=>{
    const L=lens[i];p.style.strokeDasharray=L;p.style.strokeDashoffset=RM?0:L;
    if(RM)return;
    const d=dur*L/total,delay=dur*acc/total;acc+=L;
    p.animate([{strokeDashoffset:L},{strokeDashoffset:0}],{duration:d,delay,fill:'forwards',easing:'linear'});
  });
}
const sigHero=document.getElementById('sigHero'),sigFoot=document.getElementById('sigFoot');
document.fonts.ready.then(()=>setTimeout(()=>drawSig(sigHero,1700),250));
sigFoot.querySelectorAll('path').forEach(p=>{const L=p.getTotalLength();p.style.strokeDasharray=L;p.style.strokeDashoffset=RM?0:L});

/* ---------- reveal on scroll ---------- */
const seen=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;e.target.classList.add('in-view');if(e.target===sigFoot)drawSig(sigFoot,1900);seen.unobserve(e.target)}),{threshold:.25});
document.querySelectorAll('.rv,.note,.card,#sigFoot').forEach(el=>seen.observe(el));

/* ---------- noise + contours ---------- */
function hash(x,y){const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
function vnoise(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  const a=hash(xi,yi),b=hash(xi+1,yi),c=hash(xi,yi+1),d=hash(xi+1,yi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function fbm(x,y){return vnoise(x,y)*.6+vnoise(x*2.1,y*2.1)*.28+vnoise(x*4.3,y*4.3)*.12}
// marching squares over a field of (nx+1)x(ny+1) values, cell size cs
function contours(ctx,F,nx,ny,cs,levels,ox=0,oy=0){
  ctx.beginPath();
  for(const lv of levels){
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const a=F[j*(nx+1)+i],b=F[j*(nx+1)+i+1],c=F[(j+1)*(nx+1)+i+1],d=F[(j+1)*(nx+1)+i];
      const k=(a>lv?8:0)|(b>lv?4:0)|(c>lv?2:0)|(d>lv?1:0);
      if(k===0||k===15)continue;
      const x=ox+i*cs,y=oy+j*cs;
      const T=[x+cs*(lv-a)/(b-a),y],R=[x+cs,y+cs*(lv-b)/(c-b)],B=[x+cs*(lv-d)/(c-d),y+cs],L=[x,y+cs*(lv-a)/(d-a)];
      const seg=(p,q)=>{ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1])};
      switch(k){case 1:case 14:seg(L,B);break;case 2:case 13:seg(B,R);break;case 3:case 12:seg(L,R);break;case 4:case 11:seg(T,R);break;
        case 5:seg(L,T);seg(B,R);break;case 6:case 9:seg(T,B);break;case 7:case 8:seg(L,T);break;case 10:seg(T,R);seg(L,B);break}
    }
  }
  ctx.stroke();
}
function size(c){const r=c.getBoundingClientRect();const w=Math.max(1,Math.round(r.width*DPR)),h=Math.max(1,Math.round(r.height*DPR));if(c.width!==w||c.height!==h){c.width=w;c.height=h}return [w,h]}

/* ---------- hero: contours + trail ---------- */
const topo=document.getElementById('topo'),tctx=topo.getContext('2d');
const trail=document.getElementById('trail'),rctx=trail.getContext('2d');
const hero=document.querySelector('.hero');
let pts=[],pointer=null;
function releasePointer(){pointer=null;if(pts.length)pts[pts.length-1].gap=true}
function insideHero(e){const r=hero.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom}
function onPointer(e){
  if(e.pointerType&&e.pointerType!=='mouse'&&e.pointerType!=='pen')return;
  if(!insideHero(e)||e.type==='pointerleave'||e.type==='pointercancel'){releasePointer();return}
  const r=hero.getBoundingClientRect();pointer={x:e.clientX-r.left,y:e.clientY-r.top};
}
['pointermove','pointerdown','pointerup','pointerover'].forEach(t=>addEventListener(t,onPointer,{passive:true}));
['pointerleave','pointercancel'].forEach(t=>addEventListener(t,releasePointer,{passive:true}));
addEventListener('blur',releasePointer);
addEventListener('mouseout',e=>{if(e.relatedTarget==null)releasePointer()},{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)releasePointer()});
document.addEventListener('mouseleave',releasePointer,{passive:true});
function drawTopo(t){
  const [w,h]=size(topo);tctx.clearRect(0,0,w,h);
  const cs=Math.round(14*DPR),nx=Math.ceil(w/cs),ny=Math.ceil(h/cs),F=new Float32Array((nx+1)*(ny+1));
  const sc=3.2/Math.max(w,h)*DPR;
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)F[j*(nx+1)+i]=fbm(i*cs*sc/DPR+t*.03,j*cs*sc/DPR+4.7);
  tctx.strokeStyle='rgba(215,255,60,.2)';tctx.lineWidth=1.1*DPR;
  const lv=[];for(let k=.18;k<.86;k+=.045)lv.push(k);
  contours(tctx,F,nx,ny,cs,lv);
}
function drawTrail(){
  const [w,h]=size(trail);rctx.clearRect(0,0,w,h);
  const p=pointer;
  if(p){
    const r=hero.getBoundingClientRect();
    if(p.x>=0&&p.x<=r.width&&p.y>=0&&p.y<=r.height){
      const last=pts[pts.length-1],dist=last?Math.hypot(p.x-last.x,p.y-last.y):Infinity;
      if(!last||dist>1.5){const br=!last||!!last.gap||dist>120;if(last)last.gap=false;pts.push({x:p.x,y:p.y,life:1,break:br})}
    }else releasePointer();
  }
  for(let i=pts.length-1;i>=0;i--){pts[i].life-=.04;if(pts[i].life<=0)pts.splice(i,1)}
  rctx.fillStyle=LIME;rctx.strokeStyle=LIME;rctx.lineCap='round';
  const R=Math.max(28,Math.min(w,h)/DPR*.065);
  for(let i=0;i<pts.length;i++){
    const q=pts[i],rad=R*Math.pow(Math.max(0,q.life),.7);
    rctx.beginPath();rctx.arc(q.x*DPR,q.y*DPR,rad*DPR,0,7);rctx.fill();
    if(i&&!q.break){const o=pts[i-1];rctx.lineWidth=2*rad*DPR;rctx.beginPath();rctx.moveTo(o.x*DPR,o.y*DPR);rctx.lineTo(q.x*DPR,q.y*DPR);rctx.stroke()}
  }
}

/* ---------- tiny flat-shaded 3D for Poly Battle ---------- */
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},cen=P=>{const c=[0,0,0];P.forEach(p=>{c[0]+=p[0];c[1]+=p[1];c[2]+=p[2]});return c.map(v=>v/P.length)};
function obj(list,kind){const oc=cen([].concat(...list));return {c:oc,faces:list.map(P=>{let n=norm(cross(sub(P[1],P[0]),sub(P[2],P[0])));const fc=cen(P);if(dot(n,sub(fc,oc))<0){P=P.slice().reverse();n=n.map(v=>-v)}return {P,n,c:fc,k:kind(n)}})}}
const ring=(x,z,r,y,n=6,rot=Math.PI/6)=>Array.from({length:n},(_,i)=>[x+Math.cos(rot+i*2*Math.PI/n)*r,y,z+Math.sin(rot+i*2*Math.PI/n)*r]);
function prism(x,z,r,y0,y1){const T=ring(x,z,r,y1),B=ring(x,z,r,y0),f=[T,B.slice().reverse()];for(let i=0;i<6;i++){const j=(i+1)%6;f.push([B[i],B[j],T[j],T[i]])}return obj(f,n=>n[1]>.9?1:0)}
function cone(x,z,r,y0,h,n=5){const B=ring(x,z,r,y0,n,.3),A=[x,y0+h,z],f=[B.slice()];for(let i=0;i<n;i++)f.push([B[i],B[(i+1)%n],A]);return obj(f,()=>2)}
function rot(p,ay,ax){const ca=Math.cos(ay),sa=Math.sin(ay),ct=Math.cos(ax),st=Math.sin(ax),x=p[0]*ca+p[2]*sa,z=-p[0]*sa+p[2]*ca;return [x,p[1]*ct-z*st,p[1]*st+z*ct]}
const LIGHT=norm([-.5,.85,.6]);
function render(ctx,objs,ay,ax,s,cx,cy){
  objs.map(o=>({o,d:rot(o.c,ay,ax)[2]})).sort((a,b)=>a.d-b.d).forEach(({o})=>{
    o.faces.map(f=>({f,n:rot(f.n,ay,ax)})).filter(q=>q.n[2]>.001).map(q=>({...q,d:rot(q.f.c,ay,ax)[2]})).sort((a,b)=>a.d-b.d).forEach(({f,n})=>{
      const l=Math.max(0,dot(n,LIGHT));ctx.beginPath();
      f.P.forEach((p,i)=>{const r=rot(p,ay,ax);i?ctx.lineTo(cx+r[0]*s,cy-r[1]*s):ctx.moveTo(cx+r[0]*s,cy-r[1]*s)});ctx.closePath();
      ctx.fillStyle=f.k===1?(l>.8?LIME:'#a9c92f'):f.k===2?(l>.6?PALE:l>.3?'#7f8f3c':'#2b3122'):(l>.4?'#262b1f':'#161912');
      ctx.fill();ctx.strokeStyle='#0c0e0a';ctx.lineWidth=1.4*DPR;ctx.stroke();
    });
  });
}
const HEX=[];{const R=2;for(let q=-R;q<=R;q++)for(let r=-R;r<=R;r++){if(Math.abs(-q-r)>R)continue;HEX.push({x:Math.sqrt(3)*(q+r/2)*.5,z:1.5*r*.5,ph:q*1.7+r*2.3,m:hash(q,r)})}}

/* ---------- card drawings ---------- */
function vPoly(c,t){
  const ctx=c.getContext('2d'),[w,h]=size(c);ctx.clearRect(0,0,w,h);
  const objs=[];
  for(const m of HEX){const hh=.06+.16*(.5+.5*Math.sin(t*.9+m.ph));objs.push(prism(m.x,m.z,.48,-.15,hh));
    if(m.m>.72)objs.push(cone(m.x,m.z,.22,hh,.5));else if(m.m<.18){objs.push(cone(m.x-.12,m.z,.1,hh,.32,6));objs.push(cone(m.x+.13,m.z+.08,.09,hh,.26,6))}}
  render(ctx,objs,t*.12+.5,.68,Math.min(w,h)*.21,w/2,h*.52);
}
// three picture frames, each one a slowly drifting contour map
function vWalls(c,t){
  const ctx=c.getContext('2d'),[w,h]=size(c);ctx.clearRect(0,0,w,h);
  const fh=Math.min(h*.56,w*.4),fw=fh*.72,gap=fw*.16,y0=h*.42-fh/2,cs=Math.max(4,Math.round(fw/22));
  for(let k=0;k<3;k++){
    const x0=w/2+(k-1)*(fw+gap)-fw/2,lift=k===1?-fh*.05:0,yy=y0+lift;
    ctx.save();ctx.beginPath();ctx.roundRect(x0,yy,fw,fh,8*DPR);ctx.clip();
    ctx.fillStyle=k===1?'#1d2117':'#161912';ctx.fillRect(x0,yy,fw,fh);
    const nx=Math.ceil(fw/cs),ny=Math.ceil(fh/cs),F=new Float32Array((nx+1)*(ny+1));
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)F[j*(nx+1)+i]=fbm(i*.11+k*7+t*.05,j*.11+k*3.3);
    ctx.strokeStyle=k===1?LIME:'rgba(215,255,60,.5)';ctx.lineWidth=1.1*DPR;
    const lv=[];for(let v=.2;v<.85;v+=.06)lv.push(v);
    contours(ctx,F,nx,ny,cs,lv,x0,yy);
    ctx.restore();
    ctx.strokeStyle=PALE;ctx.lineWidth=1.6*DPR;ctx.beginPath();ctx.roundRect(x0,yy,fw,fh,8*DPR);ctx.stroke();
  }
  // shelf
  ctx.fillStyle=LIME;ctx.fillRect(w*.12,y0+fh+fh*.06,w*.76,2*DPR);
}
// a 1-bit sphere: Bayer-dithered shading, the light circles around
const BAYER=[0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21].map(v=>(v+.5)/64);
function vDither(c,t){
  const ctx=c.getContext('2d'),[w,h]=size(c);ctx.clearRect(0,0,w,h);
  const px=Math.max(3,Math.round(4*DPR)),gw=Math.ceil(w/px),gh=Math.ceil(h/px);
  const cx=gw/2,cy=gh*.46,R=Math.min(gw,gh)*.34,L=norm([Math.cos(t*.5),.55,Math.sin(t*.5)+.6]);
  ctx.fillStyle=LIME;
  for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){
    const dx=(i-cx)/R,dy=(j-cy)/R,r2=dx*dx+dy*dy;let v;
    if(r2<1){const nz=Math.sqrt(1-r2);v=Math.max(0,dx*L[0]-dy*L[1]+nz*L[2])*.95+.04}
    else{const sy=(j-cy-R*1.02)/(R*.16),sx=(i-cx+L[0]*R*.5)/(R*1.05),sh=sx*sx+sy*sy;v=sh<1?.5*(1-sh):0}
    if(v>BAYER[(j&7)*8+(i&7)])ctx.fillRect(i*px,j*px,px-(px>4?1:0),px-(px>4?1:0));
  }
}
// power graph of a factory: produced vs used, with the fuse line
const POW=Array.from({length:400},(_,i)=>.55+.18*Math.sin(i*.07)+.1*Math.sin(i*.23+1)+.06*Math.sin(i*.9));
function vPower(c,t){
  const ctx=c.getContext('2d'),[w,h]=size(c);ctx.clearRect(0,0,w,h);
  const top=h*.16,bot=h*.8,H=bot-top,step=6*DPR,n=Math.ceil(w/step)+2,s=t*6,o=(s%1)*step,s0=Math.floor(s);
  ctx.strokeStyle='rgba(215,255,60,.12)';ctx.lineWidth=DPR;
  for(let k=0;k<=4;k++){const y=top+H*k/4;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
  // capacity
  const cap=top+H*.12;ctx.setLineDash([6*DPR,6*DPR]);ctx.strokeStyle=PALE;ctx.beginPath();ctx.moveTo(0,cap);ctx.lineTo(w,cap);ctx.stroke();ctx.setLineDash([]);
  // usage area
  ctx.beginPath();ctx.moveTo(-o,bot);
  for(let i=0;i<n;i++){const v=POW[(s0+i)%POW.length];ctx.lineTo(i*step-o,bot-v*H)}
  ctx.lineTo((n-1)*step-o,bot);ctx.closePath();ctx.fillStyle='rgba(215,255,60,.14)';ctx.fill();
  ctx.beginPath();for(let i=0;i<n;i++){const v=POW[(s0+i)%POW.length];i?ctx.lineTo(i*step-o,bot-v*H):ctx.moveTo(-o,bot-v*H)}
  ctx.strokeStyle=LIME;ctx.lineWidth=2*DPR;ctx.stroke();
  // current value dot
  const xi=Math.floor(n*.75),v=POW[(s0+xi)%POW.length],x=xi*step-o,y=bot-v*H;
  ctx.fillStyle=PALE;ctx.fillRect(x,top,1.5*DPR,H);
  ctx.fillStyle=LIME;ctx.beginPath();ctx.arc(x,y,6*DPR,0,7);ctx.fill();
  const fs=Math.round(Math.max(16,Math.min(28,w/DPR/18))*DPR);
  ctx.font=`900 ${fs}px Mona, Impact, sans-serif`;ctx.fillStyle=LIME;ctx.textBaseline='top';
  const label=`${Math.round(v*1200)} MW`,lw=ctx.measureText(label).width;
  ctx.fillText(label,x-lw-12*DPR,bot-fs-10*DPR);
  ctx.fillRect(0,bot+5*DPR,w,1.5*DPR);
}
const VIS={poly:vPoly,walls:vWalls,dither:vDither,power:vPower};
const visEls=[...document.querySelectorAll('canvas[data-vis]')],live=new Set();
const vio=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting?live.add(e.target):live.delete(e.target)),{rootMargin:'80px'});
visEls.forEach(c=>vio.observe(c));
if(RM)document.fonts.ready.then(()=>visEls.forEach(c=>VIS[c.dataset.vis](c,3)));
if(RM)addEventListener('resize',()=>visEls.forEach(c=>VIS[c.dataset.vis](c,3)));

/* ---------- nav shows the current section ---------- */
const navA=[...document.querySelectorAll('.bar nav a')];
const secIO=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;navA.forEach(a=>a.toggleAttribute('aria-current',a.getAttribute('href')==='#'+e.target.id))}),{rootMargin:'-45% 0px -50% 0px'});
['featured','index','build','faq','contact'].forEach(id=>secIO.observe(document.getElementById(id)));
secIO.observe(hero);

/* ---------- loop ---------- */
let heroOn=true,lastTopo=-1,mx=0;
new IntersectionObserver(es=>{heroOn=es[0].isIntersecting}).observe(hero);
if(RM)addEventListener('resize',()=>drawTopo(0));
function frame(now){
  const t=now/1000;
  if(heroOn){
    if(!RM||lastTopo<0){if(now-lastTopo>80){drawTopo(RM?0:t);lastTopo=now}}
    drawTrail();
  }
  if(!RM){mx-=.6;const half=marq.scrollWidth/3;if(-mx>half)mx+=half;marq.style.transform=`translateX(${mx}px)`}
  if(!RM)for(const c of live)VIS[c.dataset.vis](c,t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
}
