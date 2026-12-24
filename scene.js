/* Sunset. All coordinates in the ocean shader are relative to the camera horizon. */
(()=>{
'use strict';
const canvas=document.querySelector('#sunset'),hero=document.querySelector('#home');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const still=new URLSearchParams(location.search).has('still');
const pause=document.querySelector('#pause'),replay=document.querySelector('#replay');
function fallback(){
  document.querySelectorAll('canvas').forEach(el=>el.classList.remove('visible'));
  pause.hidden=replay.hidden=true;
  pause.style.display=replay.style.display='none';
  window.paintScene=()=>window.orbit.update(0,1,{x:0,y:0},0,0);
  window.paintScene();
  window.addEventListener('resize',window.paintScene);
}
const T=window.THREE;
if(!T)return fallback();
let renderer;
try{
  renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'low-power'});
}catch{return fallback()}
const scene=new T.Scene(),foreground=new T.Scene();
const mark=document.querySelector('#mark');
let metal;
try{metal=new T.WebGLRenderer({canvas:mark,alpha:true,antialias:true,powerPreference:'low-power'})}catch{return fallback()}
const camera=new T.PerspectiveCamera(37,1,.1,1000);
camera.position.z=300;
const size=new T.Vector2(),mouse=new T.Vector2(),target=new T.Vector2();
let seed=1127;
const pixels=new Uint8Array(256*256*4);
for(let i=0;i<pixels.length;i++) pixels[i]=(seed=seed*16807%2147483647)%256;
const tex=new T.DataTexture(pixels,256,256,T.RGBAFormat);
tex.wrapS=tex.wrapT=T.RepeatWrapping;
tex.minFilter=tex.magFilter=T.LinearFilter;
tex.needsUpdate=true;
const uniforms={
  resolution:{value:size},noiseTex:{value:tex},time:{value:0},cursor:{value:mouse},
  night:{value:0},intro:{value:0},horizon:{value:.48},focus:{value:new T.Vector2()}
};
const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,
  vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`
  uniform vec2 resolution,cursor,focus;
  uniform sampler2D noiseTex;
  uniform float time,night,horizon,intro;
  float noise(vec2 p){
    vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return texture2D(noiseTex,(i+f+.5)/256.).x;
  }
  float fbm(vec2 p){
    float f=.52*noise(p);
    for(int i=1;i<5;i++){
      p=mat2(1.81,-.83,.83,1.81)*p+13.;
      f+=.52*exp2(-float(i))*noise(p);
    }
    return f;
  }
  float bell(float v){return exp(-v*v);}
  vec3 air(vec2 q){
    float x=q.x,y=q.y;
    float h=max(y,0.);
    float d=h+.115*pow(abs(x),1.6);
    vec3 col=mix(vec3(1.,.345,.066),vec3(.93,.18,.21),smoothstep(.0,.126,d));
    col=mix(col,vec3(.54,.137,.32),smoothstep(.065,.24,d));
    col=mix(col,vec3(.202,.063,.224),smoothstep(.146,.402,d));
    col=mix(col,vec3(.042,.027,.093),smoothstep(.31,.59,d));
    vec2 uv=vec2(x*2.35+time*.009,h*11.-x*x*.55);
    float base=fbm(uv);
    float n=fbm(uv*vec2(2.8,3.8)+base*3.);
    float wisps=fbm(uv*vec2(8.,19.)+n*3.);
    float vapor=smoothstep(.35,.76,base*.42+n*.34+wisps*.24);
    float weight=(.13+smoothstep(.12,.72,abs(x))*.58)*smoothstep(.0,.08,h)*(1.-smoothstep(.21,.46,h));
    col=mix(col,col*vec3(.51,.42,.8),vapor*weight);
    col+=vec3(.29,.104,.081)*smoothstep(.48,.69,n*.4+wisps*.6)*weight;
    col+=vec3(.115,.139,.11)*bell((d-.18)*12.)*base;
    float glow=bell(x*2.32)*bell(h*6.9);
    col+=vec3(.23,.266,.018)*glow;
    col+=vec3(.24,.25,.13)*bell(x*4.1)*bell(h*14.);
    col+=vec3(.4,.25,.55)*bell(x*8.)*bell(h*31.);
    col+=vec3(.24,.21,.17)*bell(h*73.)*bell(x*1.75);
    vec3 dark=mix(vec3(.29,.103,.25),vec3(.027,.024,.094),smoothstep(0.,.34,d));
    dark+=vec3(.28,.067,.034)*glow+vec3(.045,.018,.07)*vapor;
    col=mix(col,dark,night);
    vec2 star=vec2(x,h)*228.;
    float starSeed=noise(floor(star));
    float twinkle=.74+.25*sin(time*1.1+250.*starSeed);
    col+=smoothstep(.984,1.,starSeed)*bell(length(fract(star)-.5)*7.)*twinkle*smoothstep(.12,.38,h)*(.5+night);
    // Faint distant headlands.
    float coast=(.007+.031*noise(vec2(x*8.,62.))+.014*noise(vec2(x*22.,3.))+.006*noise(vec2(x*75.,18.))+.0015*noise(vec2(x*260.,10.)))*smoothstep(.23,.88,abs(x));
    col=mix(col,col*vec3(.49,.39,.69),.55*smoothstep(h-.001,h+.001,coast));
    return col;
  }
  // Project wind waves onto a horizontal surface; multiple wave trains travel
  // at different phase velocities and wavelengths. Filter ripples at distance.
  float wave(vec2 p,float t,float fade){
    vec2 a=vec2(.65,1.55);
    float f=noise(p*a+vec2(.16,.42)*t);
    f+=.48*noise(p*vec2(1.7,3.8)+vec2(-.43,.67)*t+f*.42);
    f+=.22*noise(p*vec2(4.4,8.2)+vec2(.85,.95)*t+f*.76)*fade;
    f+=.11*noise(p*vec2(9.2,17.2)+vec2(-.8,1.43)*t+f)*fade;
    return f;
  }
  vec3 sea(vec2 q){
    float d=-q.y,x=q.x;
    float z=1./(d+.035);
    vec2 p=vec2(x*z*3.6,z*2.6);
    float t=.64*time;
    vec2 delta=vec2(x-cursor.x*.78,d-.485+cursor.y*.5);
    float radius=length(delta*vec2(1.,1.7));
    p.y+=.19*sin(radius*87.-time*5.)*exp(-radius*7.)*smoothstep(.0,.08,d);
    float fade=smoothstep(.0,.075,d);
    float a=wave(p,t,fade);
    float b=wave(p+vec2(.038,.041),t,fade);
    float slope=(b-a)*6.;
    float broad=noise(p*vec2(.42,.93)+vec2(0.,t*.38));
    float rim=clamp(.65+slope*.5+.35*(broad-.5),0.,1.);
    float glint=smoothstep(.73,1.09,slope+.42*broad);
    float path=bell((x+.055*(a-.7))*(7.8-d*8.));
    float sun=bell(x*2.15);
    vec3 deep=mix(vec3(.095,.027,.103),vec3(.029,.021,.065),night);
    vec3 light=mix(vec3(.69,.146,.204)+sun*vec3(.27,.099,-.04),vec3(.205,.088,.259),night);
    vec3 c=deep+light*(.045+rim*rim)*exp(-d*10.8)*.72;
    c+=light*glint*.56*exp(-d*9.);
    c+=vec3(1.,.47,.19)*exp(-d*14.)*path*(.06+glint*2.+rim*rim*.78)*(1.-night);
    c+=vec3(.97,.36,.065)*sun*exp(-d*43.)*(.13+.47*rim)*(1.-night);
    c+=vec3(.07,.043,.115)*rim*rim*smoothstep(.07,.28,d)*bell((d-.27)*4.);
    c=mix(c,deep*.48,smoothstep(.165,.52,d)*.78);
    return c;
  }
  void main(){
    vec2 uv=gl_FragCoord.xy/resolution;
    float aspect=resolution.x/resolution.y;
    vec2 q=vec2((uv.x-.5)*clamp(aspect,.87,2.1)-cursor.x*.017,uv.y-horizon);
    vec3 col;
    if(q.y>=0.)col=air(q);else col=sea(q);
    float flare=bell((intro-.36)*11.);
    col+=vec3(1.,.67,.35)*flare*bell(q.y*36.)*bell(q.x*1.85);
    float grain=texture2D(noiseTex,gl_FragCoord.xy/256.).g-.5;
    col*=1.-.28*pow(abs(uv.x*2.-1.),2.)-.11*smoothstep(.8,1.,uv.y);
    gl_FragColor=vec4(col+grain*.027,1.);
  }`
}));
sky.frustumCulled=false;sky.renderOrder=-2;scene.add(sky);

// The original Milenium silhouette, including the independent diamond.
const emblem=new T.Group();
foreground.add(emblem);
function part(points,depth,bevel){
  const shape=new T.Shape();
  points.forEach(([x,y],i)=>shape[i?'lineTo':'moveTo'](x-63.5,68-y));
  shape.closePath();
  const geometry=new T.ExtrudeGeometry(shape,{depth,bevelThickness:bevel,bevelSize:bevel,bevelSegments:6,steps:1});
  geometry.translate(0,0,-depth/2);
  const material=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec3 P,N,V;
      void main(){
        P=position;
        N=normalMatrix*normal;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        V=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform float time,intro,night;
      varying vec3 P,N,V;
      float bell(float v){return exp(-v*v);}
      void main(){
        vec3 n=normalize(N);
        // Slight convexity in the face sweeps the sunset across the chrome.
        float face=smoothstep(.84,.99,n.z);
        n=normalize(n+face*vec3(P.x*.0024,P.y*.0058+.025*sin(P.x*.098),0.));
        vec3 r=reflect(-normalize(V),n);
        float h=r.y+.12*r.x+.105*sin(4.1*r.x)-.364;
        vec3 chrome=mix(vec3(.08,.026,.067),vec3(.83,.223,.081),smoothstep(-.63,-.16,h));
        chrome=mix(chrome,vec3(1.,.72,.39),smoothstep(-.21,-.055,h));
        chrome=mix(chrome,vec3(1.,.971,.78),smoothstep(-.065,-.01,h));
        chrome=mix(chrome,vec3(.1,.052,.098),smoothstep(-.012,.03,h));
        chrome=mix(chrome,vec3(.31,.212,.31),smoothstep(.02,.135,h));
        chrome=mix(chrome,vec3(.99,.835,.79),smoothstep(.14,.46,h));
        chrome=mix(chrome,vec3(1.,.97,.91),smoothstep(.39,.65,h));
        chrome*=.78+.22*cos(4.2*r.x-1.6*h);
        chrome+=vec3(.43,.36,.33)*bell((r.x-.34*h+.36)*18.);
        chrome+=vec3(.76,.71,.64)*bell((r.x-.31*h-.63)*26.);
        chrome+=vec3(.61,.39,.23)*bell((h+.03)*28.);
        chrome+=vec3(.5,.4,.32)*bell((h-.245)*50.)*.4;
        float edge=1.-face;
        chrome=mix(chrome,vec3(.16,.04,.055)+.62*chrome,edge*.56);
        chrome+=max(0.,dot(n,normalize(vec3(-.6,.72,.3))))*edge*vec3(.99,.88,.72);
        chrome+=vec3(1.,.61,.3)*pow(max(0.,dot(n,normalize(vec3(.85,-.48,.21)))),8.);
        chrome+=vec3(1.,.92,.8)*pow(max(0.,dot(n,normalize(vec3(.72,.22,.71)))),22.);
        float sweep=bell((P.x-P.y*.37-165.*(intro-.63))*.095);
        chrome+=vec3(.89,.81,.76)*sweep*smoothstep(.29,.55,intro)*(1.-smoothstep(.86,1.,intro));
        gl_FragColor=vec4(chrome,1.);
      }`
  });
  const mesh=new T.Mesh(geometry,material);
  emblem.add(mesh);return mesh;
}
part([[12,97],[28,31],[49,31],[66,59],[91,31],[115,31],[99,97],[78,97],[87,60],[62,83],[43,58],[34,97]],12,1.6);
const gem=part([[49,97],[59,87],[66,97],[56,107]],8,.9);
let crop;
let elapsed=0,paused=false,last=0,ratio=1,frames=0,fit=1,active=true,raf;
const clamp=x=>Math.min(1,Math.max(0,x));
function resize(){
  let w=hero.clientWidth,h=hero.clientHeight;
  if(!w||!h)return;
  const scale=Math.min(devicePixelRatio,2,Math.sqrt(2350000/(w*h)))*ratio;
  renderer.setSize(Math.round(w*scale),Math.round(h*scale),false);
  size.set(canvas.width,canvas.height);
  const width=Math.min(w,Math.ceil(h*.58)),height=Math.ceil(h*.62);
  crop={w,h,width,height,left:(w-width)/2};
  mark.style.width=width+'px';mark.style.height=height+'px';mark.style.left=crop.left+'px';
  const dpr=Math.min(2.25,Math.max(1.45,devicePixelRatio));
  metal.setSize(Math.round(width*dpr),Math.round(height*dpr),false);
  camera.aspect=w/h;
  camera.updateProjectionMatrix();
  fit=Math.min(h*.348,w*(w<=740?.54:.354))/h*200/107;
  draw(performance.now(),true);
}
function draw(now,force=false){
  if(hero.hidden)return;
  const noMotion=still||reduced.matches;
  const step=paused||noMotion?0:Math.max(0,Math.min(80,now-last));
  if(!force&&step<1000/49)return;
  if(!force)elapsed+=elapsed<2350?Math.min(now-last,450):step;
  const t=noMotion?0:elapsed/1000;
  let u=noMotion?1:clamp(t/2.35);
  const scroll=clamp(-hero.getBoundingClientRect().top/hero.clientHeight*1.6);
  if(!force&&frames>5&&frames<24&&step>53&&ratio>.65&&t>1){
    ratio*=.79;frames=24;resize();return;
  }
  last=now;frames++;
  mouse.lerp(noMotion?new T.Vector2():target,1-Math.exp(-step*.005));
  const ease=1-Math.pow(1-clamp(u*1.46),4);
  const reveal=1-Math.pow(1-clamp((u-.04)*1.45),3);
  uniforms.time.value=t;
  uniforms.intro.value=u;
  uniforms.horizon.value=.485+(1-ease)*.14-.045*scroll;
  uniforms.night.value=scroll;
  emblem.rotation.set(-.11+mouse.y*.071+.021*Math.sin(t*.72),.11+mouse.x*.183+.062*Math.sin(t*.63)-1.5*(1-reveal),.022*(1-reveal));
  camera.position.z=300+185*(1-ease);
  const viewHeight=2*camera.position.z*Math.tan(37*Math.PI/360);
  const rings=window.orbit?.update(t,u,mouse,step,scroll)??0;
  emblem.position.set(0,viewHeight*(.174+.022*rings+.004*Math.sin(t*1.15)-.147*(1-reveal)+scroll*.08),0);
  emblem.scale.setScalar(fit*(.5+.5*reveal)*(1-rings*(crop.w<720?.39:.22)));
  gem.position.y=-3.3-17*(1-reveal)+.72*Math.sin(t*1.15);
  renderer.render(scene,camera);
  camera.setViewOffset(crop.w,crop.h,crop.left,0,crop.width,crop.height);
  metal.render(foreground,camera);
  camera.clearViewOffset();
  mark.classList.add('visible');
  canvas.classList.add('visible');
}
function loop(t){
  if(paused||!active||document.hidden||reduced.matches||still){raf=0;return}
  draw(t);raf=requestAnimationFrame(loop);
}
function run(){if(!raf){last=performance.now();raf=requestAnimationFrame(loop)}}
window.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')target.set(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1)});
document.addEventListener('pointerleave',()=>target.set(0,0));
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',run);
reduced.addEventListener('change',()=>{draw(performance.now(),true);run()});
new IntersectionObserver(([entry])=>{active=entry.isIntersecting;if(active)run()}).observe(hero);
for(const c of [canvas,mark])c.addEventListener('webglcontextlost',()=>{paused=true;fallback()},{once:true});
function sync(){
  pause.style.display=replay.style.display=still||reduced.matches?'none':'';
  pause.setAttribute('aria-pressed',String(paused));
  pause.title=paused?'Продолжить анимацию':'Приостановить анимацию';
  pause.setAttribute('aria-label',pause.title);
}
pause.onclick=()=>{paused=!paused;if(paused&&elapsed<2350){elapsed=2350;draw(performance.now(),true)}sync();run()};
reduced.addEventListener('change',sync);sync();
window.addEventListener('replay',()=>{
  if(still||reduced.matches)return;
  elapsed=0;paused=false;sync();
  hero.classList.remove('opening');void hero.offsetWidth;hero.classList.add('opening');run();
});
window.addEventListener('scroll',()=>{if(paused||still||reduced.matches)draw(performance.now(),true)},{passive:true});
window.paintScene=resize;
resize();run();
})();
