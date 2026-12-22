import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildSeason,archiveCourse,cupWeek,tip,bestLines,clue,helpLabel,dailyStats,dailyHole,validDate} from '../panorama/season.js';
import {buildCourse, distances,holeFromSpec,play,bestShot} from '../js/links-game.js';
import {layoutHole,renderMap,placeStop} from '../panorama/course.js';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const base=JSON.parse(read('data/course.json'));
const course=buildSeason(base,read('panorama/phrases.txt'));
const schedule=JSON.parse(read('panorama/schedule.json'));
const ban=new Set(read('data/block.txt').split('\n').filter(s=>s&&!s.startsWith('#')));
const edges=[...course.next.values()].reduce((n,x)=>n+x.size,0);
const original=buildCourse(base);
for(const [a,tos] of course.next)for(const [b,phrase] of tos){
  assert(![a,b,phrase].some(x=>ban.has(x)),phrase);
  assert(a!==b&&b.length<=14,phrase);
}
for(const s of read('panorama/phrases.txt').trim().split('\n')){
  const [a,b,...p]=s.split(' ');
  assert(!original.shot(a,b),s);
  assert.equal(course.shot(a,b),p.join(' '));
}
for (const [a,b] of [['tennis','racquet'],['sports','team'],['pop','song'],['pop','culture'],['garden','centre'],['hair','colour'],['snow','plough']]){
  assert(course.shot(a,course.resolve(a,b)),a+' '+b);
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
    assert.equal(d.get(s.tee),s.par-1,key);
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
    let state=holeFromSpec(s);
    for(let j=s.par-1;j>0;j--){
      const hint=tip(state,course,bestShot(state,course));
      assert(hint,key);
      assert.equal(hint.after,j-1);
      assert(new Set([1,2,3].map(i=>clue(i,hint))).size===3);
      const shot=play(state,hint.word,course);
      assert(shot.ok&&shot.after===j-1,key);
      state=shot.state;
    }
    assert(state.holed&&state.strokes===s.par-1,key);
  }
}
assert.equal(dailyHole(schedule,schedule.epoch),schedule.daily[0]);
assert(!validDate('2026-02-29')&&validDate('2028-02-29'));
assert.equal(helpLabel({assistVersion:1}),'Solo');
for(const info of [{readGreen:true},{freeClues:2},{hints:1}])assert.equal(helpLabel(info),'Assisted');
const rounds=['2026-12-21','2026-12-20','2026-12-19','2026-12-18','2026-12-22'].map((date,i)=>({date,holed:true,strokes:3,par:4,finishedOn:i===2?'2026-12-21':date}));
assert.equal(dailyStats(rounds,'2026-12-21').streak,2);
assert.equal(dailyStats(rounds,'2026-12-21').count,4);
for(let theme=0;theme<4;theme++){
 const g=layoutHole('tea','cake',3);g.theme=theme;
 const svg=renderMap(g,[{...placeStop(g,'tee',0),word:'tea',lie:'tee',current:true}],{tee:'tea',hole:'cake'});
 assert(!/NaN|undefined/.test(svg));
}
console.log(`${unique.size} unique holes, ${edges} phrases, ${safe}/${total} viable openings, minimum ${100*min}%. All passed.`);

const archive=JSON.parse(read('data/holes.json')).holes;
const extra=read('panorama/phrases.txt');
for(const spec of archive) {
  // Test every existing hole, including the 14 later pulled into rotation.
  const expanded=buildSeason(base,extra);
  const preserved=archiveCourse(base,expanded,spec);
  assert.equal(distances(preserved,spec.hole).get(spec.tee),spec.par-1);
}
const sports={tee:'sports',hole:'bell',par:3};
assert(archiveCourse(base,buildSeason(base,extra),sports).shot('sports','team'));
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
