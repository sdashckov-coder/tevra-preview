const viewer = document.getElementById('viewer');
const view = viewer.querySelector('.photo-viewport');
const canvas = viewer.querySelector('.photo-canvas');
const img = viewer.querySelector('.photo-full');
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
    if(!img.naturalWidth) return;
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
    zoom = Math.min(maxZoom,Math.max(1,next));
    view.classList.toggle('is-zoomed',zoom>1.015);
    fit(zoom===1 ? undefined : anchor);
  }
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let requestId=0, targetIndex=0, incomingAnimation, outgoingFrame;
function clearTransition(){
  incomingAnimation?.cancel();
  incomingAnimation=undefined;
  outgoingFrame?.remove();
  outgoingFrame=undefined;
}
function display(index,smoothStrip=false){
  selected = (index + links.length) % links.length;
  const data = links[selected];
  img.alt = heading.textContent = data.label;
  position.textContent = (selected+1) + ' / ' + links.length;
  maxZoom = data.document ? 9 : 3.5;
  zoom = 1; start = pinch = lastTap = undefined;
  view.classList.remove('is-zoomed');
  img.src = data.src;
  fit();
  for(const [i,thumb] of [...strip.children].entries()) thumb.setAttribute('aria-pressed',String(i===selected));
  const thumb=strip.children[selected];
  const left=strip.scrollLeft+thumb.getBoundingClientRect().left-strip.getBoundingClientRect().left-(strip.clientWidth-thumb.clientWidth)/2;
  if(smoothStrip)strip.scrollTo({left,behavior:'smooth'});else strip.scrollLeft=left;
}
async function goTo(index,direction){
  if(!viewer.open||links.length<2)return;
  const length=links.length;
  const next=(index%length+length)%length;
  targetIndex=next;
  const id=++requestId;
  if(next===selected)return;
  if(reducedMotion.matches||typeof img.animate!=='function'){clearTransition();display(next);return}
  const candidate=new Image();
  candidate.src=links[next].src;
  try { await candidate.decode() } catch {}
  if(id!==requestId||!viewer.open)return;
  if(reducedMotion.matches){clearTransition();display(next);return}
  const dir=direction??(next>selected?1:-1);
  clearTransition();
  const shift=Math.min(42,Math.max(20,Math.round(view.clientWidth*.055)));
  const duration=390, easing='cubic-bezier(.22,.72,.28,1)';
  if(img.naturalWidth&&zoom===1){
    outgoingFrame=img.cloneNode();
    outgoingFrame.alt='';
    outgoingFrame.setAttribute('aria-hidden','true');
    outgoingFrame.classList.add('outgoing');
    // Keep the old image beneath the incoming one during the overlap.
    canvas.prepend(outgoingFrame);
    const oldFrame=outgoingFrame;
    oldFrame.animate([
      {opacity:1,transform:'translateX(0)'},
      {opacity:0,transform:`translateX(${-dir*shift*.65}px)`}
    ],{duration,easing}).onfinish=()=>{
      oldFrame.remove();
      if(outgoingFrame===oldFrame)outgoingFrame=undefined;
    };
  }
  display(next,true);
  incomingAnimation=img.animate([
    {opacity:0,transform:`translateX(${dir*shift}px)`},
    {opacity:1,transform:'translateX(0)'}
  ],{duration,easing});
}
function stepBy(dir){void goTo(targetIndex+dir,dir)}
export function openGallery(items,index=0) {
  requestId++;clearTransition();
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
img.addEventListener('load',()=>fit());
smaller.addEventListener('click',()=>changeZoom(zoom/1.65));
larger.addEventListener('click',()=>changeZoom(zoom*1.65));
viewer.addEventListener('close',()=>{requestId++;clearTransition();trigger?.focus({preventScroll:true})});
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
  view.addEventListener('touchstart',e=>{
    if(e.touches.length===2) {
      const g=geometry(e.touches); pinch={distance:g.distance,zoom};start=undefined;lastTap=undefined;
      if(e.cancelable)e.preventDefault();
    } else if(e.touches.length===1 && !pinch) {
      const t=e.touches[0]; start={x:t.clientX,y:t.clientY,time:Date.now(),zoom};
    }
  },{passive:false});
  view.addEventListener('touchmove',e=>{
    if(e.touches.length===2) {
      const g=geometry(e.touches);
      if(!pinch)pinch={distance:g.distance,zoom};
      if(e.cancelable)e.preventDefault();
      if(pinch.distance>0)changeZoom(pinch.zoom*(g.distance/pinch.distance),g.x,g.y);
    }
  },{passive:false});
  view.addEventListener('touchend',e=>{
    if(pinch) {
      if(e.cancelable)e.preventDefault();
      if(e.touches.length===0)pinch=undefined;
      start=undefined;lastTap=undefined;return;
    }
    const t=e.changedTouches[0]; if(!start||!t)return;
    const dx=t.clientX-start.x,dy=t.clientY-start.y,now=Date.now();
    const previous=start;start=undefined;
    if(previous.zoom<=1.015 && Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.5) {
      if(e.cancelable)e.preventDefault(); stepBy(dx<0?1:-1);return;
    }
    if(Math.hypot(dx,dy)<16 && now-previous.time<280) {
      if(lastTap && now-lastTap.time<330 && Math.hypot(t.clientX-lastTap.x,t.clientY-lastTap.y)<35) {
        if(e.cancelable)e.preventDefault();
        suppressDoubleClick=now+450;lastTap=undefined;changeZoom(zoom>1.015?1:Math.min(2.5,maxZoom),t.clientX,t.clientY);
      } else lastTap={x:t.clientX,y:t.clientY,time:now};
    } else lastTap=undefined;
  },{passive:false});
  view.addEventListener('touchcancel',()=>{start=pinch=lastTap=undefined;},{passive:true});
  viewer.addEventListener('keydown',e => {
    if(e.key==='+' || e.key==='=' || e.key==='-') {
      e.preventDefault();changeZoom(e.key==='-'?zoom/1.5:zoom*1.5);return;
    }
    if (e.target === view && zoom>1.015) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault(); stepBy(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
