(()=>{
  const $=selector=>document.querySelector(selector);
  const menu=$('#menu'),burger=$('#burger');
  function toggle(open){
    menu.classList.toggle('open',open);
    burger.setAttribute('aria-expanded',String(open));
  }
  burger.onclick=()=>toggle(!menu.classList.contains('open'));
  document.addEventListener('click',event=>{if(!burger.contains(event.target))toggle(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.classList.contains('open')){toggle(false);burger.focus()}});
  const chapters=[...document.querySelectorAll('main>section')];
  function route(){
    const demo=['#walkout','#trading'].includes(location.hash)?location.hash.slice(1):null;
    const next=demo?$('#features'):chapters.find(el=>'#'+el.id===location.hash)||$('#home');
    if(demo)show(tabs.findIndex(tab=>tab.dataset.demo===demo));
    const home=next.id==='home';
    document.body.classList.toggle('inside',!home);
    for(const section of chapters)section.hidden=section!==next;
    for(const a of menu.querySelectorAll('a')){
      a.classList.toggle('active',a.hash==='#'+next.id);
      if(a.classList.contains('active'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    }
    if(next.id!=='features'&&$('#example').dataset.name==='walkout')$('#example').replaceChildren();
    if(next.id==='features'&&!demo&&$('#example').dataset.name==='walkout'&&!$('#example iframe'))show(0);
    scrollTo({top:0,behavior:'instant'});
    if(home)window.paintScene?.();
  }
  window.addEventListener('hashchange',route);
  if(location.hash)requestAnimationFrame(route);else route();
  const dialog=$('#updates');
  for(const button of document.querySelectorAll('[data-modal]'))button.onclick=()=>dialog.showModal();
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.onclick=e=>{
    const rect=dialog.getBoundingClientRect();
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close();
  };
  const features=[
    ['Состав до обмена','Потяни разделитель и сравни пустое поле с собранным составом. В списке видны цены игроков и общая стоимость.',''],
    ['А где выход игрока?', 'Открываешь пак в вебке, выбиваешь топовую карту и жалеешь, что пропустил анимацию?', 'С Milenium у паков с игроком 90+ своя заставка. Попробуй угадать игрока по нации, позиции и лиге. Карту увидишь только внутри пака.'],
    ['Сканер и цены рынка', 'Собираешь СБЧ и не знаешь, покупать сейчас или подождать? Сравни, как менялись минимальные цены на фодер 86–90 и информов TOTW на ПК и консолях.', 'Открой «Сканер» и меняй цену второго лота, чтобы увидеть результат после комиссии. Пример работает без запросов к EA. График показывает архив за 23–24 декабря.'],
    ['Цена над каждой картой','В составе, СБЧ и открытом паке сразу видно, сколько стоит игрок. На поле Milenium показывает оценку EA или прочерк. В примере можно сравнить архивные цены двух платформ.','Нажми на игрока, чтобы сравнить цены на ПК и консоли. Перенеси две карты в список продаж, отправь оставшуюся в клуб и открой следующий пак.'],
    ['Состав из клуба','Milenium подбирает игроков под условия СБЧ. В настройках защиты можно исключить дорогие карты и целые составы.','Задай предел рейтинга и нажми Solve. В примере нужно собрать семь золотых игроков. Попробуй отключить дубликаты.'],
    ['Прибыль по сделкам','Смотри, сколько карт куплено и продано. Прибыль учитывает цену покупки и комиссию 5%.','Выбери период и переключи график с количества на прибыль. В разделе «Продажи» можно исправить цену покупки.'],
    ['Галерея клуба','Узнай, какие наборы можно собрать из карт клуба и сколько очков они могут принести. Оценка учитывает бонус первого владельца.','Выбери клуб, чтобы посмотреть карты. В настройках измени число мест или отключи бонус и сравни результат.'],
    ['Темы и клавиши','По умолчанию включена тема Eshario. В настройках есть ещё четыре темы. Для каждой темы можно сохранить свой цвет.','Попробуй сменить тему или назначить клавишу вместо T. Изменения действуют только в примере.']
  ];
  const tabs=[...document.querySelectorAll('[data-demo]')];
  let selected=0;
  function show(n){
    selected=(n+tabs.length)%tabs.length;
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
    $('#features').classList.toggle('comparing',tabs[selected].dataset.demo==='compare');
    const tab=tabs[selected],name=tab.dataset.demo;
    if(['#features','#walkout','#trading'].includes(location.hash)&&$('#example').dataset.name){
      const hash=['trading','walkout'].includes(name)?'#'+name:'#features';
      if(location.hash!==hash)history.replaceState(null,'',hash);
    }
    $('#current').textContent='0'+(selected+1);
    const [title,copy,tip]=features[selected];
    $('#story').innerHTML='<h3>'+title+'</h3><p>'+copy+'</p><p class="tip">'+tip+'</p>';
    const frame=document.createElement('iframe');
    frame.setAttribute('sandbox','allow-scripts');
    frame.title='Интерактивный пример · '+tab.textContent;
    frame.src='demo/'+name+'.html'+'?v=0570';
    $('#example').dataset.name=name;
    $('#example').replaceChildren(frame);
  }
  tabs.forEach((tab,i)=>tab.onclick=()=>{if(selected!==i)show(i)});
  $('#next').onclick=()=>show(selected+1);
  $('#back').onclick=()=>show(selected-1);
  $('#restart').onclick=()=>show(selected);
  window.openExample=name=>{
    const index=tabs.findIndex(tab=>tab.dataset.demo===name);
    if(index!==selected)show(index);
    if(location.hash==='#features')route();
    else location.hash='features';
    tabs[selected].focus({preventScroll:true});
  };
  show(0);
  $('#address').onclick=async()=>{
    const code=$('#address code');
    try{await navigator.clipboard.writeText(code.textContent);$('#copied').textContent='Скопировано'}
    catch{
      const range=document.createRange(),selection=getSelection();
      range.selectNodeContents(code);selection.removeAllRanges();selection.addRange(range);
      $('#copied').textContent='Скопируй выделенный адрес';
    }
  };
  const sound=$('#sound'),theme=$('#theme'),replay=$('#replay');
  function state(on){
    sound.setAttribute('aria-pressed',String(on));
    sound.title=on?'Выключить звук':'Заставка со звуком';
    sound.setAttribute('aria-label',sound.title);
  }
  function play(){
    theme.currentTime=0;
    theme.volume=.48;
    theme.play().catch(()=>{state(false);sound.title='Звук недоступен'});
  }
  theme.onplaying=()=>{state(true);window.dispatchEvent(new Event('replay'))};
  theme.onended=theme.onpause=()=>state(false);
  sound.onclick=()=>theme.paused?play():theme.pause();
  replay.onclick=()=>{
    if(!theme.paused)theme.currentTime=0;
    window.dispatchEvent(new Event('replay'));
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)theme.pause()});
  new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)theme.pause()}).observe($('#home'));
})();
