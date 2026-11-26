// A small decorative layer, shared between the upload screen and the current story.
const layer=document.createElement('div');
layer.className='snow-layer';
layer.setAttribute('aria-hidden','true');
const shape='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4M20 14l-4 1 1 4M7 19l1-4-4-1M17 5l-1 4 4 1"/></svg>';
for(let i=0;i<16;i++){
  const flake=document.createElement('span');
  const lane=Math.floor(i/2);
  const x=i%2?98-lane*3.4:2+lane*3.4;
  flake.style.cssText=`--x:${x}%;--size:${10+(i*3%5)}px;--duration:${19+(i*7%13)}s;--delay:-${(i*11.7)%31}s;--drift:${i%2?-10:10}px;--alpha:${.24+(i%3)*.035}`;
  flake.innerHTML=shape;
  layer.append(flake);
}
export function mountSnow(host){if(layer.parentElement!==host)host.prepend(layer);}
export function setSnowMotion(enabled){layer.dataset.paused=String(!enabled);}
function visibility(){layer.dataset.hidden=String(document.hidden);}
document.addEventListener('visibilitychange',visibility);
visibility();
