(()=>{
 const $=s=>document.querySelector(s),date=t=>new Date(t).toLocaleString('ru-RU',{dateStyle:'medium',timeStyle:'short'});
 const number=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:1});
 const valid=t=>Number.isSafeInteger(t)&&t>0&&t<8640000000000000;
 const node=(name,text)=>{const el=document.createElement(name);el.textContent=text;return el};
 function file(id,type,output,read){
   $(id).onchange=async e=>{
     const file=e.target.files[0];if(!file)return;
     e.target.value='';
     try{
       if(file.size>8000000)throw Error();
       const data=JSON.parse(await file.text());
       if(data.type!=='milenium-'+type||!valid(data.at))throw Error();
       read(data);
     }catch{$(output).textContent='Не удалось открыть файл. Выбери выгрузку Milenium.'}
   };
 }
 file('#historyFile','account','#activations',data=>{
   if(!Array.isArray(data.activations)||data.activations.length>5000||data.until!==0&&!valid(data.until)||
     !data.activations.every(a=>valid(a.at)&&(a.lifetime===true&&a.days===0&&a.until===0||valid(a.until)&&[7,30,90].includes(a.days))))throw Error();
   $('#tier').textContent=data.lifetime===true||data.until>Date.now()?'Premium':'Free';
   $('#expiry').textContent=(data.lifetime===true?'Бессрочно. ':data.until?'Срок Premium до '+date(data.until)+'. ':'')+'По выгрузке от '+date(data.at);
   const log=$('#activations');log.replaceChildren();
   for(const a of data.activations.reverse())log.append(node('article',a.lifetime===true?date(a.at)+' · Бессрочно':date(a.at)+' · +'+a.days+' дн. · до '+date(a.until)));
   if(Number.isInteger(data.prior)&&data.prior>0)log.append(node('article','До версии 0.19 · '+data.prior+' активаций без даты'));
   if(!log.childElementCount)log.textContent='История пуста';
 });
 let rows=[],sort='rating',direction=-1,page=0;
 const columns={name:'Игрок',rating:'Рейтинг',clubName:'Клуб',leagueName:'Лига',price:'Цена EA',tradable:'Продажа'};
 const headers={};
 for(const [key,label] of Object.entries(columns)){
   const th=node('th',''),button=node('button',label);
   headers[key]=button;
   button.onclick=()=>{direction=sort===key?-direction:1;sort=key;page=0;render()};
   th.append(button);$('thead tr').append(th);
 }
 function render(){
   const query=$('#filter').value.toLowerCase().trim(),trade=$('#trade').value;
   const list=rows.filter(c=>(!trade||c.tradable===(trade==='yes'))&&[c.name,c.clubName,c.leagueName].some(x=>x.toLowerCase().includes(query)));
   const size=list.length,pages=Math.max(1,Math.ceil(size/25));
   $('#numbers').replaceChildren();
   for(const [label,value] of [['Версий карт',size],['Средний рейтинг',size?list.reduce((v,c)=>v+c.rating,0)/size:'—'],['Рейтинг 86+',list.filter(c=>c.rating>=86).length],['Продаваемых',list.filter(c=>c.tradable).length]]){
     const block=node('div','');block.append(node('strong',number(value)),node('span',label));$('#numbers').append(block);
   }
   for(const [key,label] of Object.entries(columns))headers[key].textContent=label+(key===sort?(direction===1?' ↑':' ↓'):'');
   list.sort((a,b)=>direction*(typeof a[sort]==='string'?a[sort].localeCompare(b[sort]):a[sort]-b[sort]));
   page=Math.min(page,pages-1);
   $('tbody').replaceChildren();
   for(const c of list.slice(page*25,page*25+25)){
     const row=$('tbody').insertRow();
     for(const value of [c.name,c.rating,c.clubName,c.leagueName,c.price?number(c.price):'—',c.tradable?'Да':'Нет'])row.insertCell().textContent=value;
   }
   $('#prev').disabled=!page;$('#more').disabled=page===pages-1;
   $('#page').textContent=size?(page+1)+' / '+pages:'Совпадений нет';
   $('.roster').scrollTop=0;
 }
 function load(list,label){
   if(!Array.isArray(list)||list.length>40000||!list.every(c=>[c.name,c.clubName,c.leagueName].every(v=>typeof v==='string'&&v.length<250)&&Number.isInteger(c.rating)&&Number.isFinite(c.price)&&typeof c.tradable==='boolean'))throw Error();
   rows=list;page=0;
   $('#origin').textContent=label;$('#clubIntro').hidden=true;$('#report').hidden=false;
   $('#trade').value=$('#filter').value='';render();
 }
 file('#clubFile','club','#origin',data=>load(data.rows,'Снимок от '+date(data.at)));
 $('#sampleClub').onclick=()=>load(['Bruno Silva','Leo Martín','Max Winter','Enzo Serra','Nico Weber','Alex Torres','João Costa','Lucas Cruz','Evan Carter','Dani Soler','Ian Bell','Theo Petit'].map((name,i)=>({
   name,rating:90-i,clubName:['Aurora FC','North City','Real Costa','Riviera'][i%4],leagueName:i%4<2?'Northern League':'Liga del Sol',price:[58000,44300,25800,13700,8800,5500,3700,1700,900,650,500,450][i],tradable:i%3===0
 })),'Пример · вымышленные данные');
 $('#filter').oninput=$('#trade').onchange=()=>{page=0;render()};
 $('#prev').onclick=()=>{page--;render()};$('#more').onclick=()=>{page++;render()};
})();
