import {renderMap} from './course.js?v=glade';
import {shotSound} from './sound.js?v=glade';

let frame;
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>t*t*(3-2*t);
const el=id=>document.getElementById(id);
export const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
export const quick=()=>document.documentElement.classList.contains('quick');
export function resetCamera(){
  cancelAnimationFrame(frame);
  const map=el('map');
  map.classList.remove('moving','putting','landed');
  map.querySelector('.world')?.removeAttribute('transform');
  map.querySelector('.arc')?.setAttribute('opacity','0');
}
function react(mood){
  const bird=el('bird');
  bird.className='';
  void bird.offsetWidth;
  bird.className=mood;
}
export function rejectShot(){react('wince')}

export function drawHole(g,stops,state,moving,sound,done){
  const map=el('map'), last=stops.at(-1), prev=stops.at(-2);
  resetCamera();
  // Only the overlay changes. Leave the scene and its animation clocks alone.
  const shots=map.querySelector('.shots');
  const html=renderMap(g,stops,{tee:state.tee,hole:state.hole,holed:state.holed,overlay:!!shots});
  if(shots) shots.innerHTML=html;
  else map.innerHTML=html;
  const svg=map.querySelector('svg');
  svg.setAttribute('aria-label',state.tee+' to '+state.hole+(state.holed?', finished':', playing from '+last.word));
  if(!moving||!prev)return;
  const end=state.holed, fast=quick(), skip=reduced(), duration=fast?460:1250;
  const lie=last.lie, putt=prev.lie==='green' && end;
  const air=putt ? .09 : lie==='water' ? .76 : .62;
  const delay=fast ? .04 : .14;
  const landing=delay+(1-delay)*air;
  shotSound(sound,lie,skip?0:duration*delay/1000,skip ? .03 : duration*(end ? .97 : landing)/1000,putt);
  if(skip){done?.();return}
  const world=map.querySelector('.world'), ball=map.querySelector('.ball');
  const shadow=map.querySelector('.shadow'), arc=map.querySelector('.arc');
  const dx=prev.x-last.x,dy=prev.y-last.y;
  const height=putt?0:Math.min(61,Math.max(14,Math.hypot(dx,dy)*.44));
  const start=performance.now(), trail=[];
  map.classList.add('moving');
  const recovery=state.log.slice(0,-1).some(e=>e.drop||e.after>=e.before);
  let landed=false;
  const tick=now=>{
    const t=clamp((now-start)/duration);
    const flight=clamp((t-delay)/(1-delay));
    const a=clamp(flight/air), roll=clamp((flight-air)/(1-air));
    const fraction=putt?1-(1-flight)**1.6:
      flight<air ? .86*a : .86+.14*(1-(1-roll)**2);
    const x=dx*(1-fraction), y=dy*(1-fraction);
    const bounce=putt||lie==='water'||lie==='bunker'?0:
      roll<.58?Math.sin(Math.PI*roll/.58)*height*.15:Math.sin(Math.PI*(roll-.58)/.42)*height*.047;
    const lift=4*height*a*(1-a)+bounce;
    const scale=(end?1-smooth(clamp((t-.90)/.10)):1)*(1+lift*.003);
    const squash=t<=delay?Math.sin(t/delay*Math.PI)*.18:0;
    ball.setAttribute('transform',`translate(${x} ${y-lift}) scale(${scale*(1+squash)} ${scale*(1-squash)}) rotate(${fraction*370})`);
    shadow.setAttribute('transform',`translate(${x} ${y}) scale(${(end?scale:1)*(1-lift*.007)})`);
    shadow.style.opacity=.45-lift*.004;
    if(flight>0&&!putt&&t<.91){
      trail.push({t,x:x+last.x,y:y+last.y-lift});
      while(trail.length>1 && trail[0].t<t-.28)trail.shift();
      arc.setAttribute('d','M'+trail.map(p=>p.x+' '+p.y).join('L'));
      arc.setAttribute('opacity',.83*clamp((.91-t)/.2));
    }else arc.setAttribute('opacity',0);
    if(!landed && t>=landing){
      landed=true;
      if(!end)map.classList.add('landed');
      react(['water','bunker','rough'].includes(lie)?'wince':lie==='green'||recovery?'flap':'nod');
    }
    if(end){
      map.classList.toggle('putting',t>.20);
      const p=smooth(clamp((t-.11)/.78)), zoom=1+2.45*p;
      world.setAttribute('transform',`translate(${(236-last.x*3.45)*p} ${(177-last.y*3.45)*p}) scale(${zoom})`);
    }else{
      const zoom=1+(fast ? .018 : .065)*Math.sin(Math.PI*flight);
      world.setAttribute('transform',`translate(${(1-zoom)*(last.x+x)} ${(1-zoom)*(last.y+y)}) scale(${zoom})`);
    }
    if(t<1)frame=requestAnimationFrame(tick);
    else{
      map.classList.remove('moving');
      ball.removeAttribute('transform');
      shadow.removeAttribute('transform');
      if(!end)world.removeAttribute('transform');
      done?.();
    }
  };
  tick(start);
}
