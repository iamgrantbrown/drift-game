import { familiar } from './familiar.js?v=tide1';
import { meanings } from './meanings.js?v=tide1';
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
  const more=extras.trim().split('\n').filter(s=>s&&!s.startsWith('#')).map(s=>{const [a,b,...phrase]=s.split(' ');return [a,b,phrase.join(' ')]});
  const course=buildCourse([...base,...more]);
  const equivalents=new Map(forms.flatMap(([a,b])=>[[a,b],[b,a]]));
  course.resolve=(here,raw)=>{
    const typed=raw.trim().toLowerCase();
    // Accept the whole phrase without guessing a split or adding any new links.
    if(!course.shot(here,typed)&&typed.startsWith(here)){
      const tail=typed.slice(here.length);
      const word=tail.replace(/^(?:\s+|[-‐‑–])/,'');
      if(course.shot(here,word)&&(tail!==word||course.shot(here,word)===typed))return word;
    }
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
// Evaluate every phrase in a shortest route, including the automatic finish.
// Since the distance decreases at every step, each suffix can be scored once.
const avoid = new Set('war gun knife prison bomb crime jail drug hate evil blood stupid hell attack weapon army'.split(' '));
const everyday = new Set(['rock music','music room','room service','classroom','room key','school bus','bus stop','dog food','ice cream','coffee shop','big deal','big game','big picture']);
function cost(phrase,word) {
  if (avoid.has(word)) return 10000;
  if (everyday.has(phrase)) return 0;
  if (familiar.has(phrase)) return 1;
  return meanings.has(phrase) ? 20 : 30;
}
function rankedRoutes(course, here, hole, dist) {
  const cache = new Map();
  function options(from) {
    const routes=[];
    for (const [word,phrase] of course.from(from)) {
      if (dist.get(word)!==dist.get(from)-1) continue;
      const tail=best(word);
      if (!tail) continue;
      routes.push({path:[from,...tail.path],score:cost(phrase,word)+tail.score});
    }
    return routes.sort((a,b)=>a.score-b.score || a.path[1].length-b.path[1].length ||
      (a.path[1]<b.path[1]?-1:1));
  }
  function best(word) {
    if (!cache.has(word)) {
      const finish=course.shot(word,hole);
      cache.set(word,finish ? {path:[word],score:cost(finish,hole)} : options(word)[0]);
    }
    return cache.get(word);
  }
  if (!dist.has(here) || dist.get(here)===0) return [];
  return options(here);
}

export function bestLines(course,spec,limit=4) {
  const d=distances(course,spec.hole);
  return rankedRoutes(course,spec.tee,spec.hole,d)
    .filter(r=>r.score<10000).slice(0,limit).map(r=>r.path);
}

export function tip(state,course) {
  if (state.holed) return null;
  const here=state.path.at(-1), direct=course.shot(here,state.hole);
  if (direct) return {word:state.hole,phrase:direct,after:0};
  const d=distances(course,state.hole,state.path.slice(0,-1));
  const route=rankedRoutes(course,here,state.hole,d)[0];
  if (!route) return null;
  // Follow the reviewed route until the player takes a different line.
  const planned=state.line?.[state.path.length-1];
  const onLine=planned && state.path.slice(1).every((w,i)=>w===state.line[i]);
  const word=onLine && course.shot(here,planned) && d.get(planned)===d.get(here)-1
    ? planned : route.path[1];
  return {word, phrase:course.shot(here,word), after:d.get(word),
    finish:course.shot(word,state.hole)};
}

export function revealMeaning(shot) {
  if (!shot) return '';
  const phrase = !familiar.has(shot.finish) && meanings.has(shot.finish) ? shot.finish : shot.phrase;
  return meanings.has(phrase) ? (phrase===shot.phrase?'':phrase+' · ')+meanings.get(phrase) : '';
}

// Keep completed cards and real shots when a scheduled hole changes. A stale
// opening hint alone should never strand someone on a retired hole.
export function resumeSpec(scheduled, saved, course) {
  if (!saved?.holed && !(saved?.strokes>0)) return scheduled;
  if (!/^[a-z]+\|[a-z]+$/.test(saved.hole) || !Array.isArray(saved.path)) return scheduled;
  const [tee,hole]=saved.hole.split('|');
  if (saved.path[0]!==tee || !course.next.has(tee) || !Number.isInteger(saved.par)) return scheduled;
  return tee===scheduled.tee && hole===scheduled.hole ? {...scheduled,par:saved.par} : {tee,hole,par:saved.par};
}

export function archiveSpec(schedule, original) {
  return schedule.archive[original.tee+' '+original.hole] ?? original;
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
