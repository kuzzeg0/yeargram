import {assignStoryDucks} from './duck-assets.js?v=mwyxh6pc';
import {recordRecapScenes} from './recap-records.js?v=mwyxh6pc';
const fmt=n=>new Intl.NumberFormat('ru-RU').format(n);
const messagePlural=new Intl.PluralRules('ru');
const messageWords={one:'сообщение',few:'сообщения',many:'сообщений',other:'сообщения'};
const messageCount=n=>`${fmt(n)} ${messageWords[messagePlural.select(n)]}`;
const months=['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
function monthDayLabel(md){return `${Number(md.slice(3))} ${months[Number(md.slice(0,2))-1]}`;}
function comparableBoundary(md,start){return md==='02-29'?(start?'03-01':'02-28'):md;}

// Coverage means observed messages in this export, never a claim about the whole account.
export function compareYears(current,previous){
  if(!previous||previous.year!==current.year-1)return null;
  const c=current.coverage,p=previous.coverage;
  if(!c?.first||!c.last||!p?.first||!p.last||!Array.isArray(current.dailySent)||!Array.isArray(previous.dailySent))return null;
  const from=comparableBoundary([c.first.slice(5),p.first.slice(5)].sort().at(-1),true);
  const to=comparableBoundary([c.last.slice(5),p.last.slice(5)].sort()[0],false);
  if(from>to)return null;
  function count(s){let sent=0,days=0;for(const [day,n]of s.dailySent){const md=day.slice(5);if(md==='02-29'||md<from||md>to)continue;sent+=n;if(n>0)days++;}return{sent,days};}
  const a=count(current),b=count(previous),delta=a.sent-b.sent;
  const hasLeapDay=[...current.dailySent,...previous.dailySent].some(([day])=>day.endsWith('-02-29'));
  return{previousYear:previous.year,currentYear:current.year,from,to,periodLabel:from===to?monthDayLabel(from):`${monthDayLabel(from)} — ${monthDayLabel(to)}`,currentSent:a.sent,previousSent:b.sent,currentDays:a.days,previousDays:b.days,delta,percent:b.sent>0?delta/b.sent*100:(a.sent===0?0:null),excludedLeapDay:hasLeapDay&&from<='02-29'&&to>='02-29'};
}

export function comparisonHeadline(comparison){
  if(comparison.percent===null)return `+${fmt(comparison.delta)}`;
  if(comparison.delta===0)return '0%';
  const rounded=Math.round(Math.abs(comparison.percent));
  return `${comparison.delta>0?'+':'−'}${rounded||'<1'}%`;
}

function shareValue(count,total){
  if(count===total)return '100%';
  const rounded=Math.round(count/total*100);
  return rounded===100?'>99%':rounded===0?'<1%':`${rounded}%`;
}

export function createPersonalInsights(s){
  if(s.sent<20)return[];
  const result=[];
  const leader=s.personalLeader;
  if(leader?.type==='personal_chat'&&leader.count>0&&leader.count/s.sent>=.1){
    result.push({kind:'main-chat',title:'Главный личный чат',value:shareValue(leader.count,s.sent),label:'ваших сообщений',detail:leader.name,count:leader.count,denominator:s.sent});
  }
  const hours=s.hours||[],known=hours.reduce((a,b)=>a+b,0),night=hours.slice(0,6).reduce((a,b)=>a+b,0);
  if(known===s.sent&&night>0){
    result.push({kind:'night',title:'Ночные сообщения',value:shareValue(night,s.sent),label:'с 00:00 до 05:59',detail:messageCount(night),count:night,denominator:s.sent});
  }
  return result;
}

export function enrichRecapYears(years){
  const byYear=new Map(years.map(s=>[s.year,s]));
  return years.map(s=>({...s,comparison:compareYears(s,byYear.get(s.year-1)),insights:createPersonalInsights(s)}));
}

// Used by both HTML stories and the video renderer so the numbers and wording agree.
export function extraRecapScenes(s){
  const scenes=[];
  if(s.comparison){const c=s.comparison;scenes.push({key:'comparison',type:'comparison',title:'К прошлому году',value:comparisonHeadline(c),label:c.percent===null?'больше сообщений':'сообщений',comparison:c});}
  for(const insight of s.insights||[])scenes.push({key:insight.kind,type:'insight',...insight});
  scenes.push(...recordRecapScenes(s));
  return scenes;
}

export const SHORT_RECAP_KEYS=Object.freeze(['intro','messages','days','people','voice','media','words','final']);
export function insertRecapScenes(base,additions,mode='full'){
  const scenes=base.flatMap(scene=>[scene,...additions.filter(extra=>(extra.after||'messages')===scene.key)]);
  return assignStoryDucks(mode==='short'?scenes.filter(scene=>SHORT_RECAP_KEYS.includes(scene.key)):scenes);
}
