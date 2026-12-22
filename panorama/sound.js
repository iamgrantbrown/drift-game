// Short sound envelopes scheduled on the same timeline as ball contact.
let context,voices=[];
export function shotSound(enabled,lie,launch,landing,putt){
  if(!enabled)return;
  try {
    context??=new (window.AudioContext||window.webkitAudioContext)();
    context.resume().catch(()=>{});
    const now=context.currentTime;
    for(const v of voices){try{v.stop(now)}catch{}}
    voices=[];
    function note(from,to,offset,duration,volume,type='sine'){
      const start=now+offset, voice=context.createOscillator(),gain=context.createGain();
      voice.type=type;
      voice.frequency.setValueAtTime(from,start);
      voice.frequency.exponentialRampToValueAtTime(to,start+duration);
      gain.gain.setValueAtTime(.0001,start);
      gain.gain.exponentialRampToValueAtTime(volume,start+.005);
      gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
      voice.connect(gain);gain.connect(context.destination);
      voice.start(start);voice.stop(start+duration+.01);voices.push(voice);
    }
    function noise(offset,duration,cut,level){
      const buffer=context.createBuffer(1,Math.ceil(context.sampleRate*duration),context.sampleRate);
      const data=buffer.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length)**3*level;
      const voice=context.createBufferSource(),filter=context.createBiquadFilter();
      voice.buffer=buffer;filter.frequency.value=cut;
      voice.connect(filter);filter.connect(context.destination);
      voice.start(now+offset);voices.push(voice);
    }
    noise(launch,putt ? .03 : .09,5100,.17);
    note(putt?790:1290,320,launch,.065,.1,'triangle');
    note(351,98,launch,.082,.085);
    if(lie==='holed'){
      note(1180,860,landing,.12,.085);
      note(730,320,landing+.035,.19,.16,'triangle');
      note(570,290,landing+.101,.12,.1);
      [660,830,990,1320].forEach((f,i)=>note(f,f,landing+.26+i*.104,.39,.055));
    }else if(lie==='water'){
      noise(landing,.33,2300,.22);
      for(let i=0;i<5;i++)note(208+i*90,340+i*152,landing+i*.038,.13,.048);
    }else{
      noise(landing,lie==='bunker' ? .24 : .11,lie==='bunker'?3800:1250,.2);
      note(220,83,landing,.127,.125);
      if(lie==='green')note(302,111,landing+.11,.11,.06);
    }
  }catch{ /* Audio playback is optional. */ }
}
