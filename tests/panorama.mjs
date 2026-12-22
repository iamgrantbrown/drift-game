import assert from 'node:assert/strict';
import fs from 'node:fs';
import {familiar} from '../panorama/familiar.js';
import {meanings} from '../panorama/meanings.js';
import {buildSeason,archiveSpec,resumeSpec,cupWeek,tip,revealMeaning,bestLines,clue,helpLabel,dailyStats,dailyHole,validDate} from '../panorama/season.js';
import {buildCourse, distances,holeFromSpec,play} from '../js/links-game.js';
import {layoutHole,renderMap,placeStop} from '../panorama/course.js';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const base=JSON.parse(read('data/course.json'));
const course=buildSeason(base,read('panorama/phrases.txt'));
// The guided practice needs this specific two-shot route, even if the hint changes.
const practice=holeFromSpec({tee:'school',hole:'watch',par:3});
const firstPractice=play(practice,'bus',course);
assert.equal(firstPractice.phrase,'school bus');
assert.equal(firstPractice.after,1);
assert(!firstPractice.holed);
const lastPractice=play(firstPractice.state,course.resolve('bus','STOP'),course);
assert.equal(lastPractice.phrase,'bus stop');
assert(lastPractice.holed);
assert.equal(lastPractice.state.finalPhrase,'stopwatch');
assert.equal(lastPractice.state.strokes,2);
const schedule=JSON.parse(read('panorama/schedule.json'));
const ban=new Set(read('data/block.txt').split('\n').filter(s=>s&&!s.startsWith('#')));
const edges=[...course.next.values()].reduce((n,x)=>n+x.size,0);
const original=buildCourse(base);
for(const [a,tos] of course.next)for(const [b,phrase] of tos){
  assert(![a,b,phrase].some(x=>ban.has(x)),phrase);
  assert(a!==b&&b.length<=14,phrase);
}
for(const s of read('panorama/phrases.txt').trim().split('\n')){
  if(s.startsWith('#'))continue;
  const [a,b,...p]=s.split(' ');
  assert(!original.shot(a,b),s);
  assert.equal(course.shot(a,b),p.join(' '));
}
for (const [a,b] of [['tennis','racquet'],['sports','team'],['pop','song'],['pop','culture'],['garden','centre'],['hair','colour'],['snow','plough']]){
  assert(course.shot(a,course.resolve(a,b)),a+' '+b);
}
for(const [tee,raw,word,phrase] of [
  ['steam','clean','clean','steam clean'],['steam','Steam clean','clean','steam clean'],
  ['steam','steam-clean','clean','steam clean'],['steam','punk','punk','steampunk'],
  ['steam','steam punk','punk','steampunk'],['steam','Steampunk','punk','steampunk'],
  ['big','time','time','big time'],['big','Big time','time','big time']
]){
  const result=play(holeFromSpec({tee,hole:'fly',par:3}),course.resolve(tee,raw),course);
  assert(result.ok && result.phrase===phrase && result.state.path.at(-1)===word && result.after!==undefined,raw);
}
assert.equal(course.resolve('steam','team clean'),'team clean');
assert.equal(course.resolve('steam','clean house'),'clean house');
assert.equal(course.resolve('steam','steam clean house'),'steam clean house');
// Use real tees so a disconnected dictionary entry cannot pass as playable.
for(const [number,words] of [
  [2,['steam clean','house']],
  [2,['steampunk','rock','opera','house']],
  [17,['game','over','think','big','big time','card']]
]){
  let state=holeFromSpec(schedule.practice[0][number-1]);
  for(const input of words){
    const result=play(state,course.resolve(state.path.at(-1),input),course);
    assert(result.ok&&result.after!==undefined,input);
    state=result.state;
  }
  assert(state.holed);
}
assert.equal(schedule.daily.length,365);
assert.equal(schedule.practice.length,12);
const unique=new Set(), lastUsed=new Map();
let safe=0, total=0,min=1;
for(const round of [schedule.daily,...schedule.practice]){
  if(round!==schedule.daily)assert.equal(round.length,18);
  lastUsed.clear();
  for(const [i,s] of round.entries()){
    const key=s.tee+' | '+s.hole;
    assert(!unique.has(key),key);unique.add(key);
    assert(s.par>=3&&s.par<=5);
    for (const w of [s.tee,s.hole]){
      assert(i-(lastUsed.get(w)??-100)>=Math.min(24,round.length),w);
      lastUsed.set(w,i);
    }
    const d=distances(course,s.hole);
    const minimum=d.get(s.tee);
    assert([1,2].includes(s.par-minimum) && minimum>=2,key);
    assert.equal(s.line.length,minimum);
    const open=[...course.from(s.tee).keys()], after=distances(course,s.hole,[s.tee]);
    const n=open.filter(w=>after.has(w)).length;
    total+=open.length;safe+=n;min=Math.min(min,n/open.length);
    assert(n/open.length>=.8,key);
    const lines=bestLines(course,s);
    assert(lines.length>=2,key);
    function count(w){
      if(d.get(w)===0)return 1;
      return [...course.from(w).keys()].reduce((n,x)=>n+(d.get(x)===d.get(w)-1?count(x):0),0);
    }
    assert(count(s.tee)>=3,key);
    let state={...holeFromSpec(s),line:s.line};
    for(let j=minimum;j>0;j--){
      const hint=tip(state,course);
      assert(hint,key);
      assert.equal(hint.word,s.line[minimum-j]);
      assert(familiar.has(hint.phrase),hint.phrase);
      if(hint.finish)assert(familiar.has(hint.finish),hint.finish);
      assert.equal(hint.after,j-1);
      assert(new Set([1,2,3].map(i=>clue(i,hint))).size===3);
      const shot=play(state,hint.word,course);
      assert(shot.ok&&shot.after===j-1,key);
      state=shot.state;
    }
    assert(state.holed&&state.strokes===minimum,key);
  }
}
assert.equal(dailyHole(schedule,schedule.epoch),schedule.daily[0]);
assert(!validDate('2026-02-29')&&validDate('2028-02-29'));
assert.equal(helpLabel({assistVersion:1}),'Solo');
for(const info of [{readGreen:true},{freeClues:2},{hints:1}])assert.equal(helpLabel(info),'Assisted');
const rounds=['2026-12-21','2026-12-20','2026-12-19','2026-12-18','2026-12-22'].map((date,i)=>({date,holed:true,strokes:3,par:4,finishedOn:i===2?'2026-12-21':date}));
assert.equal(dailyStats(rounds,'2026-12-21').streak,2);
assert.equal(dailyStats(rounds,'2026-12-21').count,4);
for(let theme=0;theme<9;theme++){
 const g=layoutHole('tea','cake',3);g.theme=theme;
 const svg=renderMap(g,[{...placeStop(g,'tee',0),word:'tea',lie:'tee',current:true}],{tee:'tea',hole:'cake'});
 assert(!/NaN|undefined/.test(svg));
}
console.log(`${unique.size} unique holes, ${edges} phrases, ${safe}/${total} viable openings, minimum ${100*min}%. All passed.`);

const archive=['holes','holes-curated'].flatMap(name=>JSON.parse(read('data/'+name+'.json')).holes);
// On every layout the marker line is perpendicular to the shot and ahead of the ball.
for(const {tee,hole,par} of [...schedule.daily,...schedule.practice.flat(),...archive]){
  const g=layoutHole(tee,hole,par), start=g.at(0), pin=g.at(1);
  const svg=renderMap(g,[{...start,word:tee,lie:'tee',current:true}],{tee,hole});
  const angle=Number(svg.match(/class="tee-box" transform="rotate\(([-.\d]+)\)"/)?.[1]);
  const target=Math.atan2(pin.y-start.y,pin.x-start.x)*180/Math.PI;
  assert(Math.abs(angle-target)<.051,tee+' to '+hole);
  const markers=Array.from(svg.matchAll(/translate\(([-.\d]+) ([-.\d]+)\) scale\(1\)"><g class="tee-marker"/g));
  assert.equal(markers.length,2);
  const [,x,y]=markers[0], [,otherX,otherY]=markers[1];
  assert(+x>0 && x===otherX && +y<0 && +y===-otherY && Math.hypot(+x,+y)>19);
}
for(const old of archive) {
  const spec=archiveSpec(schedule,old);
  assert.equal(spec.par,old.par);
  assert.equal(distances(course,spec.hole).get(spec.tee),spec.par-1);
  assert(!course.shot(spec.tee,spec.hole) && !course.shot(spec.hole,spec.tee));
}
const phrases=new Set([...course.next.values()].flatMap(v=>[...v.values()]));
for(const p of [...meanings.keys(),...familiar])assert(phrases.has(p),p);
for(const [tee,hole] of [['big','box'],['hot','plate'],['race','card'],['top','floor'],['team','name'],['back','garden']]){
  const state=holeFromSpec({tee,hole,par:3});
  const result=play(state,hole,course);
  assert(result.holed && result.state.strokes===1);
  assert.equal(tip(state,course).word,hole);
  assert(!unique.has(tee+' | '+hole));
}
const first=schedule.practice[0][0], saved={hole:'big|box',path:['big'],par:3,caddie:{at:'big',stage:2}};
assert.equal(resumeSpec(first,saved,course),first);
for (const extra of [{strokes:1,path:['big','air']},{strokes:2,holed:true,path:['big','air','mail']}]){
  assert.deepEqual(resumeSpec(first,{...saved,...extra},course),{tee:'big',hole:'box',par:3});
}
const testCourse=buildCourse([['big','air'],['air','mail'],['mail','room'],['big','game'],['game','show'],['show','room','showroom']]);
const testState=holeFromSpec({tee:'big',hole:'room',par:3});
assert.equal(tip(testState,testCourse).word,'game');
testCourse.from('big').delete('game');
assert.match(revealMeaning(tip(testState,testCourse)),/snowboard/);
assert.equal(tip({...testState,path:['game','big']},testCourse).word,'air');
assert.equal(tip({...testState,path:['mail','big']},testCourse),null);
assert(course.shot('sports','team'));
assert.equal(cupWeek('2026-12-21',rounds).played,1);
assert.equal(cupWeek('2026-12-20',rounds).played,3);
for(let i=0;i<schedule.daily.length;i++){
  const h=schedule.daily[i];
  for(let j=1;j<24;j++){
    const other=schedule.daily[(i+j)%365];
    assert(![other.tee,other.hole].some(w=>[h.tee,h.hole].includes(w)));
  }
}
console.log('Archive, weekly cup and cycle boundary passed.');

import {mode,roundSpec,roundKey,tourInfo,roundUrl,challengeResult,challengeUrl,career} from '../panorama/rounds.js';
import {courses} from '../panorama/vistas.js';
const formatsSeen=new Set();
for (const pro of [false,true])for(const size of [3,9,18]){
  const f=mode(size,pro), used=new Set();
  formatsSeen.add(roundKey(f,1,1));
  const holes={};
  for(let round=1;round<=216/size;round++)for(let i=1;i<=size;i++){
    const h=roundSpec(schedule,f,round,i);
    assert(!used.has(h));
    used.add(h);
    if(round===1)holes[roundKey(f,round,i)]={holed:true,par:h.par,strokes:h.line.length};
  }
  const t=tourInfo(f,1,k=>holes[k]);
  assert.equal(t.done,size);
  assert.equal(t.next,0);
  delete holes[roundKey(f,1,2)];
  assert.equal(tourInfo(f,1,k=>holes[k]).next,2);
  assert.equal(used.size,216);
}
assert.equal(formatsSeen.size,6);
assert.equal(roundKey(mode(18,false),4,7),'practice:4:7');
assert.equal(roundUrl(mode(18,false),4,7),'?round=4&hole=7');
for(const r of schedule.practice) {
  const words=r.flatMap(s=>s.line);
  assert(words.length-new Set(words).size<=4);
}
for(const group of [schedule.daily,schedule.practice.flat()]){
  const eagles=group.filter(h=>h.par-h.line.length===2).length;
  assert(eagles>0&&eagles<group.length*.3);
}
const mine={tee:'rock',hole:'service',par:4,strokes:2,holed:true,assistVersion:1};
const challenge=challengeUrl('?round=1&hole=1',{...mine,strokes:3}).split('&vs=')[1];
assert.match(challengeResult(challenge,mine),/^1 shot ahead/);
assert.equal(challengeResult(challenge,{...mine,holed:false}),'');
assert.equal(challengeResult(challenge,{...mine,hole:'different'}),'');
const week=Array.from({length:7},(_,i)=>({...mine,date:'2026-12-'+(21+i)}));
assert.equal(career(week.slice(0,4),'2026-12-27').handicap,null);
const stats=career([...week,{...mine,practice:true,pro:true,hints:1,date:week[0].date}],'2026-12-27');
assert.equal(stats.handicap,-2);
assert.equal(stats.all.length,8);
assert.equal(stats.cups.length,1);
assert.equal(stats.cups[0].score,-14);
assert.equal(career(week,'2026-12-26').cups.length,0);
assert.equal(courses.length,9);
console.log('Six formats, route variety, challenges, handicap and Sunday cup passed.');

import {encodeCard,parseCard,verdict} from '../panorama/matches.js';
const player='123456789abc',peer='abcdef123456';
const encoded=encodeCard(player,[mine,{...mine,hints:1},{...mine,strokes:4}]);
assert.equal(encoded,'123456789abc.2s.2a.4s');
assert.deepEqual(parseCard(encoded,peer),[
  {strokes:2,assist:false},{strokes:2,assist:true},{strokes:4,assist:false}
]);
assert.equal(parseCard(encoded,player),null);
for(const card of ['0s.1s.2s','2s.3a','2s.3a.4s.5a','2s.-3a.4s','2s.3a.<img>']){
  assert.equal(parseCard(player+'.'+card,peer),null);
}
assert.equal(verdict(7,7),'All square');
assert.equal(verdict(7,8),'You win by 1 stroke');
assert.equal(verdict(9,7),'Friend wins by 2 strokes');
for(const pro of [true,false]){
  const regular=mode(3,pro), match={...regular,match:player};
  const keys=new Set();
  for(let round=1;round<=72;round++)for(let n=1;n<=3;n++){
    const key=roundKey(match,round,n);
    keys.add(key);
    assert.notEqual(key,roundKey(regular,round,n));
    assert.notEqual(key,roundKey({...match,match:peer},round,n));
    assert.equal(roundKey({...match,home:true},round,n),roundKey(regular,round,n));
    assert.equal(roundSpec(schedule,regular,round,n),roundSpec(schedule,match,round,n));
    const url=new URLSearchParams(roundUrl(match,round,n));
    assert.equal(url.get('match'),player);
    assert.equal(url.get('pro')==='1',pro);
  }
  assert.equal(keys.size,216);
}
console.log('Three-hole challenge layouts, separate saves, score exchange and comparisons passed.');
