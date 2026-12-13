'use strict';
const select=(s,scope=document)=>scope.querySelector(s);
const group=(s,scope=document)=>Array.from(scope.querySelectorAll(s));
const menu=select('#menu'), opener=select('.toggle'), mast=select('header'), chat=select('.float');
const cover=select('.hero');
const photo=select('img',cover);
const alternative=select('source',cover);
// Use the browser's selected source for the strip of road or sky.
// A resize or a change in display density can choose a new file.
if(photo && (alternative || ['gallery-1','closing','cars-line','office-front'].includes(photo.parentElement.dataset.image))){
  const street=photo.parentElement;
  const frame=()=>{
    if(!photo.naturalWidth || !photo.currentSrc)return;
    street.style.backgroundImage='url("'+photo.currentSrc+'")';
    street.classList.add('framed');
  };
  photo.addEventListener('load',frame);
  frame();
}
if(alternative) {
  const wide=matchMedia(alternative.media);
  const matchDescription=()=>{photo.alt=wide.matches ? photo.dataset.wideAlt : photo.parentNode.dataset.alt;};
  wide.addEventListener('change',matchDescription);
  matchDescription();
}

// Use the position already calculated by the browser for this intersection.
function updateHeader([entry]){
  const passed=entry.boundingClientRect.bottom<=0;
  mast.classList.toggle('past-hero',passed);
  if(chat){
    chat.inert=!passed;
    chat.hidden=!passed;
  }
}
new IntersectionObserver(updateHeader,{threshold:[0,0.001,1]}).observe(cover);

function modal(dialog,trigger,restore){
  dialog.showModal();
  dialog.scrollTop=0;
  trigger.setAttribute('aria-expanded','true');
  const lifetime=new AbortController();
  const listen=(element,type,handler)=>element.addEventListener(type,handler,{signal:lifetime.signal});
  const close=select('[data-close]',dialog);
  close.focus({preventScroll:true});
  listen(close,'click',()=>dialog.close());
  listen(dialog,'click',event=>{
    if(event.target!==dialog)return;
    const {left,right,top,bottom}=dialog.getBoundingClientRect();
    if(event.clientX<left||event.clientX>right||event.clientY<top||event.clientY>bottom)dialog.close();
  });
  listen(dialog,'keydown',event=>{
    if(event.key!=='Tab')return;
    const items=group('a[href],button:enabled',dialog).filter(item=>item.getClientRects().length);
    const first=items[0],last=items.at(-1);
    if(event.shiftKey?document.activeElement===first:document.activeElement===last){
      event.preventDefault();
      (event.shiftKey?last:first).focus();
    }
  });
  listen(dialog,'close',()=>{
    lifetime.abort();
    restore?.();
    trigger.setAttribute('aria-expanded','false');
    trigger.focus({preventScroll:true});
  });
}
opener.addEventListener('click',()=>modal(menu,opener));

// The notes are a normal list above the mobile breakpoint.
const notes=select('.reel');
if(notes) {
  const pager=select('.leaf');
  const [prev,next]=group('button',pager);
  const count=notes.childElementCount;
  const space=()=>notes.children[1].offsetLeft-notes.children[0].offsetLeft;
  const index=()=>space()?Math.round(notes.scrollLeft/space()):0;
  function syncNotes(){
    const i=index();
    const scrollable=notes.scrollWidth>notes.clientWidth+2;
    pager.hidden=!scrollable;
    if(scrollable)notes.tabIndex=0;
    else notes.removeAttribute('tabindex');
    prev.disabled=i===0;
    next.disabled=i===count-1;
    select('span',pager).textContent=(i+1)+' of '+count;
  }
  function turn(direction) {
    const position=Math.min(count-1,Math.max(0,index()+direction));
    const behavior=matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';
    notes.scrollTo({left:position*space(),behavior});
  }
  prev.addEventListener('click',()=>turn(-1));
  next.addEventListener('click',()=>turn(1));
  notes.addEventListener('scroll',syncNotes,{passive:true});
  notes.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();
      turn(e.key==='ArrowRight'?1:-1);
    }
  });
  new ResizeObserver(syncNotes).observe(notes);
}

// Move the selected print into the viewer. No second image or download.
const album=select('#album');
if(album) {
  const studies=group('.gallery > figure'), canvas=select('#study');
  let number=0;
  function returnPrint(){
    const displayed=select('picture',canvas);
    if(displayed)studies[number].prepend(displayed);
  }
  function present(destination){
    returnPrint();
    number=(destination+studies.length)%studies.length;
    const study=studies[number], print=select('picture',study);
    for (const image of group('img,source',print)) image.sizes='(min-width:768px) 720px, 90vw';
    canvas.prepend(print);
    select('figcaption',canvas).textContent=select('figcaption span',study).textContent;
    select('.controls span',album).textContent=(number+1)+' of '+studies.length;
  }
  studies.forEach((study,i)=>{
    const trigger=select('.zoom',study);
    trigger.hidden=false;
    trigger.addEventListener('click',()=>{
      present(i);
      modal(album,trigger,returnPrint);
    });
  });
  const [back,forward]=group('.controls button',album);
  back.addEventListener('click',()=>present(number-1));
  forward.addEventListener('click',()=>present(number+1));
  album.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft')present(number-1);
    if(e.key==='ArrowRight')present(number+1);
  });
}
