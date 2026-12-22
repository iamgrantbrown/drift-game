import { cupWeek, dailyStats, helpLabel, relative, bestLines, validDate } from './season.js?v=club2';
import { pacificDateString, yesterdayDateString, daysBetween } from '../js/calendar.js?v=20260904h';
import { courses } from './vistas.js';

const el=id=>document.getElementById(id);
const prefix='links-pan-v1:';
const saveKey='links-pan-tour';
const empty={};
export function get(key){
  try { return JSON.parse(localStorage.getItem(key))??empty[key]??{} } catch {return empty[key]??{}}
}
export function put(key,value){
  empty[key]=value;
  try { localStorage.setItem(key,JSON.stringify(value)); }
  catch { el('storage-note').hidden=false; }
}
export function records(){
  const keys=new Set(Object.keys(empty));
  try{for(let i=0;i<localStorage.length;i++)keys.add(localStorage.key(i))}catch{}
  return [...keys].filter(k=>k?.startsWith(prefix)&&validDate(k.slice(prefix.length))).flatMap(key=>{
    const r=get(key);
    return r.holed&&Number.isFinite(r.par)&&Number.isFinite(r.strokes)&&/^[a-z]+\|[a-z]+$/.test(r.hole)?
      [{...r,date:key.slice(prefix.length)}]:[];
  }).sort((a,b)=>b.date.localeCompare(a.date));
}
export const dateTitle=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});
const tourKey=(round,n)=>'practice:'+round+':'+n;
const roundUrl=(round,n)=>'?round='+round+'&hole='+n;
export function tourInfo(round) {
  const holes=Array.from({length:18},(_,i)=>get(prefix+tourKey(round,i+1)));
  const done=holes.filter(r=>r.holed);
  const next=holes.findIndex(r=>!r.holed)+1;
  const strokes=done.reduce((s,r)=>s+r.strokes,0);
  const par=done.reduce((s,r)=>s+r.par,0);
  return {holes,next,strokes,par,done:done.length,score:relative(strokes-par)};
}
export function session(schedule,today){
  const params=new URLSearchParams(location.search);
  let round=Number(params.get('round')), n=Number(params.get('hole'));
  if(params.get('play')==='practice'){
    const tour=currentTour();
    round=tour.next?tour.round:tour.round+1;
    n=tour.next||1;
    history.replaceState(null,'',roundUrl(round,n));
  }
  const index=Number.isSafeInteger(round)&&round>0&&round<1000000&&(n>=1&&n<=18&&Number.isInteger(n))?
    (round-1)%schedule.practice.length:-1;
  const practice=index>=0;
  const date=params.get('date');
  const day=validDate(date)&&date>='2026-01-01'?date:today;
  const theme=practice?(index+Math.floor((n-1)/3))%4:((daysBetween('2026-12-21',day)%4)+4)%4;
  return {practice,round,n,day,theme,key:practice?tourKey(round,n):day,
    spec:practice?schedule.practice[index][n-1]:null,
    url:practice?roundUrl(round,n):'?date='+day,explicit:!!date};
}
function currentTour(){
  const round=get(saveKey).round||1;
  return {round,...tourInfo(round)};
}
export function updateClub(game){
  const today=pacificDateString();
  const rounds=records(), stats=dailyStats(rounds,today);
  const {practice,round,n,day,theme}=game;
  const course=courses[theme];
  document.documentElement.style.setProperty('--course-ink',course.accent);
  if(practice && round>=(get(saveKey).round||1))put(saveKey,{round});
  const tour=practice?{round,...tourInfo(round)}:currentTour();
  const next=tour.next?roundUrl(tour.round,tour.next):roundUrl(tour.round+1,1);
  el('daily-tab').classList.toggle('active',!practice);
  el('tour-tab').classList.toggle('active',practice);
  el('tour-tab').href=practice?game.url:next;
  el('tour-tab').textContent=practice?'Practice · '+n+'/18':tour.done>0&&tour.next?'Resume · '+tour.next+'/18':'Practice · 18';
  el('daily-tab').textContent=!practice&&day===today?'Daily':'Today';
  el('hole-num').textContent=practice?'Round '+round+' · '+tour.score:dateTitle(day);
  el('location').textContent=course.name;
  el('streak').textContent=stats.streak?'Scorebook · '+stats.streak+'d':'Scorebook';
  el('tour-bar').hidden=!practice;
  el('tour-bar').innerHTML=practice?`<button type="button" id="tour-open">Round ${round} · ${tour.done}/18 played <b>${tour.score}</b> · View card ↗</button>`:'';
  el('tour-open')?.addEventListener('click',()=>el('scorebook').showModal());
  const nextButton=el('next-hole');
  nextButton.href=next;
  nextButton.textContent=practice?(tour.next?'Play hole '+tour.next+' →':'Start another 18 →'):
    (tour.done&&tour.next?'Continue practice · '+tour.next+'/18 →':'Play another hole →');
  el('next-caption').textContent=practice?(tour.next?`Round ${round} · ${tour.strokes} shots · ${tour.score} through ${tour.done}`:'Round complete · '+tour.strokes+' shots · '+tour.score):
    '18-hole practice · Your daily score is safe';
  el('back-daily').hidden=!practice&&day===today;
  el('countdown').hidden=practice||day!==today;
  el('round-final').hidden=!practice||!!tour.next;
  if(practice&&!tour.next)el('round-final').innerHTML=`<small>ROUND ${round} COMPLETE</small><h3>${tour.strokes} shots · ${tour.score}</h3><p>Par ${tour.par} · ${tour.holes.filter(h=>h.strokes<h.par).length} birdies · ${tour.holes.filter(h=>helpLabel(h)==='Solo').length} solo</p>${grid(tour)}`;
  function grid(t){
    return '<div class="tour-grid">'+t.holes.map((r,i)=>`<a href="${roundUrl(t.round,i+1)}" class="${r.holed?'played':''}" aria-label="Practice hole ${i+1}">${i+1}<b>${r.holed?relative(r.strokes-r.par):'·'}</b></a>`).join('')+'</div>';
  }
  const {week,played,score}=cupWeek(today,rounds);
  const cup=`<div class="cup-heading"><span>${played===7?'Weekly cup won':'Weekly cup'}</span><span>${played}/7 · ${relative(score)}</span></div>
   <div class="week">${week.map(({date,round:r})=>{
    const label=dateTitle(date).slice(0,2);
    if(date>today)return `<span>${label}<b>·</b></span>`;
    return `<a href="?date=${date}" class="${r?'played':''} ${date===today?'current':''}" title="${date}">${label}<b>${r?relative(r.strokes-r.par):'–'}</b></a>`;
   }).join('')}</div>`;
  el('weekly').innerHTML=cup;
  const recent=get('links-pan-history');
  if(practice){
    recent[round]={count:tour.done,score:tour.score,next:tour.next||18};
    put('links-pan-history',recent);
  }
  const previous=Object.keys(recent).filter(k=>/^\d+$/.test(k)&&Number(k)!==tour.round).sort((a,b)=>b-a);
  const past=previous.length?`<details class="rules"><summary>Previous practice rounds</summary>
    ${previous.map(k=>`<a class="past-round" href="${roundUrl(k,Number(recent[k].next))}">Round ${k} · ${Number(recent[k].count)}/18 · ${String(recent[k].score).replace(/[^0-9E+−]/g,'')} →</a>`).join('')}</details>`:'';
  const summary=`<div class="scores"><div><strong>${stats.streak}</strong>Day streak</div><div><strong>${relative(stats.total)}</strong>To par</div><div><strong>${stats.rate}%</strong>Birdies</div></div>
  <p>${stats.count} daily holes finished · Form ${stats.average===null?'—':stats.average.toFixed(1)}</p>
  <small>Form is your average score to par across your last ten dailies. Only same-day finishes build your streak.</small>
  ${cup}<small>Finish all seven dailies from Monday to Sunday. You can catch up here. Your streak counts on-time finishes only.</small>
  <h3>Practice · Round ${tour.round} · ${tour.score}</h3>
  ${grid(tour)}<a class="go" href="${next}">${tour.next?'Play hole '+tour.next:'New round'} →</a>
  ${past}<h3>Daily archive</h3><form class="archive"><input aria-label="Choose a previous date" type="date" required name="date" min="2026-01-01" max="${today}" value="${yesterdayDateString(today)}"><button>Play</button></form>
  <ol class="book-rounds">${rounds.map(r=>`<li><a href="?date=${r.date}"><span>${dateTitle(r.date)}<small>${r.hole.replace('|',' → ')}</small></span><strong>${relative(r.strokes-r.par)}<small>${r.strokes} shots · ${helpLabel(r)}</small></strong></a></li>`).join('')}</ol>`;
  el('scorebook-content').innerHTML=summary;
}
export function routesPanel(s,course){
  const route=words=>words.map(w=>w.toUpperCase()).join(' → ');
  const lines=bestLines(course,s).filter(line=>line.join()!==s.path.join()).slice(0,3);
  el('journey').textContent=route(s.path.at(-1)===s.hole?s.path:[...s.path,s.hole]);
  el('other-routes').hidden=!lines.length;
  el('alternatives').replaceChildren(...lines.map(line=>{
    const p=document.createElement('p');p.textContent=route([...line,s.hole]);return p;
  }));
}
export function teach(){
  let step=0;
  function draw(){
    const text=['Start with SCHOOL. Which word makes a familiar phrase?','School bus! Now link BUS to a word that also goes before WATCH.','Bus stop, then stopwatch. STOP sinks it automatically. Two shots, one birdie!'];
    const words=[['Bus','Moon'],['Lamp','Stop'],[]];
    el('lesson').innerHTML=`<div class="demo">${['School · ? · ? · Watch','School → Bus · ? · Watch','School → Bus → Stop → Watch'][step]}</div>
      <p>${text[step]}</p>${words[step].map(w=>`<button type="button">${w}</button>`).join('')}<small role="status"></small>`;
    el('howto-play').textContent=step===2?'Play for real':'Skip to the tee';
  }
  el('lesson').onclick=e=>{
    if(!e.target.matches('button'))return;
    if(e.target.textContent!==['Bus','Stop'][step]){el('lesson').querySelector('small').textContent='Try the other word. No stroke lost.';return}
    step++; draw();
  };
  el('howto').addEventListener('close',()=>{step=0;draw()});
  draw();
}

// Suggestions stay on this device unless the player deliberately shares the list.
export function suggestionUI(){
  const key='links-pan-suggestions';
  const read=()=>{const list=get(key);return Array.isArray(list)?list:[]};
  const draw=()=>{
    el('suggestions').textContent=read().join('\n')||'No saved phrases yet.';
    el('copy-suggestions').disabled=!read().length;
  };
  el('suggest').onclick=()=>{
    const phrase=el('suggest').dataset.phrase;
    if(phrase&&/^[a-z]+ [a-z]+$/.test(phrase))put(key,[...new Set([phrase,...read()])].slice(0,100));
    draw();el('suggestions-modal').showModal();
  };
  el('view-suggestions').onclick=()=>{draw();el('suggestions-modal').showModal()};
  el('copy-suggestions').onclick=async()=>{
    try{await navigator.clipboard.writeText(read().join('\n'));el('copy-suggestions').textContent='Copied'}
    catch{el('copy-suggestions').textContent='Select the phrases to copy'}
  };
}
