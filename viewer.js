const viewer = document.getElementById('viewer');
const view = viewer.querySelector('.photo-viewport');
const canvas = viewer.querySelector('.photo-canvas');
const stage = viewer.querySelector('.photo-stage');
let img;
const heading = viewer.querySelector('#photo-title');
const position = viewer.querySelector('#photo-count');
const strip = viewer.querySelector('.filmstrip');
const smaller = viewer.querySelector('#smaller'), larger = viewer.querySelector('#larger');
const close = viewer.querySelector('[data-close]');
let links = [], zoom = 1, maxZoom = 3, selected = 0, trigger, start, pinch, lastTap, suppressDoubleClick = 0;
  function fit(anchor) {
    if (!viewer.open) return;
    smaller.disabled=zoom<=1.001;larger.disabled=zoom>=maxZoom-.001;
    // At 1x CSS fits the new frame even while its image and caption are loading.
    if (zoom===1) {
      canvas.style.width=canvas.style.height=img.style.width=img.style.height='';
      view.scrollLeft=view.scrollTop=0;
      return;
    }
    if (!img.naturalWidth) return;
    const px = view.clientWidth, py = view.clientHeight;
    const base = Math.min(px / img.naturalWidth, py / img.naturalHeight);
    const w = Math.round(img.naturalWidth * base * zoom);
    const h = Math.round(img.naturalHeight * base * zoom);
    img.style.width = w + 'px'; img.style.height = h + 'px';
    canvas.style.width = Math.max(px,w) + 'px'; canvas.style.height = Math.max(py,h) + 'px';
    const offsetX = (canvas.offsetWidth - w) / 2, offsetY = (canvas.offsetHeight - h) / 2;
    if (anchor) {
      view.scrollLeft = offsetX + anchor.u * w - anchor.x;
      view.scrollTop = offsetY + anchor.v * h - anchor.y;
    } else {
      view.scrollLeft = (canvas.offsetWidth - px) / 2;
      view.scrollTop = (canvas.offsetHeight - py) / 2;
    }
  }
  function changeZoom(next, clientX, clientY) {
    interruptSlide();
    if(!img?.naturalWidth) return;
    const bounds = img.getBoundingClientRect(), viewport = view.getBoundingClientRect();
    const x = clientX ?? (viewport.left + viewport.width/2);
    const y = clientY ?? (viewport.top + viewport.height/2);
    // Anchor the zoom in the actual picture, excluding the margins of object-fit:contain.
    const scale=Math.min(bounds.width/img.naturalWidth,bounds.height/img.naturalHeight);
    const w=img.naturalWidth*scale, h=img.naturalHeight*scale;
    const anchor = {
      u:Math.min(1,Math.max(0,(x-bounds.left-(bounds.width-w)/2)/w)),
      v:Math.min(1,Math.max(0,(y-bounds.top-(bounds.height-h)/2)/h)),
      x:x-viewport.left,y:y-viewport.top
    };
    zoom = next<=1.015 ? 1 : Math.min(maxZoom,next);
    view.classList.toggle('is-zoomed',zoom>1.015);
    fit(zoom===1 ? undefined : anchor);
  }
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const canAnimate=()=>!reducedMotion.matches&&typeof view.animate==='function';
let requestId=0, targetIndex=0, motion, preview, offset=0;
const wrap=index=>(index%links.length+links.length)%links.length;
const translate=x=>'translate3d('+x+'px,0,0)';

// Keep the current image and both neighbours ready for a swipe. Reuse the
// decoded element itself so committing a transition never reloads the photo.
const frames=new Map();
function frameAt(index){
  if(!frames.has(index)){
    const photo=new Image();
    photo.className='photo-full';
    photo.onload=()=>{if(photo===img)fit()};
    photo.src=links[index].src;
    frames.set(index,{photo,ready:photo.decode?.().catch(()=>{})});
  }
  return frames.get(index);
}
function display(index,smoothStrip=false){
  selected=wrap(index);
  const data=links[selected];
  img=frameAt(selected).photo;
  img.alt=heading.textContent=data.label;
  canvas.replaceChildren(img);
  position.textContent=(selected+1)+' / '+links.length;
  maxZoom=data.document?9:3.5;
  zoom=1;start=pinch=lastTap=undefined;
  view.classList.remove('is-zoomed');
  fit();
  for(const [i,thumb] of [...strip.children].entries())thumb.setAttribute('aria-pressed',String(i===selected));
  const thumb=strip.children[selected];
  const left=strip.scrollLeft+thumb.getBoundingClientRect().left-strip.getBoundingClientRect().left-(strip.clientWidth-thumb.clientWidth)/2;
  strip.scrollTo({left,behavior:smoothStrip&&!reducedMotion.matches?'smooth':'instant'});

  const neighbours=[wrap(selected-1),wrap(selected+1)];
  for(const i of frames.keys())if(i!==selected&&i!==targetIndex&&!neighbours.includes(i))frames.delete(i);
  neighbours.forEach(frameAt);
}
function clearPreview(){
  offset=0;
  view.style.transform='';
  if(!preview)return;
  preview.remove();
  preview.style.transform='';
  preview=null;
}
function showPreview(index,x){
  const photo=frameAt(index).photo;
  if(preview!==photo){
    preview?.remove();
    preview=photo;
    preview.alt='';
    preview.style.width=preview.style.height='';
    stage.append(preview);
  }
  preview.style.transform=translate(x);
}
function dragSlide(dx){
  const width=stage.clientWidth;
  offset=Math.max(-width,Math.min(width,dx));
  const dir=offset<0?1:-1;
  view.style.transform=translate(offset);
  showPreview(wrap(selected+dir),offset+dir*(width+12));
}
function interruptSlide(){
  requestId++;
  if(motion)motion.finish();
  else clearPreview();
  targetIndex=selected;
}
function slide(index,dir,commit=true){
  // On wide screens a short dissolve keeps portrait photos in view.
  const width=stage.clientWidth;
  const dissolve=!offset&&width>740;
  const distance=dir*(dissolve?Math.min(width*.085,96):width+12);
  const end=commit?-distance:0;
  const duration=commit?Math.max(170,410*(1-Math.abs(offset/distance)*.75)):255;
  const timing={duration,easing:'cubic-bezier(.22,.72,.28,1)',fill:'both'};
  showPreview(index,distance+offset);
  const out=view.animate([
    {transform:translate(offset),opacity:1},
    {transform:translate(end),opacity:dissolve?0:1}
  ],timing);
  const incoming=preview.animate([
    {transform:translate(distance+offset),opacity:dissolve?0:1},
    {transform:translate(distance+end),opacity:1}
  ],timing);
  let resolve;
  const done=new Promise(r=>resolve=r);
  function finish(){
    if(motion?.finish!==finish)return;
    motion=null;
    out.cancel();incoming.cancel();
    clearPreview();
    if(commit)display(index,true);
    resolve();
  }
  motion={finish,done};
  incoming.onfinish=finish;
}
async function goTo(index,direction){
  if(!viewer.open||links.length<2)return;
  const next=targetIndex=wrap(index);
  const id=++requestId;
  // Rapid arrow presses wait only for the current movement, then go to
  // the latest requested frame. An older decode cannot overwrite it.
  await Promise.all([frameAt(next).ready,motion?.done]);
  if(id!==requestId||!viewer.open)return;
  if(next===selected){clearPreview();return}
  if(!canAnimate()){clearPreview();display(next);return}
  slide(next,direction??(next>selected?1:-1));
}
function stepBy(dir){void goTo(targetIndex+dir,dir)}
export function openGallery(items,index=0) {
  interruptSlide();frames.clear();
  links=items;
  trigger=document.activeElement;
  strip.replaceChildren();
  items.forEach((v,i)=>{
    const b=document.createElement('button');
    b.setAttribute('aria-label',v.label);
    const t=new Image();
    t.alt='';t.src=v.src;t.loading='lazy';
    b.append(t);b.addEventListener('click',()=>void goTo(i));strip.append(b);
  });
  viewer.showModal();
  display(index);targetIndex=selected;
  close.focus({preventScroll:true});
}
smaller.addEventListener('click',()=>changeZoom(zoom/1.65));
larger.addEventListener('click',()=>changeZoom(zoom*1.65));
viewer.addEventListener('close',()=>{
  interruptSlide();frames.clear();
  start=pinch=lastTap=undefined;
  trigger?.focus({preventScroll:true});
});
let drag;
view.addEventListener('pointerdown', e=>{
  if(e.pointerType!=='mouse'||zoom<=1)return;
  drag={x:e.clientX,y:e.clientY,l:view.scrollLeft,t:view.scrollTop};
  view.setPointerCapture(e.pointerId);
});
view.addEventListener('pointermove',e=>{
  if(!drag||!view.hasPointerCapture(e.pointerId))return;
  view.scrollLeft=drag.l+drag.x-e.clientX;view.scrollTop=drag.t+drag.y-e.clientY;
});
view.addEventListener('lostpointercapture',()=>{drag=undefined});
  viewer.querySelector('[data-photo-prev]').addEventListener('click',() => stepBy(-1));
  viewer.querySelector('[data-photo-next]').addEventListener('click',() => stepBy(1));
  new ResizeObserver(()=>{if(zoom>1)fit()}).observe(view);
  view.addEventListener('dblclick',e=>{
    if(Date.now()<suppressDoubleClick) return;
    e.preventDefault(); changeZoom(zoom>1.015?1:Math.min(2.5,maxZoom),e.clientX,e.clientY);
  });
  function geometry(touches) {
    const [a,b]=touches;
    return {distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2};
  }
  stage.addEventListener('touchstart',e=>{
    interruptSlide();
    if(e.touches.length===2) {
      const g=geometry(e.touches); pinch={distance:g.distance,zoom};start=undefined;lastTap=undefined;
      if(e.cancelable)e.preventDefault();
    } else if(e.touches.length===1 && !pinch) {
      const t=e.touches[0]; start={x:t.clientX,y:t.clientY,time:Date.now(),zoom};
    }
  },{passive:false});
  stage.addEventListener('touchmove',e=>{
    if(e.touches.length===2) {
      const g=geometry(e.touches);
      if(!pinch)pinch={distance:g.distance,zoom};
      if(e.cancelable)e.preventDefault();
      if(pinch.distance>0)changeZoom(pinch.zoom*(g.distance/pinch.distance),g.x,g.y);
    } else if(start&&start.zoom===1&&links.length>1&&e.touches.length===1){
      const t=e.touches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;
      if(!start.sliding&&(Math.abs(dx)<7||Math.abs(dx)<Math.abs(dy)*1.25))return;
      start.sliding=true;lastTap=undefined;
      if(e.cancelable)e.preventDefault();
      if(canAnimate())dragSlide(dx);
    }
  },{passive:false});
  stage.addEventListener('touchend',e=>{
    if(pinch) {
      if(e.cancelable)e.preventDefault();
      if(e.touches.length===0)pinch=undefined;
      start=undefined;lastTap=undefined;return;
    }
    const t=e.changedTouches[0]; if(!start||!t)return;
    const dx=t.clientX-start.x,dy=t.clientY-start.y,now=Date.now();
    const previous=start;start=undefined;
    const threshold=Math.min(75,stage.clientWidth*.17);
    const flick=Math.abs(dx)>26&&Math.abs(dx)/(now-previous.time+1)>.45;
    if(previous.zoom===1&&links.length>1&&(Math.abs(dx)>threshold||flick)&&Math.abs(dx)>Math.abs(dy)*1.25){
      if(e.cancelable)e.preventDefault();
      stepBy(dx<0?1:-1);return;
    }
    if(previous.sliding){
      if(e.cancelable)e.preventDefault();
      if(offset&&canAnimate()){
        const dir=offset<0?1:-1;
        slide(wrap(selected+dir),dir,false);
      }else clearPreview();
      return;
    }
    if(Math.hypot(dx,dy)<16 && now-previous.time<280) {
      if(lastTap && now-lastTap.time<330 && Math.hypot(t.clientX-lastTap.x,t.clientY-lastTap.y)<35) {
        if(e.cancelable)e.preventDefault();
        suppressDoubleClick=now+450;lastTap=undefined;changeZoom(zoom>1.015?1:Math.min(2.5,maxZoom),t.clientX,t.clientY);
      } else lastTap={x:t.clientX,y:t.clientY,time:now};
    } else lastTap=undefined;
  },{passive:false});
  stage.addEventListener('touchcancel',()=>{
    start=pinch=lastTap=undefined;
    interruptSlide();
  },{passive:true});
  viewer.addEventListener('keydown',e => {
    if(e.key==='+' || e.key==='=' || e.key==='-') {
      e.preventDefault();changeZoom(e.key==='-'?zoom/1.5:zoom*1.5);return;
    }
    if (e.target === view && zoom>1.015) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault(); stepBy(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
