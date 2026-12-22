import {courses} from './vistas.js?v=match1';

// Loops made for Links with ElevenLabs, softened and crossfaded locally.
// Keep a second, independently drifting layer under each foreground sound.
const layer=(file,level,rate,cutoff)=>({file,level,rate,cutoff});
const scenes={
  'Beacon Bay':      {name:'Waves on the beach', layers:[layer('surf',.155,.96,3600),layer('wind',.043,1.02,2100)]},
  'Cedar Pass':      {name:'Wind in the cedars', layers:[layer('cedars',.115,.79,2900),layer('wind',.067,.89,1550)]},
  'Cherry Hollow':   {name:'Running stream', layers:[layer('brook',.165,.92,3000),layer('wind',.044,.94,1800)]},
  'Painted Mesa':    {name:'Canyon breeze', layers:[layer('wind',.088,.74,1050),layer('cedars',.045,.56,1500)]},
  'Kestrel Cliffs':  {name:'Distant breakers', layers:[layer('breakers',.135,.78,1450),layer('wind',.077,1.07,2350)]},
  'Heather Moor':    {name:'Grass and hillside stream', layers:[layer('cedars',.077,1.02,2500),layer('ripple',.068,.72,1850),layer('wind',.062,.96,1700)]},
  'Firefly Reach':   {name:'Water on the lakeshore', layers:[layer('lake',.112,.89,2100),layer('wind',.038,.85,1450)]},
  'Tulip Fields':    {name:'Ripples by the mill', layers:[layer('ripple',.110,1.01,2550),layer('cedars',.065,.77,1850)]},
  'Northern Lights': {name:'Winter wind', layers:[layer('wind',.061,.69,950),layer('wind',.029,1.18,2450)]},
};
const sceneFor=theme=>scenes[courses[theme]?.name]??scenes['Beacon Bay'];
export const ambienceLabel=theme=>sceneFor(theme).name;

let context, enabled=false, ambience, activeMix;
const samples=new Map(), effects=new Set();
const audible=()=>enabled && !document.hidden;
function load(name){
  if(!samples.has(name)){
    samples.set(name,fetch(new URL('./audio/'+name+'.mp3',import.meta.url))
      .then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})
      .then(bytes=>context.decodeAudioData(bytes))
      .catch(()=>{samples.delete(name);return null}));
  }
  return samples.get(name);
}
function source(buffer,volume,filter){
  const voice=context.createBufferSource(), gain=context.createGain();
  voice.buffer=buffer;
  gain.gain.value=volume;
  if(filter){voice.connect(filter);filter.connect(gain)}
  else voice.connect(gain);
  gain.connect(context.destination);
  return {voice,gain:gain.gain};
}
function stopAmbience(){
  if(!activeMix)return;
  clearTimeout(activeMix.timer);
  for(const {voice} of activeMix.layers)voice.stop();
  activeMix=null;
}
function startAmbience(scene){
  const mix=activeMix={layers:[]};
  for(const {file,level,rate,cutoff} of scene.layers){
    load(file).then(buffer=>{
      // A player can mute or leave the page before decoding finishes.
      if(!buffer||activeMix!==mix||!audible())return;
      const filter=context.createBiquadFilter();
      filter.type='lowpass';
      filter.Q.value=-4;
      filter.frequency.value=cutoff;
      const {voice,gain}=source(buffer,0,filter);
      voice.loop=true;
      voice.playbackRate.value=rate*(.97+Math.random()*.06);
      gain.setValueAtTime(0,context.currentTime);
      gain.linearRampToValueAtTime(level,context.currentTime+1.25);
      voice.start(0,Math.random()*buffer.duration);
      mix.layers.push({voice,gain,level});
    });
  }
  function drift(){
    const seconds=6+Math.random()*8;
    for(const {gain,level} of mix.layers){
      gain.linearRampToValueAtTime(level*(.8+Math.random()*.4),context.currentTime+seconds);
    }
    mix.timer=setTimeout(drift,seconds*1000);
  }
  mix.timer=setTimeout(drift,4000);
}
function hush(){
  stopAmbience();
  for(const voice of effects)voice.stop();
  effects.clear();
}
function wake(){
  if(!audible())return;
  try{
    context??=new (window.AudioContext||window.webkitAudioContext)();
    if(context.state!=='running')context.resume().catch(()=>{});
    for(const fx of ['drive','putt','cup'])load(fx);
    if(ambience&&!activeMix)startAmbience(ambience);
  }catch{/* Sound is optional on older browsers. */}
}
export function configureSound(on,theme,includeAmbience=true){
  const next=includeAmbience?sceneFor(theme):null;
  if(!on)hush();
  else if(next!==ambience)stopAmbience();
  ambience=next;
  enabled=on;
  wake();
}
// Mobile browsers can suspend audio until the first gesture on a new hole.
for(const event of ['pointerdown','touchend','keydown','pageshow'])
  window.addEventListener(event,wake,{passive:true});
window.addEventListener('pagehide',hush);
document.addEventListener('visibilitychange',()=>document.hidden?hush():wake());

export function shotSound(on,lie,launch,landing,putt){
  if(!on||!audible())return;
  wake();
  if(!context)return;
  const start=context.currentTime;
  function play(voice,time){
    voice.onended=()=>effects.delete(voice);
    effects.add(voice);
    voice.start(time);
  }
  function contact(name,offset,volume){
    load(name).then(buffer=>{
      const when=start+offset;
      if(!buffer||!audible()||context.currentTime>when+.10)return;
      const {voice}=source(buffer,volume);
      voice.playbackRate.value=.97+Math.random()*.06;
      play(voice,when);
    });
  }
  function brush(offset,duration,frequency,level,attack=.015){
    const buffer=context.createBuffer(1,Math.ceil(context.sampleRate*duration),context.sampleRate);
    const data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++){
      const t=i/data.length;
      data[i]=(Math.random()*2-1)*(t<attack?t/attack:((1-t)/(1-attack))**2);
    }
    const filter=context.createBiquadFilter();
    filter.frequency.value=frequency;
    play(source(buffer,level,filter).voice,start+offset);
  }
  if(!putt&&launch>.05)brush(0,launch*1.3,1250,.14,.68);
  contact(putt?'putt':'drive',launch,putt ? .55 : .73);
  if(lie==='holed')contact('cup',landing,.78);
  else if(lie==='water')brush(landing,.38,2400,.28,.09);
  else if(lie==='bunker')brush(landing,.21,3400,.19);
  else brush(landing,.14,590,.18);
}
