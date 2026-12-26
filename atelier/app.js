(() => {
  const motion=document.getElementById('motion');
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  function setMotion(paused){
    document.body.classList.toggle('paused',paused);
    document.body.classList.toggle('playing',!paused);
    motion.setAttribute('aria-pressed',String(paused));
    motion.setAttribute('aria-label',paused?'Включить анимацию':'Приостановить анимацию');
    motion.querySelector('span').textContent=paused?'Движение':'Пауза';
  }
  setMotion(media.matches);
  motion.addEventListener('click',()=>setMotion(!document.body.classList.contains('paused')));
  media.addEventListener('change',()=>setMotion(media.matches));
  document.querySelectorAll('[data-finish]').forEach((el,i)=>el.addEventListener('click',()=>{
    document.querySelector('.finish-picker .mil-label').lastChild.textContent=' 0'+(i+1);
  }));
})();
(() => {
  const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
  const toggle=$('.menu-toggle'), menu=$('#menu');
  function openMenu(on){
    toggle.setAttribute('aria-expanded',on);
    menu.classList.toggle('open',on);
  }
  toggle.addEventListener('click',()=>openMenu(!menu.classList.contains('open')));
  document.addEventListener('click',e=>{if(!toggle.contains(e.target))openMenu(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&menu.classList.contains('open')){openMenu(false);toggle.focus()}
  });
  document.addEventListener('focusin',e=>{if(!e.target.closest('#top'))openMenu(false)});
  function demo(control,container,cls,state,labels,info){
    $(control).addEventListener('click',e=>{
      const active=+$(container).classList.toggle(cls);
      e.currentTarget.setAttribute('aria-pressed',String(Boolean(active)));
      e.currentTarget.textContent=labels[active];
      $(state).textContent=info[active];
    });
  }
  $$('.line i').forEach((spot,i)=>spot.style.setProperty('--idx',10-i));
  demo('#solve','#sbc','filled','#squad-state',['Собрать состав','Показать до'],['До · 0 / 11','После · 11 / 11']);
  demo('#sort','#packs','sorted','#pack-state',['Сложить в стопки','Показать до'],['До · 6 паков','После · 2 стопки']);
  const num=n=>n.toLocaleString('ru-RU',{useGrouping:'always'});
  const buy=$('#buy'),sell=$('#sell');
  function calculate(){
    const fee=sell.value*.05,profit=sell.value-fee-buy.value;
    $('#profit').textContent=(profit>0?'+':'')+num(profit);
    $('#fee').textContent='−'+num(fee);
    $('#paid').textContent=num(+buy.value);
    $('#sold').textContent=num(+sell.value);
    for(const input of [buy,sell]) input.style.setProperty('--value',((input.value-input.min)/(input.max-input.min)*100)+'%');
  }
  [buy,sell].forEach(input=>input.addEventListener('input',calculate));
  calculate();
  let idle;
  $('#copy').addEventListener('click',async()=>{
    const source=$('#copy code');
    const address=source.textContent;
    let ok=false;
    try{await navigator.clipboard.writeText(address);ok=true}
    catch {
      const selection=window.getSelection();
      selection.selectAllChildren(source);
      try{ok=document.execCommand('copy')}catch{}
      if(ok) selection.removeAllRanges();
    }
    $('#copied').textContent=ok?'Адрес скопирован':'Адрес выделен. Скопируй его вручную.';
    clearTimeout(idle);
    idle=setTimeout(()=>$('#copied').textContent='',3500);
  });
  $$('.ticket').forEach(ticket=>{
    ticket.addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse'||document.body.classList.contains('paused'))return;
      const r=ticket.getBoundingClientRect();
      ticket.style.setProperty('--glint',100*(e.clientX-r.left)/r.width+'%');
      ticket.style.setProperty('--tilt',((e.clientX-r.left)/r.width-.5)*11+'deg');
      ticket.style.setProperty('--tiltx',((e.clientY-r.top)/r.height-.5)*-10+'deg');
    });
    ticket.addEventListener('pointerleave',()=>ticket.removeAttribute('style'));
  });
  const targets=$$('.section-top,.demo-body,.ticket,.steps li,.questions,.install-copy,#faq h2,.footer-art');
  if(window.IntersectionObserver){
    const reveals=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(!entry.isIntersecting)return;
        entry.target.classList.add('visible');
        reveals.unobserve(entry.target);
      });
    },{threshold:.05});
    targets.forEach(node=>{node.classList.add('reveal');reveals.observe(node)});
  }
})();

// An extracted site has no directory index on the file: protocol.
if(location.protocol==='file:'){
  for(const a of document.querySelectorAll('a[href="demo/"]'))a.href='demo/index.html';
}
