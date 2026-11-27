import {extraRecapScenes,insertRecapScenes} from './recap-insights.js?v=mwyxsbvr';
import {mountSnow,setSnowMotion} from './snow.js?v=mwyxsbvr';
import {icon} from './icons.js?v=mwyxsbvr';
const fmt=n=>new Intl.NumberFormat('ru-RU').format(n);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=s=>new Date(s+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
const months=['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
export function mountStories({host,report,year,mode='full',motion,onClose,onMotion,onSave,onVideo,onDownload}){
  const selected=report.years.find(y=>y.year===Number(year));
  if(!selected)throw Error('В экспорте нет выбранного года.');
  const s={...selected,ownerName:report.ownerName||'',recapMode:mode};
  let index=0,origin=null,disposed=false;
  const peak=Math.max(1,...s.months);
  const metric=(value,label)=>`<div class="story-number">${value}</div>${label?`<p class="story-label">${label}</p>`:''}`;
  const foot=(value,label)=>`<div class="story-detail"><strong>${value}</strong><span>${label}</span></div>`;
  const baseSlides=[
    {key:'intro',title:'Итоги года',body:`<div class="story-year">${s.year}</div>`},
    {key:'messages',title:'Сообщения',body:metric(fmt(s.sent),'отправлено'),extra:foot(fmt(s.received),'получено')},
    {key:'days',title:'На связи',body:metric(fmt(s.days),'активных дней'),extra:foot(`${fmt(s.maxStreak)} дн.`,'подряд')},
    {key:'people',title:'Ваши чаты',body:`<div class="story-people">${s.chats.length?s.chats.slice(0,5).map(c=>`<div class="story-person"><span class="person-avatar" aria-hidden="true">${esc(c.name.slice(0,1).toUpperCase())}</span><span class="person-name">${esc(c.name)}</span><strong>${fmt(c.count)}</strong></div>`).join(''):'<p class="story-empty">Нет сообщений</p>'}</div>`},
    {key:'voice',title:'Голосовые',body:metric(fmt(s.media.voice),'отправлено'),extra:foot(fmt(Math.round(s.voiceSeconds/60))+' мин.','общая длительность')},
    {key:'media',title:'Стикеры',body:metric(fmt(s.media.sticker),'отправлено'),extra:`<div class="story-media-row">${foot(fmt(s.media.video),'кружочков')}${foot(fmt(s.media.photo),'фото')}</div>`},
    {key:'hour',title:'Ваш час пик',body:metric(s.sent?`${String(s.peakHour).padStart(2,'0')}:00`:'—','')},
    {key:'months',title:'По месяцам',body:`<div class="story-chart" role="img" aria-label="Отправленные сообщения по месяцам: ${s.months.map((v,i)=>`${months[i]} ${v}`).join(', ')}">${s.months.map((n,i)=>`<div class="story-bar-cell"><div style="--bar:${Math.max(2,n/peak*100)}%" class="story-bar ${n===peak?'is-peak':''}"></div><span>${months[i]}</span></div>`).join('')}</div>`,extra:s.busiest?foot(date(s.busiest[0]),`${fmt(s.busiest[1])} сообщений`):''},
    {key:'words',title:'Ваши слова',body:s.words.length?`<div class="story-top-word">${esc(s.words[0][0])}</div><p class="story-label">${fmt(s.words[0][1])} раз</p><div class="story-words">${s.words.slice(1,6).map(([w,n])=>`<span>${esc(w)} <small>${fmt(n)}</small></span>`).join('')}</div>`:'<p class="story-empty">Недостаточно текста</p>'},
    {key:'final',title:`Ваш ${s.year}`,body:`<div class="story-recap"><div><strong>${fmt(s.sent)}</strong><span>сообщений</span></div><div><strong>${fmt(s.days)}</strong><span>активных дней</span></div><div><strong>${fmt(s.chatCount)}</strong><span>чатов</span></div></div>`}
  ];
  const additions=extraRecapScenes(s).map(scene=>{
    if(scene.type==='comparison'){
      const c=scene.comparison;
      return{...scene,body:metric(esc(scene.value),scene.label),extra:`<div class="story-comparison"><div class="story-comparison-counts">${foot(fmt(c.previousSent),c.previousYear)}${foot(fmt(c.currentSent),c.currentYear)}</div><p>${esc(c.periodLabel)}${c.excludedLeapDay?' · без 29 февраля':''}</p></div>`};
    }
    const detailRows=scene.details?.length?`<div class="story-record-pair">${scene.details.map(([value,label])=>foot(esc(value),esc(label))).join('')}</div>`:'';
    const note=scene.detail?`<div class="story-insight-detail">${esc(scene.detail)}</div>`:'';
    return{...scene,body:metric(esc(scene.value),esc(scene.label)),extra:detailRows+note};
  });
  const slides=insertRecapScenes(baseSlides,additions,mode);
  document.body.classList.add('stories-mode');
  function move(delta){const next=Math.max(0,Math.min(slides.length-1,index+delta));if(next!==index){index=next;render();}}
  function render(){if(disposed)return;const slide=slides[index];
    host.innerHTML=`<section class="story-view" aria-label="Итоги ${s.year} года" aria-roledescription="сторис"><div class="story-top"><div class="story-progress" aria-label="Сторис ${index+1} из ${slides.length}">${slides.map((_,i)=>`<span class="${i<index?'is-done':i===index?'is-current':''}" ${i===index?'aria-current="step"':''}></span>`).join('')}</div><div class="story-toolbar"><span class="story-brand">${s.year}</span><div class="story-tools">${slide.key==='final'?`<button class="story-tool" id="summary" aria-label="Скачать данные">${icon('download')}</button>`:''}<button class="story-tool" id="story-motion" aria-label="${motion?'Остановить':'Включить'} анимацию" aria-pressed="${motion}">${icon(motion?'pause':'play')}</button><button class="story-tool" id="story-close" aria-label="Закрыть сторис">${icon('close')}</button></div></div></div><div class="story-content story-content-${slide.key}" id="story-content"><h1 class="story-title" id="story-title">${slide.title}</h1>${slide.key==='intro'&&s.ownerName?`<p class="story-owner">${esc(s.ownerName)}</p>`:''}<div class="story-body">${slide.body}</div><div class="story-art"><img src="assets/${slide.duck}.${motion?'webp':'png'}" width="190" height="190" alt="" draggable="false"></div>${slide.extra||''}</div><div class="story-bottom">${slide.key==='final'?`<div class="story-export-actions"><button class="story-save" id="save-video">${icon('download')}Сохранить видео</button><button class="story-card" id="save-card" aria-label="Сохранить фото сторис">${icon('image')}</button></div>`:''}<nav class="story-nav" aria-label="Переключение сторис"><button id="story-prev" aria-label="Предыдущая сторис" ${index===0?'disabled':''}>${icon('back')}</button><span class="sr-only" role="status" aria-live="polite" aria-atomic="true">${index+1} из ${slides.length}</span><button id="story-next">${index===slides.length-1?'Сначала':'Далее'}</button></nav></div></section>`;
    mountSnow(host.querySelector('.story-view'));setSnowMotion(motion);
    host.querySelector('#story-prev').onclick=()=>move(-1);
    host.querySelector('#story-next').onclick=()=>index===slides.length-1?(index=0,render()):move(1);
    host.querySelector('#story-close').onclick=onClose;
    host.querySelector('#story-motion').onclick=()=>{motion=!motion;onMotion(motion);render();};
    if(slide.key==='final'){host.querySelector('#save-video').onclick=()=>onVideo(s);host.querySelector('#save-card').onclick=()=>onSave(s);host.querySelector('#summary').onclick=()=>onDownload(s);}
    const content=host.querySelector('#story-content');
    content.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;origin={x:e.clientX,y:e.clientY,time:Date.now(),id:e.pointerId};});
    content.addEventListener('pointerup',e=>{if(!origin||origin.id!==e.pointerId)return;const dx=e.clientX-origin.x,dy=e.clientY-origin.y,elapsed=Date.now()-origin.time;origin=null;if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.3){move(dx<0?1:-1);return;}if(Math.abs(dx)>12||Math.abs(dy)>12||elapsed>500||window.getSelection()?.toString())return;const r=content.getBoundingClientRect(),relative=(e.clientX-r.left)/r.width;if(relative<.35)move(-1);else if(relative>.65)move(1);});
    content.addEventListener('pointercancel',()=>origin=null);
    host.querySelector('.story-content').scrollTop=0;
  }
  function keys(e){if(disposed||document.querySelector('dialog[open]')||e.altKey||e.ctrlKey||e.metaKey)return;if(['ArrowRight','ArrowLeft','Home','End','Escape'].includes(e.key)){e.preventDefault();if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1);if(e.key==='Home'){index=0;render();}if(e.key==='End'){index=slides.length-1;render();}if(e.key==='Escape')onClose();}}
  document.addEventListener('keydown',keys);render();
  return{back(){if(index)move(-1);else onClose();},dispose(){disposed=true;document.removeEventListener('keydown',keys);document.body.classList.remove('stories-mode');mountSnow(document.body);}};
}
