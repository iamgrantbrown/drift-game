// Short, locally synthesised notes. Start inside the play gesture.
let context;
export function shotSound(enabled,lie) {
  if(!enabled) return;
  try {
    context??=new (window.AudioContext||window.webkitAudioContext)();
    context.resume().catch(()=>{});
    const tone=(from,to,offset,duration,level,type='sine')=>{
      const t=context.currentTime+offset;
      const voice=context.createOscillator(),gain=context.createGain();
      voice.type=type;
      voice.frequency.setValueAtTime(from,t);
      voice.frequency.exponentialRampToValueAtTime(to,t+duration);
      gain.gain.setValueAtTime(.0001,t);
      gain.gain.exponentialRampToValueAtTime(level,t+.008);
      gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
      voice.connect(gain);gain.connect(context.destination);
      voice.start(t);voice.stop(t+duration+.02);
    };
    tone(1260,280,0,.11,.115,'triangle');
    tone(325,96,.012,.09,.07);
    if(lie==='water')for(let i=0;i<5;i++)tone(196+i*90,290+i*130,.54+i*.035,.16,.034);
    else if(lie==='holed')tone(823,1046,.58,.26,.07);
    else tone(lie==='bunker'?165:310,85,.59,.17,.07);
  } catch { /* Sound is optional. */ }
}
