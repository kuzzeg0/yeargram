const fmt=n=>new Intl.NumberFormat('ru-RU').format(n);
const compact=new Intl.NumberFormat('ru-RU',{notation:'compact',maximumFractionDigits:2});
const plural=new Intl.PluralRules('ru');
const noun=(n,forms)=>forms[plural.select(n)]||forms.many;
const messageNoun=n=>noun(n,{one:'сообщение',few:'сообщения',many:'сообщений'});
const dayNoun=n=>noun(n,{one:'день',few:'дня',many:'дней'});
const weekdays=['Понедельник','Вторник','Среда','Четверг','Пятница','Суббота','Воскресенье'];
function seconds(m){const n=m.duration_seconds;return typeof n==='number'&&Number.isFinite(n)&&n>=0?n:null;}

export function freshRecords(){
  return{forwarded:0,edited:0,textChars:0,longestTextChars:0,longestVoiceSeconds:0,circleSeconds:0,circleDurationKnown:0,weekdays:Array(7).fill(0),reactions:{total:0,messages:0,kinds:new Map()},calls:{count:0,missed:0,durationSeconds:0,durationKnown:0,reasonsKnown:0}};
}
export function collectCall(records,m){
  const c=records.calls;c.count++;
  const duration=seconds(m);if(duration!==null){c.durationSeconds+=duration;c.durationKnown++;}
  if(typeof m.discard_reason==='string'&&m.discard_reason){c.reasonsKnown++;if(m.discard_reason==='missed')c.missed++;}
}
export function collectMessageRecords(records,m,text,day){
  if(m.forwarded_from!=null||m.forwarded_from_id!=null||m.saved_from!=null)records.forwarded++;
  if(m.edited||m.edited_unixtime)records.edited++;
  let chars=0;for(const _ of text)chars++;
  records.textChars+=chars;records.longestTextChars=Math.max(records.longestTextChars,chars);
  const weekday=new Date(day+'T00:00:00Z').getUTCDay();if(Number.isInteger(weekday))records.weekdays[(weekday+6)%7]++;
  const duration=seconds(m);
  if(m.media_type==='voice_message'&&duration!==null)records.longestVoiceSeconds=Math.max(records.longestVoiceSeconds,duration);
  if(m.media_type==='video_message'&&duration!==null){records.circleSeconds+=duration;records.circleDurationKnown++;}
  if(Array.isArray(m.reactions)){
    let total=0;
    for(const reaction of m.reactions){
      if(!reaction||typeof reaction.count!=='number'||!Number.isFinite(reaction.count)||reaction.count<=0)continue;
      const n=Math.floor(reaction.count);if(n<=0)continue;total+=n;
      if(typeof reaction.emoji==='string'&&reaction.emoji)records.reactions.kinds.set(reaction.emoji,(records.reactions.kinds.get(reaction.emoji)||0)+n);
    }
    records.reactions.total+=total;if(total>0)records.reactions.messages++;
  }
}
export function longestConsecutiveDays(days){
  let longest=0,run=0,previous=null;
  for(const day of [...days].sort()){
    const value=Date.parse(day+'T00:00:00Z');if(!Number.isFinite(value))continue;
    run=previous!==null&&value-previous===86400000?run+1:1;longest=Math.max(longest,run);previous=value;
  }
  return longest;
}
export function finishRecords(records,chats){
  const emoji=[...records.reactions.kinds].sort((a,b)=>b[1]-a[1])[0];
  let personalStreak=null;
  for(const c of chats.values()){
    if(c.type!=='personal_chat'||!c.days)continue;
    const days=longestConsecutiveDays(c.days);
    if(!personalStreak||days>personalStreak.days)personalStreak={name:c.name,days};
  }
  return{...records,reactions:{total:records.reactions.total,messages:records.reactions.messages,topEmoji:emoji?{emoji:emoji[0],count:emoji[1]}:null},personalStreak};
}
export function formatDuration(value){
  const n=Math.max(0,Math.round(value)),hours=Math.floor(n/3600),minutes=Math.floor(n%3600/60),seconds=n%60;
  return hours?`${hours}:${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}`:`${minutes}:${String(seconds).padStart(2,'0')}`;
}
export function formatRecordValue(scene,value=scene.numericValue){return scene.compact?compact.format(value):fmt(value);}
export function recordRecapScenes(s){
  const r=s.records;if(!r)return[];
  const result=[];
  const add=(key,after,title,value,label,details=[],detail='')=>{
    const numericValue=typeof value==='number'?value:undefined;
    result.push({key,after,type:'stat',title,value:numericValue!==undefined?fmt(value):value,numericValue,label,details,detail});
  };
  if(r.reactions.total>0){const top=r.reactions.topEmoji;add('reactions','messages','Реакции',r.reactions.total,'на ваших сообщениях',[],top?`${top.emoji} · ${fmt(top.count)}`:'');}
  if(r.personalStreak?.days>=2)add('chat-streak','people','В одном чате',r.personalStreak.days,`${dayNoun(r.personalStreak.days)} подряд`,[],r.personalStreak.name);
  if(r.calls.count>0){const details=[];if(r.calls.durationKnown)details.push([formatDuration(r.calls.durationSeconds),'длительность']);if(r.calls.reasonsKnown)details.push([fmt(r.calls.missed),'пропущено']);add('calls','people','Звонки',r.calls.count,'записей о звонках',details);}
  if(r.longestVoiceSeconds>0)add('voice-record','voice','Рекорд голосового',formatDuration(r.longestVoiceSeconds),r.longestVoiceSeconds>=3600?'часы, минуты, секунды':'минуты и секунды');
  if(r.circleDurationKnown>0)add('circle-time','media','Кружочки',formatDuration(r.circleSeconds),'общая длительность',[[fmt(s.media.video),'отправлено']]);
  const dayCount=Math.max(...r.weekdays);
  if(dayCount>0){const index=r.weekdays.indexOf(dayCount);add('weekday','hour','Ваш день недели',weekdays[index],`${fmt(dayCount)} ${messageNoun(dayCount)}`);}
  if(r.forwarded>0)add('forwards','words','Пересылки',r.forwarded,'отправлено');
  if(r.edited>0)add('edited','words','С правками',r.edited,messageNoun(r.edited));
  if(r.textChars>0){add('text-volume','words','Ваш текст',r.textChars,'символов',[[fmt(r.longestTextChars),'в самом длинном сообщении']]);const scene=result.at(-1);scene.compact=true;scene.value=formatRecordValue(scene);}
  return result;
}

export function exportRecordStats(records){
  if(!records)return null;
  return{...records,personalStreak:records.personalStreak?{days:records.personalStreak.days}:null};
}
