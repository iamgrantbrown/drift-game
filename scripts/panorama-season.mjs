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
const course=buildSeason(JSON.parse(read('data/course.json')),read('panorama/phrases.txt'));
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
const spec={epoch:'2026-12-23',daily,practice,archive};
assert(daily.length===365 && practice.length===12 && practice.every(r=>r.length===18));
for(const original of old)audit(archiveSpec(spec,original),true);
const output=JSON.stringify(spec,null,1)+'\n';
if(process.argv.includes('--check'))assert(output===read('panorama/schedule.json'),'Rebuild the panorama schedule');
else writeFileSync(new URL('../panorama/schedule.json',import.meta.url),output);
console.log('Checked',daily.length,'daily,',practice.flat().length,'practice and',old.length,'historical entries.');
