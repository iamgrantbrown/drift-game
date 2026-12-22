// Synthesized wind and three ElevenLabs golf effects, trimmed and levelled locally.
// Background audio requires a separate opt-in, including for returning players.
let context, enabled=false, windLevel, bed, loading;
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
function stopWind(){
  loading=null;
  if(bed){bed.stop();bed=null}
}
function hush(){
  stopWind();
  for(const voice of effects)voice.stop();
  effects.clear();
}
function wake(){
  if(!audible())return;
  try{
    context??=new (window.AudioContext||window.webkitAudioContext)();
    if(context.state!=='running')context.resume().catch(()=>{});
    for(const fx of ['drive','putt','cup'])load(fx);
    if(!windLevel||bed||loading)return;
    const pending=loading=load('wind');
    pending.then(buffer=>{
      if(loading!==pending)return;
      loading=null;
      if(!buffer||!audible()||!windLevel||bed)return;
      const {voice,gain}=source(buffer,0);
      bed=voice;
      voice.loop=true;
      gain.setValueAtTime(0,context.currentTime);
      gain.linearRampToValueAtTime(windLevel,context.currentTime+1.2);
      voice.start(0,Math.random()*buffer.duration);
    });
  }catch{/* Sound is optional on older browsers. */}
}
export function configureSound(on,theme,wind=false){
  if(!on)hush();
  else if(!wind)stopWind();
  windLevel=wind ? ([0,4].includes(theme) ? .07 : .055) : 0;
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
