import {renderMap} from './course.js?v=match1';
import {shotSound} from './sound.js?v=quiet2';

let frame, finishTimeout;
const animations=[];
const clamp=t=>Math.max(0,Math.min(1,t));

const el=id=>document.getElementById(id);
export const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
export const quick=()=>document.documentElement.classList.contains('quick');
export function resetCamera(){
  cancelAnimationFrame(frame);
  const map=el('map');
  clearTimeout(finishTimeout);
  for(const animation of animations.splice(0)){animation.onfinish=null;animation.cancel()}
  map.querySelector('.putt-ball')?.remove();
  map.classList.remove('moving','putting','landed');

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
  else map.innerHTML='<div class="camera">'+html+'</div>';
  const svg=map.querySelector('svg');
  svg.setAttribute('aria-label',state.tee+' to '+state.hole+(state.holed?', finished':', playing from '+last.word));
  if(!moving||!prev)return;
  const end=state.holed, fast=quick(), skip=reduced(), duration=end?(fast?340:690):(fast?460:1100);
  const lie=last.lie, putt=prev.lie==='green' && end;
  const air=lie==='water' ? .76 : .62;
  const delay=fast ? .04 : .14;
  const landing=delay+(1-delay)*air;
  shotSound(sound,lie,skip?0:duration*delay/1000,skip ? .03 : duration*(end ? .89 : landing)/1000,putt);
  if(skip){done?.();return}
  if(end){
    sink(map,prev,last,putt,duration,delay,done);
    return;
  }
  const ball=map.querySelector('.ball');
  const shadow=map.querySelector('.shadow'), arc=map.querySelector('.arc');
  const dx=prev.x-last.x,dy=prev.y-last.y;
  const height=Math.min(61,Math.max(14,Math.hypot(dx,dy)*.44));
  const start=performance.now(), trail=[];
  map.classList.add('moving');
  const recovery=state.log.slice(0,-1).some(e=>e.drop||e.after>=e.before);
  let landed=false;
  const tick=now=>{
    const t=clamp((now-start)/duration);
    const flight=clamp((t-delay)/(1-delay));
    const a=clamp(flight/air), roll=clamp((flight-air)/(1-air));
    const fraction=flight<air ? .86*a : .86+.14*(1-(1-roll)**2);
    const x=dx*(1-fraction), y=dy*(1-fraction);
    const bounce=lie==='water'||lie==='bunker'?0:
      roll<.58?Math.sin(Math.PI*roll/.58)*height*.15:Math.sin(Math.PI*(roll-.58)/.42)*height*.047;
    const lift=4*height*a*(1-a)+bounce;
    const scale=1+lift*.003;
    const squash=t<=delay?Math.sin(t/delay*Math.PI)*.18:0;
    ball.setAttribute('transform',`translate(${x} ${y-lift}) scale(${scale*(1+squash)} ${scale*(1-squash)}) rotate(${fraction*370})`);
    shadow.setAttribute('transform',`translate(${x} ${y}) scale(${(1-lift*.007)})`);
    shadow.style.opacity=.45-lift*.004;
    if(flight>0&&t<.91){
      trail.push({t,x:x+last.x,y:y+last.y-lift});
      while(trail.length>1 && trail[0].t<t-.28)trail.shift();
      arc.setAttribute('d','M'+trail.map(p=>p.x+' '+p.y).join('L'));
      arc.setAttribute('opacity',.83*clamp((.91-t)/.2));
    }else arc.setAttribute('opacity',0);
    if(!landed && t>=landing){
      landed=true;
      map.classList.add('landed');
      react(['water','bunker','rough'].includes(lie)?'wince':lie==='green'||recovery?'flap':'nod');
    }
    if(t<1)frame=requestAnimationFrame(tick);
    else{
      map.classList.remove('moving');
      ball.removeAttribute('transform');
      shadow.removeAttribute('transform');
      done?.();
    }
  };
  tick(start);
}

// Move two HTML layers. The course SVG stays still while the ball rolls in.
function sink(map,prev,last,putt,duration,delay,done){
  const camera=map.querySelector('.camera');
  const ball=document.createElement('span');
  ball.className='putt-ball';
  ball.style.left=last.x/390*100+'%';
  ball.style.top=last.y/260*100+'%';
  camera.append(ball);
  map.classList.add('putting');
  if(!camera.animate){ball.remove();done();return}
  const zoom=2.65;
  const shift=(size,pin,target)=>Math.min(0,Math.max(size*(1-zoom),target-pin*zoom))/size*100;
  const x=shift(390,last.x,257), y=shift(260,last.y,161);
  const push=camera.animate([
    {transform:'translate3d(0,0,0) scale(1)'},
    {transform:`translate3d(${x}%,${y}%,0) scale(${zoom})`}
  ],{duration:duration*.86,fill:'both',easing:'cubic-bezier(.35,0,.22,1)'});
  const dx=prev.x-last.x,dy=prev.y-last.y;
  const height=putt?0:Math.min(54,Math.hypot(dx,dy)*.32);
  // The ball is 20 course units across. Percent translations survive keyboard resizes.
  const path=Array.from({length:25},(_,i)=>{
    const t=i/24, left=(1-t)**1.62, lift=4*t*(1-t)*height;
    return {offset:delay+(.89-delay)*t,
      transform:`translate3d(${dx*left*5-50}%,${(dy*left-lift)*5-50}%,0) scale(1)`};
  });
  const roll=ball.animate([{...path[0],offset:0},...path,
    {offset:1,transform:'translate3d(-50%,-31%,0) scale(0)'}],{duration,fill:'both'});
  animations.push(push,roll);
  const finish=()=>{
    clearTimeout(finishTimeout);
    roll.onfinish=null;
    done();
  };
  roll.onfinish=finish;
  finishTimeout=setTimeout(finish,duration+160);
}
