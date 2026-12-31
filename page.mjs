// The local page: a small printer. Press the button, the receipt feeds out with sound, pull it to tear it off.
export const page = (receipt) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>prompt receipt</title>
<style>
*{box-sizing:border-box}html,body{height:100%}body{margin:0;overflow:hidden;background:var(--bg);color:var(--fg);transition:background .3s;font:600 16px/1.4 system-ui,sans-serif;-webkit-user-select:none;user-select:none}
#paper{position:absolute;left:50%;z-index:1;touch-action:none;visibility:hidden;will-change:transform;filter:drop-shadow(0 14px 16px rgba(30,14,8,.36))}
#paper.free{cursor:grab;z-index:4}#paper.held{cursor:grabbing}
#printer{position:absolute;left:50%;z-index:2;width:min(500px,94vw);height:150px;margin-left:calc(min(500px,94vw)/-2);border-radius:18px 18px 26px 26px;background:linear-gradient(var(--p1),var(--p2) 22%,var(--p3));box-shadow:0 26px 40px rgba(30,14,8,.42),inset 0 1px 0 rgba(255,255,255,.16);transition:transform .55s cubic-bezier(.5,0,.2,1)}
#printer.gone{transform:translateY(340px)}#printer.gone #print{visibility:hidden}
#printer.run{animation:hum .07s linear infinite}@keyframes hum{50%{translate:.6px -.7px}}
#slot{position:absolute;left:16px;right:16px;top:-7px;height:15px;border-radius:8px;background:#0d0c0b;box-shadow:inset 0 3px 5px #000,0 1px 0 rgba(255,255,255,.13)}
#lip{position:absolute;left:8px;right:8px;top:2px;height:13px;border-radius:5px;background:linear-gradient(var(--p0),var(--p1));box-shadow:0 -1px 0 #000}
#led{position:absolute;left:34px;top:68px;width:11px;height:11px;border-radius:50%;background:#57c785;box-shadow:0 0 10px #57c785}.run #led{background:#ffb03a;box-shadow:0 0 12px #ffb03a}
#hint{position:absolute;left:58px;top:61px;margin:0;color:var(--pt);font-weight:500}
#print{position:absolute;right:26px;top:44px;height:58px;min-width:128px;border:0;border-radius:14px;background:linear-gradient(var(--b1),var(--b2));color:var(--bt);font:700 18px system-ui,sans-serif;cursor:pointer;box-shadow:0 7px 0 var(--b3),0 12px 16px rgba(0,0,0,.45);transition:transform .06s,box-shadow .06s}
#print:active,#print.down{transform:translateY(6px);box-shadow:0 1px 0 var(--b3),0 3px 5px rgba(0,0,0,.4)}#print:disabled{cursor:default}
#bar{position:absolute;z-index:5;left:0;right:0;bottom:22px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap;opacity:0;visibility:hidden;transition:opacity .3s .25s}#bar.on{opacity:1;visibility:visible}
#bar button,#mute{font:600 16px system-ui,sans-serif;min-height:44px;padding:0 18px;border:0;border-radius:11px;background:#fbfaf5;color:#1b1a18;cursor:pointer}#mute{position:absolute;z-index:5;right:16px;top:16px;background:rgba(20,16,12,.55);color:#fff}
#colors{position:absolute;z-index:5;left:14px;top:16px;margin:0;padding:0;border:0;display:flex;gap:2px}#colors input{appearance:none;-webkit-appearance:none;width:44px;height:44px;margin:0;border-radius:50%;cursor:pointer;background:radial-gradient(circle,var(--c) 0 11px,rgba(255,255,255,.9) 11.5px 13px,transparent 13.5px)}#colors input:checked{background:radial-gradient(circle,var(--c) 0 11px,#fff 11.5px 16px,rgba(20,16,12,.7) 16.5px 18px,transparent 18.5px)}
#film{position:absolute;inset:0;margin:auto;max-width:100%;max-height:100%;z-index:6;display:none}body.rec #film{display:block}body.rec #bar,body.rec #paper,body.rec #printer,body.rec #colors,body.rec #mute{visibility:hidden}
#s{width:100%;margin:2px 0 0;text-align:center;color:var(--fg)}button:focus-visible,#colors input:focus-visible{outline:3px solid var(--fg);outline-offset:3px}
@media(max-width:560px){#colors{flex-wrap:wrap;width:184px}}@media(max-width:420px){#hint{left:52px;max-width:130px;top:52px}#led{left:26px}#print{min-width:104px;right:18px}}
@media(prefers-reduced-motion:reduce){#printer,#bar{transition:none}#printer.run{animation:none}}
</style>
<canvas id="paper" role="img" aria-label="Your receipt. The same numbers are in your terminal."></canvas>
<div id="printer"><div id="slot"></div><div id="lip"></div><i id="led"></i><p id="hint" role="status">ready</p><button id="print">Print</button></div>
<fieldset id="colors" aria-label="Colour"></fieldset><canvas id="film" width="1080" height="1350"></canvas>
<button id="mute" aria-pressed="false">Sound on</button>
<div id="bar"><button id="save">Save image</button><button id="copy">Copy image</button><button id="video">Save video</button><button id="again">Print again</button><p id="s" role="status">Made on your computer. Nothing was uploaded.</p></div>
<script>
const R=${JSON.stringify(receipt).replace(/</g, '\\u003c')}
const $=id=>document.getElementById(id),paper=$('paper'),printer=$('printer'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches
const F='ui-monospace,"SF Mono",Menlo,Consolas,"DejaVu Sans Mono",monospace',L=70,E=830,TAIL=120

// ---- colours
const shade=(h,a)=>'#'+[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16);return Math.round(a<0?v*(1+a):v+(255-v)*a).toString(16).padStart(2,'0')}).join('')
const COLORS={red:'#d9482b',orange:'#ee8a1d',yellow:'#f2bd2c',green:'#1f7f52',blue:'#2c5fd6',pink:'#e2659c',ink:'#24221f'}
let theme
function paint(name){
  const bg=COLORS[name]||COLORS.red,ink=name==='ink',b=ink?'#d9482b':bg,dark=/^(yellow|orange|pink)$/.test(name)
  theme={bg,fg:dark?'#1b1a18':'#ffffff',b1:shade(b,.25),b2:b,b3:shade(b,-.36),bt:dark?'#1b1a18':'#ffffff',...(ink?{p0:'#ffffff',p1:'#f4f0e6',p2:'#e4dfd2',p3:'#cbc5b6',pt:'#4a463f'}:{p0:'#4a4742',p1:'#3a3834',p2:'#262421',p3:'#1d1b19',pt:'#c9c4b8'})}
  for(const n in theme)document.documentElement.style.setProperty('--'+n,theme[n])
}
for(const n in COLORS){const i=document.createElement('input');i.type='radio';i.name='color';i.value=n;i.style.setProperty('--c',COLORS[n]);i.setAttribute('aria-label',n);i.title=n;i.checked=n===(COLORS[R.color]?R.color:'red');i.onchange=()=>paint(n);$('colors').append(i)}
paint(R.color)

// ---- the paper. stops = where the print head pauses.
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
const stops=[]
function ink(x){
  let y=118;const font=(w,s)=>x.font=w+' '+s+'px '+F,stop=()=>stops.push(y+18)
  const mid=(t,w,s,col,step)=>{font(w,s);x.fillStyle=col;x.textAlign='center';x.fillText(t,450,y,E-L);stop();y+=step}
  const row=([k,v],w,s,step)=>{x.fillStyle='#1b1a18';font(Math.max(700,w),s);x.textAlign='right';x.fillText(v,E,y);const room=E-L-x.measureText(v).width-30;font(w,s);x.textAlign='left';x.fillText(k,L,y,room);stop();y+=step}
  const cut=step=>{x.strokeStyle='rgba(27,26,24,.5)';x.lineWidth=4;x.setLineDash([12,8]);x.beginPath();x.moveTo(L,y);x.lineTo(E,y);x.stroke();stop();y+=step}
  for(const t of R.title)mid(t,800,52,'#1b1a18',60)
  mid(R.date,500,30,'#5d5a54',44);cut(64)
  for(const g of R.groups){g.forEach((r,i)=>row(r,500,37,i<g.length-1?56:42));cut(64)}
  y+=12;R.big.forEach((r,i)=>row(r,800,58,i<R.big.length-1?78:46));cut(58)
  mid(R.foot,500,30,'#5d5a54',44);mid(R.cmd,500,23,'#5d5a54',0)
  return y+62
}
const probe=document.createElement('canvas');probe.width=900;probe.height=2400
const H=ink(probe.getContext('2d'));stops.push(H)
const teeth=(x,y,dir)=>{for(let i=0;i<=50;i++)x.lineTo(dir>0?i*18:900-i*18,y+(i%2?7:0))}
function sheet(h,torn){
  const c=document.createElement('canvas');c.width=900;c.height=h;const x=c.getContext('2d')
  x.beginPath();x.moveTo(0,0);teeth(x,0,1);if(torn){x.lineTo(900,h-8);teeth(x,h-8,-1)}else{x.lineTo(900,h);x.lineTo(0,h)}x.closePath();x.clip()
  x.fillStyle='#fbfaf5';x.fillRect(0,0,900,h)
  seed=7;for(let i=0;i<5200;i++){x.fillStyle=rnd()>.5?'rgba(120,108,84,.05)':'rgba(255,255,255,.6)';x.fillRect(rnd()*900,rnd()*h,1+rnd()*3,1+rnd()*2)}
  x.save();stops.length=0;ink(x);stops.push(H);x.restore()
  for(let y=0;y<h;y+=5){x.fillStyle='rgba(251,250,245,'+(.04+rnd()*.13)+')';x.fillRect(0,y,900,1.5)}
  const g=x.createLinearGradient(0,0,900,0);g.addColorStop(0,'rgba(90,76,50,.13)');g.addColorStop(.07,'rgba(90,76,50,0)');g.addColorStop(.62,'rgba(255,255,255,0)');g.addColorStop(.9,'rgba(90,76,50,.05)');g.addColorStop(1,'rgba(90,76,50,.15)');x.fillStyle=g;x.fillRect(0,0,900,h)
  return c
}
const whole=sheet(H+TAIL,false),torn=sheet(H,true)
const show=c=>{paper.width=900;paper.height=c.height;paper.getContext('2d').drawImage(c,0,0);paper.style.height=c.height*k+'px'}

// ---- sound: everything is made here, no audio files.
let A,noise,out,spk,muted=false
function audio(){
  if(A)return A.resume&&A.resume();A=new (window.AudioContext||window.webkitAudioContext)()
  out=A.createGain();spk=A.createGain();spk.gain.value=muted?0:1;out.connect(spk).connect(A.destination)
  noise=A.createBuffer(1,A.sampleRate,A.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
}
function hiss(at,dur,type,f0,f1,q,vol,curve){
  if(!A)return;const s=A.createBufferSource(),b=A.createBiquadFilter(),g=A.createGain();s.buffer=noise;s.loop=true;b.type=type;b.Q.value=q
  b.frequency.setValueAtTime(f0,at);b.frequency.exponentialRampToValueAtTime(f1,at+dur)
  if(curve)g.gain.setValueCurveAtTime(curve.map(v=>v*vol),at,dur);else{g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+.004);g.gain.setValueAtTime(vol,at+dur*.7);g.gain.linearRampToValueAtTime(0,at+dur)}
  s.connect(b).connect(g).connect(out);s.start(at,Math.random()*.5);s.stop(at+dur+.02)
}
function motor(at,dur,hz){
  if(!A)return;const g=A.createGain(),lp=A.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1500;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.055,at+.006);g.gain.setValueAtTime(.055,at+dur-.012);g.gain.linearRampToValueAtTime(0,at+dur)
  for(const m of [1,2.02,3.98]){const o=A.createOscillator();o.type=m>3?'square':'sawtooth';o.frequency.setValueAtTime(hz*m*.94,at);o.frequency.linearRampToValueAtTime(hz*m,at+.02);o.connect(lp);o.start(at);o.stop(at+dur)}
  lp.connect(g).connect(out)
}
const line=(at,dur)=>{motor(at,dur,168+Math.random()*8);hiss(at,dur,'bandpass',2600,3100,1.1,.1);hiss(at+dur,.014,'highpass',3800,3000,.7,.12)}
const click=at=>{hiss(at,.022,'bandpass',2300,900,1.4,.7);hiss(at+.008,.05,'lowpass',260,120,.8,.7)}
const rip=at=>{const n=48,c=Array.from({length:n},(_,i)=>i===n-1||!i?0:Math.sin(Math.PI*(i/n)**.7)*(.25+Math.random()*.75));hiss(at,.3,'bandpass',1500,5600,.7,.75,c);hiss(at,.3,'highpass',5200,7800,.5,.22,c)}
const flop=at=>{hiss(at,.13,'lowpass',620,170,.7,.5);hiss(at,.07,'bandpass',1700,900,.8,.1)}
const rustle=at=>hiss(at,.09,'bandpass',3200,4300,.8,.09)
const now=()=>A?A.currentTime:0

// ---- layout and motion
let k=.4,w=360,h=480,slotY=600,vw=0,vh=0
let state='idle',t0=0,plan=[],feed=0,px=0,py=0,pr=0,vx=0,vy=0,vr=0,held=null,last=0
function place(){
  vw=innerWidth;vh=innerHeight;w=Math.min(vw*.84,430,(vh-250)*900/H);w=Math.max(w,170);k=w/900;h=H*k
  slotY=Math.min(vh-118,vh/2+h/2+20);paper.style.width=w+'px';paper.style.height=paper.height*k+'px';paper.style.marginLeft=-w/2+'px';printer.style.top=slotY+'px'
}
// Resting place once torn: centred above the buttons.
const home=()=>({x:0,y:(vh-96)/2-h/2,r:-1.6})
function draw(){
  if(state==='free'){paper.style.top='0';paper.style.clipPath='none';paper.style.transformOrigin='50% 30%';paper.style.transform='translate3d('+px+'px,'+py+'px,0) rotate('+pr+'deg)';return}
  const rise=feed*k-py;paper.style.top=slotY+'px';paper.style.transformOrigin='50% '+rise+'px'
  paper.style.clipPath='inset(-60px -60px '+Math.max(0,paper.height*k-rise)+'px -60px)'
  paper.style.transform='translate3d(0,'+(-rise)+'px,0) rotate('+pr+'deg)'
}
function schedule(){ // each line: a short feed, then the head pauses
  plan=[];let t=.2,y=0
  for(const s of stops){const gap=s-y,d=Math.max(.05,gap/720);plan.push({t,d,y,to:s});t+=d+(gap>50?.075:.05)+Math.random()*.03;y=s}
  return t
}
function print(){
  if(state!=='idle')return;audio();const b=$('print');b.disabled=true;b.classList.add('down');setTimeout(()=>b.classList.remove('down'),120);click(now()+.005)
  show(whole);paper.style.visibility='visible';py=pr=vr=vy=0;feed=0
  if(calm){feed=H;tear(true);return}
  schedule();const a=now();plan.forEach(p=>line(a+p.t,p.d));t0=performance.now();state='printing';printer.classList.add('run');$('hint').textContent='printing...'
}
function tear(quiet){
  const top=slotY-feed*k+py;state='free';show(torn);paper.classList.add('free');px=0;py=top;vy=quiet?0:-260;vr=quiet?0:-40+pr*8
  if(!quiet){rip(now()+.002);setTimeout(()=>flop(now()),420)}else{const o=home();px=o.x;py=o.y;pr=o.r}
  printer.classList.remove('run');printer.classList.add('gone');$('bar').classList.add('on');if(document.activeElement===$('print')||document.activeElement===document.body)$('save').focus({preventScroll:true})
}
function reset(){printer.classList.remove('gone');$('bar').classList.remove('on');paper.classList.remove('free','held');paper.style.visibility='hidden';held=null;state='idle';$('print').disabled=false;$('hint').textContent='ready';$('print').focus()}
function tick(ms){
  const dt=Math.min(.032,(ms-last)/1000||.016);last=ms
  if(state==='printing'){
    const t=(ms-t0)/1000;let y=0;for(const p of plan){if(t<p.t)break;y=p.y+(p.to-p.y)*Math.min(1,(t-p.t)/p.d)}
    feed=y;const long=feed/H;pr=Math.sin(ms/310)*.55*long+Math.sin(ms/47)*.07;draw()
    if(feed>=H&&t>plan.at(-1).t+plan.at(-1).d+.12){state='attached';paper.classList.add('free');printer.classList.remove('run');$('print').disabled=false;$('print').textContent='Tear';$('hint').textContent='pull the paper up'}
  }else if(state==='attached'){
    const ty=held?Math.max(-54,Math.min(6,(held.y-held.sy)*.5)):0,tr=held?Math.max(-7,Math.min(7,(held.x-held.sx)*.05)):Math.sin(ms/620)*.35
    py+=(ty-py)*Math.min(1,dt*22);pr+=(tr-pr)*Math.min(1,dt*14);draw()
    if(held&&held.sy-held.y>96){const p=held;tear();held={...p,ox:p.x-px,oy:p.y-py};paper.classList.add('held')}
  }else if(state==='free'){
    const o=home();let tx=o.x,ty=o.y,tr=o.r,s=held?420:120,d=held?34:15
    if(held){tx=held.x-held.ox;ty=held.y-held.oy;tr=Math.max(-16,Math.min(16,vx*.014))}
    vx+=((tx-px)*s-vx*d)*dt;vy+=((ty-py)*s-vy*d)*dt;vr+=((tr-pr)*150-vr*13)*dt;px+=vx*dt;py+=vy*dt;pr+=vr*dt;draw()
  }
  requestAnimationFrame(tick)
}
paper.addEventListener('pointerdown',e=>{if(state!=='free'&&state!=='attached')return;audio();rustle(now());paper.setPointerCapture(e.pointerId);held={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,ox:e.clientX-px,oy:e.clientY-py};paper.classList.add('held')})
paper.addEventListener('pointermove',e=>{if(held){held.x=e.clientX;held.y=e.clientY}})
for(const n of ['pointerup','pointercancel'])paper.addEventListener(n,()=>{if(held&&state==='free')flop(now());held=null;paper.classList.remove('held')})
$('print').onclick=()=>{if(state==='attached'){$('print').textContent='Print';click(now());tear()}else print()}
$('again').onclick=()=>{$('print').textContent='Print';reset()}
$('mute').onclick=()=>{muted=!muted;$('mute').textContent=muted?'Sound off':'Sound on';$('mute').setAttribute('aria-pressed',muted);if(spk)spk.gain.value=muted?0:1}

// ---- the image to share
function poster(){
  const c=document.createElement('canvas');c.width=1200;c.height=1500;const x=c.getContext('2d');x.fillStyle=theme.bg;x.fillRect(0,0,1200,1500)
  const z=Math.min(1,1300/H);x.translate(600,750);x.rotate(-.028);x.scale(z,z);x.shadowColor='rgba(30,14,8,.42)';x.shadowBlur=44;x.shadowOffsetY=24;x.drawImage(torn,-450,-H/2);return c
}
const blob=()=>new Promise(r=>poster().toBlob(r,'image/png'))
$('save').onclick=async()=>{const a=document.createElement('a');a.href=URL.createObjectURL(await blob());a.download='prompt-receipt.png';a.click();$('s').textContent='Saved as prompt-receipt.png.'}
$('copy').onclick=async()=>{try{await navigator.clipboard.write([new ClipboardItem({'image/png':blob()})]);$('s').textContent='Copied. Paste it anywhere.'}catch{$('s').textContent='This browser blocked copying. Use "Save image" instead.'}}
// ---- the video: the same print, drawn frame by frame. at(t) paints second t and must be called in order.
function film(c){
  const x=c.getContext('2d'),W=c.width,V=c.height,pw=Math.min(600,900*790/H),z=pw/900,ph=H*z,slot=V-205,bw=820
  const end=.75+schedule(),mine=plan.map(p=>({...p,t:p.t+.75})),rip0=end+.55
  let y=slot-ph,vy2=0,r=0,vr2=0,g=1,vg=0,prev=0
  const box=(X,Y,w2,h2,r2)=>{x.beginPath();x.roundRect(X,Y,w2,h2,r2)},grad=(a,b,...cs)=>{const G=x.createLinearGradient(0,a,0,b);cs.forEach((q,i)=>G.addColorStop(i/(cs.length-1),q));return G}
  const soft=(on,b,dy)=>{x.shadowColor=on?'rgba(30,14,8,.42)':'transparent';x.shadowBlur=b||0;x.shadowOffsetY=dy||0}
  return{length:rip0+2.6,sound(a){click(a+.5);mine.forEach(p=>line(a+p.t,p.d));rip(a+rip0);flop(a+rip0+.45)},at(t){
    x.setTransform(1,0,0,1,0,0);x.fillStyle=theme.bg;x.fillRect(0,0,W,V)
    const off=t>rip0,run=t>.75&&t<end
    if(!off){
      let f=0;for(const p of mine){if(t<p.t)break;f=p.y+(p.to-p.y)*Math.min(1,(t-p.t)/p.d)}
      const pull=Math.max(0,1-(rip0-t)/.28)**2*26,up=f*z+pull;r=run?Math.sin(t*3.2)*.5*f/H+Math.sin(t*21)*.06:Math.sin(t*1.6)*.3
      if(up>0){x.save();x.beginPath();x.rect(0,0,W,slot+4);x.clip();x.translate(W/2,slot);x.rotate(r*Math.PI/180);soft(1,26,14);x.drawImage(whole,-pw/2,-up,pw,whole.height*z);x.restore()}
      y=slot-up;vy2=-700;vr2=-34
    }
    const gone=off?Math.min(1,(t-rip0)/.6)**2*340:0,j=run?Math.sin(t*280)*1.3:0,py2=slot+gone+j
    if(gone<340){
      soft(1,44,26);x.fillStyle=grad(py2,py2+300,theme.p1,theme.p2,theme.p3);box(W/2-bw/2,py2,bw,420,[30,30,0,0]);x.fill();soft()
      x.fillStyle='#0d0c0b';box(W/2-bw/2+28,py2-11,bw-56,24,12);x.fill();x.fillStyle=grad(py2,py2+22,theme.p0,theme.p1);box(W/2-bw/2+14,py2+4,bw-28,22,9);x.fill()
      const L2=W/2-bw/2+70,led=run?'#ffb03a':'#57c785';x.shadowColor=led;x.shadowBlur=18;x.fillStyle=led;x.beginPath();x.arc(L2,py2+112,10,0,7);x.fill();soft()
      x.fillStyle=theme.pt;x.font='500 31px system-ui,sans-serif';x.textAlign='left';x.textBaseline='middle';x.fillText(run?'printing...':t<.75?'ready':'done',L2+30,py2+113)
      const d=t>.5&&t<.66?11:0,bx=W/2+bw/2-280;x.fillStyle=theme.b3;box(bx,py2+70,226,100,26);x.fill();x.fillStyle=grad(py2+60+d,py2+156+d,theme.b1,theme.b2);box(bx,py2+58+d,226,98,26);x.fill()
      x.fillStyle=theme.bt;x.font='700 34px system-ui,sans-serif';x.textAlign='center';x.fillText('Print',bx+113,py2+108+d);x.textBaseline='alphabetic'
    }
    if(off){
      let n=t-prev;for(;n>0;n-=.008){const q=Math.min(.008,n);vy2+=((V/2-ph/2-y)*95-vy2*12)*q;y+=vy2*q;vr2+=((-1.6-r)*90-vr2*7)*q;r+=vr2*q;vg+=((1.2-g)*70-vg*13)*q;g+=vg*q}
      x.save();x.translate(W/2,y+ph/2);x.rotate(r*Math.PI/180);x.scale(g,g);soft(1,44,24);x.drawImage(torn,-pw/2,-ph/2,pw,ph);x.restore()
    }
    prev=t
  }}
}
$('video').onclick=async()=>{
  const S=$('s'),c=$('film'),type=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m))
  if(!type||!c.captureStream){S.textContent='This browser cannot record video. Try Chrome, Edge or Safari.';return}
  await document.fonts.ready;audio();const mic=A.createMediaStreamDestination();out.connect(mic)
  const f=film(c),stream=new MediaStream([...c.captureStream(60).getVideoTracks(),...mic.stream.getAudioTracks()]),rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:12e6}),parts=[]
  rec.ondataavailable=e=>e.data.size&&parts.push(e.data)
  f.at(0);document.body.classList.add('rec');rec.start();const a=now()+.05,start=performance.now()+50;f.sound(a)
  const done=await new Promise(res=>{rec.onstop=()=>res(true);rec.onerror=()=>res(false);const go=()=>{if(document.hidden){res(false);return}const t=(performance.now()-start)/1000;f.at(Math.max(0,t));t<f.length?requestAnimationFrame(go):rec.stop()};requestAnimationFrame(go);document.addEventListener('visibilitychange',()=>document.hidden&&res(false),{once:true})})
  if(rec.state!=='inactive')rec.stop();out.disconnect(mic);stream.getTracks().forEach(t=>t.stop());document.body.classList.remove('rec')
  if(!done){S.textContent='Recording stopped because this tab was hidden. Keep it open and try again.';return}
  const mp4=type.startsWith('video/mp4'),l=document.createElement('a');l.href=URL.createObjectURL(new Blob(parts,{type}));l.download='prompt-receipt.'+(mp4?'mp4':'webm');l.click()
  S.textContent=mp4?'Saved as prompt-receipt.mp4, with sound.':'Saved as prompt-receipt.webm. For an MP4, use Chrome or Safari.'
}
addEventListener('resize',()=>{place();draw()})
place();show(whole);requestAnimationFrame(tick);$('print').focus({preventScroll:true})
</script></html>`
