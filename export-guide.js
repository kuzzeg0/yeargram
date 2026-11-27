import {icon} from './icons.js?v=mwyxtz9j';

const dialog=document.querySelector('#guide');
const steps=[
  {
    title:'Telegram Desktop',
    body:'<p>Установите Telegram на компьютер и войдите в свой аккаунт.</p><a class="guide-download secondary" href="https://desktop.telegram.org/" target="_blank" rel="noopener noreferrer">Скачать Telegram Desktop</a>'
  },
  {
    title:'Откройте экспорт',
    body:'<div class="guide-path"><div>Настройки</div><div>Продвинутые настройки</div><div>Экспорт данных из Telegram</div></div>'
  },
  {
    title:'Выберите чаты',
    body:'<p>Отметьте личные чаты и нужные группы.</p><p class="guide-note">Фото, видео и файлы скачивать не нужно.</p>'
  },
  {
    title:'Выберите JSON',
    body:'<div class="guide-format">Машиночитаемый JSON</div><p>Укажите период и нажмите «Экспортировать».</p>'
  },
  {
    title:'Загрузите файл',
    body:'<p>В папке экспорта найдите <code>result.json</code> и выберите его здесь.</p>'
  }
];
let step=0,pickFile=()=>{},backWasVisible=false;
const nativeTelegram=()=>window.Telegram?.WebApp?.initData?window.Telegram.WebApp:null;

function render(){
  const current=steps[step],last=step===steps.length-1;
  dialog.innerHTML=`<div class="guide-header"><span class="guide-position" role="status" aria-live="polite">Шаг ${step+1} из ${steps.length}</span><button class="icon-button" id="guide-close" aria-label="Закрыть инструкцию">${icon('close')}</button></div><div class="guide-progress" aria-hidden="true">${steps.map((_,i)=>`<span class="${i<=step?'active':''}"></span>`).join('')}</div><section class="guide-content"><h2 id="guide-title" tabindex="-1">${current.title}</h2>${current.body}</section><nav class="guide-actions" aria-label="Шаги инструкции"><button class="secondary guide-back" id="guide-back" aria-label="Предыдущий шаг" ${step===0?'disabled':''}>${icon('back')}</button><button class="primary" id="guide-next">${last?'Выбрать файл':'Далее'}</button></nav>`;
  dialog.setAttribute('aria-labelledby','guide-title');
  dialog.querySelector('#guide-close').onclick=()=>dialog.close();
  dialog.querySelector('#guide-back').onclick=()=>{if(step>0){step--;render();}};
  dialog.querySelector('#guide-next').onclick=()=>{
    if(last){dialog.close();pickFile();}
    else{step++;render();}
  };
  dialog.querySelector('.guide-download')?.addEventListener('click',e=>{
    const tg=nativeTelegram();if(tg?.openLink){e.preventDefault();tg.openLink('https://desktop.telegram.org/');}
  });
  dialog.scrollTop=0;
  if(dialog.open)dialog.querySelector('#guide-title').focus({preventScroll:true});
}

export function openExportGuide(onPick){
  pickFile=onPick;step=0;render();
  if(!dialog.open){const tg=nativeTelegram();backWasVisible=Boolean(tg?.BackButton?.isVisible);dialog.showModal();tg?.BackButton?.show();}
  dialog.querySelector('#guide-title').focus({preventScroll:true});
}
export function backExportGuide(){
  if(!dialog.open)return false;
  if(step>0){step--;render();}else dialog.close();
  return true;
}
dialog.addEventListener('close',()=>{if(!backWasVisible)nativeTelegram()?.BackButton?.hide();});
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
});
