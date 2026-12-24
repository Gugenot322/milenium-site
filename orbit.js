(()=>{
  const sky=document.querySelector('#sky'),toggle=document.querySelector('#rings');
  const plates=['cards','profit','keys','solve'].map(name=>{
    const button=document.createElement('button');
    button.setAttribute('aria-label',document.querySelector('[data-demo='+name+']').textContent);
    button.className='satellite '+name;
    button.innerHTML='<span><img src="shots/'+name+'.png" alt="" draggable="false"></span>';
    button.onclick=()=>window.openExample(name);
    sky.append(button);
    return button;
  });
  const ring=document.createElement('div');
  ring.className='trail';
  sky.append(ring);
  let angle=-.83,visible=true;
  const hover=matchMedia('(hover:hover)');
  toggle.onclick=()=>{
    visible=!visible;
    toggle.title=visible?'Скрыть орбиту':'Показать орбиту';
    toggle.setAttribute('aria-pressed',String(visible));
    for(const node of [...plates,ring])node.hidden=!visible;
    window.paintScene?.();
  };
  window.addEventListener('replay',()=>angle=-.83);
  window.orbit={update(t,u,mouse,step,scroll){
    if(!visible)return 0;
    const w=sky.clientWidth,h=sky.clientHeight;
    const r=Math.min(w*.337,h*.59),y=h*.319,depth=h*.134;
    const progress=Math.min(1,Math.max(0,(u-.43)/.57));
    const a=1-(1-progress)**3,fade=a*Math.max(0,1-scroll*2.7);
    const tilt=-.057+mouse.y*.025;
    const active=plates.find(img=>img.matches(':focus-visible')||(hover.matches&&img.matches(':hover')));
    if(!active&&u===1)angle+=step*.000147;
    ring.style.cssText='width:'+2*r+'px;height:'+2*depth+'px;top:'+y+'px;opacity:'+fade+';transform:translate(-50%,-50%) rotate('+tilt+'rad)';
    plates.forEach((img,i)=>{
      const phase=angle+i*Math.PI/2+1.6*(1-a);
      const z=Math.cos(phase),x=Math.sin(phase);
      const scale=(.83+.17*z)*(1-.13*Math.pow(Math.max(0,z),12))*a;
      const width=Math.min(w*.329,h*.29)*[1,1,.76,.68][i];
      const front=img===active;
      img.style.width=width+'px';
      img.style.zIndex=front?4:z>0?3:1;
      img.style.pointerEvents=fade>.42?'auto':'none';
      img.style.opacity=fade*(front?1:.87+.13*z);
      img.style.transform='translate3d('+r*x+'px,'+(y+depth*z+tilt*r*x+mouse.y*5)+'px,0) translate(-50%,-50%) perspective(620px) rotateY('+(-29*x)+'deg) rotateZ('+(x*6-3)+'deg) scale('+scale+')';
    });
    return a;
  }};
})();
