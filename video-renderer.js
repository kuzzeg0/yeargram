import {createMp4Encoder,finalizeBrowserMp4} from './video-mp4.js?v=mwyxtz9j';
import {formatRecordValue} from './recap-records.js?v=mwyxtz9j';
import {extraRecapScenes,insertRecapScenes} from './recap-insights.js?v=mwyxtz9j';
const W=720,H=1280,STEP=3.2,OVERLAP=.5,FPS=60;
export const VIDEO_FORMAT=Object.freeze({width:1080,height:1920,fps:FPS});
const INK='#f1f6fc',HINT='#b0c2d2',BG='#263d52',ICE='#b9ddf5';
const fmt=n=>new Intl.NumberFormat('ru-RU').format(n);
const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>1-(1-clamp(n))**3;
const date=s=>new Date(s+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
const monthNames=['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];

export function getVideoTimeline(time,count){
  if(!Number.isInteger(count)||count<1)throw Error('Нужна хотя бы одна сцена');
  const duration=count*STEP+.7;
  const elapsed=Math.max(0,Math.min(duration,Number.isFinite(time)?time:0));
  const index=Math.min(count-1,Math.floor(elapsed/STEP)),local=elapsed-index*STEP;
  return{elapsed,index,local,duration,blend:index>0&&local<OVERLAP?ease(local/OVERLAP):1,done:elapsed>=duration};
}

export function createVideoScenes(s){
  const scenes=[
    {key:'intro',type:'intro',title:'Итоги года',value:s.year,ownerName:s.ownerName||''},
    {key:'messages',type:'metric',title:'Сообщения',value:s.sent,label:'отправлено',details:[[fmt(s.received),'получено']]},
    {key:'days',type:'metric',title:'На связи',value:s.days,label:'активных дней',details:[[`${fmt(s.maxStreak)} дн.`,'подряд']]},
    {key:'people',type:'people',title:'Ваши чаты',rows:s.chats.slice(0,5).map(c=>[c.name,fmt(c.count)])},
    {key:'voice',type:'metric',title:'Голосовые',value:s.media.voice,label:'отправлено',details:[[`${fmt(Math.round(s.voiceSeconds/60))} мин.`,'общая длительность']]},
    {key:'media',type:'metric',title:'Стикеры',value:s.media.sticker,label:'отправлено',details:[[fmt(s.media.video),'кружочков'],[fmt(s.media.photo),'фото']]},
    {key:'hour',type:'hour',title:'Ваш час пик',value:s.sent?`${String(s.peakHour).padStart(2,'0')}:00`:'—'},
    {key:'months',type:'months',title:'По месяцам',values:s.months,details:s.busiest?[[date(s.busiest[0]),`${fmt(s.busiest[1])} сообщений`]]:[]},
    {key:'words',type:'words',title:'Ваши слова',rows:s.words.slice(0,6).map(([w,n])=>[w,fmt(n)])},
    {key:'final',type:'final',title:`Ваш ${s.year}`,rows:[[fmt(s.sent),'сообщений'],[fmt(s.days),'активных дней'],[fmt(s.chatCount),'чатов']]}
  ];
  return insertRecapScenes(scenes,extraRecapScenes(s),s.recapMode);
}

function text(ctx,value,x,y,size=48,weight=900,color=INK,maxWidth=600,align='center'){
  ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillStyle=color;
  while(size>16){ctx.font=`${weight} ${size}px Montserrat, sans-serif`;if(ctx.measureText(String(value)).width<=maxWidth)break;size-=2;}
  ctx.fillText(String(value),x,y);
}
function reveal(ctx,t,delay,motion,draw){
  const p=motion?ease((t-delay)/.55):1;
  ctx.save();ctx.globalAlpha*=p;ctx.translate(0,motion?(1-p)*20:0);draw();ctx.restore();
}
function snow(ctx,time,motion){
  ctx.save();ctx.strokeStyle='#9dd4ff';ctx.lineWidth=1.6;
  for(let i=0;i<18;i++){
    const edge=Math.floor(i/2),x=i%2?W-24-edge*10:24+edge*10;
    const y=((motion?time*24:0)+i*173)%H;
    ctx.save();ctx.translate(x,y);ctx.rotate(i+(motion?time*.08:0));ctx.globalAlpha=.15*(1-edge/12);
    for(let n=0;n<3;n++){ctx.rotate(Math.PI/3);ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(0,7);ctx.moveTo(-2,-5);ctx.lineTo(0,-3);ctx.lineTo(2,-5);ctx.moveTo(-2,5);ctx.lineTo(0,3);ctx.lineTo(2,5);ctx.stroke();}
    ctx.restore();
  }ctx.restore();
}
function duck(ctx,asset,t,{x=180,y=490,size=360,motion=true}={}){
  const source=motion&&asset.video&&!asset.failed&&asset.video.readyState>=2?asset.video:asset.image;
  const appear=motion?ease((t-.35)/.7):1;
  const scale=motion ? .94+.06*appear : 1;
  const bob=motion?Math.sin(Math.max(0,t-.5)*1.8)*4:0;
  ctx.save();ctx.globalAlpha*=appear;ctx.translate(x+size/2,y+size/2+bob);ctx.scale(scale,scale);ctx.drawImage(source,-size/2,-size/2,size,size);ctx.restore();
}
function details(ctx,rows,t,motion,y=1010){
  rows?.forEach(([value,label],i)=>{const x=rows.length===2?W*(i?.72:.28):W/2;const width=rows.length===2?280:600;reveal(ctx,t,.7,motion,()=>{text(ctx,value,x,y,44,900,INK,width);text(ctx,label,x,y+48,26,500,HINT,width);});});
}
function drawScene(ctx,scene,asset,local,index,count,year,motion){
  ctx.fillStyle=BG;ctx.fillRect(0,0,W,H);snow(ctx,index*STEP+local,motion);
  text(ctx,year,56,76,25,500,HINT,150,'left');
  for(let i=0;i<count;i++){ctx.fillStyle=i<=index?INK:'#52697d';ctx.fillRect(56+i*(608/count),30,608/count-7,4);}
  reveal(ctx,local,.05,motion,()=>text(ctx,scene.title,W/2,220,50));
  const animated=motion?ease((local-.25)/1.05):1;
  if(scene.type==='intro'){
    if(scene.ownerName)reveal(ctx,local,.12,motion,()=>{
      const name=Array.from(scene.ownerName),length=name.length;ctx.font='500 30px Montserrat, sans-serif';
      while(name.length>1&&ctx.measureText(name.join('')+(name.length<length?'…':'')).width>600)name.pop();
      text(ctx,name.join('')+(name.length<length?'…':''),W/2,280,30,500,HINT);
    });
    reveal(ctx,local,.2,motion,()=>text(ctx,scene.value,W/2,440,172));duck(ctx,asset,local,{x:140,y:540,size:440,motion});
  }else if(scene.type==='comparison'){
    const c=scene.comparison;
    reveal(ctx,local,.18,motion,()=>{text(ctx,scene.value,W/2,370,112);text(ctx,scene.label,W/2,425,29,500,HINT);});
    duck(ctx,asset,local,{x:200,y:490,size:320,motion});
    details(ctx,[[fmt(c.previousSent),c.previousYear],[fmt(c.currentSent),c.currentYear]],local,motion,985);
    text(ctx,`${c.periodLabel}${c.excludedLeapDay?' · без 29 февраля':''}`,W/2,1110,24,500,HINT);
  }else if(scene.type==='insight'){
    reveal(ctx,local,.18,motion,()=>{text(ctx,scene.value,W/2,370,112);text(ctx,scene.label,W/2,425,29,500,HINT);});
    duck(ctx,asset,local,{motion});
    reveal(ctx,local,.65,motion,()=>text(ctx,scene.detail,W/2,1010,32,500,INK));
  }else if(scene.type==='stat'){
    const value=typeof scene.numericValue==='number'?formatRecordValue(scene,Math.round(scene.numericValue*animated)):scene.value;
    reveal(ctx,local,.18,motion,()=>{text(ctx,value,W/2,370,scene.key==='weekday'?76:112);text(ctx,scene.label,W/2,425,29,500,HINT);});
    duck(ctx,asset,local,{motion});details(ctx,scene.details,local,motion);
    if(scene.detail)reveal(ctx,local,.65,motion,()=>text(ctx,scene.detail,W/2,scene.details?.length?1130:1010,32,500,INK));
  }else if(scene.type==='metric'||scene.type==='hour'){
    reveal(ctx,local,.18,motion,()=>{text(ctx,scene.type==='hour'?scene.value:fmt(Math.round(scene.value*animated)),W/2,370,112);if(scene.label)text(ctx,scene.label,W/2,425,29,500,HINT);});
    duck(ctx,asset,local,{motion});details(ctx,scene.details,local,motion);
  }else if(scene.type==='people'){
    if(!scene.rows.length)text(ctx,'Нет сообщений',W/2,410,30,500,HINT);
    scene.rows.forEach(([name,value],i)=>reveal(ctx,local,.2+i*.07,motion,()=>{
      const y=340+i*88;text(ctx,name,68,y,29,500,INK,410,'left');text(ctx,value,652,y,28,900,HINT,150,'right');ctx.fillStyle='#40586d';ctx.fillRect(68,y+25,584,1);
    }));duck(ctx,asset,local,{x:220,y:810,size:280,motion});
  }else if(scene.type==='months'){
    const peak=Math.max(1,...scene.values),barWidth=34,gap=16,left=68,baseline=630;
    scene.values.forEach((n,i)=>{const h=Math.max(3,n/peak*265*animated);ctx.fillStyle=n===peak?ICE:'#5b788f';ctx.fillRect(left+i*(barWidth+gap),baseline-h,barWidth,h);text(ctx,monthNames[i],left+i*(barWidth+gap)+barWidth/2,baseline+36,19,500,HINT,46);});
    duck(ctx,asset,local,{x:220,y:705,size:280,motion});details(ctx,scene.details,local,motion,1060);
  }else if(scene.type==='words'){
    if(!scene.rows.length)text(ctx,'Недостаточно текста',W/2,400,30,500,HINT);
    else{
      reveal(ctx,local,.2,motion,()=>{text(ctx,scene.rows[0][0],W/2,350,82);text(ctx,`${scene.rows[0][1]} раз`,W/2,405,28,500,HINT);});
      scene.rows.slice(1).forEach(([word,value],i)=>reveal(ctx,local,.45+i*.07,motion,()=>{text(ctx,word,110,515+i*56,27,500,INK,390,'left');text(ctx,value,610,515+i*56,25,500,HINT,110,'right');}));
    }duck(ctx,asset,local,{x:220,y:825,size:280,motion});
  }else{
    scene.rows.forEach(([value,label],i)=>reveal(ctx,local,.2+i*.12,motion,()=>{text(ctx,value,64,365+i*102,63,900,INK,330,'left');text(ctx,label,656,365+i*102,27,500,HINT,260,'right');}));
    duck(ctx,asset,local,{x:170,y:680,size:380,motion});
  }
}

function abortError(){return new DOMException('Отменено','AbortError');}
function checkAbort(signal){if(signal?.aborted)throw abortError();}
export async function renderRecapImage(summary,key,{width=1080,signal}={}){
  checkAbort(signal);
  const scenes=createVideoScenes(summary),index=scenes.findIndex(scene=>scene.key===key);
  if(index<0)throw Error('Эта сторис недоступна в выбранном формате.');
  const scene=scenes[index],image=new Image();
  try{
    await Promise.all([document.fonts.load('900 112px Montserrat'),document.fonts.load('500 29px Montserrat')]);
    image.src=new URL(`./assets/${scene.duck}.png`,import.meta.url).href;
    await image.decode();checkAbort(signal);
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=Math.round(width*H/W);
    const ctx=canvas.getContext('2d',{alpha:false});ctx.scale(canvas.width/W,canvas.height/H);
    drawScene(ctx,scene,{image,video:null,failed:false},STEP,index,scenes.length,summary.year,false);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));checkAbort(signal);
    if(!blob)throw Error('Не удалось подготовить фото.');return blob;
  }finally{image.src='';}
}
async function loadAssets(scenes,signal,assets){
  await Promise.all([...new Set(scenes.map(s=>s.duck))].map(async id=>{
    const asset={image:new Image(),video:null,failed:false,loading:null};assets.set(id,asset);
    asset.image.src=new URL(`./assets/${id}.png`,import.meta.url).href;
    await asset.image.decode();checkAbort(signal);
  }));
  await prepareDuckVideos(scenes,0,assets,signal);
}
async function prepareDuckVideos(scenes,index,assets,signal){
  checkAbort(signal);
  const keep=new Set(scenes.slice(Math.max(0,index-1),index+2).map(scene=>scene.duck));
  for(const [id,asset] of assets){
    if(keep.has(id)||!asset.video)continue;
    asset.video.pause();asset.video.removeAttribute('src');asset.video.load();asset.video=null;asset.loading=null;
  }
  await Promise.all([...keep].map(async id=>{
    const asset=assets.get(id);if(asset.loading)return asset.loading;if(asset.video)return;
    const v=document.createElement('video');asset.video=v;asset.failed=false;
    v.muted=true;v.loop=true;v.playsInline=true;v.preload='auto';
    asset.loading=new Promise(resolve=>{
      let settled=false;const finish=failed=>{if(settled)return;settled=true;clearTimeout(timer);v.onloadeddata=null;v.onerror=null;signal?.removeEventListener('abort',cancel);if(asset.video===v)asset.failed=failed;resolve();};
      const cancel=()=>finish(true),timer=setTimeout(()=>finish(true),8000);
      v.onloadeddata=()=>finish(false);v.onerror=()=>finish(true);signal?.addEventListener('abort',cancel,{once:true});
      v.src=new URL(`./assets/video/${id}.mp4`,import.meta.url).href;v.load();
    });
    await asset.loading;checkAbort(signal);
  }));
}

export function isVideoExportSupported(){return typeof VideoEncoder!=='undefined'||typeof MediaRecorder!=='undefined'&&typeof HTMLCanvasElement.prototype.captureStream==='function'&&Boolean(window.AudioContext||window.webkitAudioContext);}

async function recordBrowserRecap({canvas,summary,signal,onProgress=()=>{}}){
  const captureFps=30;
  if(!isVideoExportSupported())throw Error('Этот браузер не поддерживает сохранение видео. Сохраните карточку или откройте сайт во внешнем браузере.');
  checkAbort(signal);
  const scenes=createVideoScenes(summary),assets=new Map();let stream,recorder,audioContext,audioSource,audioDestination,raf=0,timer=0;
  let onAbort=()=>{},onVisibility=()=>{};
  try{
    // A real, silent audio track makes the export a video with audio in Telegram.
    // The buffer is generated locally; no microphone or speaker is used.
    const AudioContextClass=window.AudioContext||window.webkitAudioContext;
    audioContext=new AudioContextClass({sampleRate:48000});
    audioDestination=audioContext.createMediaStreamDestination();
    audioSource=audioContext.createBufferSource();
    audioSource.buffer=audioContext.createBuffer(1,48000,48000);
    audioSource.loop=true;audioSource.connect(audioDestination);audioSource.start();
    await audioContext.resume();checkAbort(signal);
    if(audioContext.state!=='running')throw Error('Не удалось создать аудиодорожку. Нажмите «Повторить».');
    await Promise.all([document.fonts.load('900 112px Montserrat'),document.fonts.load('500 29px Montserrat')]);
    await loadAssets(scenes,signal,assets);checkAbort(signal);
    canvas.width=VIDEO_FORMAT.width;canvas.height=VIDEO_FORMAT.height;
    const ctx=canvas.getContext('2d',{alpha:false});
    const a=document.createElement('canvas'),b=document.createElement('canvas');a.width=b.width=VIDEO_FORMAT.width;a.height=b.height=VIDEO_FORMAT.height;
    const ca=a.getContext('2d',{alpha:false}),cb=b.getContext('2d',{alpha:false});
    for(const context of [ctx,ca,cb])context.setTransform(VIDEO_FORMAT.width/W,0,0,VIDEO_FORMAT.height/H,0,0);
    const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
    drawScene(ctx,scenes[0],assets.get(scenes[0].duck),0,0,scenes.length,summary.year,motion);
    stream=canvas.captureStream(captureFps);
    const audioTrack=audioDestination.stream.getAudioTracks()[0];
    if(!audioTrack||audioTrack.readyState!=='live')throw Error('Не удалось создать аудиодорожку для видео.');
    stream.addTrack(audioTrack);
    const candidates=['video/mp4;codecs=avc1.42002a,mp4a.40.2','video/mp4;codecs=avc1,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
    for(const mimeType of candidates){if(!MediaRecorder.isTypeSupported(mimeType))continue;try{recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:8000000,audioBitsPerSecond:128000});break;}catch{}}
    if(!recorder)throw Error('Не найден поддерживаемый видеоформат. Можно сохранить карточку.');
    const chunks=[];const duration=scenes.length*STEP+.7;
    const blob=await new Promise((resolve,reject)=>{
      let finished=false,lastDraw=-100,activeIds=new Set(),lastIndex=-1;
      const fail=error=>{if(finished)return;finished=true;cancelAnimationFrame(raf);clearTimeout(timer);if(recorder.state!=='inactive')recorder.stop();reject(error);};
      onAbort=()=>fail(abortError());
      onVisibility=()=>{if(document.hidden)fail(Error('Сборка прервана при сворачивании. Оставьте вкладку открытой и попробуйте ещё раз.'));};
      signal?.addEventListener('abort',onAbort,{once:true});document.addEventListener('visibilitychange',onVisibility);
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      recorder.onerror=()=>fail(Error('Браузеру не удалось записать видео. Попробуйте закрыть другие вкладки.'));
      recorder.onstop=()=>{if(finished)return;finished=true;clearTimeout(timer);const type=recorder.mimeType||chunks[0]?.type;if(!chunks.length)return reject(Error('Видео получилось пустым. Попробуйте ещё раз.'));resolve(new Blob(chunks,{type}));};
      recorder.start(1000);const start=performance.now();
      timer=setTimeout(()=>fail(Error('Сборка видео заняла слишком много времени. Попробуйте ещё раз.')),Math.max(90000,(duration+30)*1000));
      function frame(now){
        if(finished)return;if(signal?.aborted)return onAbort();
        const {elapsed,index,local,blend}=getVideoTimeline((now-start)/1000,scenes.length);
        if(now-lastDraw>=1000/captureFps-2){
          lastDraw=now;
          const ids=new Set([scenes[index].duck]);if(blend<1)ids.add(scenes[index-1].duck);
          if(lastIndex!==index||ids.size!==activeIds.size){
            if(lastIndex!==index)prepareDuckVideos(scenes,index,assets,signal).catch(()=>{});
            for(const [id,asset]of assets){if(!asset.video||asset.failed)continue;if(ids.has(id)){if(!activeIds.has(id)){asset.video.currentTime=0;if(motion)asset.video.play().catch(()=>asset.failed=true);}}else asset.video.pause();}
            activeIds=ids;lastIndex=index;
          }
          try{
            drawScene(ca,scenes[index],assets.get(scenes[index].duck),local,index,scenes.length,summary.year,motion);
            ctx.globalAlpha=1;ctx.fillStyle=BG;ctx.fillRect(0,0,W,H);
            if(blend<1){drawScene(cb,scenes[index-1],assets.get(scenes[index-1].duck),STEP+local,index-1,scenes.length,summary.year,motion);ctx.drawImage(b,0,0,W,H);}
            ctx.save();ctx.globalAlpha=blend;ctx.translate(motion?(1-blend)*20:0,0);ctx.drawImage(a,0,0,W,H);ctx.restore();
            onProgress(elapsed/duration);
          }catch{fail(Error('Не удалось отрисовать видео. Попробуйте ещё раз.'));return;}
        }
        if(elapsed>=duration){recorder.stop();return;}
        raf=requestAnimationFrame(frame);
      }
      raf=requestAnimationFrame(frame);
    });
    return{blob,extension:blob.type.includes('mp4')?'mp4':'webm',duration,...VIDEO_FORMAT,fps:captureFps};
  }finally{
    cancelAnimationFrame(raf);clearTimeout(timer);signal?.removeEventListener('abort',onAbort);document.removeEventListener('visibilitychange',onVisibility);
    if(recorder&&recorder.state!=='inactive')recorder.stop();stream?.getTracks().forEach(t=>t.stop());
    audioDestination?.stream.getTracks().forEach(t=>t.stop());
    if(audioSource){audioSource.stop();audioSource.disconnect();}
    if(audioContext&&audioContext.state!=='closed')await audioContext.close();
    for(const asset of assets.values()){if(asset.video){asset.video.pause();asset.video.removeAttribute('src');asset.video.load();}asset.image.src='';}
  }
}


function nextVideoPaint(signal){
  return new Promise((resolve,reject)=>{
    let raf;
    const cleanup=()=>{cancelAnimationFrame(raf);signal?.removeEventListener('abort',abort);document.removeEventListener('visibilitychange',visibility);};
    const abort=()=>{cleanup();reject(abortError());};
    const visibility=()=>{if(document.hidden){cleanup();reject(Error('Сборка прервана при сворачивании. Оставьте вкладку открытой и попробуйте ещё раз.'));}};
    signal?.addEventListener('abort',abort,{once:true});document.addEventListener('visibilitychange',visibility);
    if(signal?.aborted){abort();return;}if(document.hidden){visibility();return;}
    raf=requestAnimationFrame(()=>{cleanup();resolve();});
  });
}

export async function recordRecap({canvas,summary,signal,onProgress=()=>{}}){
  checkAbort(signal);
  canvas.width=VIDEO_FORMAT.width;canvas.height=VIDEO_FORMAT.height;
  const scenes=createVideoScenes(summary),duration=scenes.length*STEP+.7;
  const frameCount=Math.round(duration*FPS),exactDuration=frameCount/FPS;
  const encoder=await createMp4Encoder(canvas,{fps:FPS,duration:exactDuration,signal});
  if(!encoder){
    const recorded=await recordBrowserRecap({canvas,summary,signal,onProgress:p=>onProgress(p*.95)});
    const blob=await finalizeBrowserMp4(recorded.blob,{signal});onProgress(1);
    return{...recorded,blob,extension:'mp4'};
  }
  const assets=new Map();
  try{
    await Promise.all([document.fonts.load('900 112px Montserrat'),document.fonts.load('500 29px Montserrat')]);
    await loadAssets(scenes,signal,assets);checkAbort(signal);
    const ctx=canvas.getContext('2d',{alpha:false});
    const a=document.createElement('canvas'),b=document.createElement('canvas');
    a.width=b.width=VIDEO_FORMAT.width;a.height=b.height=VIDEO_FORMAT.height;
    const ca=a.getContext('2d',{alpha:false}),cb=b.getContext('2d',{alpha:false});
    for(const context of [ctx,ca,cb])context.setTransform(VIDEO_FORMAT.width/W,0,0,VIDEO_FORMAT.height/H,0,0);
    const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
    let activeIds=new Set(),lastIndex=-1;const wallStart=performance.now();
    for(let frame=0;frame<frameCount;frame++){
      while(performance.now()-wallStart<frame*1000/FPS){await nextVideoPaint(signal);}
      checkAbort(signal);
      if(document.hidden)throw Error('Сборка прервана при сворачивании. Оставьте вкладку открытой и попробуйте ещё раз.');
      const {index,local,blend}=getVideoTimeline(frame/FPS,scenes.length);
      const ids=new Set([scenes[index].duck]);if(blend<1)ids.add(scenes[index-1].duck);
      if(lastIndex!==index||ids.size!==activeIds.size){
        if(lastIndex!==index)await prepareDuckVideos(scenes,index,assets,signal);
        for(const [id,asset]of assets){
          if(!asset.video||asset.failed)continue;
          if(ids.has(id)){if(!activeIds.has(id)){asset.video.currentTime=0;if(motion)asset.video.play().catch(()=>asset.failed=true);}}
          else asset.video.pause();
        }
        activeIds=ids;lastIndex=index;
      }
      drawScene(ca,scenes[index],assets.get(scenes[index].duck),local,index,scenes.length,summary.year,motion);
      ctx.globalAlpha=1;ctx.fillStyle=BG;ctx.fillRect(0,0,W,H);
      if(blend<1){drawScene(cb,scenes[index-1],assets.get(scenes[index-1].duck),STEP+local,index-1,scenes.length,summary.year,motion);ctx.drawImage(b,0,0,W,H);}
      ctx.save();ctx.globalAlpha=blend;ctx.translate(motion?(1-blend)*20:0,0);ctx.drawImage(a,0,0,W,H);ctx.restore();
      await encoder.addFrame(frame);onProgress((frame+1)/frameCount*.98);
    }
    const blob=await encoder.finish();onProgress(1);
    return{blob,extension:'mp4',duration:exactDuration,...VIDEO_FORMAT};
  }finally{
    await encoder.dispose();
    for(const asset of assets.values()){if(asset.video){asset.video.pause();asset.video.removeAttribute('src');asset.video.load();}asset.image.src='';}
  }
}
