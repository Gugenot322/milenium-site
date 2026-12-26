/* A six-shot, reversible product film. Everything is built from geometry
   in this file. No video decoder, network or audio permissions. */
(() => {
  const film=document.querySelector('#film');
  const get=s=>film.querySelector(s);
  const pivot=get('.object');
  const chapters=[
    ['Кристаллы','СБЧ','Сравни составы и рассчитай стоимость группы.',0,1],
    ['Замки','КЛУБ','Защити состав и найди недостающие версии.',2,3],
    ['Наборы','ПАКИ','Открой свои наборы и подготовь предметы к продаже.',4,5],
    ['Радар','РЫНОК','Сравни свежие лоты и проверь стратегию.',6,7],
    ['Монеты','ПРОФИТ','Сверь цены и спланируй матчи ради наград.',8,9],
    ['Команды','КЛАВИШИ','Следи за событиями и управляй клубом с клавиатуры.',10,11]
  ];
  const pad=x=>String(x).padStart(2,'0');
  const tray=get('.cuts');
  const posters=[...document.querySelectorAll('.photos img')];
  let idx=0,elapsed=0,paused=true,lastTime=0,frameId,gl,grab=null,spin=0,vertical=0;
  let reduce=()=>document.body.classList.contains('paused');
  chapters.forEach(([name],i)=>{
    const stop=document.createElement('button');stop.ariaLabel='Кадр '+(i+1)+' · '+name;
    stop.innerHTML='<i></i>';stop.onclick=()=>jump(i);tray.append(stop);
    const link=posters[i].closest('button');
    link.querySelector('span').textContent=pad(i+1)+' / '+name;
    link.onclick=()=>open(i);
  });
  const canvas=get('canvas');
  function engine(){
    const T=window.THREE;
    if(!T)return false;
    const settings={alpha:true,antialias:true,powerPreference:'low-power'};
    const context=canvas.getContext('webgl2',settings)||canvas.getContext('webgl',settings);
    if(!context)return false;
    const renderer=new T.WebGLRenderer({...settings,canvas,context});
    const camera=new T.PerspectiveCamera(33,1,.1,18);
    camera.position.z=6.9;
    const scene=new T.Scene(),product=new T.Group();
    scene.add(product);
    const TAU=Math.PI*2;
    const part=(parent,geometry,mat,x=0,y=0,z=0)=>{
      const item=new T.Mesh(geometry,mat);
      item.position.set(x,y,z);parent.add(item);return item;
    };
    const group=(parent,x=0,y=0,z=0)=>{
      const item=new T.Group();item.position.set(x,y,z);parent.add(item);return item;
    };
    const metal=(paint,shine,grain=.05,stencil=null)=>new T.ShaderMaterial({
      uniforms:{paint:{value:new T.Color(paint)},shine:{value:shine},grain:{value:grain},decal:{value:stencil}},
      defines:stencil?{LABEL:1}:{},
      vertexShader:`
        varying vec3 vN,eye,pos;
        varying vec2 coord;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*p;
          vN=normalMatrix*normal;eye=-p.xyz;coord=uv;pos=position;
        }`,
      fragmentShader:`
        varying vec3 vN,eye,pos;
        varying vec2 coord;
        uniform vec3 paint;
        uniform float shine,grain;
        uniform sampler2D decal;
        float rand(vec2 v){vec3 a=fract(v.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
        float strip(float lo,float hi,float d,float feather){
          return smoothstep(lo-feather,lo+feather,d)*(1.-smoothstep(hi-feather,hi+feather,d));
        }
        void main(){
          vec3 n=normalize(vN),e=normalize(eye);
          float speck=rand(floor((pos.xy+pos.zz*.89)*390.))-.5;
          vec3 ray=reflect(-e,n);
          vec3 key=normalize(vec3(-.6,.9,.72));
          float d=.72*ray.y+.38*ray.x-.16*ray.z;
          float env=.045+.18*max(0.,ray.y);
          env+=.68*strip(.03,.46,d,.048)+.27*strip(.15,.43,d,.23);
          env+=.85*strip(-.575,-.53,d,.018);
          env+=.64*strip(.54,.65,ray.x-.19*ray.y,.018);
          env+=.45*strip(-.95,-.69,ray.x,.09);
          float f=pow(1.-max(0.,dot(e,n)),3.);
          float diffuse=.54+.5*max(dot(key,n),0.)+.19*n.y;
          float spec=pow(max(0.,dot(ray,key)),12.);
          vec3 color=paint;
          #ifdef LABEL
            color=texture2D(decal,coord).rgb;
          #endif
          vec3 body=color*diffuse;
          vec3 cold=vec3(.86,.95,1.);
          vec3 polish=env*(color*.65+cold*.42);
          vec3 outColor=mix(body,polish,shine)+cold*(f*.33+spec*.32+env*.15);
          outColor+=vec3(.85,.22,.035)*strip(-.96,-.55,ray.y,.12)*(.08+.45*shine);
          outColor+=speck*grain;
          gl_FragColor=vec4(outColor,1.);
        }`
    });
    const alloy=metal(0xe5e8e9,.95),black=metal(0x101115,.09,.087),orange=metal(0xff4908,.07,.07);
    const porcelain=metal(0xf8f8f6,.08),copper=metal(0xff5e0d,.45),dark=metal(0x24242a,.28);
    function plate(w,h,r,depth,bevel=.04){
      const shape=new T.Shape(),x=w/2-r,y=h/2-r;
      shape.moveTo(-x,h/2);shape.lineTo(x,h/2);
      shape.quadraticCurveTo(w/2,h/2,w/2,y);shape.lineTo(w/2,-y);
      shape.quadraticCurveTo(w/2,-h/2,x,-h/2);shape.lineTo(-x,-h/2);
      shape.quadraticCurveTo(-w/2,-h/2,-w/2,-y);shape.lineTo(-w/2,y);
      shape.quadraticCurveTo(-w/2,h/2,-x,h/2);
      const g=new T.ExtrudeGeometry(shape,{depth,bevelThickness:bevel,bevelSize:bevel,bevelSegments:6,curveSegments:12});
      g.translate(0,0,-depth/2);return g;
    }
    function logo(parent,mat,size,z){
      const shell=group(parent,0,0,z);
      for(const path of [[[12,97],[28,31],[49,31],[66,59],[91,31],[115,31],[99,97],[78,97],[87,60],[62,86],[43,58],[34,97]],[[49,97],[59,87],[66,97],[56,107]]]){
        const shape=new T.Shape(path.map(([x,y])=>new T.Vector2((x-64)*size/103,(65-y)*size/103)));
        part(shell,new T.ExtrudeGeometry(shape,{depth:.026,bevelThickness:.008,bevelSize:.006,bevelSegments:3}),mat);
      }
      return shell;
    }
    function ring(parent,r,thick,mat,z=0){
      return part(parent,new T.TorusGeometry(r,thick,12,120),mat,0,0,z);
    }
    function disk(parent,r,thick,mat,z=0){
      const c=part(parent,new T.CylinderGeometry(r,r,thick,112),mat,0,0,z);
      c.rotation.x=Math.PI/2;return c;
    }
    function paper(w,h,draw){
      const c=document.createElement('canvas');c.width=w;c.height=h;
      const ctx=c.getContext('2d');draw(ctx);
      const tex=new T.CanvasTexture(c);tex.anisotropy=4;return tex;
    }
    const factories=[
      root=>{
        const ice=group(root);
        const diamond=new T.OctahedronGeometry(1,0);
        const mid=part(ice,diamond,orange);mid.scale.set(1.02,1.42,.84);
        const wire=new T.LineSegments(new T.EdgesGeometry(diamond),new T.LineBasicMaterial({color:0xffffff}));
        wire.scale.set(1.16,1.61,.96);ice.add(wire);
        const shards=[];
        for(let i=0;i<8;i++){
          const a=i/4|0,b=i%4;
          const arm=group(ice);arm.rotation.y=b*TAU/4;
          const geo=new T.BufferGeometry();
          const vs=[0,0,.92, .92,0,0, 0,1.31,0, .13,.09,.12];
          const order=[0,1,2,2,3,0,1,3,2,3,1,0];
          geo.setAttribute('position',new T.Float32BufferAttribute(order.flatMap(i=>vs.slice(3*i,3*i+3)),3));
          geo.computeVertexNormals();
          const slab=part(arm,geo,b===1&&a===1?copper:alloy);
          slab.scale.y=a?-1:1;
          shards.push({slab,a});
        }
        const orbit=ring(root,1.61,.012,alloy);orbit.rotation.x=.97;
        return (t,p)=>{
          ice.rotation.set(.16*Math.sin(t*2),-.4+t*.6,-.24+.15*Math.sin(t));
          shards.forEach(({slab,a},i)=>{
            const d=.055+.32*(.5+.5*Math.sin(t*1.6+i*.18))+.32*p;
            slab.position.set(d,(a?-1:1)*d*1.3,d);
          });
          orbit.rotation.y=.45+t*.28;root.scale.setScalar(.91);
        };
      },
      root=>{
        const body=group(root,0,-.43);
        part(body,plate(2.02,1.54,.21,.56,.11),black);
        part(body,plate(1.98,1.51,.19,.04),dark,0,0,.365);
        part(body,plate(1.94,1.45,.17,.04),orange,0,0,.419);
        logo(body,black,.79,.49);
        for(let s of [-1,1])for(let t of [-1,1]){
          const cap=disk(body,.048,.024,alloy,.487);cap.position.set(s*.8,t*.556,.487);
          part(body,new T.BoxGeometry(.061,.009,.006),dark,s*.8,t*.556,.501).rotation.z=s*t*.54;
        }
        const shackle=group(root,-.63,.19);
        const path=new T.CurvePath();
        path.add(new T.LineCurve3(new T.Vector3(0,-.57,0),new T.Vector3(0,.61,0)));
        const pts=[];
        for(let i=0;i<=24;i++)pts.push(new T.Vector3(.63-.63*Math.cos(Math.PI*i/24),.61+.63*Math.sin(Math.PI*i/24),0));
        path.add(new T.CatmullRomCurve3(pts));
        path.add(new T.LineCurve3(new T.Vector3(1.26,.61,0),new T.Vector3(1.26,-.1,0)));
        part(shackle,new T.TubeGeometry(path,100,.153,32),alloy);
        for(const x of [0,1.26])part(shackle,new T.CylinderGeometry(.151,.151,.02,32),alloy,x,x?-.1:-.57);
        for(const x of [-.63,.63])part(root,new T.CylinderGeometry(.23,.24,.079,32),dark,x,.45);
        return (t,p)=>{
          root.rotation.set(.32*Math.sin(.82*t),-.58+.37*Math.sin(t*1.6),-.24+.08*Math.cos(t*2));
          const lift=Math.pow(.5+.5*Math.cos(t*1.57),2);
          shackle.position.y=.2+lift*.48;shackle.rotation.y=lift*.43;
          body.position.y=-.43-p*.7;root.scale.setScalar(.9);
        };
      },
      root=>{
        const foil=(light)=>metal(0xeeeeee,.046,.09,paper(768,1024,c=>{
          c.fillStyle=light?'#e1e2e0':'#ff520e';c.fillRect(0,0,768,1024);
          c.save();c.translate(384,512);c.rotate(-.64);
          c.fillStyle='#111213';c.fillRect(-950,-216,1900,432);
          for(const y of [-274,-247,238,262])c.fillRect(-950,y,1900,8);
          c.restore();c.fillStyle='#111';c.font='900 43px Arial';c.fillText('MILENIUM',60,145);
          c.font='bold 22px monospace';c.fillText('ULTIMATE TEAM',500,905);
          for(let j=0;j<90;j++)if(Math.cos(j*.81)>.08)c.fillRect(65+2.7*j,861,2.1,64);
          const logo2d=new Path2D('M12 97 28 31H49L66 59 91 31H115L99 97H78L87 60 62 86 43 58 34 97Z M49 97 59 87 66 97 56 107Z');
          c.save();c.translate(193,312);c.scale(3,3);c.fillStyle=light?'#f7f7f4':'#ff520f';c.fill(logo2d);c.restore();
          for(let i=0;i<768;i+=8){c.fillStyle='#1116';c.fillRect(i,0,4,50);c.fillRect(i,974,4,50)}
        }));
        const film=foil(false),silver=foil(true);
        const sheet=new T.PlaneGeometry(1.76,2.53,100,66),pos=sheet.attributes.position;
        for(let i=0;i<pos.count;i++){
          const x=pos.getX(i),y=pos.getY(i),f=Math.min(1,Math.max(0,1.25-Math.abs(y))*6);
          pos.setZ(i,f*(.15-.12*x*x)+Math.sin(38*x+y*1.7)*.006+Math.cos(68*x)*.024*(1-f)+Math.sin(x*11+y)*.008);
        }
        sheet.computeVertexNormals();
        const packs=[-1,1,0].map((s,i)=>{
          const pack=group(root);
          part(pack,sheet,i===2?film:silver);
          const back=part(pack,sheet,dark);back.rotation.y=Math.PI;
          return pack;
        });
        return (t,p)=>{
          root.rotation.set(-.07,.27*Math.sin(t*1.28),.125*Math.sin(t));
          packs.forEach((pack,i)=>{
            const s=i===2?0:i===0?-1:1,open=.58+.24*Math.sin(t*1.72)+p*.74;
            pack.position.set(open*s,.07*Math.cos(t*1.9+i),s?-.48:.24);
            pack.rotation.set(-.12,-.25*s,-.39*s*open-.14);
          });
        };
      },
      root=>{
        const scope=group(root);
        disk(scope,1.36,.24,dark);disk(scope,1.26,.12,black,.1);
        ring(scope,1.315,.058,alloy,.12);ring(scope,1.22,.012,orange,.16);
        const rings=[.32,.62,.91,1.12].map(r=>ring(scope,r,.009,alloy,.17));
        const bezel=group(scope);
        for(let i=0;i<72;i++){
          const arm=group(bezel);arm.rotation.z=i*TAU/72;
          part(arm,new T.BoxGeometry(i%6?.012:.03,i%6?.054:.15,.022),i%6?porcelain:orange,0,1.17,.18);
        }
        const pointer=group(scope);
        part(pointer,plate(.038,1,.02,.025,.009),orange,0,.53,.26);
        disk(scope,.12,.19,copper,.26);ring(scope,.122,.025,alloy,.34);
        const signals=[[.56,.46],[-.39,.6],[.26,-.44],[-.82,-.28]].map(([x,y])=>part(scope,new T.SphereGeometry(.068,22,18),orange,x,y,.245));
        return (t,p)=>{
          scope.rotation.set(.43+.2*Math.sin(t*1.4),-.49+.38*Math.cos(t*1.2),-.32+t*.32);
          pointer.rotation.z=-t*2.7;
          rings.forEach((r,i)=>r.position.z=.19+(.054+.055*Math.sin(t*1.62)+p*.16)*(4-i));
          bezel.position.z=.05+.22*p;
          signals.forEach((s,i)=>s.scale.setScalar(.75+.43*Math.cos(t*3+i*1.37)));
        };
      },
      root=>{
        const coins=[];
        for(let i=0;i<5;i++){
          const c=group(root);coins.push(c);
          const paint=i===0?orange:alloy;
          disk(c,.78,.143,paint);
          for(const side of [-1,1]){
            ring(c,.74,.032,paint,side*.075);ring(c,.63,.009,i===0?black:dark,side*.081);
          }
          logo(c,i===0?black:copper,.85,.084);
          for(let j=0;j<74;j++){
            const twist=group(c);twist.rotation.z=j*TAU/74;
            part(twist,new T.BoxGeometry(.018,.014,.1),dark,0,.78);
          }
        }
        return (t,p)=>{
          root.rotation.set(.055,.13*Math.sin(t),-.13);
          coins.forEach((c,i)=>{
            const step=i*1.57+.56*t;
            const r=(1.34+.5*p)*(i?1:0);
            c.position.set(Math.cos(step)*r,Math.sin(step)*r,i?-.48+.56*Math.sin(step*2):.28);
            c.rotation.set(i?step*.5:.1+.24*Math.sin(t),i?.78*Math.sin(1.84*t+i*2.13):-.39+.62*Math.sin(t*1.1),i?step:-.24);
            c.scale.setScalar(i?.59+.08*Math.cos(step):1.2);
          });
        };
      },
      root=>{
        const buttons=[];
        [...'TESGXZ'].forEach((letter,i)=>{
          const cap=group(root);
          part(cap,plate(.74,.74,.115,.34,.075),i===0?orange:black);
          part(cap,plate(.685,.685,.112,.032,.049),i===0?orange:dark,0,0,.203);
          const ink=paper(256,256,c=>{
            c.fillStyle=i?'#25252b':'#ff4908';c.fillRect(0,0,256,256);
            c.fillStyle=i?'#fdfdfa':'#101112';c.font='bold 170px Arial';c.textAlign='center';c.fillText(letter,128,184);
          });
          part(cap,new T.PlaneGeometry(.61,.61),metal(0xeeeeee,.02,.045,ink),0,0,.27);
          buttons.push(cap);
        });
        return (t,p)=>{
          root.rotation.set(.38+.14*Math.cos(t),-.32+.15*Math.sin(t),.25);
          buttons.forEach((cap,i)=>{
            const s=.98+p*.66;
            cap.position.set((i%3-1)*s,(i<3?.5:-.5)*s,.3*Math.sin(i*1.37-t*3)+.2*p*i);
          });
        };
      }
    ];
    const models=factories.map(fn=>{const obj=group(product);return {obj,update:fn(obj)}});
    const resize=()=>{
      const w=pivot.clientWidth;
      if(w>0)renderer.setSize(Math.min(1480,w*Math.max(1.5,devicePixelRatio)),Math.min(1480,w*Math.max(1.5,devicePixelRatio)),false);
    };
    resize();
    function draw(i,t,enter,x,y){
      models.forEach(({obj},k)=>obj.visible=k===i);
      models[i].update(t,enter);
      product.rotation.set(y*.63+enter*.47,x+enter*2.47,enter*.37);
      product.position.y=.049*Math.sin(t*2.2);
      product.scale.setScalar(1-.31*enter);
      renderer.render(scene,camera);
    }
    return {draw,resize};
  }
  function jump(i){
    idx=(i+chapters.length)%chapters.length;elapsed=0;spin=vertical=0;
    const [label,word,description,a,b]=chapters[idx];
    film.dataset.scene=idx;
    get('.super').textContent=word;
    get('.shot-title').textContent=pad(idx+1)+' / 06     '+label;
    get('.shot-caption').textContent=description;
    get('.backup').src=posters[idx].src;
    [...tray.children].forEach((el,k)=>el.setAttribute('aria-pressed',String(k===idx)));
    const links=get('.shot-links');links.replaceChildren();
    for(const n of [a,b]){
      const button=document.createElement('button');
      button.textContent=modulesUT[n].name+' ↗';
      button.onclick=()=>{
        film.close();
        const tab=document.querySelector('[data-panel="'+modulesUT[n].key+'"]');
        tab.click();tab.focus({preventScroll:true});document.querySelector('#demo').scrollIntoView();
      };
      links.append(button);
    }
    if(!paused&&!reduce()){
      get('.super').animate([{transform:'translate(-50%, -40%) scale(.75)',opacity:0},{transform:'translate(-50%, -50%) scale(1)',opacity:1}],{duration:760,easing:'cubic-bezier(.15,.76,.22,1)'});
      get('.mixer').animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],{duration:640,easing:'ease-out'});
    }
    render();
  }
  function render(){
    const t=elapsed/1000;
    const entrance=paused?0:(1-Math.min(1,t/1.26))**3;
    if(gl)gl.draw(idx,t+.57,entrance,spin,vertical);
    [...tray.children].forEach((b,k)=>b.style.setProperty('--played',k<idx?1:k===idx?t/5:0));
  }
  function tick(now){
    if(!film.open||paused)return;
    if(!grab&&!document.hidden)elapsed+=Math.min(120,now-lastTime);
    lastTime=now;
    if(elapsed>=5000){
      if(idx===chapters.length-1){toggle(true);return}
      jump(idx+1);
    }
    render();frameId=requestAnimationFrame(tick);
  }
  function toggle(stop){
    paused=stop;
    cancelAnimationFrame(frameId);
    get('.hold').ariaLabel=paused?'Продолжить тур':'Пауза в туре';
    get('.hold').textContent=paused?'▶':'Ⅱ';
    if(elapsed>=5000&&!paused)jump(0);
    render();
    if(!paused){lastTime=performance.now();frameId=requestAnimationFrame(tick)}
  }
  function open(i){
    film.showModal();document.body.classList.add('cinema');
    if(gl===undefined){
      try{gl=engine()}catch{gl=false}
    }
    if(gl)gl.resize();
    film.classList.toggle('has-3d',!!gl);
    paused=reduce();jump(i);toggle(paused);
  }
  document.querySelectorAll('[data-film]').forEach(button=>button.onclick=()=>open(0));
  get('.quit').onclick=()=>film.close();
  film.onclose=()=>{cancelAnimationFrame(frameId);document.body.classList.remove('cinema');grab=null};
  get('.hold').onclick=()=>toggle(!paused);
  get('.prior').onclick=()=>jump(idx-1);
  get('.after').onclick=()=>jump(idx+1);
  film.onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();jump(idx+(e.key==='ArrowRight'?1:-1))}
    if(e.key==='/')e.stopPropagation();
  };
  pivot.onpointerdown=e=>{if(gl){pivot.setPointerCapture(e.pointerId);grab={x:e.clientX,y:e.clientY,a:spin,b:vertical}}};
  pivot.onpointermove=e=>{if(grab){spin=grab.a+6*(e.clientX-grab.x)/pivot.clientWidth;vertical=grab.b+6*(e.clientY-grab.y)/pivot.clientHeight;render()}};
  pivot.onlostpointercapture=()=>grab=null;
  window.addEventListener('resize',()=>{if(gl&&film.open){gl.resize();render()}});
  canvas.addEventListener('webglcontextlost',()=>{gl=false;film.classList.remove('has-3d')});
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',e=>{if(e.matches&&film.open)toggle(true)});
})();
