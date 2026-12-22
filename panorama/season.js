import { buildCourse, distances } from '../js/links-game.js?v=20260904h';
import { daysBetween, yesterdayDateString } from '../js/calendar.js?v=20260904h';

const forms = [
  'racket racquet','rackets racquets','tire tyre','tires tyres','center centre','centers centres',
  'color colour','colors colours','theater theatre','flavor flavour','gray grey','fiber fibre','meter metre',
  'favorite favourite','neighbor neighbour','airplane aeroplane','honor honour','labor labour','liter litre',
  'jewelry jewellery','catalog catalogue','program programme',
  'plow plough','defense defence','offense offence','license licence','traveler traveller','counselor counsellor',
  'pajamas pyjamas','jail gaol','yogurt yoghurt','donut doughnut','humor humour','favor favour','mold mould',
  'mustache moustache','aluminum aluminium','organizer organiser'
].map(s=>s.split(' '));
export function buildSeason(base, extras) {
  const more=extras.trim().split('\n').map(s=>{const [a,b,...phrase]=s.split(' ');return [a,b,phrase.join(' ')]});
  const course=buildCourse([...base,...more]);
  const equivalents=new Map(forms.flatMap(([a,b])=>[[a,b],[b,a]]));
  course.resolve=(here,raw)=>{
    const typed=raw.trim().toLowerCase();
    const alternate=equivalents.get(typed);
    return !course.shot(here,typed)&&alternate&&course.shot(here,alternate)?alternate:typed;
  };
  return course;
}
export function validDate(s) {
  return /^\d{4}-\d\d-\d\d$/.test(s||'') && Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().slice(0,10)===s;
}
export function dailyHole(schedule,date) {
  const i=daysBetween(schedule.epoch,date);
  return schedule.daily[((i%schedule.daily.length)+schedule.daily.length)%schedule.daily.length];
}
// Prefer familiar, family-friendly routes when offering help. Other known routes still play.
const avoid=new Set('war gun knife prison bomb crime jail drug hate evil blood stupid hell attack weapon army'.split(' '));
export function bestLines(course,spec,limit=4) {
  const d=distances(course,spec.hole), out=[];
  function visit(path, cap) {
    const here=path.at(-1);
    if(d.get(here)===0){out.push(path);return}
    for(const next of course.from(here).keys()){
      if(avoid.has(next)||d.get(next)!==d.get(here)-1)continue;
      visit([...path,next],path.length===1?Math.min(cap,out.length+1):cap);
      if(out.length>=cap)break;
    }
  }
  visit([spec.tee],limit);
  return out;
}
export function tip(state,course,fallback){
  if(state.holed)return null;
  const here=state.path.at(-1), d=distances(course,state.hole,state.path);
  const possible=[...course.from(here).keys()].filter(w=>d.has(w)&&!avoid.has(w));
  const shortest=Math.min(...possible.map(w=>d.get(w)));
  if(!possible.length||!fallback||fallback.after<shortest)return fallback;
  const word=possible.filter(w=>d.get(w)===shortest).sort((a,b)=>course.from(b).size-course.from(a).size)[0];
  return {word,phrase:course.shot(here,word),after:shortest};
}

export function cupWeek(today,rounds) {
  const start=new Date(today+'T12:00:00Z');
  start.setUTCDate(start.getUTCDate()-(start.getUTCDay()+6)%7);
  const week=Array.from({length:7},(_,i)=>{
    const date=new Date(+start+i*86400000).toISOString().slice(0,10);
    return {date,round:date<=today?rounds.find(r=>r.date===date):null};
  });
  return {week,played:week.filter(d=>d.round).length,score:week.reduce((a,{round:r})=>a+(r?r.strokes-r.par:0),0)};
}
export const relative=n=>n===0?'E':n>0?'+'+n:'−'+Math.abs(n);
export const helpLabel=s=>s.freeClues||s.hints||s.readGreen?'Assisted':s.assistVersion?'Solo':'Classic';
export function clue(stage,shot){
  if(!shot)return 'No route. Take a drop.';
  const word=shot.word.toUpperCase();
  if(stage===1)return `Try a ${word.length}-letter word.`;
  if(stage===2)return `${word[0]}${' _'.repeat(word.length-1)} · ${word.length} letters`;
  return 'Play '+word+' to make “'+shot.phrase+'”.';
}
export function dailyStats(rounds,today){
  const past=rounds.filter(r=>r.date<=today && r.holed);
  const dates=new Set(past.filter(r=>r.finishedOn===r.date||(!r.finishedOn&&!r.assistVersion)).map(r=>r.date));
  let cursor=dates.has(today)?today:yesterdayDateString(today), streak=0;
  while(dates.has(cursor)){streak++;cursor=yesterdayDateString(cursor)}
  const total=past.reduce((n,r)=>n+r.strokes-r.par,0);
  const birdies=past.filter(r=>r.strokes<r.par).length;
  const recent=past.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,10);
  const average=recent.length?recent.reduce((n,r)=>n+r.strokes-r.par,0)/recent.length:null;
  return {count:past.length,streak,total,birdies,rate:past.length?Math.round(birdies*100/past.length):0,average};
}

// A new opening can bypass an old hole. Preserve its published length, allowing
// other additions whenever they don't shorten the route. Never remove old edges.
export function archiveCourse(base,expanded,spec) {
  if(distances(expanded,spec.hole).get(spec.tee)===spec.par-1)return expanded;
  const original=buildCourse(base);
  const after=distances(expanded,spec.hole,[spec.tee]);
  for(const next of expanded.from(spec.tee).keys()){
    if(!original.shot(spec.tee,next)&&after.get(next)<spec.par-2)
      expanded.from(spec.tee).delete(next);
  }
  return distances(expanded,spec.hole).get(spec.tee)===spec.par-1?expanded:original;
}
