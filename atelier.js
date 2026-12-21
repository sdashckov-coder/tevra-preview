import {openGallery} from './viewer.js?v=31';
import {estimateBreakdown} from './calculator-model.js';
import {makeSheet} from './estimate.js?v=5';

const $=(s,p=document)=>p.querySelector(s);
const $$=(s,p=document)=>[...p.querySelectorAll(s)];
const fmt=new Intl.NumberFormat('ru-RU');
const rub=n=>fmt.format(n)+' ₽';
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const appear=el=>{el.classList.remove('in');void el.offsetWidth;el.classList.add('in')};
const button=(name,action,cls='')=>{
  const b=document.createElement('button');
  b.type='button'; b.className=cls; b.setAttribute('aria-label',name);
  b.addEventListener('click',action);
  return b;
};
const pic=(name,label,document=false)=>({src:''+name+(name.endsWith('.svg')?'':'.webp'),label,document});
const menu=$('#menu'),burger=$('.burger'),mast=$('#mast'),sheet=$('#sheet');
const anchors=$$('#nav a').map(link=>({
  section:$(link.hash),
  links:[link,$('#menu nav a[href="'+link.hash+'"]')]
}));
function onScroll(){
  mast.classList.toggle('filled',scrollY>45);
  let current;
  for(const {section} of anchors)if(section.getBoundingClientRect().top<=innerHeight*.37)current=section;
  if($('#contact').getBoundingClientRect().top<innerHeight*.42) current=null;
  for(const {section,links} of anchors)for(const a of links){
    if(section===current)a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  }
}
let queued=false;
const queue=()=>{if(!queued){queued=true;requestAnimationFrame(()=>{onScroll();queued=false})}};
window.addEventListener('scroll',queue,{passive:true});
window.addEventListener('resize',queue);onScroll();
let menuCloseTimer=0;
function closeMenu(afterClose,immediate=false){
  if(!menu.open||menuCloseTimer&&!immediate)return;
  clearTimeout(menuCloseTimer);
  const finish=()=>{
    menuCloseTimer=0;
    menu.close();
    menu.classList.remove('is-visible','is-closing');
    burger.setAttribute('aria-expanded','false');
    afterClose?.();
  };
  if(immediate||reduce.matches){finish();return}
  menu.classList.add('is-closing');
  menu.classList.remove('is-visible');
  menuCloseTimer=setTimeout(finish,610);
}
burger.addEventListener('click',()=>{
  if(menu.open)return;
  menu.showModal();menu.scrollTop=0;burger.setAttribute('aria-expanded','true');
  void menu.offsetWidth;
  menu.classList.add('is-visible');
});
menu.addEventListener('cancel',e=>{e.preventDefault();closeMenu()});
matchMedia('(min-width:941px)').addEventListener('change',e=>{if(e.matches)closeMenu(undefined,true)});
for(const b of $$('[data-light]')) b.addEventListener('click',()=>{
  $('#cover').classList.toggle('evening',b.dataset.light==='night');
  $$('[data-light]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
});
// Keep project enquiries independent from the visitor's sample calculations.
const whatsapp=$('#contact [data-discuss]').href;
const chatLink=message=>whatsapp+'?text='+encodeURIComponent(message);
const projectLink=chatLink('Здравствуйте! Хочу обсудить ремонт квартиры по дизайн-проекту. Подскажите, что необходимо для оценки стоимости и сроков?');
for(const a of $$('[data-discuss]'))a.href=projectLink;
// Follow the external link in the tap itself, without waiting for the menu animation.
$('[data-discuss]',menu).addEventListener('click',()=>closeMenu());
for(const dialog of $$('dialog')){
  const dismiss=()=>dialog===menu?closeMenu():dialog.close();
  $('[data-close]',dialog).addEventListener('click',dismiss);
  $$('a[href^="#"]',dialog).forEach(a=>a.addEventListener('click',e=>{
    if(dialog!==menu){dismiss();return}
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    closeMenu(()=>{location.hash=a.hash});
  }));
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const rect=dialog.getBoundingClientRect();
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dismiss();
  });
}
function panel(key,title){
  if(menu.open)closeMenu(undefined,true);
  for(const el of $$('.sheet-inner>div'))el.hidden=el.id!==key+'-panel';
  $('#sheet-name').textContent=title;
  sheet.showModal();sheet.scrollTop=0;
}

const kitchenLabel='Кухня на этапе монтажа. При обработке фото убран инструмент.';
const doorProtection=[
 pic('door-outside','Со стороны коридора защищаем дверь, ручку и пол у порога.'),
 pic('door-inside','Изнутри на двери закрепили план и график шумных работ.')
];
const workData=[
 ['door','Скрытая дверь','Монтаж фрески с полным переходом рисунка со стены на полотно скрытой двери.','Фреска на стене и полотне двери скрытого монтажа',true,'50% 70%'],
 ['kitchen','Треки и карниз','Встроили три трека в потолок и вывели их торцы на одну линию вдоль карниза.',kitchenLabel,false,'50% 36%'],
 ['detail','Три плоскости','У ниши сходятся три плоскости плитки. Линии швов встречаются точно в углу.','Шов в углу облицованной ниши',false,'50% 40%'],
 ['wall-inlay','Рельефная панель','Тёмная вставка продолжается по обе стороны рельефной панели на одной высоте.','Рельефная стеновая панель и горизонтальная тёмная вставка'],
 ['floor-junction','Плитка и паркет','У кухонного острова подрезали каждую планку паркета точно по краю плитки.','Стык плитки и паркета у кухонного острова',true,'50% 42%'],
 ['room','Свет и фактура','Мягкая подсветка повторяет контур зеркала и подчёркивает рельеф плитки.','Подсветка круглого зеркала в санузле'],
 ['hero','Свет у зеркала','Подсветку спрятали за зеркалом. Свет ложится на стену по всей высоте полотна.','Подсветка зеркала и подвесная консоль в прихожей'],
 ['corner','Непрерывный шов','Горизонтальный шов огибает выступ и остаётся на одной высоте.','Линия шва на выступе облицовки под терраццо',false,'50% 35%'],
 ['ceiling','Одна вертикаль','Угол карниза, выступ стены и молдинг сходятся на одной линии.','Многоступенчатый карниз на внешнем углу',false,'50% 16%'],
 ['entry','Стык в проёме','Границу между паркетом и плиткой расположили в дверном проёме.','Переход от паркета к плитке в ванной',false,'50% 100%'],
 ['hall-tracks','Линии потолка','Карниз повторяет выступы стен. В узкой части коридора трек проходит по центру потолка.','Встроенные треки и многоуровневый карниз в коридоре',false,'50% 0%'],
 ['warmbath','Подсветка ванны','Источник света скрыт под бортом. Мягкий свет ложится на пол вдоль всей ванны.','Ванна с подсветкой и нишей для хранения'],
 ['brickwork','Старый фонд','При капитальном ремонте сохранили и восстановили историческую кирпичную кладку.','Кладка у окна в квартире старого фонда']
];
const works=[],reel=$('.portfolio');
workData.forEach(([file,title,description,alt,wide,position])=>{
  const photos=Array.isArray(file)?file:[pic(file,alt)];
  const fig=document.createElement('figure');
  fig.className='work'+(wide||photos.length>1?' wide':'');
  if(file===doorProtection)fig.id='door-protection';
  if(file==='wall-inlay')fig.classList.add('work-uncropped');
  const shots=document.createElement('div');
  shots.className='work-shots';
  for(const photo of photos){
    const index=works.push(photo)-1;
    const media=button('Открыть фото. '+photo.label,()=>openGallery(works,index),'photo');
    media.innerHTML='<img loading="lazy" decoding="async" alt="" src="'+photo.src+'"><span class="lens"><svg aria-hidden="true"><use href="#zoom"/></svg></span>';
    const image=$('img',media);image.alt=photo.label;if(position)image.style.objectPosition=position;
    shots.append(media);
  }
  const caption=document.createElement('figcaption');
  caption.innerHTML='<h3>'+title+'</h3><p>'+description+'</p>';
  if(file==='wall-light'){
    const checks=$('#quality [data-doc="check"]').cloneNode(true);
    $('span',checks).textContent='Как проверяем качество';
    caption.append(checks);
  }
  fig.append(shots,caption);reel.append(fig);
});
const progress=$('.reel-meter span');
function updateReel(){
  const max=reel.scrollWidth-reel.clientWidth, left=Math.min(max,Math.max(0,reel.scrollLeft));
  $('[data-work="-1"]').disabled=left<3;
  $('[data-work="1"]').disabled=left>max-3;
  progress.style.width=(100*reel.clientWidth/reel.scrollWidth)+'%';
  progress.style.transform='translateX('+(100*left/reel.clientWidth)+'%)';
}
function moveWork(dir){
  const max=reel.scrollWidth-reel.clientWidth;
  const anchors=[...reel.children].map(c=>Math.min(max,c.offsetLeft-reel.firstElementChild.offsetLeft));
  anchors.push(max);
  const x=dir>0?anchors.find(v=>v>reel.scrollLeft+5):anchors.reverse().find(v=>v<reel.scrollLeft-5);
  reel.scrollTo({left:x??(dir>0?max:0),behavior:reduce.matches?'instant':'smooth'});
}
$$('[data-work]').forEach(b=>b.addEventListener('click',()=>moveWork(Number(b.dataset.work))));
reel.addEventListener('scroll',updateReel,{passive:true});
reel.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();moveWork(e.key==='ArrowRight'?1:-1)}});
new ResizeObserver(updateReel).observe(reel);updateReel();

const projects=[
 ['1','97,9','Свет и вентиляция','В потолок у окна встроили два щелевых диффузора. Обе линии длиной 2,75 м и шириной всего 30 мм проходят параллельно световому треку.',['Гостиная','Гостиная, второй ракурс'],['Расположение светильников','План вентиляции']],
 ['2','100,3','Подвесные светильники','Над кухонным островом и диванной группой установили закладные из фанеры толщиной 12 мм. Точки крепления подвесов разметили по плану расстановки мебели.',['Кухня-гостиная','Гостиная'],['Расстановка мебели','План потолков и светильников']],
 ['4','102,7','Неоклассика','В спальне установили распашную дверь, на входе в гардеробную — дверь-пенал. Между наличниками и карнизом выдержали одинаковый отступ над обоими проёмами.',['Спальня','Встроенные шкафы','Спальня, вид на окно'],['План расстановки мебели']],
 ['new','47,2','Сценарии освещения','В кухне-гостиной смонтировали многоуровневый карниз со скрытой подсветкой. Подвесы над столом, магнитные треки и закарнизный свет включаются независимо друг от друга.',['Кухня-гостиная','Спальня'],['План осветительных приборов','Группы включения света']],
 ['3','59,8','Радиусные перегородки','Выполнили скругления радиусом 500 и 150 мм. В спальне рисунок панно плавно огибает перегородку и продолжается до проёма скрытой двери.',['Спальня','Спальня, второй ракурс'],['План после реконструкции','Расстановка мебели и оборудования']]
].map(([key,area,title,copy,views,plans])=>({
  area:area+' м²',title,copy,views:views.length,
  images:[...views.map((room,i)=>pic('project-'+key+'-render-'+(i+1),room+' · визуализация')),
  ...plans.map((plan,i)=>pic('project-'+key+'-plan-'+(i+1),plan+' · '+area+' м²',true))]
}));
const enableSwipe=(target,cb)=>{
  let origin=null;
  target.addEventListener('touchstart',e=>{origin=e.touches.length===1?e.touches[0]:null},{passive:true});
  target.addEventListener('touchcancel',()=>origin=null);
  target.addEventListener('touchend',e=>{
    if(!origin||!e.changedTouches.length)return;
    const last=e.changedTouches[0],x=last.clientX-origin.clientX,y=last.clientY-origin.clientY;
    if(Math.abs(x)>55&&Math.abs(x)>1.55*Math.abs(y)){if(e.cancelable)e.preventDefault();cb(x<0?1:-1)}
    origin=null;
  },{passive:false});
};
const choices=$('#case-list'),caseText=$('#case-text'),caseMain=$('.case-main');
let active=0;
function selectCase(index){
  active=(index+projects.length)%projects.length;
  const p=projects[active];
  [...choices.children].forEach((el,i)=>el.setAttribute('aria-pressed',String(i===active)));
  const img=$('img',caseMain);
  img.src=p.images[0].src;img.alt=p.images[0].label;
  $('#case-label').textContent=img.alt;
  caseText.innerHTML='<h3>'+p.title+'</h3><p>'+p.copy+'</p>';
  const launch=button('Смотреть проект '+p.area,()=>openGallery(p.images),'pill outline');
  launch.textContent='Смотреть проект';caseText.append(launch);
  appear(caseText);appear(img);
}
projects.forEach((p,i)=>{
 const name='Проект '+String(i+1).padStart(2,'0');
 const b=button(name+', '+p.area+' — '+p.title,()=>selectCase(i),'case-choice');
 b.setAttribute('aria-controls','case-images case-text');
 b.innerHTML='<img loading="lazy" decoding="async" alt="" src="'+p.images[0].src+'"><span class="case-name">'+name+'</span><span class="size">'+p.area+'</span>';
 choices.append(b);
});
selectCase(0);
caseMain.addEventListener('click',()=>openGallery(projects[active].images));
enableSwipe(caseMain,dir=>selectCase(active+dir));
$('#drawings').addEventListener('click',()=>openGallery(projects[active].images,projects[active].views));

const groups={
 estimate:[
  {src:$('.sheet-front').src,label:'Смета TEVRA · Сводка',document:true},
  {src:$('.sheet-back').src,label:'Смета TEVRA · Детализация',document:true}
 ],
 engineering:[
  pic('engineering','Шкаф с подписанными линиями водоснабжения'),
  pic('eng-installation','Инсталляция и разводка труб до обшивки короба'),
  pic('eng-waterproofing','Гидроизоляция стен санузла и укладка напольной плитки'),
  pic('eng-pink','Коллектор в нише до отделки'),
  pic('eng-laundry','Фильтры и подвод воды в постирочной'),
  pic('eng-protected','Защита оборудования на время малярных работ')
 ],
 check:[
  pic('angle-gauge','Проверяем наружный угол электронным угломером.'),
  pic('plaster-rule','По просвету под правилом находим впадины в штукатурке.'),
  pic('wall-light','В скользящем свете проверяем стену над дверью и грани откосов.'),
  pic('lining-rule','До шпаклевания проверяем плоскость обшивки из гипсокартона.'),
  pic('soffit-edge','Проверяем, как сходятся рёбра потолочного короба.'),
  pic('plinth-profile','Стык профилей скрытого плинтуса на наружном углу у двери.'),
  pic('mount','Выравниваем плитку на выступе до схватывания клея.'),
  pic('tile-edge','Проверяем ширину шва по всей высоте наружного угла.'),
  ...doorProtection,
  pic('site-protection','Перед малярными работами укрываем пол и окна.'),
  pic('losev','Осматриваем откос в скользящем свете лампы Лосева.'),
  pic('perimeter-light','Проверяем поверхность стены при включённой контурной подсветке.'),
  pic('fresco-light','Проверяем стыки полотен фрески при включённой подсветке.')
 ]
};
// Long descriptions can leave the photos below the fold when a step opens.
function hintWhenVisible(step,rail,track){
  if(!('IntersectionObserver' in window)||!track.animate)return;
  let hint;
  const observer=new IntersectionObserver(entries=>{
    const entry=entries.at(-1);
    if(!step.open||entry.intersectionRatio<.45)return;
    observer.unobserve(rail);
    const room=rail.scrollWidth-rail.clientWidth;
    if(room<2||reduce.matches)return;
    // Animate the row as a single layer. Native scrolling stays at the user's position.
    const shift=Math.min(32,rail.clientWidth*.085,room/2)*(rail.scrollLeft>room/2?1:-1);
    hint=track.animate([
      {transform:'translateX(0)',easing:'ease-in-out'},
      {transform:'translateX('+shift+'px)',offset:.44,easing:'ease-in-out'},
      {transform:'translateX(0)'}
    ],{duration:860,delay:180});
  },{threshold:.45});
  function stop(){
    observer.disconnect();
    hint?.cancel();
    hint=undefined;
  }
  step.addEventListener('toggle',()=>{
    stop();
    if(step.open&&!reduce.matches)observer.observe(rail);
  });
  // Never pull the strip back under a finger, keyboard focus or trackpad.
  for(const event of ['pointerdown','touchstart','focusin','keydown']){
    rail.addEventListener(event,stop,{passive:true});
  }
  rail.addEventListener('wheel',e=>{if(e.deltaX||e.shiftKey)stop()},{passive:true});
  reduce.addEventListener('change',stop);
}
function addPreviews(step,titles){
  const link=$('[data-doc]',step), images=groups[link.dataset.doc];
  const collapsed=$('.check-strip',step), expanded=$('.check-preview',step);
  const track=document.createElement('div');
  track.className='check-track';
  const collapsedCount=3;
  images.forEach(({src,label},i)=>{
    const title=titles[i]??label;
    const name=title.replace('\u00ad','');
    const item=button(label.startsWith(name)?label:name+'. '+label,()=>openGallery(images,i),'check-item');
    const image=new Image();
    image.alt='';image.loading='lazy';image.decoding='async';image.src=src;
    if(i<collapsedCount)collapsed.append(image.cloneNode());
    const shot=document.createElement('span');
    shot.className='photo';shot.append(image);
    item.append(shot,title);
    track.append(item);
  });
  expanded.append(track);
  $('span',link).textContent+=' · '+images.length;
  hintWhenVisible(step,expanded,track);
}
addPreviews($('#engineering'),['Разводка','Инсталляция','Гидро\u00adизоляция','Коллектор в нише','Постирочная','Защита оборудования']);
addPreviews($('#quality'),['Угломер','Правило','Боковой свет','Плоскость обшивки','Рёбра короба','Скрытый плинтус','Облицовка выступа','Угол плитки','Защита двери снаружи','Защита двери изнутри','Укрывка пола и окон','Откос под лампой','Контурная подсветка','Фреска']);
function showPhotoStep(){
  const step=$$('.photo-step').find(el=>location.hash==='#'+el.id);
  if(!step)return;
  step.open=true;
  step.scrollIntoView({block:'start',behavior:'instant'});
}
window.addEventListener('hashchange',showPhotoStep);
showPhotoStep();
$$('[data-doc]').forEach(b=>b.addEventListener('click',()=>{
  const key=b.dataset.doc;
  if(key==='timeline')panel(key,'График работ');
  else if(key==='demolition')panel('demo','Полный демонтаж');
  else openGallery(groups[key]);
}));

const reviews=[
 ['Андрей',5,'Очень приятно видеть, когда человек на своём месте и вкладывает душу в проект.','Хочу поблагодарить Александра за проделанную работу. Очень приятно видеть, когда человек на своём месте и вкладывает душу в проект. […] Очень порадовали короткие сроки выполнения работ и порядок во всём. Александр — ваш прораб-дизайнер-мастер, который решит любой вопрос по ремонту квартиры'],
 ['Екатерина',5,'В согласованные сроки уложились, задержек не было.','Хочу поблагодарить всю команду! Ремонт выполнялся по дизайн-проекту. В согласованные сроки уложились, задержек не было. Понравилось, что соблюдали часы шумных работ, на объекте было чисто и с соседями не возникло проблем. Ремонт получился качественным и красивым, я очень довольна!'],
 ['Евгений',5,'Доволен результатом. Всё идеально. Буду обращаться сам и всем советую.'],
 ['Ярослав',null,'Всё отлично! Качество устраивает. Сроки выдерживаются. Подход к работе понравился.']
];
let quote=0;
const authors=$('#people'),quotes=$('#quotes');
function showQuote(id){
  quote=(id+reviews.length)%reviews.length;
  const [name,rating,short,long]=reviews[quote];
  const q=document.createElement('blockquote');q.textContent='«'+short.replace(/\.$/,'')+'».';
  quotes.replaceChildren(q);
  if(rating){
    const stars=document.createElement('span');
    stars.className='review-rating';
    stars.setAttribute('role','img');
    stars.setAttribute('aria-label','Оценка '+rating+' из 5');
    stars.innerHTML='<svg aria-hidden="true"><use href="#star"/></svg>'.repeat(rating);
    quotes.prepend(stars);
  }
  if(long){
    const read=button('Раскрыть отзыв. '+name,()=>{
      panel('response',name);
      const body=$('#response-panel p');
      body.textContent='«'+long+'»'+(long.endsWith('!')?'':'.');
      if(rating)body.prepend($('.review-rating',quotes).cloneNode(true));
    },'txt');
    read.textContent='Читать дальше';quotes.append(read);
  }
  [...authors.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===quote)));
  appear(quotes);
}
reviews.forEach(([name],i)=>{const b=button(name,()=>showQuote(i));b.textContent=name;authors.append(b)});
$$('[data-quote]').forEach(b=>b.addEventListener('click',()=>showQuote(quote+Number(b.dataset.quote))));
enableSwipe(quotes,dir=>showQuote(quote+dir));showQuote(0);


// One snapshot for the card, PDF and explicit estimate enquiry.
const form=$('#cost'),area=$('#area'),save=$('#save');
const custom=$('.custom-estimate'),error=$('#area-error');
const projectChat=$('#budget [data-discuss]'),estimateChat=$('#estimate-chat');
const properties={new:'Новостройка',secondary:'Вторичка',historic:'Старый фонд'};
const heights={standard:'2,6–2,9 м',high:'3–3,3 м'};
const pdfTools=$('#pdf-tools'),pdfStatus=$('#pdf-status'),printable=$('#printed-estimate');
const pdfOpen=$('#pdf-open'),pdfView=$('#pdf-view'),pdfLink=$('#pdf-link'),pdfUrl=$('#pdf-url');
let snapshot=null,documentFile=null;
function clearPDF(){
 if(documentFile)URL.revokeObjectURL(documentFile.url);
 documentFile=null;
 document.body.classList.remove('print-estimate');
 save.href='#budget';save.download='';
 pdfOpen.removeAttribute('href');pdfView.removeAttribute('href');
 pdfTools.hidden=true;pdfStatus.textContent='';
 pdfUrl.hidden=true;pdfUrl.value='';pdfLink.textContent='Скопировать ссылку';
 printable.replaceChildren();
}
function readCost(){
 const data=new FormData(form);
 const s=area.value.trim().replace(',','.');
 const size=/^\d+(?:\.\d+)?$/.test(s)?Number(s):NaN;
 return {area:size,property:data.get('property'),rooms:Number(data.get('rooms')),baths:Number(data.get('baths')),height:data.get('height'),panoramic:data.has('panoramic'),demolition:data.has('demolition')};
}
const defaults=readCost();
let edited=false;
function updateChat(estimate){
 // Loading a saved calculation, returning to defaults or invalidating the
 // estimate should never attach example or outdated figures.
 const canShare=edited && estimate && Object.keys(defaults).some(key=>estimate.state[key]!==defaults[key]);
 projectChat.hidden=Boolean(canShare);
 estimateChat.hidden=!canShare;
 if(!canShare){
  estimateChat.removeAttribute('href');
  return;
 }
 const message=[
  'Здравствуйте! Хочу уточнить предварительную стоимость ремонта и обсудить возможность сотрудничества.',
  '',...estimate.facts.map(([name,value])=>name+' — '+value),
  '',...estimate.rows.map(([name,price])=>name+' '+price)
 ].join('\n');
 estimateChat.href=chatLink(message);
}
function renderCost(){
 const state=readCost();
 const {area:size,property:house,height}=state;
 const result=estimateBreakdown(state);
 const invalid=!Number.isFinite(size)||size<10||size>1000;
 error.hidden=!invalid;area.setAttribute('aria-invalid',String(invalid));
 for(const el of $$('[data-prop]'))el.hidden=el.dataset.prop!==house;
 $('#old-house').hidden=house!=='historic';
 $('.breakdown').hidden=$('.price-actions').hidden=!result;
 custom.hidden=Boolean(result);
 clearPDF();
 snapshot=null;
 if(!result){
  updateChat(null);
  custom.textContent=invalid?'Проверьте площадь квартиры.':'Для другой высоты нужен индивидуальный расчёт. Уточним объём отделки по чертежам и замерам.';
  return;
 }
 const rows=[
  ['work',result.works,result.workPerM2],
  ['mat',result.materials,result.materialPerM2]
 ].map(([id,value,unit])=>{
  const price='≈ '+rub(value),rate='≈ '+rub(unit)+'/м²';
  $('#'+id+'-sum').value=price;
  $('#'+id+'-rate').textContent=rate;
  return [$('#'+id+'-label').textContent,price,rate];
 });
 const facts=[
  ['Тип жилья',properties[house]],['Площадь',fmt.format(size)+' м²'],
  ['Комнаты',state.rooms?String(state.rooms):'Студия'],['Санузлы',String(state.baths)],
  ['Высота потолков',heights[height]],['Панорамное остекление',state.panoramic?'Да':'Нет'],
  ['Полный демонтаж',state.demolition?'Да':'Нет']
 ];
 const exclusions='Без чистовых материалов, вентиляции, кондиционирования и автоматизации.'+(house==='historic'?' Усиление и замена перекрытий считаются отдельно.':'');
 const note='Предварительный расчёт. Точную смету составим по проекту. Не является публичной офертой.';
 const text=['TEVRA  /  Санкт-Петербург','Бюджет ремонта','',...rows.map(([t,v,u])=>t+' — '+v+' ('+u+')'),'',...facts.map(r=>r.join(' — ')),'',exclusions,note].join('\n');
 snapshot={facts,rows,exclusions,note,text,area:size,state};
 updateChat(snapshot);
}
// An optional link lets a user reopen the estimate in a full browser. Settings
// stay in the URL fragment and aren't submitted to the server.
function restoreEstimate(){
 if(!location.hash.startsWith('#budget?'))return false;
 const p=new URLSearchParams(location.hash.slice(8));
 const fields=['property','area','rooms','baths','height'];
 if(!fields.every(key=>p.has(key))||!/^\d+(?:\.\d+)?$/.test(p.get('area'))||p.get('area').length>8)return false;
 if(!/^[0-8]$/.test(p.get('rooms'))||!/^[1-6]$/.test(p.get('baths')))return false;
 const state=Object.fromEntries(fields.map(key=>[key,p.get(key)]));
 if(!estimateBreakdown({...state,area:+state.area,rooms:+state.rooms,baths:+state.baths}))return false;
 for(const key of fields)form.elements.namedItem(key).value=state[key];
 for(const key of ['panoramic','demolition'])form.elements.namedItem(key).checked=p.get(key)==='true';
 return true;
}
const linkedEstimate=restoreEstimate();
function onCostEdit(){
 edited=true;
 renderCost();
}
form.addEventListener('input',onCostEdit);
form.addEventListener('change',onCostEdit);
form.addEventListener('submit',e=>{e.preventDefault();area.blur()});
window.addEventListener('pageshow',e=>{if(e.persisted)renderCost()});renderCost();
if(linkedEstimate)requestAnimationFrame(()=>$('.quote-box').scrollIntoView({block:'center',behavior:'instant'}));
function preparePDF(){
 if(documentFile)return documentFile;
 const {pdf,preview}=makeSheet(snapshot);
 const name='TEVRA-'+snapshot.area+'m2.pdf';
 const url=URL.createObjectURL(pdf);
 documentFile={url,name,pdf};
 const page=new Image();page.src=preview;page.alt='Бюджет ремонта TEVRA';
 printable.replaceChildren(page);
 save.download=name;
 save.href=pdfOpen.href=pdfView.href=url;
 return documentFile;
}
function fileHelp(){
 pdfView.hidden=!documentFile;
 $('#pdf-advice').textContent=documentFile
  ?'На iPhone откройте PDF и в меню «Поделиться» выберите «Сохранить в Файлы».'
  :'Создать файл не удалось. Выберите «Печать» и сохраните расчёт в PDF через меню принтера.';
 panel('file','Сохранить расчёт');
}
save.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();save.click()}});
save.addEventListener('click',e=>{
 if(!snapshot){e.preventDefault();return}
 let doc;
 try{doc=preparePDF()}
 catch{
  e.preventDefault();
  printable.textContent=snapshot.text;
  fileHelp();return;
 }
 pdfTools.hidden=false;
 pdfStatus.textContent='Файл готов';
 const touch=navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches;
 // A web view may accept "download" but suppress the actual download. Keep
 // the direct open link and recovery options in view, even on a short screen.
 if(touch||window.self!==window.top||matchMedia('(max-width:740px)').matches){
  requestAnimationFrame(()=>{
   if(!pdfTools.hidden&&pdfTools.getBoundingClientRect().bottom+18>innerHeight)
    pdfTools.scrollIntoView({block:'nearest',behavior:reduce.matches?'instant':'smooth'});
  });
 }
 // Call share in this very gesture, without awaiting a font, import or encoding.
 // Otherwise let this same tap follow the anchor's download attribute.
 if(touch&&navigator.share&&navigator.canShare){
  try{
   const files=[new File([doc.pdf],doc.name,{type:'application/pdf'})];
   if(navigator.canShare({files})){
    const sharing=navigator.share({files});
    e.preventDefault();
    sharing.catch(err=>{
     if(doc===documentFile&&err?.name!=='AbortError'&&!sheet.open)fileHelp();
    });
    return;
   }
  }catch{ /* The browser can still download the link directly. */ }
 }
 if(!('download' in HTMLAnchorElement.prototype)){
  e.preventDefault();fileHelp();
 }
});
$('#pdf-help').addEventListener('click',fileHelp);
$('#pdf-print').addEventListener('click',()=>{
 sheet.close();
 document.body.classList.add('print-estimate');
 try{window.print()}catch{document.body.classList.remove('print-estimate');fileHelp()}
});
window.addEventListener('afterprint',()=>document.body.classList.remove('print-estimate'));
pdfLink.addEventListener('click',async()=>{
 if(!snapshot)return;
 const link=location.origin+location.pathname+'#budget?'+new URLSearchParams(snapshot.state);
 try{
  await navigator.clipboard.writeText(link);
  pdfLink.textContent='Ссылка скопирована';
 }catch{
  pdfUrl.hidden=false;pdfUrl.value=link;pdfUrl.focus();pdfUrl.select();
  pdfLink.textContent='Скопируйте ссылку ниже';
 }
});
