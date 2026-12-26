/* The menu and the catalogue share one chapter order and one data set. */
(() => {
  const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
  const pad=n=>String(n).padStart(2,'0'), num=n=>n.toLocaleString('ru-RU',{useGrouping:'always'});
  const paused=()=>document.body.classList.contains('paused');
  const film=$('.sequence'), hero=$('.hero'), stage=$('.dispatch');
  const cover=$$('.intro,.finish-picker,.quick-find,.play-film,h1,.hero-foot');
  const clamp=n=>Math.max(0,Math.min(1,n));
  // Split the custom wordmark at glyph boundaries so every letter
  // has its own travel distance without relying on system font metrics.
  const cuts=[0,145,197,296,395,514,566,685,829];
  const word=$('h1 svg');
  word.innerHTML=cuts.slice(0,-1).map((x,i)=>{
    const w=cuts[i+1]-x;
    return '<svg class="glyph" style="--ix:'+i+';--sign:'+(i%2?1:-1)+'" x="'+x+'" y="0" width="'+w+'" height="200" viewBox="'+x+' 0 '+w+' 200"><use href="#type" width="829" height="200"/></svg>';
  }).join('');
  function frame(){
    const rect=film.getBoundingClientRect();
    const length=film.offsetHeight-hero.offsetHeight;
    const raw=length>1 ? clamp(-rect.y/length) : 0;
    const p=paused()?0:raw*raw*(3-2*raw);
    hero.style.setProperty('--shot',p.toFixed(4));
    hero.style.setProperty('--light',clamp(1-p*2.7).toFixed(3));
    hero.style.setProperty('--reveal',clamp((p-.45)/.55).toFixed(3));
    stage.inert=p<.72;
    cover.forEach(el=>{el.inert=p>.37});
    hero.classList.toggle('on-air',p>.72);
  }
  window.addEventListener('scroll',frame,{passive:true});
  window.addEventListener('resize',frame);
  function recover(){
    const el=$('#demo'),top=el.getBoundingClientRect().top;
    frame();
    // If the motion preference changes below the intro, keep the current content in view.
    if(top<0&&lastHeight!==film.offsetHeight)window.scrollBy({top:film.offsetHeight-lastHeight,behavior:'instant'});
    lastHeight=film.offsetHeight;
  }
  let lastHeight=film.offsetHeight;
  new MutationObserver(recover).observe(document.body,{attributes:true,attributeFilter:['class']});
  frame();

  const chapters=modulesUT;
  const total=chapters.length;
  const count=chapters.reduce((n,m)=>n+m.tools.length,0);
  $('.dispatch h2').innerHTML='Внутри <br>Milenium';
  $('.dispatch .tag').textContent=total+' разделов  /  '+count+' пунктов';
  $('.find-link').title='Открыть каталог';
  $('.quick-find span').textContent=total+' разделов / '+count+' пунктов';
  const make=(tag,cls,txt)=>{
    const el=document.createElement(tag);el.className=cls;if(txt!==undefined)el.textContent=txt;return el;
  };
  const previews={};
  let active=0;
  const addPanel=(id,head,tail,html)=>{
    const panel=make('div','panel preview');panel.id=id;panel.hidden=true;
    panel.innerHTML='<div class="panel-top mil-label"><span>'+head+'</span><span>'+tail+'</span></div>'+html;
    $('.board').append(panel);previews[id]=panel;
    return panel;
  };
  const slider=(id,caption,min,max,step,value,unit='')=>`
    <label class="gauge">${caption}<output for="${id}"></output>
      <input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" data-unit="${unit}">
    </label>`;
  function gauge(id,draw){
    const range=$('#'+id);
    function update(){
      const x=+range.value;
      range.style.setProperty('--value',(x-range.min)/(range.max-range.min)*100+'%');
      range.previousElementSibling.textContent=num(x)+range.dataset.unit;
      draw(x);
    }
    range.addEventListener('input',update);update();
  }
  function choose(items,score,valid,prefer){
    let best=null;
    for(let i=0;i<2**items.length;i++){
      const group=items.filter((_,k)=>i&(1<<k));
      const data=score(group);
      if(valid(data)&&(!best||prefer(data,best.data)))best={group,data};
    }
    return best;
  }
  function options(items){return items.map(item=>'<span><b>'+item.label+'</b><small>'+item.detail+'</small></span>').join('')}
  function selectRows(id,items,group){
    $$('#'+id+' .options span').forEach((el,k)=>el.classList.toggle('chosen',group.includes(items[k])));
  }
  function accumulate(list,field){return list.reduce((s,x)=>s+x[field],0)}

  const plans=[[10,1200],[20,2100],[35,3100],[50,4200]].map(([pts,cost])=>({pts,cost,label:pts+' ◇',detail:num(cost)}));
  addPanel('crystal','Кристаллы','Цена в монетах',`
    <div class="readout"><small>Затраты на этапы</small><strong id="plan-cost"></strong></div>
    <div class="options">${options(plans)}</div>${slider('goal','Цель в кристаллах',10,110,5,55)}`);
  gauge('goal',goal=>{
    const pick=choose(plans,g=>[accumulate(g,'pts'),accumulate(g,'cost')],v=>v[0]>=goal,(a,b)=>a[1]<b[1]);
    $('#plan-cost').textContent=num(pick.data[1]);selectRows('crystal',plans,pick.group);
  });

  const bins=[18,14,9,13,9,7,5,4,3,2,1];
  addPanel('club','Открыто для СБЧ','По рейтингу',`
    <div class="readout"><small>Доступно карт</small><strong id="available"></strong></div>
    <div class="bars">${bins.map((n,i)=>'<div style="--v:'+n/18+'"><b>'+n+'</b><span>'+(80+i)+'</span></div>').join('')}</div>
    ${slider('minimum','Рейтинг от',80,90,1,84)}`);
  gauge('minimum',min=>{
    $$('.bars div').forEach((el,i)=>el.classList.toggle('active',80+i>=min));
    $('#available').textContent=bins.slice(min-80).reduce((a,b)=>a+b,0);
  });

  addPanel('gallery','Gallery','Ступень · 20',`
    <div class="collection"><div class="wheel"></div><div><strong id="parts"></strong><small>готовность</small></div></div>
    <div class="gallery-key"><span>В EA · 8</span><span>В клубе · 5</span><span id="missing"></span></div>
    ${slider('extra','Запланировать докупку',0,7,1,2)}`);
  for(let i=0;i<20;i++)$('.wheel').insertAdjacentHTML('beforeend','<i style="--a:'+i*18+'deg"></i>');
  gauge('extra',n=>{
    $$('.wheel i').forEach((el,i)=>el.className=i<8?'done':i<13?'owned':i<13+n?'planned':'');
    $('#parts').textContent=(13+n)*5+'%';$('#missing').textContent='Не хватает · '+(7-n);
  });

  addPanel('scanner','Второй лот · 20 000','Макс. 18 000',`
    <div class="radar"><div class="readout"><small>Предел выкупа</small><strong id="ceiling"></strong></div><i></i><i></i><i></i></div>
    ${slider('discount','Скидка ко второму лоту',0,90,5,20,'%')}`);
  gauge('discount',d=>$('#ceiling').textContent=num(Math.min(18000,20000-200*d)));

  const lots=[[4500,510],[6500,800],[8000,960],[12000,1410]].map(([cost,gain])=>({cost,gain,label:num(cost),detail:'+'+num(gain)}));
  addPanel('lab','Бюджет · 25 000','Лоты / прогноз',`
    <div class="readout"><small>Прогноз прибыли после комиссии</small><strong id="gain"></strong></div>
    <div class="options">${options(lots)}</div>
    ${slider('reserve','Резерв в монетах',0,20000,500,7000)}`);
  gauge('reserve',amount=>{
    const pick=choose(lots,g=>[accumulate(g,'cost'),accumulate(g,'gain')],v=>v[0]<=25000-amount,(a,b)=>a[1]>b[1]);
    $('#gain').textContent='+'+num(pick.data[1]);selectRows('lab',lots,pick.group);
  });

  const ledger=[225,450,125,-560,815,340,-900,150,740,520,1320,-410,430,-800,850,675,-485,880,230,-560,450,280,530,360,-450,625,1480,-1125,470,205];
  addPanel('price','Профит','Монеты',`
    <div class="readout"><small>За выбранный период</small><strong id="net"></strong></div>
    <svg class="graph" viewBox="0 0 400 130" preserveAspectRatio="none" aria-label="Накопленная прибыль по дням" role="img">
      <path d="M0 10h400M0 65h400M0 120h400" stroke="#fff3" stroke-width="1" stroke-dasharray="3 5"/>
      <path class="series" pathLength="1"></path>
    </svg>
    <div class="period">${[3,7,14,30].map(d=>'<button data-days="'+d+'">'+d+' дн.</button>').join('')}</div>`);
  function chart(d){
    const seq=[0];for(const day of ledger.slice(-d))seq.push(seq.at(-1)+day);
    const min=Math.min(...seq),max=Math.max(...seq);
    $('.graph .series').setAttribute('d',seq.map((y,i)=>(i?'L':'M')+i*400/d+' '+(120-110*(y-min)/(max-min))).join(' '));
    if(!paused())$('.graph .series').animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:740,easing:'ease-out'});
    $('#net').textContent=(seq.at(-1)>0?'+':'')+num(seq.at(-1));
    $$('[data-days]').forEach(t=>t.setAttribute('aria-pressed',String(+t.dataset.days===d)));
  }
  $$('[data-days]').forEach(t=>t.onclick=()=>chart(+t.dataset.days));chart(14);

  addPanel('hub','План матчей','Совместимые цели',`
    <div class="readout"><small>Минимум матчей</small><strong id="matches"></strong></div>
    <div class="objectives">${['Забить в двух матчах','Выиграть три матча','Сыграть пять матчей'].map((name,i)=>'<button data-required="'+[2,3,5][i]+'" aria-pressed="'+(i<2)+'"><span></span>'+name+'</button>').join('')}</div>`);
  function forecast(){
    const games=$$('[data-required][aria-pressed="true"]').map(b=>+b.dataset.required);
    $('#matches').textContent=Math.max(0,...games);
  }
  $$('[data-required]').forEach(b=>b.onclick=()=>{b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));forecast()});
  forecast();

  addPanel('news','Баланс · 12','Жетоны',`
    <div class="readout"><small>Остаток после обмена</small><strong id="balance"></strong></div>
    <div class="coins">${[2,4,6,9].map(n=>'<button aria-label="Награда за '+n+' жет." data-coins="'+n+'" aria-pressed="false">'+n+'</button>').join('')}</div>
    <p class="note">Выбери награды. Повторное нажатие отменяет выбор.</p>`);
  function tokens(){
    const left=12-$$('[data-coins][aria-pressed="true"]').reduce((v,b)=>v+Number(b.dataset.coins),0);
    $('#balance').textContent=left;
    $$('[data-coins]').forEach(b=>b.disabled=+b.dataset.coins>left&&b.getAttribute('aria-pressed')==='false');
  }
  $$('[data-coins]').forEach(b=>b.onclick=()=>{b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));tokens()});
  tokens();

  const shortcuts={T:'Подобрать состав',E:'Применить черновик СБЧ',S:'Подтвердить сдачу СБЧ',G:'Добавить аукцион в цели',X:'Отправить в клуб',Z:'Запросить быструю продажу'};
  const keys=addPanel('keys','Клавиши','По умолчанию',`
    <div class="big-key">T</div>
    <div class="key-label" aria-live="polite"></div>
    <div class="key-row">${Object.keys(shortcuts).map(t=>'<button data-code="'+t+'">'+t+'</button>').join('')}</div>`);
  function runKey(code){
    if(!shortcuts[code])return;
    $('.big-key').textContent=code;
    $('.key-label').textContent=shortcuts[code];
    $$('[data-code]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.code===code)));
    if(!paused())$('.big-key').animate([{transform:'rotateX(22deg) translateY(12px)'},{transform:'rotateX(8deg)'}],{duration:340});
  }
  $$('[data-code]').forEach(b=>b.onclick=()=>runKey(b.dataset.code));
  keys.onkeydown=e=>{if(!e.metaKey&&!e.ctrlKey&&!e.altKey)runKey(e.code.replace('Key',''))};runKey('T');

  const station=$('.station'), list=$('#tool-list');
  const dialog=$('#finder'), term=$('#term'), results=$('.results');
  const arrow='<svg aria-hidden="true"><use href="#east"/></svg>';
  const moveTo=el=>el.scrollIntoView({block:'start',behavior:paused()?'instant':'smooth'});
  function select(i,scroll=false){
    active=(i+total)%total;
    const cfg=chapters[active];
    const tab=station.children[active];
    station.scrollTo({left:tab.offsetLeft-(station.clientWidth-tab.offsetWidth)/2,behavior:paused()?'instant':'smooth'});
    $$('.station button').forEach((b,k)=>b.setAttribute('aria-pressed',String(active===k)));
    $$('.board .panel').forEach(board=>board.hidden=board.id!==cfg.key);
    $('#scene-counter').textContent='Демо '+pad(active+1)+' / '+total;
    $('#scene-title').textContent=cfg.title;
    $('#scene-copy').textContent=cfg.intro;
    $('#route').textContent=cfg.where;
    $('#list-title').textContent=cfg.name+' · '+cfg.tools.length;
    $('#upcoming').textContent=chapters[(active+1)%total].name;
    list.replaceChildren();
    cfg.tools.forEach(([title,desc,route],k)=>{
      const row=make('details','tool'),summary=make('summary','');
      row.id='item-'+cfg.key+'-'+k;
      summary.innerHTML='<span class="mil-label">'+pad(k+1)+'</span><span>'+title+'</span><svg aria-hidden="true"><use href="#plus"/></svg>';
      const copy=make('p','',desc);
      const link=make('a','open-demo-tab','Открыть вкладку в демо');
      link.href=(window.atelierDemo||(location.protocol==='file:'?'demo/index.html':'demo/'))+'#'+route.replace(':','/');
      link.insertAdjacentHTML('beforeend','<svg aria-hidden="true"><use href="#launch"/></svg>');
      copy.append(link);row.append(summary,copy);
      row.ontoggle=()=>setExpand();list.append(row);
    });
    setExpand();
    if(!paused()){
      [$('#scene-title'),$('#scene-copy'),$('#route')].forEach((el,k)=>el.animate([
        {opacity:.15,transform:'translateY(12px)',clipPath:'inset(0 0 85% 0)'},
        {opacity:1,transform:'translateY(0)',clipPath:'inset(0 0 0 0)'}
      ],{duration:430,delay:k*42,easing:'cubic-bezier(.15,.83,.3,1)',fill:'backwards'}));
    }
    if(scroll)moveTo($('#demo'));
  }
  function setExpand(){
    const all=!list.querySelector('details:not([open])');
    $('#expand-all').textContent=all?'Свернуть всё':'Раскрыть всё';
    $('#expand-all').setAttribute('aria-expanded',String(all));
  }
  $('#expand-all').onclick=()=>{
    const open=$('#expand-all').getAttribute('aria-expanded')!=='true';
    for(const row of list.children)row.open=open;
    setExpand();
  };
  chapters.forEach((c,i)=>{
    const name='<span class="mil-label">'+pad(i+1)+'</span>'+c.name;
    const jump=make('button','');
    jump.innerHTML=name+arrow;
    jump.onclick=()=>{select(i,true);station.children[i].focus({preventScroll:true})};
    jump.onpointerenter=()=>hero.style.setProperty('--pick',i);
    jump.onfocus=jump.onpointerenter;
    $('.jump-list').append(jump);
    const b=make('button','');b.innerHTML=name;
    b.dataset.panel=c.key;b.setAttribute('aria-controls',c.key);
    b.onclick=()=>select(i);
    station.append(b);
  });
  $$('[data-dir]').forEach(b=>b.onclick=()=>select(active+Number(b.dataset.dir),b.classList.contains('forward')));
  station.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();select(active+(e.key==='ArrowRight'?1:-1));station.children[active].focus();
  };
  select(0);

  const tags={
    'радар':'сканер scanner','solve':'решение сбч подбор','сбч':'sbc','паки':'packs пак pack','продаж':'продать',
    'покуп':'купить','профит':'profit прибыль','кристалл':'crystals','gallery':'галерея',
    'трейдинг':'trading','автобидер':'autobidder ставки','снайпер':'sniper','тренер':'coach',
    'бюджет':'budget','клавиш':'шорткаты','жетон':'токены tokens','трансфер':'рынок'
  };
  const norm=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^a-zа-я0-9]+/g,' ').trim();
  const searchRows=chapters.flatMap((m,i)=>m.tools.map(([title,text],k)=>({title,text,i,k,name:m.name,hay:norm(m.name+' '+title+' '+text+' '+Object.keys(tags).filter(t=>norm(m.name+' '+title).includes(t)).map(t=>tags[t]).join(' '))})));
  function filter(){
    const words=norm(term.value).split(' ').filter(Boolean);
    const matches=searchRows.filter(item=>words.every(word=>item.hay.includes(word)));
    if(words.length)matches.sort((a,b)=>Number(norm(b.title).includes(words[0]))-Number(norm(a.title).includes(words[0])));
    results.replaceChildren();
    $('.matches').textContent=matches.length?'Найдено '+matches.length+' из '+count:'Ничего не найдено. Измени запрос.';
    matches.forEach(({i,k,name,title,text})=>{
      const row=make('button','hit');
      row.append(make('span','mil-label',pad(i+1)+' / '+name),make('strong','',title),make('span','hit-text',text));
      row.onclick=()=>{
        dialog.close();select(i);
        const item=list.children[k];item.open=true;
        item.querySelector('summary').focus({preventScroll:true});
        item.scrollIntoView({block:'center',behavior:paused()?'instant':'smooth'});
      };
      results.append(row);
    });
    results.scrollTop=0;
  }
  function openSearch(){
    if(dialog.open)return;
    term.value='';filter();dialog.showModal();term.focus();
  }
  $$('[data-search]').forEach(b=>b.onclick=openSearch);
  $('#close-index').onclick=()=>dialog.close();
  term.oninput=filter;
  dialog.onclick=e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  };
  document.addEventListener('keydown',e=>{
    if(!dialog.open){
      if(document.querySelector('dialog[open]'))return;
      if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&e.target.tagName!=='INPUT'){e.preventDefault();openSearch()}
      return;
    }
    if(e.key==='Escape'){e.preventDefault();dialog.close();return}
    const current=e.target.closest('.hit');
    if(e.key==='Enter'&&e.target===term){e.preventDefault();results.firstElementChild?.click()}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();
      if(e.key==='ArrowDown')(current?current.nextElementSibling:results.firstElementChild)?.focus();
      else (current?.previousElementSibling||term).focus();
    }
  });
})();
