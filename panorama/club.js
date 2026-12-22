import {enterMatch,matchUI} from './matches.js?v=match1';
import { cupWeek, dailyStats, helpLabel, relative, bestLines, validDate } from './season.js?v=match1';
import { pacificDateString, yesterdayDateString, daysBetween } from '../js/calendar.js?v=20260904h';
import {mode,formats,roundKey,roundUrl,roundSpec,tourInfo,career,isSolo} from './rounds.js?v=match1';
import { courses } from './vistas.js?v=match1';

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
  return [...keys].filter(k=>k?.startsWith(prefix)&&(validDate(k.slice(prefix.length))||/^(practice|tour):/.test(k.slice(prefix.length)))).flatMap(key=>{
    const r=get(key);
    return validDate(r.date)&&r.holed&&Number.isFinite(r.par)&&Number.isFinite(r.strokes)&&/^[a-z]+\|[a-z]+$/.test(r.hole)?
      [{...r,practice:!validDate(key.slice(prefix.length)),date:validDate(key.slice(prefix.length))?key.slice(prefix.length):r.date}]:[];
  }).sort((a,b)=>b.date.localeCompare(a.date));
}
export const dateTitle=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});
const read=k=>get(prefix+k);
const seriesKey=f=>f.id==='casual18'?saveKey:saveKey+'-'+f.id;
function selected(){
  const {size,pro}=get('links-format');
  return mode(formats.includes(size)?size:18,pro===true);
}
function current(f){
  const round=Number(get(seriesKey(f)).round)||1;
  return tourInfo(f,round,read);
}
const nextUrl=t=>t.next?roundUrl(t,t.round,t.next):t.match?'?play=match':roundUrl(t,t.round+1,1);
export function session(schedule,today){
  const params=new URLSearchParams(location.search);
  let round=Number(params.get('round')), n=Number(params.get('hole'));
  const size=Number(params.get('length'));
  let f=mode(formats.includes(size)?size:18,params.get('pro')==='1');
  if(['practice','quick'].includes(params.get('play'))){
    f=params.get('play')==='quick'?mode(3,false):selected();
    const t=current(f);
    round=t.next?t.round:t.round+1;
    n=t.next||1;
    history.replaceState(null,'',roundUrl(f,round,n));
  }
  const match=enterMatch(params,f,round,n,{read,get,put});
  if(match)({f,round,n}=match);
  const practice=Number.isSafeInteger(round)&&round>0&&round<1000000&&n>=1&&n<=f.size&&Number.isInteger(n);
  if(!practice)f=mode(18,false);
  const date=params.get('date');
  const day=validDate(date)&&date>='2026-01-01'&&date<=today?date:today;
  const count=records().filter(r=>r.date<=today).length;
  const sequence=[0,2,4,1,5,3,6];
  const index=practice?(round-1)*f.size+n-1:daysBetween('2026-12-21',day);
  const preferred=get('links-venue').theme;
  const theme=practice && !match && ((preferred===7&&count>=3)||(preferred===8&&count>=9))?preferred:
    sequence[((index+(practice&&f.pro?3:0))%7+7)%7];
  return {...f,practice,round,n,day,theme,key:practice?roundKey(f,round,n):day,
    spec:practice?roundSpec(schedule,f,round,n):null,
    url:practice?roundUrl(f,round,n):'?date='+day,explicit:!!date,
    vs:params.get('vs'),count};
}

function setupRounds(c){
  const root=el('round-choices');
  root.replaceChildren();
  for(const pro of [false,true]){
    const section=document.createElement('section');
    const heading=pro?'Championship':'Casual';
    const intro=pro?'One length clue per hole costs a stroke. No undo or green guide.':'Free undo on each hole. Full caddie help when you need it.';
    section.innerHTML=`<h3>${heading}</h3><p>${intro}</p><div class="choices"></div>`;
    for(const size of formats){
      const t=current(mode(size,pro)), link=document.createElement('a');
      link.href=nextUrl(t);
      const ongoing=t.next && (t.done||t.holes.some(h=>h.strokes||h.caddie));
      link.innerHTML=`<b>${size}</b>holes<small>${ongoing?'Resume '+t.next:'Start →'}</small>`;
      section.lastChild.append(link);
    }
    root.append(section);
  }
  const theme=get('links-venue').theme;
  el('venue').innerHTML='<option value="-1">Travel between courses</option>'+[7,8].map((i,j)=>{
    const need=j?9:3,locked=c.all.length<need;
    return `<option value="${i}" ${locked?'disabled':theme===i?'selected':''}>${courses[i].name}${locked?' · '+need+' finishes':''}</option>`;
  }).join('');
  el('venue').onchange=()=>put('links-venue',{theme:Number(el('venue').value)});
}
function grid(t){
  return '<div class="tour-grid size-'+t.size+'">'+t.holes.map((r,i)=>
    `<a href="${roundUrl(t,t.round,i+1)}" class="${r.holed?'played':''}" aria-label="Practice hole ${i+1}">${i+1}<b>${r.holed?relative(r.strokes-r.par):'·'}</b></a>`).join('')+'</div>';
}
function careerCard(c,history){
  const n=c.all.length;
  const handicap=c.handicap==null?'…':(c.handicap>0?'+':'')+c.handicap.toFixed(1);
  const records=[];
  for(const pro of [false,true])for(const size of formats){
    const scores=Object.values(history).filter(h=>h.pro===pro&&h.size===size&&h.count===size&&h.solo===size);
    if(scores.length)records.push(`<p>${mode(size,pro).kind} · ${size} holes <strong>${relative(Math.min(...scores.map(h=>h.diff)))}</strong></p>`);
  }
  return `<h3>Clubhouse</h3><div class="scores"><div><strong>${n}</strong>Holes</div><div><strong>${c.solo.length}</strong>Solo</div><div><strong>${handicap}</strong>Handicap</div></div>
    <small>Club handicap is your average score to par per hole over your last 18 solo finishes. It starts after five. Lower is better.</small>
    <div class="badges">${c.achievements.map(([name,won,how])=>`<div class="${won?'earned':''}"><b>${won?'★':'◇'} ${name}</b><small>${how}</small></div>`).join('')}</div>
    <p>${unlock(n)}</p>
    ${records.length?'<h3>Best solo rounds</h3>'+records.join(''):''}
    ${c.cups.length?'<h3>Sunday cups</h3>'+c.cups.map(w=>'<p>★ '+dateTitle(w.week[6].date)+' · '+relative(w.score)+'</p>').join(''):''}`;
}
function unlock(n){
  return n<3?`${3-n} more to unlock ${courses[7].name}`:n<9?
    `${courses[7].name} unlocked · ${9-n} more for ${courses[8].name}`:'Both bonus courses unlocked';
}

export function updateClub(game){
  const today=pacificDateString(), c=career(records(),today);
  const rounds=c.all.filter(r=>!r.practice),stats=dailyStats(rounds,today);
  const {practice,round,n,day,theme,size,kind}=game;
  const course=courses[theme];
  document.documentElement.style.setProperty('--course-ink',course.accent);
  if(practice&&!game.match){
    put('links-format',{size,pro:game.pro});
    if(round>=(get(seriesKey(game)).round||1))put(seriesKey(game),{round});
  }
  const tour=practice?tourInfo(game,round,read):current(selected());
  const next=nextUrl(tour);
  el('daily-tab').classList.toggle('active',!practice);
  el('tour-tab').classList.toggle('active',practice&&!game.match);
  el('challenge-tab').classList.toggle('active',!!game.match);
  el('tour-tab').textContent=practice&&!game.match?(game.pro?'Pro':'Casual')+' · '+n+'/'+size:'Rounds';
  el('tour-tab').onclick=()=>el('rounds').showModal();
  el('daily-tab').textContent=!practice&&day===today?'Daily':'Today';
  el('hole-num').textContent=game.match?n+'/3 · '+kind:practice?'Round '+round+' · '+tour.score:dateTitle(day);
  el('location').textContent=course.name;
  el('streak').textContent=stats.streak?'Scorebook · '+stats.streak+'d':'Scorebook';
  el('tour-bar').hidden=!practice;
  el('tour-bar').innerHTML=practice?`<button type="button" id="tour-open">${game.match?'Challenge':'Round '+round} · ${tour.done}/${size} played <b>${tour.score}</b> · View card ↗</button>`:'';
  el('tour-open')?.addEventListener('click',()=>el('scorebook').showModal());
  const nextButton=el('next-hole');
  nextButton.href=next;
  nextButton.textContent=practice?(tour.next?'Play hole '+tour.next+' →':'Play another '+size+' →'):
    (tour.done&&tour.next?'Continue round · '+tour.next+'/'+tour.size+' →':'Play another hole →');
  if(game.match&&!tour.next)nextButton.textContent='New challenge →';
  el('next-caption').textContent=practice?(tour.next?`${kind} · ${tour.strokes} shots · ${tour.score} through ${tour.done}`:'Round complete · '+tour.strokes+' shots · '+tour.score):
    tour.kind+' · '+tour.size+' holes · Your daily score is safe';
  el('back-daily').hidden=!practice&&day===today;
  el('countdown').hidden=practice||day!==today;
  el('round-final').hidden=!practice||!!tour.next;
  const solo=tour.holes.filter(h=>h.holed&&isSolo(h)).length;
  const recent=get('links-pan-history');
  const id=game.id==='casual18'?String(round):game.id+'-'+round;
  const diff=tour.strokes-tour.par;
  const prev=Object.entries(recent).filter(([k,h])=>k!==id&&h.size===size&&h.pro===game.pro&&h.solo===size);
  if(practice&&!game.match){
    recent[id]={count:tour.done,score:tour.score,next:tour.next||size,size,pro:game.pro,round,diff,solo};
    put('links-pan-history',recent);
  }
  if(practice&&!tour.next){
    const record=!game.match && solo===size && prev.every(([,h])=>diff<h.diff);
    el('round-final').innerHTML=`<small>${kind} · ${size} HOLES COMPLETE</small><h3>${tour.strokes} shots · ${tour.score}</h3>
      <p>Par ${tour.par} · ${tour.holes.filter(h=>h.par-h.strokes===1).length} birdies · ${tour.holes.filter(h=>h.par-h.strokes>=2).length} eagles · ${solo} solo</p>
      ${record?'<b>★ Personal best</b>':''}${grid(tour)}`;
  }
  matchUI(game,tour,{read,get,put});
  const {week,played,score}=cupWeek(today,rounds);
  if(!practice&&day===week[6].date) el('hole-num').textContent='Cup finale';
  el('feedback').hidden=!!game.match||!practice||size!==3||!!tour.next;
  const title=played===7?'★ Sunday cup won':week[6].date===today?'Sunday finale':'Weekly cup';
  const cup=`<div class="cup-heading"><span>${title}</span><span>${played}/7 · ${relative(score)}</span></div>
   <div class="week">${week.map(({date,round:r})=>{
     const label=dateTitle(date).slice(0,2);
     if(date>today)return `<span>${label}<b>${date===week[6].date?'★':'·'}</b></span>`;
     return `<a href="?date=${date}" class="${r?'played':''} ${date===today?'current':''}" title="${date}">${label}<b>${r?relative(r.strokes-r.par):'–'}</b></a>`;
   }).join('')}</div>`;
  el('weekly').innerHTML=cup;
  const saved=Object.entries(recent).reverse().flatMap(([key,h])=>{
    const r=Number(h.round??key),f=mode(formats.includes(h.size)?h.size:18,!!h.pro);
    if(!Number.isInteger(r)||r===tour.round&&f.id===tour.id)return [];
    return [`<a class="past-round" href="${roundUrl(f,r,Number(h.next))}">${f.kind} · Round ${r} · ${Number(h.count)}/${f.size} · ${String(h.score).replace(/[^0-9E+−]/g,'')} →</a>`];
  });
  const past=saved.length?`<details class="rules"><summary>Previous rounds</summary>${saved.join('')}</details>`:'';
  const summary=`<div class="scores"><div><strong>${stats.streak}</strong>Day streak</div><div><strong>${stats.total}</strong>To par</div><div><strong>${stats.rate}%</strong>Under par</div></div>
  <p>${stats.count} daily holes finished · Form ${stats.average===null?'—':stats.average.toFixed(1)}</p>
  <small>Form is your average score to par across your last ten dailies.</small>
  ${cup}<small>Finish all seven dailies to collect the cup. Catch up here. Your streak counts on-time finishes only.</small>
  <h3>${tour.kind} · Round ${tour.round} · ${tour.score}</h3>
  ${grid(tour)}<a class="go" href="${next}">${tour.next?'Play hole '+tour.next:'New round'} →</a>
  ${past}${careerCard(c,recent)}<h3>Daily archive</h3><form class="archive"><input aria-label="Choose a previous date" type="date" required name="date" min="2026-01-01" max="${today}" value="${yesterdayDateString(today)}"><button>Play</button></form>
  <ol class="book-rounds">${rounds.map(r=>`<li><a href="?date=${r.date}"><span>${dateTitle(r.date)}<small>${r.hole.replace('|',' → ')}</small></span><strong>${relative(r.strokes-r.par)}<small>${r.strokes} shots · ${helpLabel(r)}</small></strong></a></li>`).join('')}</ol>`;
  el('scorebook-content').innerHTML=summary;
  setupRounds(c);
  el('milestone').textContent=!practice&&played===7?'★ Sunday cup · '+relative(score):
    [3,9].includes(c.all.length)&&game.count<c.all.length?'★ '+unlock(c.all.length)+' · Choose in Rounds':unlock(c.all.length);
  el('milestone').onclick=()=>el(!practice&&played===7?'scorebook':'rounds').showModal();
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
