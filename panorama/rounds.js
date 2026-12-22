import {relative,helpLabel,cupWeek} from './season.js?v=match1';

export const formats = [3,9,18];
export function mode(size,pro) {
  return {size,pro,kind:pro?'Championship':'Casual',id:(pro?'pro':'casual')+size};
}
export function roundKey(format,round,n){
  if(format.match&&!format.home)return 'match:'+format.id+':'+format.match+':'+round+':'+n;
  const series=format.id==='casual18'?'practice':'tour:'+format.id;
  return series+':'+round+':'+n;
}
export function roundUrl(format,round,n){
  const length=format.size===18?'':'&length='+format.size;
  return '?round='+round+'&hole='+n+length+(format.pro?'&pro=1':'')+(format.match?'&match='+format.match:'');
}
// Short rounds use intact stretches of different courses. All 216 practice
// puzzles are playable in each format before a layout repeats.
export function roundSpec(schedule,format,round,n){
  const offset=(format.pro?108:0)+(format.size===3?18:format.size===9?54:0);
  const i=(offset+(round-1)*format.size+n-1)%(schedule.practice.length*18);
  return schedule.practice[Math.floor(i/18)][i%18];
}
export function tourInfo(format,round,read) {
  const holes=Array.from({length:format.size},(_,i)=>read(roundKey(format,round,i+1)));
  const done=holes.filter(r=>r?.holed);
  const next=holes.findIndex(r=>!r?.holed)+1;
  const strokes=done.reduce((s,r)=>s+r.strokes,0);
  const par=done.reduce((s,r)=>s+r.par,0);
  return {...format,round,holes,done:done.length,next,strokes,par,score:relative(strokes-par)};
}
export const isSolo=r=>helpLabel(r)==='Solo';
export function career(records,today){
  const all=records.filter(r=>r.holed && r.date<=today)
    .sort((a,b)=>(b.finishedAt||Date.parse(b.date))-(a.finishedAt||Date.parse(a.date)));
  const solo=all.filter(isSolo), recent=solo.slice(0,18);
  const handicap=recent.length<5?null:recent.reduce((n,h)=>n+h.strokes-h.par,0)/recent.length;
  const daily=all.filter(h=>!h.practice);
  const weeks=new Set(daily.map(r=>cupWeek(r.date,[]).week[6].date));
  const cups=[...weeks].map(d=>cupWeek(d,daily)).filter(w=>w.played===7);
  const achievements=[
    ['First flag',all.length>0,'Finish a hole'],
    ['Birdie',solo.some(r=>r.strokes===r.par-1),'Finish one under solo'],
    ['Eagle',solo.some(r=>r.strokes<=r.par-2),'Finish two under solo'],
    ['Comeback',solo.some(r=>r.strokes<=r.par&&r.log?.some(e=>e.after>=e.before)),'Save par after a setback'],
    ['Sunday cup',cups.length>0,'Complete a Monday–Sunday card'],
    ['Champion',all.some(r=>r.pro&&r.strokes<=r.par),'Make par or better in Championship']
  ];
  return {all,solo,handicap,cups,achievements};
}
export function challengeUrl(url,s) {
  return url+'&vs='+[s.tee,s.hole,s.par,s.strokes,isSolo(s)?'solo':'help'].join('.');
}
export function challengeResult(input,state){
  const [tee,hole,par,shots,style]=String(input).split('.');
  if(!state.holed||tee!==state.tee||hole!==state.hole||+par!==state.par||
    !/^\d{1,3}$/.test(shots)||+shots<1||!['solo','help'].includes(style))return '';
  const diff=state.strokes-Number(shots);
  const result=diff===0?'All square':Math.abs(diff)+' shot'+(Math.abs(diff)>1?'s':'')+(diff<0?' ahead':' behind');
  return `${result} · You ${state.strokes} (${helpLabel(state)}) · Friend ${shots} (${style==='solo'?'Solo':'Assisted'})`;
}
