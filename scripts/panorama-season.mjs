// Build only from reviewed tee/flag pairs. A missing dictionary entry is not
// evidence that two words are unrelated. Review new pairs in both directions
// (including closed compounds and hyphenation) before adding them to the list.
// Archive rows start with the two words of the original hole, then its replacement.
import {readFileSync,writeFileSync} from 'node:fs';
import {buildSeason,bestLines,archiveSpec} from '../panorama/season.js';
import {familiar} from '../panorama/familiar.js';
import {distances} from '../js/links-game.js';
import assert from 'node:assert/strict';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const base=JSON.parse(read('data/course.json')), phrases=read('panorama/phrases.txt');
const course=buildSeason(base,phrases);
// Reproduce the original pars, hints and order for saved rounds and shared links.
// Audit every hole against the full current dictionary, including later additions.
const published=buildSeason(base,phrases.split('# Additions')[0]);
const old=['holes','holes-curated'].flatMap(name=>JSON.parse(read('data/'+name+'.json')).holes);
const words=new Set(JSON.parse(read('data/words.json')));
const originals=new Set(old.map(h=>h.tee+' '+h.hole));
const daily=[],practice=[],archive={};
const seen=new Set();
function audit({tee,hole,par},isArchive){
  const key=tee+' '+hole;
  assert(tee!==hole && par>=3 && par<=5,key);
  for(const [a,b] of [[tee,hole],[hole,tee]]){
    assert(!course.shot(a,course.resolve(a,b)),key+' is already a phrase');
    assert(!words.has(a+b),key+' is already a compound');
  }
  const lines=bestLines(course,{tee,hole});
  assert(lines.length>=(isArchive?1:2),key+' has too few openings');
  const path=lines[0].concat(hole);
  assert.equal(path.length,par+1,key+' has changed length');
  assert(path.slice(1).every((w,i)=>familiar.has(course.shot(path[i],w))),key+' lacks a familiar route');
  if(isArchive)return;
  const d=distances(course,hole,[tee]);
  const choices=[...course.from(tee).keys()];
  assert(choices.filter(w=>d.has(w)).length>=.8*choices.length,key+' has too many dead ends');
}
let group;
for(const row of read('scripts/panorama-reviewed.txt').trim().split('\n')){
  if(row.startsWith('[')){group=row;continue}
  const fields=row.split(' ');
  const [tee,hole,p]=fields.slice(-3);
  const h={tee,hole,par:Number(p)};
  assert(!seen.has(tee+' '+hole) && !originals.has(tee+' '+hole),row);
  seen.add(tee+' '+hole);
  if(group==='[archive]'){
    const key=fields.slice(0,2).join(' ');
    assert(originals.has(key)&&!archive[key],row);
    archive[key]=h;
    continue;
  }
  audit(h,false);
  if(group==='[daily]')daily.push(h);
  else {
    assert.equal(group,'[practice]');
    if(!practice.length || practice.at(-1).length===18)practice.push([]);
    practice.at(-1).push(h);
  }
}
// The source par in the reviewed list records the minimum plus one.
// Price narrow routes with one extra stroke of slack. Keep normal par 3–5.
// A vocabulary budget chooses between *equally short*, familiar lines.
function tune(holes,windowSize,course) {
  const history=[];
  for (const spec of holes) {
    const {tee,hole,par}=spec;
    const d=distances(course,hole);
    const lines=[];
    function visit(from,path) {
      if (d.get(from)===0) {
        if (familiar.has(course.shot(from,hole))) lines.push(path);
        return;
      }
      for (const [to,phrase] of course.from(from)) {
        if (d.get(to)===d.get(from)-1 && familiar.has(phrase)) visit(to,[...path,to]);
      }
    }
    visit(tee,[]);
    const starts=[...course.from(tee).keys()];
    const ratio=starts.filter(w=>d.get(w)===par-2).length/starts.length;
    const narrow=ratio<=.25 && lines.length<=5;
    if(narrow && par<5) spec.par++;
    spec.level=narrow?'Expert':par===3&&ratio>=.35?'Easy':par===5?'Hard':'Classic';
    const preferred=bestLines(course,spec)[0].slice(1).join(' ');
    const words=history.slice(-windowSize).flat();
    const cost=line=>line.reduce((sum,w)=>sum+words.filter(x=>x===w).length*10+
      history.flat().filter(x=>x===w).length,0)+(line.join(' ')===preferred?0:.5);
    spec.line=lines.sort((a,b)=>cost(a)-cost(b))[0];
    history.push(spec.line);
  }
}
tune(daily,12,published);
tune(practice.flat(),18,published);

// Swap equal-length holes between practice cards when both cards keep
// distinct endpoints and their combined number of repeated words drops.
// Keep each opener fixed so a new round always has a stable starting hole.
function balance(rounds) {
  function repetition(round) {
    const endpoints=new Set(round.flatMap(h=>[h.tee,h.hole]));
    if(endpoints.size!==round.length*2)return Infinity;
    const words=round.flatMap(h=>h.line);
    const counts=new Map();
    let penalty=0;
    for(const word of words) {
      const count=counts.get(word)||0;
      penalty+=count;
      counts.set(word,count+1);
    }
    return penalty;
  }
  for(let pass=0;pass<3;pass++) {
    for(let a=0;a<rounds.length;a++)for(let b=a+1;b<rounds.length;b++){
      const left=rounds[a],right=rounds[b];
      let score=repetition(left)+repetition(right);
      for(let i=1;i<18;i++)for(let j=1;j<18;j++){
        if(left[i].line.length!==right[j].line.length)continue;
        [left[i],right[j]]=[right[j],left[i]];
        const changed=repetition(left)+repetition(right);
        if(changed<score)score=changed;
        else [left[i],right[j]]=[right[j],left[i]];
      }
    }
  }
}
balance(practice);

const spec={epoch:'2026-12-23',daily,practice,archive};
assert(daily.length===365 && practice.length===12 && practice.every(r=>r.length===18));
for(const original of old)audit(archiveSpec(spec,original),true);
const output=JSON.stringify(spec,null,1)+'\n';
if(process.argv.includes('--check'))assert(output===read('panorama/schedule.json'),'Rebuild the panorama schedule');
else writeFileSync(new URL('../panorama/schedule.json',import.meta.url),output);
console.log('Checked',daily.length,'daily,',practice.flat().length,'practice and',old.length,'historical entries.');
