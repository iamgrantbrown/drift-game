// Generate the frozen daily rotation and 12 separate 18-hole practice courses.
import {readFileSync,writeFileSync} from 'node:fs';
import {buildSeason} from '../panorama/season.js';
import {distances} from '../js/links-game.js';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const course=buildSeason(JSON.parse(read('data/course.json')),read('panorama/phrases.txt'));
const old=JSON.parse(read('data/holes.json')).holes;
const anchors=new Set(old.flatMap(h=>[h.tee,h.hole]));
const blocked=new Set('gun war fire death knife attack army bomb fat evil disease jail prison cheat drug fool crazy bloody idiot murder devil cancer sex bad dirty loser hell grave dead nude hate blood crime'.split(' '));
const words=[...anchors].filter(w=>!blocked.has(w)&&w.length<=8);
const tees=words.filter(w=>course.from(w).size>=5);
const options=[[],[],[],[],[],[]];
const banned=new Set([...old, ...JSON.parse(read('data/holes-curated.json')).holes].map(h=>h.tee+' '+h.hole));
let seed=2120;
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
for(const hole of words){
 const d=distances(course,hole);
 const counts=new Map();
 const count=w=>{
   if(blocked.has(w)||w.length>10)return 0;
   if(!d.has(w))return 0;
   if(counts.has(w))return counts.get(w);
   const n=d.get(w)===0?1:[...course.from(w).keys()].reduce((s,x)=>s+(d.get(x)===d.get(w)-1?count(x):0),0);
   counts.set(w,n);return n;
 };
 for(const tee of tees){
   const par=d.get(tee)+1;
   if(!(par>=3&&par<=5)||banned.has(tee+' '+hole))continue;
   const starts=[...course.from(tee).keys()];
   const good=starts.filter(w=>d.get(w)===par-2&&count(w)>0);
   if(good.length<2||count(tee)<3)continue;
   if(starts.filter(w=>d.get(w)<=par).length<starts.length*.8)continue;
   options[par].push({tee,hole,par});
 }
}
console.log('Candidates by par',options.map(a=>[a.length,new Set(a.map(h=>h.tee)).size]));
const picked=[], seen=new Set(), usage=new Map();
const safe=new Map();
function next(par,days){
  for(let n=0;n<6000;n++){
    const candidates=options[par], h=candidates[Math.floor(rand()*candidates.length)];
    if(!h)break;
    if(seen.has(h))continue;
    if(picked.length<365&&picked.length>365-days&&
       picked.slice(0,days-(365-picked.length)).some(p=>[p.tee,p.hole].some(w=>w===h.tee||w===h.hole)))continue;
    if([h.tee,h.hole].some(w=>picked.length-(usage.get(w)??-1000)<days))continue;
    const key=h.tee+' '+h.hole;
    if(!safe.has(key)){
      const dist=distances(course,h.hole,[h.tee]), choices=[...course.from(h.tee).keys()];
      safe.set(key,choices.filter(x=>dist.has(x)).length/choices.length>=.8);
    }
    if(!safe.get(key))continue;
    seen.add(h);
    usage.set(h.tee,picked.length);usage.set(h.hole,picked.length);
    picked.push(h);return h;
  }
  throw Error('Insufficient options at '+picked.length+' par '+par);
}
const daily=Array.from({length:365},(_,i)=>next([3,4,4,5,4,3,4][i%7],24));
const practice=Array.from({length:12},()=>[3,3,4,3,4,4,5,4,5,3,4,4,5,4,4,5,4,5].map(p=>next(p,20)));
const spec={epoch:'2026-12-23',daily,practice};
writeFileSync(new URL('../panorama/schedule.json',import.meta.url),JSON.stringify(spec,null,1)+'\n');
console.log(daily.slice(0,8),practice[0]);
