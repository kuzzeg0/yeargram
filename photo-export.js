import {createVideoScenes,renderRecapImage} from './video-renderer.js?v=mwyxtz9j';
import {icon} from './icons.js?v=mwyxtz9j';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let activeDialog=null;

export function createPhotoQueue(summary,keys){
  const selected=new Set(keys);
  return createVideoScenes(summary).flatMap((scene,index)=>selected.has(scene.key)?[{key:scene.key,title:scene.title,filename:`telegram-${summary.year}-${String(index+1).padStart(2,'0')}-${scene.key}.png`}]:[]);
}

export function openPhotoExport(summary){
  if(activeDialog){activeDialog.focus();return;}
  const scenes=createVideoScenes(summary),selected=new Set(),thumbnails=new Map();
  const controller=new AbortController(),dialog=document.createElement('dialog');
  dialog.className='photo-export';dialog.setAttribute('aria-labelledby','photo-title');activeDialog=dialog;
  let closed=false,queue=[],position=0,readyUrl=null,generation=0;
  function close(){
    if(closed)return;closed=true;controller.abort();
    if(readyUrl)URL.revokeObjectURL(readyUrl);
    for(const url of thumbnails.values())URL.revokeObjectURL(url);
    dialog.close();dialog.remove();activeDialog=null;
  }
  const header=title=>`<div class="photo-header"><h2 id="photo-title">${title}</h2><button class="icon-button" id="photo-close" aria-label="Закрыть выбор фото">${icon('close')}</button></div>`;
  function bindClose(){dialog.querySelector('#photo-close').onclick=close;}
  function updateSelection(){
    const next=dialog.querySelector('#photo-continue');next.disabled=!selected.size;next.textContent=selected.size?`Продолжить · ${selected.size}`:'Продолжить';
    dialog.querySelector('#photo-all').textContent=selected.size===scenes.length?'Снять выбор':'Выбрать все';
  }
  async function gallery(){
    if(closed)return;
    const current=++generation;
    if(readyUrl){URL.revokeObjectURL(readyUrl);readyUrl=null;}
    dialog.innerHTML=header('Выберите сторис')+`<div class="photo-gallery-tools"><button class="text-button" id="photo-all">Выбрать все</button><span class="photo-count">${scenes.length}</span></div><fieldset class="photo-grid"><legend class="sr-only">Сторис для сохранения</legend>${scenes.map((scene,index)=>`<label class="photo-choice"><input type="checkbox" value="${scene.key}" ${selected.has(scene.key)?'checked':''}><span class="photo-thumb"><img alt="" width="216" height="384" ${thumbnails.has(scene.key)?`src="${thumbnails.get(scene.key)}"`:''}><span class="photo-check">${icon('check')}</span></span><span class="photo-caption">${index+1}. ${esc(scene.title)}</span></label>`).join('')}</fieldset><p class="photo-error" role="alert" hidden></p><div class="photo-actions"><button class="primary" id="photo-continue">Продолжить</button></div>`;
    bindClose();updateSelection();
    dialog.querySelectorAll('input[type="checkbox"]').forEach(input=>input.onchange=()=>{if(input.checked)selected.add(input.value);else selected.delete(input.value);updateSelection();});
    dialog.querySelector('#photo-all').onclick=()=>{
      const all=selected.size!==scenes.length;selected.clear();
      dialog.querySelectorAll('input[type="checkbox"]').forEach(input=>{input.checked=all;if(all)selected.add(input.value);});updateSelection();
    };
    dialog.querySelector('#photo-continue').onclick=()=>{queue=createPhotoQueue(summary,selected);position=0;prepareNext();};
    try{
      for(const scene of scenes){
        if(closed||generation!==current||!dialog.querySelector('.photo-grid'))break;
        if(!thumbnails.has(scene.key)){
          const blob=await renderRecapImage(summary,scene.key,{width:216,signal:controller.signal});
          if(closed||generation!==current)break;thumbnails.set(scene.key,URL.createObjectURL(blob));
        }
        const image=dialog.querySelector(`input[value="${scene.key}"]`)?.closest('label').querySelector('img');
        if(image)image.src=thumbnails.get(scene.key);
      }
    }catch(error){if(closed||error.name==='AbortError')return;const hint=dialog.querySelector('.photo-error');if(hint){hint.hidden=false;hint.textContent='Не все превью загрузились. Выбранные фото можно сохранить.';}}
  }
  async function prepareNext(){
    if(closed)return;
    const current=++generation;
    if(position>=queue.length){
      dialog.innerHTML=header('Готово')+'<p class="photo-finished">Все выбранные фото переданы на скачивание.</p><button class="primary" id="photo-done">Закрыть</button>';
      bindClose();dialog.querySelector('#photo-done').onclick=close;dialog.querySelector('#photo-done').focus();return;
    }
    const item=queue[position];
    dialog.innerHTML=header('Сохранить фото')+`<p class="photo-position" role="status">${position+1} из ${queue.length} · ${esc(item.title)}</p><img class="photo-preview" alt="${esc(item.title)}" width="216" height="384"><p class="photo-error" role="alert" hidden></p><button class="primary" id="photo-download" disabled>Подготовка…</button><button class="text-button photo-back" id="photo-back">К выбору</button>`;
    bindClose();dialog.querySelector('#photo-back').onclick=gallery;
    try{
      const blob=await renderRecapImage(summary,item.key,{signal:controller.signal});
      if(closed||generation!==current||queue[position]!==item||!dialog.querySelector('#photo-download'))return;
      readyUrl=URL.createObjectURL(blob);dialog.querySelector('.photo-preview').src=readyUrl;
      const button=dialog.querySelector('#photo-download');button.disabled=false;button.textContent=queue.length===1?'Скачать фото':`Скачать фото ${position+1} из ${queue.length}`;
      button.onclick=()=>{
        // Exactly one download per explicit user gesture. Never auto-click a batch.
        const url=readyUrl;if(!url)return;readyUrl=null;button.disabled=true;
        const a=document.createElement('a');a.href=url;a.download=item.filename;document.body.append(a);a.click();a.remove();
        setTimeout(()=>URL.revokeObjectURL(url),10000);
        selected.delete(item.key);position++;prepareNext();
      };
      button.focus();
    }catch(error){if(closed||error.name==='AbortError')return;const hint=dialog.querySelector('.photo-error');if(hint){hint.hidden=false;hint.textContent='Не удалось подготовить фото. Вернитесь к выбору и попробуйте ещё раз.';}}
  }
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  document.body.append(dialog);dialog.showModal();gallery();
}
