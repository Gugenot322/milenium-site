/* Milenium studio • truncated icosahedron, separate laminated panels.
   All markings, material maps and geometry are made locally. */
(() => {
  const box = document.querySelector('.orb');
  const canvas = box.querySelector('canvas');
  const still = box.querySelector('img');
  const controls = [...document.querySelectorAll('[data-finish]')];
  let selectFinish;
  controls.forEach((button,i) => button.addEventListener('click', () => {
    controls.forEach(item => item.setAttribute('aria-pressed',String(item===button)));
    document.querySelector('#finish').textContent = button.title;
    still.src = 'assets/ball-'+i+'.webp';
    selectFinish?.(i);
  }));

  if (!window.THREE) return;
  const T = THREE;
  let renderer;
  try {
    const settings={alpha:true,antialias:true,powerPreference:'low-power'};
    const context=canvas.getContext('webgl2',settings)||canvas.getContext('webgl',settings);
    if(!context||(!window.WebGL2RenderingContext && !context.getExtension('OES_standard_derivatives'))) return;
    renderer = new T.WebGLRenderer({canvas,context,...settings});
  } catch { return; }
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(33,1,.1,18);
  camera.position.z = 5.2;
  const ball = new T.Group();
  scene.add(ball);
  const V = (x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const tau = 2*Math.PI;
  const center = list=>list.reduce((s,p)=>s.add(p),V()).divideScalar(list.length);
  const unit = p=>p.clone().normalize();
  const vertices=[], facets=[];
  const phi=(1+Math.sqrt(5))*.5;
  for(const a of [-1,1]) for(const b of [-phi,phi]) vertices.push(V(0,a,b),V(a,b,0),V(b,0,a));
  const q = new T.Quaternion().setFromUnitVectors(unit(vertices[0]),V(0,0,1));
  vertices.forEach(p=>p.applyQuaternion(q));
  const neighbour=vertices.find(p=>Math.abs(p.distanceTo(vertices[0])-2)<.01);
  const angle=Math.PI/2 - Math.atan2(neighbour.y,neighbour.x);
  vertices.forEach(p=>p.applyAxisAngle(V(0,0,1),angle));
  const cut=(a,b)=>a.clone().lerp(b,1/3).normalize();
  const adjacent=(a,b)=>Math.abs(a.distanceTo(b)-2)<.001;
  vertices.forEach((p,i)=>{
    const points=vertices.filter(v=>adjacent(v,p)).map(v=>cut(p,v));
    facets.push(points);
    for(let j=i+1;j<vertices.length;j++){
      const b=vertices[j];
      if(!adjacent(p,b))continue;
      for(let k=j+1;k<vertices.length;k++){
        const c=vertices[k];
        if(adjacent(p,c)&&adjacent(b,c))
          facets.push([cut(p,b),cut(b,p),cut(b,c),cut(c,b),cut(c,p),cut(p,c)]);
      }
    }
  });

  // One stencil atlas. Red, green and blue channels are individual inks.
  function markings() {
    const paper=document.createElement('canvas');
    paper.width=paper.height=2048;
    const c=paper.getContext('2d');
    c.fillStyle='#000'; c.fillRect(0,0,2048,2048);
    const mark=new Path2D('M12 97 28 31H49L66 59 91 31H115L99 97H78L87 60 62 86 43 58 34 97Z M49 97 59 87 66 97 56 107Z');
    function stamp(x,y,s){
      c.save(); c.translate(x,y); c.scale(s,s); c.translate(-64,-64); c.fill(mark); c.restore();
    }
    function label(str,x,y,size,weight=700){
      c.textAlign='center'; c.font=weight+' '+size+'px Arial'; c.fillText(str,x,y);
    }
    function tile(n){
      c.resetTransform(); c.translate((n%4)*512+256,Math.floor(n/4)*512+256);
      c.fillStyle=c.strokeStyle='#f00';
    }
    tile(0);
    stamp(0,-16,2.1);
    label('M I L E N I U M',0,114,19,900);
    tile(1);
    c.rotate(.23);
    for(let i=0;i<80;i++){
      const x=-130+i*3.2;
      if(Math.cos(i*13.4)>.29) continue;
      c.fillRect(x,-25,1+(i%3)*1.5,50);
    }
    label('M L N   –   F C   /   2 7',0,49,15);
    c.fillStyle='#0f0'; c.fillRect(-127,-56,254,5);
    tile(2);
    c.lineWidth=3;
    c.beginPath();c.arc(0,0,105,0,tau);c.stroke();
    for(let j=0;j<60;j++){
      c.rotate(tau/60);
      c.fillRect(-1.5,110,3,j%5?7:16);
    }
    stamp(0,-12,1);
    label('S I Z E   0 5',0,58,14);
    tile(3);
    c.rotate(-.77);
    label('MILENIUM',0,-2,49,900);
    label('F C   2 7    /    W E B   A P P',0,31,14);
    tile(4);
    c.fillStyle='#00f';
    for(let i=0;i<12;i++){
      c.fillRect(-112+18*i,-60,5,120);
    }
    tile(5);
    label('27',0,45,144,900); label('M I L E N I U M',0,86,17);
    tile(6);
    c.fillStyle='#0f0'; stamp(0,0,1.3);
    tile(7);
    c.rotate(-.65);
    c.fillRect(-75,-41,18,16);
    c.fillRect(-50,-41,18,16);
    c.fillRect(-25,-41,18,16);
    label('MLN—27',0,20,37,900);
    label('M A T C H   B A L L',0,50,14);
    const map=new T.CanvasTexture(paper);
    map.flipY=false; map.anisotropy=4;
    return map;
  }

  const finishes=[
    [[.083,.09,.102],[1,.294,.033],[.953,.949,.907]],
    [[.965,.253,.035],[.089,.092,.1],[.076,.074,.07]],
    [[.752,.761,.751],[.108,.118,.128],[.055,.065,.072]]
  ];
  const uniforms={
    base:{value:V(...finishes[0][0])}, ink:{value:V(...finishes[0][1])},
    logo:{value:V(...finishes[0][2])}, decal:{value:markings()}
  };
  const shader=new T.ShaderMaterial({
    uniforms,
    extensions:{derivatives:true},
    vertexShader:`
    attribute float edge;
    attribute float tile;
    attribute vec3 rest;
    varying vec3 worldN, local, incident;
    varying vec2 coord;
    varying float border, label;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;
      worldN=normalMatrix*normal;
      local=rest; coord=uv; border=edge; label=tile;
      incident=-p.xyz;
    }`,
    fragmentShader:`
    varying vec3 worldN, local, incident;
    varying vec2 coord;
    varying float border, label;
    uniform vec3 base,ink,logo;
    uniform sampler2D decal;
    float hash(vec2 p) {
      vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
      p3+=dot(p3,p3.yzx+33.33);
      return fract((p3.x+p3.y)*p3.z);
    }
    float band(float a,float b,float x){
      float w=max(.0003,fwidth(x)*.68);
      return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));
    }
    float shine(vec3 n,vec3 l,vec3 eye,float gloss) {
      return pow(max(0.,dot(n,normalize(normalize(l)+eye))),gloss);
    }
    void main(){
      vec3 e=normalize(incident), d=normalize(local);
      vec3 n=normalize(worldN);
      vec2 uv=coord*76.;
      uv.x+=.5*mod(floor(uv.y),2.);
      vec2 g=fract(uv)-.5;
      float rnd=hash(floor(uv));
      float relief=(1.-smoothstep(.26,.46,length(g)));
      float grain=hash(floor(coord*526.));
      float dist=length(fwidth(coord)*76.);
      float detail=1.-smoothstep(.47,1.5,dist);
      n.xy+=.15*g*relief*detail+.037*vec2(grain-.5,rnd-.5);
      n=normalize(n);
      // Tangential speed stripes running across panels, with a split pinstripe.
      float p=dot(d,normalize(vec3(.84,-.51,-.08)))+.075*sin(d.z*4.+d.y*2.);
      float j=abs(p+.07);
      float s=d.y*.43+d.x*.14+d.z*.25;
      float lead=j+.045*sin(4.*s);
      float paint=band(.557,.728,lead)+band(.496,.517,lead)+band(.758,.77,lead);
      float trace=band(.46,.463,lead)+band(.784,.788,lead);
      float dash=band(.60,.628,lead)*band(.025,.565,fract(s*103.));
      paint*=1.-dash*.80;
      float pent=step(9.5,label);
      float id=floor(mod(label+.05,10.));
      vec2 atlas=(vec2(mod(id,4.),floor(id*.25))+clamp(coord,.01,.99))*.25;
      vec3 type=texture2D(decal,atlas).rgb;
      vec3 albedo=base*(1.-pent*.23);
      albedo=mix(albedo,ink,paint);
      albedo=mix(albedo,logo,trace*.92);
      albedo=mix(albedo,mix(logo,base,paint),type.r);
      albedo=mix(albedo,ink,type.g);
      albedo*=1.-type.b*.45;
      float side=smoothstep(.70,.96,border);
      albedo=mix(albedo,vec3(.041),side);
      float bevel=band(.045,.65,border);
      float rough=1.+.17*(rnd-.5)+.22*(grain-.5)+.18*(relief-.5)*detail;
      vec3 key=normalize(vec3(-.57,.82,.59));
      float sun=max(0.,dot(n,key));
      float ambient=.39+.155*n.y+.055*n.x;
      vec3 exitant=albedo*(ambient+.76*sun+.13*max(0.,n.x))*rough;
      float light=shine(n,key,e,23.)*.255+shine(n,key,e,115.)*.090;
      light+=shine(n,vec3(-.88,.41,-.49),e,27.)*.41;
      light+=shine(n,vec3(.93,.22,-.62),e,24.)*.27;
      light+=shine(n,vec3(.12,-1.,-.8),e,18.)*.108;
      light+=pow(1.-max(0.,dot(e,n)),3.)*.28;
      light*=1.+.52*bevel;
      exitant+=light*vec3(.94,.97,1.)*pow(rough,2.6);
      exitant+=.035*paint;
      exitant*=1.-.86*side;
      gl_FragColor=vec4(exitant,1.);
    }`
  });

  // Curve each piece around the unit sphere. The outer rings roll into
  // a sidewall; the underside is closed so the seams hold up in flight.
  const pieces=[];
  facets.forEach((points,i)=>{
    const mid=center(points),axis=unit(mid);
    const u=unit(V().crossVectors(V(0,1,0),axis));
    const v=unit(V().crossVectors(axis,u));
    const az=t=>Math.atan2(t.dot(v),t.dot(u));
    points.sort((a,b)=>az(a)-az(b));
    const radius=mid.distanceTo(points[0]);
    const edgeSamples=[];
    const N=points.length;
    points.forEach((p,k)=>{
      const next=points[(k+1)%N],prev=points[(k+N-1)%N];
      const a=p.clone().lerp(prev,.065), b=p.clone().lerp(next,.065);
      for(let j=0;j<6;j++){
        const t=j/6;
        edgeSamples.push(a.clone().lerp(p,t).lerp(p.clone().lerp(b,t),t));
      }
      for(let j=0;j<18;j++) edgeSamples.push(b.clone().lerp(next.clone().lerp(p,.065),j/18));
    });
    let label=9;
    if(i===0)label=0;
    else if(axis.z>.63){
      if(axis.x<-.2&&axis.y<-.3)label=1;
      if(axis.x>.3&&axis.y>.05)label=7;
    } else if(axis.z<.1) label=[2,9,3,4,9,9,6,9,7,9,1,9,9,9,5][i%15];
    if(N===5)label+=10;
    const pos=[],rest=[],uv=[],edge=[],tile=[],index=[];
    let rings=[];
    for(let j=0;j<17;j++)rings.push([.91*j/16,1-.003*(j/16)**3,0]);
    rings=rings.concat([[.94,.996,.02],[.961,.994,.12],[.973,.991,.29],[.98,.986,.49],[.983,.979,.68],[.984,.966,.87],[.984,.931,1],[.946,.92,1],[.01,.92,1]]);
    const m=edgeSamples.length;
    rings.forEach(([fraction,r,height],j)=>{
      edgeSamples.forEach((p,k)=>{
        const local=mid.clone().lerp(p,fraction);
        uv.push(.5+.485*local.dot(u)/radius,.5-.485*local.dot(v)/radius);
        const point=unit(local).multiplyScalar(r);
        rest.push(...point.toArray());
        pos.push(...point.sub(axis).toArray());edge.push(height);tile.push(label);
        if(j>0){
          const a=m*(j-1)+k,b=m*(j-1)+(k+1)%m;
          index.push(a,a+m,b,b,a+m,b+m);
        }
      });
    });
    const geometry=new T.BufferGeometry();
    for(const [name,arr,size] of [['position',pos,3],['rest',rest,3],['uv',uv,2],['tile',tile,1],['edge',edge,1]]){
      geometry.setAttribute(name,new T.Float32BufferAttribute(arr,size));
    }
    geometry.setIndex(index);geometry.computeVertexNormals();
    const mesh=new T.Mesh(geometry,shader);
    mesh.position.copy(axis);
    ball.add(mesh);
    pieces.push({mesh,axis});
  });
  const membrane = new T.ShaderMaterial({
    vertexShader:`
    varying vec3 normalView;
    varying vec2 coord;
    void main(){
      normalView=normalMatrix*normal;coord=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`
    varying vec3 normalView;
    varying vec2 coord;
    void main() {
      vec3 n=normalize(normalView);
      float rim=1.-smoothstep(.1,.6,n.z);
      float l=dot(n,normalize(vec3(-.44,.7,.61)));
      vec2 p=coord*vec2(178.,89.);
      p.x+=.5*mod(floor(p.y),2.);
      float stipple=smoothstep(.15,.26,length(fract(p)-.5));
      float rib=sin(coord.y*480.)*.02;
      float ring=smoothstep(.003,.005,abs(abs(coord.y-.5)-.18));
      vec3 col=vec3(1.,.276,.03)*(.55+.55*l+rib+.12*stipple);
      col+=.34*pow(max(0.,dot(n,normalize(vec3(-.51,.64,.65)))),12.)*vec3(1.,.75,.41);
      gl_FragColor=vec4((col+rim*vec3(.16,.06,.02))*(.8+.2*ring),1.);
    }`
  });
  const core=new T.Mesh(new T.SphereGeometry(.924,64,48),membrane);
  ball.add(core);

  const mobility=matchMedia('(prefers-reduced-motion: reduce)');
  const hero=document.querySelector('.hero');
  const pointer={x:0,y:0};
  let drag=null, yaw=0, tilt=0, spin=0, manual=false, finish=0;
  let shown=true, last=0, elapsed=0, bloom=0, progress=0, raf;
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  const ease=x=>x*x*(3-2*x);
  function resize(){
    const width=canvas.clientWidth;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,1600/width,2));
    renderer.setSize(width,width,false);
    scroll();
  }
  function scroll(){
    const rect=hero.parentElement.getBoundingClientRect();
    const length=rect.height-hero.offsetHeight;
    progress=length>1 ? clamp(-rect.y/length,0,1) : 0;
    shown=rect.bottom>0&&rect.y<innerHeight;
    request();
  }
  function request(){
    if(!box.disabled&&!raf&&shown&&!document.hidden) raf=requestAnimationFrame(draw);
  }
  const dark=document.querySelector('#motion');
  const quiet=()=>dark?.getAttribute('aria-pressed')==='true';
  const swatch=finishes.map(set=>set.map(rgb=>V(...rgb)));
  function draw(now){
    raf=0;
    const dt=Math.min(.05,(now-last)/1000);
    last=now;
    const calm=quiet();
    if(!calm)elapsed+=dt;
    const t=elapsed;
    const curve=calm?0:ease(progress);
    const first=calm?1:Math.min(t/1.58,1);
    const enter=Math.pow(1-first,3);
    const landing=first<.68?Math.pow(1-first/.68,2):-.16*Math.sin((first-.68)*Math.PI/.32)**2;
    const a=calm?1:1-Math.exp(-11*dt);
    const target=manual ? .275-.64*curve : 0;
    bloom+=(target-bloom)*a;
    if(!drag) {
      if(!calm)yaw+=spin*dt;
      spin=calm?0:spin*Math.exp(-dt*3.8);
    }
    ball.rotation.order='YXZ';
    const px=calm||drag?0:pointer.x,py=calm||drag?0:pointer.y;
    ball.rotation.x+=(tilt-.10+.20*py+(calm?0:.062*Math.sin(.71*t))-ball.rotation.x)*a;
    ball.rotation.y+=(yaw-.12+.27*px+(calm?0:.12*Math.sin(.82*t))+curve*6.05+enter*3.35-ball.rotation.y)*a;
    ball.rotation.z=-.137+(calm?0:Math.sin(.61*t)*.042)-.18*curve;
    ball.position.y=calm?0:Math.sin(t*1.25)*.033+.48*landing;
    // Resize the frustum with the CSS surface. No new GPU allocations
    // while scrolling and no rectangular canvas cuts across flying panels.
    const zoom=1+curve*.44+enter*.52;
    canvas.style.transform='translate(-50%, -50%) scale('+zoom+')';
    camera.fov=Math.atan(Math.tan(33*Math.PI/360)*zoom)*360/Math.PI;
    camera.updateProjectionMatrix();
    const spread=curve*.63+bloom+enter*.58;
    pieces.forEach(({mesh,axis},i)=>{
      const variation=1+.22*Math.sin(1.71*i);
      mesh.position.copy(axis).multiplyScalar(1+spread*variation);
      mesh.rotation.set(spread*.41*Math.cos(i),spread*.57*Math.sin(i),spread*.45);
    });
    ball.scale.setScalar(1-.51*bloom-.34*curve-.29*enter);
    core.scale.setScalar(1-.09*curve);
    box.style.setProperty('--break',curve.toFixed(3));
    ['base','ink','logo'].forEach((name,i)=>uniforms[name].value.lerp(swatch[finish][i],a));
    renderer.render(scene,camera);
    box.classList.add('ready');
    if(!calm&&!document.querySelector('dialog[open]'))request();
  }
  selectFinish=i=>{finish=i; if(!quiet())spin=5.1; request()};
  function toggleParts(){
    manual=!manual;
    box.setAttribute('aria-pressed',String(manual));
    box.setAttribute('aria-label',manual?'Собрать мяч':'Разобрать мяч');
    request();
  }
  box.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    drag={x:e.clientX,y:e.clientY,yaw,tilt,time:performance.now(),prev:e.clientX,moved:false};
    spin=0; box.setPointerCapture(e.pointerId);
  });
  window.addEventListener('pointermove',e=>{
    if(drag){
      const x=e.clientX-drag.x, y=e.clientY-drag.y;
      if(Math.abs(x)+Math.abs(y)>5)drag.moved=true;
      const scale=5/box.clientWidth;
      yaw=drag.yaw+x*scale; tilt=clamp(drag.tilt+y*scale,-1.45,1.45);
      const time=performance.now();
      spin=clamp((e.clientX-drag.prev)*scale*1000/Math.max(14,time-drag.time),-6,6);
      drag.time=time;drag.prev=e.clientX;
      request();
    }else if(e.pointerType==='mouse'){
      pointer.x=e.clientX/innerWidth*2-1;
      pointer.y=e.clientY/innerHeight*2-1;
    }
  });
  box.addEventListener('pointerup',()=>{
    if(drag&&!drag.moved)toggleParts();
    if(drag&&performance.now()-drag.time>80)spin=0;
    drag=null;
  });
  box.addEventListener('pointercancel',()=>{spin=0;drag=null});
  box.addEventListener('click',e=>{if(e.detail===0)toggleParts()});
  box.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();yaw+=e.key==='ArrowRight'?.56:-.56;request();
    }
  });
  document.querySelectorAll('dialog').forEach(item=>item.addEventListener('close',request));
  dark?.addEventListener('click',request);
  mobility.addEventListener('change',request);
  window.addEventListener('resize',resize);
  window.addEventListener('scroll',scroll,{passive:true});
  document.addEventListener('visibilitychange',request);
  canvas.addEventListener('webglcontextlost',()=>{
    cancelAnimationFrame(raf);raf=0;box.classList.remove('ready');box.disabled=true;
  });
  canvas.addEventListener('webglcontextrestored',()=>{box.disabled=false;request()});
  box.removeAttribute('disabled');
  resize();
})();
