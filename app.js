import {createVideoScenes} from './video-renderer.js?v=mwyx3x2v';
import {APP_DUCKS} from './duck-assets.js?v=mwyx3x2v';
import {exportRecordStats} from './recap-records.js?v=mwyx3x2v';
import {openExportGuide,backExportGuide} from './export-guide.js?v=mwyx3x2v';
import {openVideoExport} from './video-export.js?v=mwyx3x2v';
import {mountSnow,setSnowMotion} from './snow.js?v=mwyx3x2v';
import {mountStories} from './stories.js?v=mwyx3x2v';
import {icon} from './icons.js?v=mwyx3x2v';
const $=s=>document.querySelector(s),main=$('#main'),fileInput=$('#file'),tg=window.Telegram?.WebApp;
const fmt=n=>new Intl.NumberFormat('ru-RU').format(n),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let storyController=null;
let worker=null,currentFile=null,report=null,selectedYear=null,recapMode='short',motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
function duck(id,cls=''){return`<img class="${cls}" src="assets/${id}.${motion?'webp':'png'}" alt="" width="190" height="190">`;}
function openGuide(){openExportGuide(()=>fileInput.click());}
$('#help').onclick=openGuide;
function toast(t){$('#toast').textContent=t;$('#toast').style.display='block';setTimeout(()=>$('#toast').style.display='none',3500);}
function setupTelegram(){if(!tg)return;tg.ready();tg.expand();if(tg.initData){if(tg.isVersionAtLeast?.('6.9'))tg.setHeaderColor('#263d52');if(tg.isVersionAtLeast?.('6.1'))tg.setBackgroundColor('#263d52');}tg.MainButton?.hide();tg.SecondaryButton?.hide();tg.onEvent?.('themeChanged',()=>document.querySelector('meta[name="theme-color"]').content=getComputedStyle(document.documentElement).getPropertyValue('--bg'));tg.BackButton?.onClick(()=>{if(backExportGuide())return;const modal=document.querySelector('.video-export[open]');if(modal){modal.dispatchEvent(new Event('cancel',{cancelable:true}));return;}storyController?storyController.back():reset();});}
function reset(){worker?.terminate();worker=null;currentFile=null;report=null;fileInput.value='';tg?.BackButton?.hide();landing();window.scrollTo(0,0);}
function landing(error=''){
  exitStories();
  main.innerHTML=`<section class="landing"><div class="landing-art">${duck(APP_DUCKS.landing,'hero-duck')}</div><h1>Итоги года</h1><p class="intro">Кто был с вами на связи</p><div class="upload"><button class="primary" id="upload">Выбрать файл</button><button class="text-button" id="how">Как получить экспорт</button>${error?`<div class="error" role="alert">${esc(error)}</div>`:''}</div></section>`;
  $('#upload').onclick=()=>fileInput.click();$('#how').onclick=openGuide;
}
function start(file,owner=null){if(!file)return;exitStories();if(!/\.json$/i.test(file.name)){landing('Нужен JSON-файл. ZIP-архив сначала распакуйте, а HTML-экспорт создайте заново в формате JSON.');return;}if(!file.size){landing('Файл пуст. Выберите result.json из папки экспорта.');return;}currentFile=file;worker?.terminate();report=null;tg?.BackButton?.show();main.innerHTML=`<section class="progress-screen">${duck(APP_DUCKS.processing,'progress-duck')}<h1>Обработка экспорта</h1><p class="muted">Творится магия...</p><div class="progress-track" role="progressbar" aria-label="Чтение экспорта" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div style="width:0%"></div></div><p class="muted" id="progress-text" role="status">0%</p><button class="secondary" id="cancel">Отменить</button></section>`;$('#cancel').onclick=reset;worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});worker.onmessage=({data})=>{if(data.type==='progress'){const progress=Math.min(99,Math.floor(data.progress*100));$('.progress-track div').style.width=progress+'%';$('.progress-track').setAttribute('aria-valuenow',progress);$('#progress-text').textContent=`${progress}%`;}else if(data.type==='error'){worker.terminate();worker=null;currentFile=null;landing(data.message);}else if(data.type==='result'){worker.terminate();worker=null;if(data.result.needsIdentity){chooseIdentity(data.result);return;}report=data.result;selectedYear=report.years[0]?.year;recapMode='short';yearPicker();window.scrollTo(0,0);}};worker.onerror=()=>{worker?.terminate();worker=null;currentFile=null;landing('Браузер не смог обработать файл. Попробуйте открыть сайт в свежей версии браузера или экспортировать более короткий период.');};worker.postMessage({file,owner});}
function chooseIdentity(result){main.innerHTML=`<section class="identity">${duck(APP_DUCKS.identity,'progress-duck')}<h1>Кто из участников — вы?</h1><label class="sr-only" for="identity-select">Автор ваших сообщений</label><select id="identity-select" class="year-select">${result.senders.map(s=>`<option value="${esc(s.id)}">${esc(s.name)} · ${fmt(s.count)}</option>`).join('')}</select><button class="primary" id="identify" ${result.senders.length?'':'disabled'}>Продолжить</button><button class="text-button" id="choose-another">Выбрать другой файл</button></section>`;$('#identify').onclick=()=>start(currentFile,$('#identity-select').value);$('#choose-another').onclick=()=>fileInput.click();}
function exitStories(){storyController?.dispose();storyController=null;}
function downloadSummary(s){download(new Blob([JSON.stringify({year:s.year,sent:s.sent,received:s.received,activeDays:s.days,chatCount:s.chatCount,longestStreak:s.maxStreak,months:s.months,hours:s.hours,media:s.media,voiceSeconds:s.voiceSeconds,first:s.first,last:s.last,records:exportRecordStats(s.records),comparison:s.comparison,insights:(s.insights||[]).map(({detail,...insight})=>insight)},null,2)],{type:'application/json'}),`telegram-${s.year}.json`);}
function renderResults(){
  exitStories();
  if(!report?.years.length){landing('В экспорте нет сообщений с распознаваемыми датами.');return;}
  storyController=mountStories({host:main,report,year:selectedYear,mode:recapMode,motion,onClose:yearPicker,onMotion:value=>{motion=value;setSnowMotion(value);},onSave:saveCard,onVideo:openVideoExport,onDownload:downloadSummary});
  window.scrollTo(0,0);
}
function yearPicker(){
  exitStories();
  if(!report?.years.length){landing('В экспорте нет сообщений с распознаваемыми датами.');return;}
  const summary=report.years.find(y=>y.year===Number(selectedYear));
  const counts={short:createVideoScenes({...summary,recapMode:'short'}).length,full:createVideoScenes({...summary,recapMode:'full'}).length};
  const storyWord=n=>{const form=new Intl.PluralRules('ru').select(n);return form==='one'?'слайд':form==='few'?'слайда':'слайдов';};
  main.innerHTML=`<section class="year-picker">${duck(APP_DUCKS.yearPicker,'progress-duck')}<h1>Итоги года</h1><label class="sr-only" for="year">Год итогов</label><select id="year" class="year-select">${report.years.map(y=>`<option value="${y.year}" ${y.year===Number(selectedYear)?'selected':''}>${y.year}</option>`).join('')}</select><fieldset class="recap-modes"><legend class="sr-only">Формат итогов</legend>${[['short','Краткий'],['full','Полный']].map(([mode,label])=>`<label class="recap-mode"><input type="radio" name="recap-mode" value="${mode}" ${recapMode===mode?'checked':''}><span class="recap-mode-body"><strong>${label}</strong><span>${counts[mode]} ${storyWord(counts[mode])}</span></span></label>`).join('')}</fieldset><button class="primary" id="open-stories">Смотреть</button><button class="text-button" id="another-file">Другой файл</button><button class="text-button reset-button" id="reset">Удалить данные</button></section>`;
  $('#year').onchange=e=>{selectedYear=Number(e.target.value);yearPicker();};document.querySelectorAll('input[name="recap-mode"]').forEach(input=>input.onchange=()=>recapMode=input.value);$('#open-stories').onclick=renderResults;$('#another-file').onclick=()=>fileInput.click();$('#reset').onclick=reset;window.scrollTo(0,0);
}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}
async function saveCard(s){
  const button=$('#save-card');button.disabled=true;button.setAttribute('aria-busy','true');
  try{
    await Promise.all([document.fonts.load('900 72px Montserrat'),document.fonts.load('500 40px Montserrat')]);
    const c=document.createElement('canvas');c.width=1080;c.height=1440;const x=c.getContext('2d');
    const palette=getComputedStyle(document.documentElement);const background=palette.getPropertyValue('--bg').trim(),ink=palette.getPropertyValue('--text').trim(),hint=palette.getPropertyValue('--muted').trim();
    x.fillStyle=background;x.fillRect(0,0,1080,1440);x.textAlign='center';x.fillStyle=ink;x.font='900 72px Montserrat, sans-serif';x.fillText(`Итоги ${s.year}`,540,170);
    const im=new Image();im.src=`assets/${APP_DUCKS.card}.png`;try{await im.decode();x.drawImage(im,380,270,320,320);}catch{}
    x.font='900 132px Montserrat, sans-serif';x.fillText(fmt(s.sent),540,800);x.fillStyle=hint;x.font='500 40px Montserrat, sans-serif';x.fillText('сообщений',540,870);
    x.fillStyle=ink;x.font='900 72px Montserrat, sans-serif';x.fillText(fmt(s.days),290,1100);x.fillText(fmt(s.chatCount),790,1100);x.fillStyle=hint;x.font='500 32px Montserrat, sans-serif';x.fillText('активных дней',290,1160);x.fillText('чатов',790,1160);
    const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));if(!blob)throw Error();download(blob,`telegram-${s.year}.png`);
  }catch{toast('Не удалось сохранить карточку');}finally{button.disabled=false;button.removeAttribute('aria-busy');}
}
fileInput.onchange=e=>start(e.target.files[0]);document.addEventListener('dragover',e=>{e.preventDefault();if(!worker&&!report)document.body.classList.add('dragging');});document.addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('dragging');});document.addEventListener('drop',e=>{e.preventDefault();document.body.classList.remove('dragging');if(!worker)start(e.dataTransfer.files[0]);});mountSnow(document.body);setSnowMotion(motion);
$('#help').innerHTML=icon('help');setupTelegram();landing();
