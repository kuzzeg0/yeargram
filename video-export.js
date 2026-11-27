import{recordRecap,isVideoExportSupported}from'./video-renderer.js?v=mwyx92e1';
let activeDialog=null;
export function openVideoExport(summary){
  if(activeDialog){activeDialog.focus();return;}
  const dialog=document.createElement('dialog');dialog.className='video-export';dialog.setAttribute('aria-labelledby','video-title');activeDialog=dialog;
  let controller=null,url=null,closed=false;
  function close(){if(closed)return;closed=true;controller?.abort();dialog.querySelector('video')?.pause();if(url)URL.revokeObjectURL(url);dialog.close();dialog.remove();activeDialog=null;}
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  function renderError(message){dialog.innerHTML='<h2 id="video-title">Видео не сохранилось</h2><p class="video-error" role="alert"></p><button class="primary" id="video-retry">Повторить</button><button class="text-button" id="video-close">Закрыть</button>';dialog.querySelector('.video-error').textContent=message;dialog.querySelector('#video-retry').onclick=run;dialog.querySelector('#video-close').onclick=close;}
  async function run(){
    if(closed)return;
    if(!isVideoExportSupported()){renderError('Этот браузер не поддерживает видео. Можно сохранить карточку или открыть сайт во внешнем браузере.');dialog.querySelector('#video-retry').remove();return;}
    controller=new AbortController();
    dialog.innerHTML='<h2 id="video-title">Собираем видео</h2><canvas class="video-canvas" width="1080" height="1920" aria-label="Предпросмотр видео"></canvas><p class="video-status" role="status">Подготовка…</p><progress class="video-progress" max="100" value="0" aria-label="Создание видео"></progress><button class="text-button" id="video-cancel">Отменить</button>';
    dialog.querySelector('#video-cancel').onclick=close;const canvas=dialog.querySelector('canvas');
    const context=canvas.getContext('2d');context.fillStyle='#263d52';context.fillRect(0,0,canvas.width,canvas.height);
    let last=-1;
    try{
      const result=await recordRecap({canvas,summary,signal:controller.signal,onProgress:p=>{const percent=Math.min(99,Math.floor(p*100));if(percent===last||closed)return;last=percent;dialog.querySelector('.video-status').textContent=percent+'%';dialog.querySelector('progress').value=percent;}});
      if(closed)return;url=URL.createObjectURL(result.blob);
      dialog.innerHTML='<h2 id="video-title">Видео готово</h2><video class="video-result" controls playsinline preload="metadata" aria-label="Ваши итоги года"></video><button class="primary" id="video-download">Скачать видео</button><button class="text-button" id="video-close">Закрыть</button>';
      dialog.querySelector('video').src=url;
      dialog.querySelector('#video-download').onclick=()=>{const a=document.createElement('a');a.href=url;a.download=`telegram-${summary.year}.${result.extension}`;document.body.append(a);a.click();a.remove();};
      dialog.querySelector('#video-close').onclick=close;
      dialog.querySelector('#video-download').focus();
    }catch(e){if(closed||e.name==='AbortError')return;renderError(e.message||'Не удалось создать видео');}
  }
  document.body.append(dialog);dialog.showModal();run();
}
