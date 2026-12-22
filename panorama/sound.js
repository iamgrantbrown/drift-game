// Synthesized wind and three ElevenLabs golf effects, trimmed and levelled locally.
// The master switch controls all audio. Players can turn off the wind separately.
let context, enabled=false, ambience, loading, breezeTimer;
const windVoices=[];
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
  clearTimeout(breezeTimer);
  for(const voice of windVoices.splice(0))voice.stop();
}
function startWind(buffer){
  // Two different positions and speeds in the same bird-free noise recording.
  // A low-pass filter softens the hiss. Long, irregular fades keep it moving.
  const {level,cutoff,rate}=ambience;
  const offset=Math.random()*buffer.duration;
  const layers=[.78,.62].map((weight,i)=>{
    const filter=context.createBiquadFilter();
    filter.type='lowpass';
    filter.Q.value=-4;
    filter.frequency.value=cutoff*(i?1.2:.8);
    const {voice,gain}=source(buffer,0,filter);
    voice.loop=true;
    voice.playbackRate.value=rate*(i?1.08:.87)+Math.random()*.055;
    voice.start(0,(offset+i*buffer.duration/2)%buffer.duration);
    windVoices.push(voice);
    gain.setValueAtTime(0,context.currentTime);
    gain.linearRampToValueAtTime(level*weight,context.currentTime+1.25);
    return {gain,weight};
  });
  function drift(){
    const seconds=5+Math.random()*7;
    for(const {gain,weight} of layers){
      gain.linearRampToValueAtTime(level*weight*(.74+Math.random()*.52),context.currentTime+seconds);
    }
    breezeTimer=setTimeout(drift,seconds*1000);
  }
  breezeTimer=setTimeout(drift,1250);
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
    if(!ambience||windVoices.length||loading)return;
    const pending=loading=load('wind');
    pending.then(buffer=>{
      if(loading!==pending)return;
      loading=null;
      if(buffer&&audible()&&ambience&&!windVoices.length)startWind(buffer);
    });
  }catch{/* Sound is optional on older browsers. */}
}
const coast={level:.10,cutoff:1550,rate:.87};
const meadow={level:.085,cutoff:1950,rate:1};
const dusk={level:.07,cutoff:1300,rate:.83};
export function configureSound(on,theme,wind=true){
  const course=[0,4].includes(theme)?coast:[6,8].includes(theme)?dusk:meadow;
  const next=wind?course:null;
  if(!on)hush();
  else if(next!==ambience)stopWind();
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
