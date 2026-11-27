import {freshRecords,collectCall,collectMessageRecords,finishRecords,longestConsecutiveDays} from './recap-records.js?v=mwyxsbvr';
import {enrichRecapYears} from './recap-insights.js?v=mwyxsbvr';
// Incremental JSON parser: completed messages are consumed and immediately discarded.
// The full export and its message arrays never accumulate in memory.
export class ExportParser {
  constructor(onMessage){this.onMessage=onMessage;this.stack=[];this.buffer='';this.root=null;this.done=false;this.messageCount=0;}
  attach(value){const p=this.stack.at(-1);if(!p){if(this.root!==null||this.done)throw Error('Лишние данные после JSON.');this.root=value;return;}if(p.array){if(p.expect!=='value'&&p.expect!=='first')throw Error('Некорректный массив JSON.');if(!p.discard)p.value.push(value);p.expect='comma';}else{if(p.expect!=='value')throw Error('Некорректный объект JSON.');Object.defineProperty(p.value,p.key,{value,writable:true,enumerable:true,configurable:true});p.expect='comma';}}
  token(t,value){const p=this.stack.at(-1);if(t==='{'||t==='['){const key=p?.key;const array=t==='[';const val=array?[]:{};this.attach(val);this.stack.push({array,value:val,key,expect:array?'first':'first',discard:array&&(key==='messages'||key==='list')});return;}
    if(t==='}'||t===']'){if(!p||p.array!==(t===']')||!['first','comma'].includes(p.expect))throw Error('Некорректное завершение JSON.');this.stack.pop();if(!p.array&&this.stack.at(-1)?.key==='messages'){const chat=this.stack.at(-2)?.value||{};this.onMessage(p.value,chat,this.root);this.messageCount++;}if(!this.stack.length)this.done=true;return;}
    if(t===':'){if(!p||p.array||p.expect!=='colon')throw Error('Ожидалось значение JSON.');p.expect='value';return;}
    if(t===','){if(!p||p.expect!=='comma')throw Error('Некорректный разделитель JSON.');p.expect=p.array?'value':'key';return;}
    if(p&&!p.array&&['first','key'].includes(p.expect)){if(t!=='string')throw Error('Ожидалось имя поля JSON.');p.key=value;p.expect='colon';return;}
    this.attach(value);
  }
  feed(chunk,final=false){this.buffer+=chunk;let i=0;const s=this.buffer;while(i<s.length){const c=s[i];if(/\s/.test(c)||c==='\uFEFF'){i++;continue;}if('{}[]:,'.includes(c)){this.token(c);i++;continue;}const start=i;if(c==='"'){i++;let escaped=false,closed=false;for(;i<s.length;i++){if(escaped){escaped=false;continue;}if(s[i]==='\\'){escaped=true;continue;}if(s[i]==='"'){i++;closed=true;break;}}if(!closed){i=start;break;}this.token('string',JSON.parse(s.slice(start,i)));}else{while(i<s.length&&!/[\s,}\]]/.test(s[i]))i++;if(i===s.length&&!final){i=start;break;}const raw=s.slice(start,i);if(!/^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)$/.test(raw))throw Error('Файл не является корректным JSON.');this.token('value',JSON.parse(raw));}}this.buffer=s.slice(i);if(final&&(this.buffer.trim()||this.stack.length||!this.done))throw Error('JSON обрезан или не завершён.');}
}
const stop=new Set('это как что так для или уже еще ещё все всё она они его мне меня тебе тебя нас вас мой твой был была было были тут там вот при без над под нет да очень просто тоже если есть кто чем чтобы когда где только уже этот этой эти эту свои себе сам давай будет быть ну короче вообще раз уже может потом надо почему потому сейчас тогда даже'.split(' '));
function fresh(year){return{year,total:0,sent:0,received:0,days:new Set(),months:Array(12).fill(0),hours:Array(24).fill(0),daily:new Map(),chats:new Map(),words:new Map(),stickers:new Map(),media:{voice:0,video:0,photo:0,sticker:0},voiceSeconds:0,first:null,last:null,coverage:{first:null,last:null},records:freshRecords()};}
export class Analyzer {
  constructor(owner=null){this.owner=owner;this.years=new Map();this.senders=new Map();this.messages=0;this.ownerName='';this.hasPersonal=false;}
  ingest(m,chat,root){
    const personal=root?.personal_information;
    if(personal?.user_id){this.owner='user'+personal.user_id;const profileName=[personal.first_name,personal.last_name].filter(value=>typeof value==='string'&&value.trim()).map(value=>value.trim()).join(' ');if(profileName)this.ownerName=profileName;this.hasPersonal=true;}
    if(this.owner&&m.from_id===this.owner&&!this.ownerName&&typeof m.from==='string')this.ownerName=m.from.trim();
    const call=m.type==='service'&&m.action==='phone_call';
    if((m.type!=='message'&&!call)||!m.date)return;
    if(!call)this.messages++;
    if(!this.owner){if(!call&&m.from_id){const sender=this.senders.get(m.from_id)||{id:m.from_id,name:m.from||m.from_id,count:0};sender.count++;this.senders.set(m.from_id,sender);}return;}
    const date=String(m.date),year=Number(date.slice(0,4)),month=Number(date.slice(5,7))-1,hour=/^\d{2}$/.test(date.slice(11,13))?Number(date.slice(11,13)):NaN;
    if(!Number.isInteger(year)||year<2000||year>2100||!Number.isInteger(month)||month<0||month>11)return;
    let s=this.years.get(year);if(!s)this.years.set(year,s=fresh(year));
    if(call){collectCall(s.records,m);return;}
    const day=date.slice(0,10);
    if(!s.coverage.first||day<s.coverage.first)s.coverage.first=day;if(!s.coverage.last||day>s.coverage.last)s.coverage.last=day;
    s.total++;
    if(m.from_id!==this.owner){s.received++;return;}
    s.sent++;s.days.add(day);s.months[month]++;if(hour>=0&&hour<24)s.hours[hour]++;
    s.daily.set(day,(s.daily.get(day)||0)+1);if(!s.first||day<s.first)s.first=day;if(!s.last||day>s.last)s.last=day;
    if(chat.type!=='saved_messages'){
      const key=`${chat.type||'unknown'}:${String(chat.id??chat.name??'chat')}`,c=s.chats.get(key)||{name:chat.name||'Чат без названия',count:0,type:chat.type||'unknown',days:chat.type==='personal_chat'?new Set():null};
      c.count++;c.days?.add(day);s.chats.set(key,c);
    }
    if(m.media_type==='voice_message'){s.media.voice++;s.voiceSeconds+=Number(m.duration_seconds)||0;}
    if(m.media_type==='video_message')s.media.video++;if(m.photo)s.media.photo++;
    if(m.media_type==='sticker'){s.media.sticker++;if(m.sticker_emoji)s.stickers.set(m.sticker_emoji,(s.stickers.get(m.sticker_emoji)||0)+1);}
    const text=typeof m.text==='string'?m.text:Array.isArray(m.text)?m.text.map(x=>typeof x==='string'?x:x.text||'').join(''):'';
    collectMessageRecords(s.records,m,text,day);
    for(const word of text.toLocaleLowerCase('ru').match(/[а-яёa-z]{3,25}/gu)||[]){if(!stop.has(word)&&!/^https?$|^www$|^com$|^org$|^http$/.test(word))s.words.set(word,(s.words.get(word)||0)+1);}
  }
  result(){
    const years=[...this.years.values()].sort((a,b)=>b.year-a.year).map(s=>{
      const maxStreak=longestConsecutiveDays(s.days);
      const busiest=[...s.daily].sort((a,b)=>b[1]-a[1])[0]||null;
      const rankedChats=[...s.chats.values()].map(({days,...c})=>c).sort((a,b)=>b.count-a.count);
      return{...s,records:finishRecords(s.records,s.chats),days:s.days.size,daily:undefined,dailySent:[...s.daily].sort((a,b)=>a[0].localeCompare(b[0])),chatCount:s.chats.size,chats:rankedChats.slice(0,5),personalLeader:rankedChats.find(c=>c.type==='personal_chat')||null,words:[...s.words].sort((a,b)=>b[1]-a[1]).slice(0,12),stickers:[...s.stickers].sort((a,b)=>b[1]-a[1]).slice(0,5),maxStreak,busiest,peakHour:s.hours.indexOf(Math.max(...s.hours))};
    });
    return{ownerName:this.ownerName,messageCount:this.messages,needsIdentity:!this.owner,senders:[...this.senders.values()].sort((a,b)=>b.count-a.count),years:enrichRecapYears(years)};
  }
}
