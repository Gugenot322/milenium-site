'use strict';
const $=q=>document.querySelector(q);
const symbol=$('.symbol'),motion=matchMedia('(prefers-reduced-motion: reduce)');
for(let i=14;i>0;i--){
  const u=document.createElementNS('http://www.w3.org/2000/svg','use');
  u.setAttribute('href','#letter');
  u.setAttribute('transform','translate('+(-i*.133)+' '+i*.31+')');
  $('#depth').append(u);
}
document.querySelectorAll('h1 svg>g>*').forEach((el,i)=>el.style.setProperty('--i',i));
const canvas=$('canvas'),ctx=canvas.getContext('2d');
let w,h,x,y,unit,epoch=performance.now(),frame,last=0;
function measure(){
  w=innerWidth;h=innerHeight;
  const r=$('.emblem').getBoundingClientRect();
  x=r.left+r.width/2;y=r.top+r.height*.51;unit=r.width;
  const dpr=Math.min(devicePixelRatio,1.8);
  canvas.width=w*dpr;canvas.height=h*dpr;
  canvas.style.width=w+'px';canvas.style.height=h+'px';ctx.setTransform(dpr,0,0,dpr,0,0);
}
const random=Math.random,pi=Math.PI;
const motes=Array.from({length:510},()=>({a:random()*pi*2,r:random(),z:random(),v:random(),green:random()>.55}));
const sparks=Array.from({length:110},()=>({a:random()*pi*2,z:random(),r:random()}));
function draw(time){
  if(!motion.matches)frame=requestAnimationFrame(draw);
  if(time-last<30&&!motion.matches)return;
  last=time;
  const t=motion.matches?4:(time-epoch)/1000,hit=Math.max(0,t-2);
  const energy=Math.exp(-hit*3.4)*(t>=2?1:0);
  ctx.clearRect(0,0,w,h);
  ctx.save();
  ctx.translate(x,y);
  ctx.globalCompositeOperation='lighter';
  // A tilted orbital plane with a broad atmospheric halo, fine filaments and moving sparks.
  ctx.rotate(-.16);
  const f=Math.min(1,Math.max(0,t/2)),R=unit*(1.16+.2*energy)*(.25+.75*f);
  const light=ctx.createLinearGradient(-R,0,R,0);
  light.addColorStop(0,'#a2ffbb');light.addColorStop(.38,'#50ffd0');light.addColorStop(.64,'#29ecff');light.addColorStop(1,'#379dff');
  ctx.strokeStyle=light;
  function arc(radius,angle,extent,thick,alpha,ratio=.29){
    ctx.globalAlpha=Math.min(1,alpha);ctx.lineWidth=thick;ctx.beginPath();
    ctx.ellipse(0,0,radius,radius*ratio,0,angle,angle+extent);ctx.stroke();
  }
  for(const a of [0,pi]){
    for(const [width,opacity] of [[56,.018],[30,.035],[16,.045],[6,.1],[2,.36],[.7,.8]]){
      arc(R,a-1.42,2.84,width,opacity*(.45+f*.42+energy));
    }
    for(let i=0;i<42;i++){
      const n=i/42,offset=Math.sin(i*81)*.072;
      const start=a-1.48+((n*3.15+t*(.15+.01*i))%2.85);
      arc(R*(1+offset),start,.17+n*.57,.4+n*.4,.04+n*.24,.29+offset*.44);
    }
    for(let i=0;i<3;i++){
      const head=t*(.72+i*.24)+a+i*1.72;
      for(let j=0;j<20;j++)arc(R*(1+.04*i),head-j*.034,.035,1.7-j*.055,(1-j/20)*.87);
    }
  }
  for(const p of sparks){
    const ang=p.a+t*(.24+p.r*.3),rad=R*(.75+p.z*.55);
    ctx.globalAlpha=p.r*.85;ctx.fillStyle='#8cfcff';
    ctx.fillRect(Math.cos(ang)*rad,Math.sin(ang)*rad*.3,p.z*2+.3,p.z*2+.3);
  }
  ctx.restore();
  ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='lighter';
  for(const p of motes){
    const dist=((p.r+t*(.004+p.v*.009))%1);
    const radius=unit*.37+dist*Math.max(w*.7,h*.75);
    const dx=Math.cos(p.a),dy=Math.sin(p.a)*.72;
    const px=radius*dx,py=radius*dy;
    const size=.25+p.z**5*2;
    ctx.globalAlpha=(.28+.67*Math.abs(Math.sin(p.a+t*p.v)))*Math.min(1,dist*6)*Math.max(.09,1-Math.max(0,py/h)*2.1);
    ctx.fillStyle=ctx.strokeStyle=p.green?'#89ffcc':'#6dcaff';
    const streak=energy*180*p.v+(t<1.96?(1-f)*p.z*36:0);
    if(streak>.5||p.z>.9){
      ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+dx*(streak+size*2),py+dy*(streak+size*2));ctx.lineWidth=size*.6;ctx.stroke();
    }else ctx.fillRect(px,py,size,size);
  }
  if(hit>0&&hit<1.45){
    ctx.strokeStyle='#b2ffe5';
    arc(unit*(.25+hit*1.28),0,2*pi,2.3,.46*(1-hit/1.45)**3,.95);
  }
  ctx.restore();
}
function reset(){cancelAnimationFrame(frame);measure();last=-60;draw(performance.now())}
function reveal(){
  document.body.classList.remove('playing');
  void document.body.offsetWidth;
  epoch=performance.now();
  document.body.classList.add('playing');
  reset();
}
window.addEventListener('resize',reset);
motion.addEventListener('change',reset);
window.addEventListener('scroll',()=>{if(motion.matches)reset();else y=$('.emblem').getBoundingClientRect().top+unit*.398},{passive:true});
reveal();
const dialog=$('dialog');
$('#download').addEventListener('click',()=>{stopMusic();dialog.showModal()});
$('#close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close()};
const sound=$('#sound'),music=$('#music'),notice=$('#notice');
let player,watch,loading,active=false,shown=false;
const start=10,end=16,backup=$('#backup');
backup.volume=.42;
let session=0;
backup.onended=()=>stopMusic();
function tell(message){
  notice.hidden=false;
  notice.textContent=message;
  clearTimeout(tell.id);tell.id=setTimeout(()=>notice.hidden=true,6200);
}
function stopMusic(){
  session++;active=false;backup.pause();backup.ontimeupdate=backup.onplaying=null;notice.hidden=true;
  clearInterval(watch);clearTimeout(loading);
  player?.destroy?.();player=null;
  music.hidden=true;music.innerHTML='<div id="player"></div>';
  sound.setAttribute('aria-pressed','false');
  $('#soundText').textContent='Включить звук';sound.setAttribute('aria-label','Включить музыку');
  reset();
}
function fallback(){
  if(!active||shown)return;
  shown=true;
  const token=session;
  clearTimeout(loading);
  player?.destroy?.();player=null;
  music.hidden=true;music.innerHTML='<div id="player"></div>';
  backup.currentTime=0;
  backup.volume=.42;
  backup.onplaying=()=>{
    if(token!==session)return;
    backup.onplaying=null;
    reveal();
    tell('YouTube недоступен · играет фонк Milenium');
  };
  backup.ontimeupdate=()=>{
    if(backup.currentTime>9)backup.volume=Math.max(0,.42*(10-backup.currentTime));
    if(backup.currentTime>=9.98)stopMusic();
  };
  backup.play().catch(()=>{
    if(token!==session)return;
    stopMusic();
    tell('Для повтора заставки со звуком нажми на значок звука.');
  });
}
function launch(){
  if(!active||player||shown)return;
  player=new YT.Player('player',{width:356,height:202,videoId:'IPy2idj3sIQ',
    playerVars:{start,end,autoplay:1,playsinline:1,rel:0,origin:location.origin},
    events:{onReady:e=>{if(active){e.target.setVolume(45);e.target.playVideo()}},
      onError:e=>{if(e.target===player)fallback()},onAutoplayBlocked:()=>tell('Нажми ▶ в плеере YouTube.'),
      onStateChange:e=>{
        if(!active||player!==e.target)return;
        if(e.data===0){stopMusic();return}
        if(e.data!==1||shown)return;
        clearTimeout(loading);shown=true;
        reveal();
        watch=setInterval(()=>{if(player?.getCurrentTime?.()>=end)stopMusic()},100);
      }}
  });
}
window.onYouTubeIframeAPIReady=launch;
sound.onclick=()=>{
  if(active){stopMusic();return}
  active=true;shown=false;music.hidden=false;notice.hidden=true;
  sound.setAttribute('aria-pressed','true');sound.setAttribute('aria-label','Остановить музыку');
  $('#soundText').textContent='Выключить звук';
  if(location.protocol==='file:'){fallback();return}
  reset();loading=setTimeout(fallback,16000);
  if(window.YT?.Player)launch();
  else{
    const script=document.createElement('script');
    script.src='https://www.youtube.com/iframe_api';script.onerror=fallback;document.head.append(script);
  }
};
