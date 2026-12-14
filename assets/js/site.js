{
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const DPR=Math.min(devicePixelRatio||1,2);

/* ---------- signature: drawn once in the hero, once when the footer comes into view ---------- */
function prepSig(svg){if(!svg||RM)return;svg.querySelectorAll('path').forEach(p=>{const L=p.getTotalLength();p.style.strokeDasharray=L;p.style.strokeDashoffset=L})}
function drawSig(svg,dur){
  if(!svg||RM)return;
  const ps=[...svg.querySelectorAll('path')],lens=ps.map(p=>p.getTotalLength()),total=lens.reduce((a,b)=>a+b,0);
  let acc=0;
  ps.forEach((p,i)=>{const L=lens[i],d=dur*L/total,delay=dur*acc/total;acc+=L;
    p.animate([{strokeDashoffset:L},{strokeDashoffset:0}],{duration:d,delay,fill:'forwards',easing:'linear'})});
}
const sigHero=document.getElementById('sigHero'),sigFoot=document.getElementById('sigFoot');
prepSig(sigHero);prepSig(sigFoot);
if(document.fonts){
  document.fonts.load('900 40px Mona').then(l=>{if(!l.length)document.documentElement.classList.add('nofont')}).catch(()=>document.documentElement.classList.add('nofont'));
  document.fonts.ready.then(()=>setTimeout(()=>drawSig(sigHero,1700),150));
}else drawSig(sigHero,1700);
if(sigFoot){
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){drawSig(sigFoot,1900);io.disconnect()}}),{threshold:.3});
  io.observe(sigFoot);
}

/* ---------- hero contours: a made-up height field, drawn once per size, never animated ---------- */
function hash(x,y){const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
function vnoise(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  const a=hash(xi,yi),b=hash(xi+1,yi),c=hash(xi,yi+1),d=hash(xi+1,yi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function fbm(x,y){return vnoise(x,y)*.6+vnoise(x*2.1,y*2.1)*.28+vnoise(x*4.3,y*4.3)*.12}
// marching squares over a field F of (nx+1)x(ny+1) points, cell size cs, offset ox/oy
function contours(ctx,F,nx,ny,cs,ox,oy,levels){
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
const topo=document.getElementById('topo');
if(topo){
  const tctx=topo.getContext('2d'),hero=topo.parentElement;
  const drawTopo=()=>{
    const r=topo.getBoundingClientRect(),q=Math.min(DPR,1.5);
    const w=Math.max(1,Math.round(r.width*q)),h=Math.max(1,Math.round(r.height*q));
    topo.width=w;topo.height=h;tctx.clearRect(0,0,w,h);tctx.lineJoin='round';
    const cs=Math.round(14*q),gx=Math.ceil(w/cs),gy=Math.ceil(h/cs),F=new Float32Array((gx+1)*(gy+1)),sc=3.2/Math.max(w,h);
    for(let j=0;j<=gy;j++)for(let i=0;i<=gx;i++)F[j*(gx+1)+i]=fbm(i*cs*sc+11.3,j*cs*sc+2.9);
    const lv=[],idx=[];for(let k=0;k<16;k++)(k%5===2?idx:lv).push(.18+k*.045);
    tctx.lineWidth=1.1*q;tctx.strokeStyle='rgba(215,255,60,.16)';contours(tctx,F,gx,gy,cs,0,0,lv);
    tctx.lineWidth=1.6*q;tctx.strokeStyle='rgba(215,255,60,.3)';contours(tctx,F,gx,gy,cs,0,0,idx);
  };
  let size='',t=0;
  new ResizeObserver(()=>{const s=hero.clientWidth+'x'+hero.clientHeight;if(s!==size){const first=!size;size=s;clearTimeout(t);t=setTimeout(drawTopo,first?0:150)}}).observe(hero);
}

/* ---------- filters: the counts at the top of the index ---------- */
const bar=document.querySelector('.filters'),items=[...document.querySelectorAll('.item')],shown=document.getElementById('shown');
if(bar){
  bar.hidden=false;
  const btns=[...bar.querySelectorAll('.f')];
  const apply=(f,say)=>{
    let n=0;
    items.forEach(it=>{const on=f==='all'||it.dataset.group===f;it.classList.toggle('off',!on);if(on)n++});
    btns.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.f===f)));
    if(say&&shown)shown.textContent=n+' projects shown';
  };
  bar.addEventListener('click',ev=>{const b=ev.target.closest('.f');if(b)apply(b.dataset.f,true)});
}

/* ---------- open the row a link points to (timeline chips, shared links) ---------- */
function openHash(){
  const id=decodeURIComponent(location.hash.slice(1));if(!id)return;
  const it=document.getElementById(id);if(!it||!it.classList.contains('item'))return;
  if(it.classList.contains('off')){const all=bar&&bar.querySelector('[data-f="all"]');if(all)all.click()}
  it.open=true;
  requestAnimationFrame(()=>{it.scrollIntoView({block:'start',behavior:RM?'auto':'smooth'});it.querySelector('summary').focus({preventScroll:true})});
}
addEventListener('hashchange',openHash);
// a second click on the same chip does not change the hash, so open it here too
document.querySelectorAll('.months a').forEach(a=>a.addEventListener('click',()=>setTimeout(openHash,0)));
openHash();

/* ---------- copy buttons for the run commands ---------- */
if(navigator.clipboard&&window.isSecureContext){
  document.querySelectorAll('.copy').forEach(b=>{
    b.hidden=false;
    const label=b.closest('.item').querySelector('.nm').textContent;
    b.setAttribute('aria-label','Copy the commands for '+label);
    b.addEventListener('click',()=>{
      const code=b.closest('.run').querySelector('code').textContent;
      navigator.clipboard.writeText(code).then(()=>{b.textContent='Copied';if(shown)shown.textContent='Commands for '+label+' copied';setTimeout(()=>{b.textContent='Copy'},1600)},()=>{b.textContent='Select and copy'});
    });
  });
}
}
