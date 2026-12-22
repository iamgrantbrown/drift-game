import {get,put} from './club.js?v=lesson1';
import {holeFromSpec,play} from '../js/links-game.js?v=20260904h';
import {layoutHole} from './course.js?v=grove1';
import {resetCamera} from './motion.js?v=shots3';

const el=id=>document.getElementById(id);
const spec={tee:'school',hole:'watch',par:3};

// Use the real shot rules and course, but never write a practice shot to the scorecard.
export function setupLesson({course,game,howto,fitBoard,getState,show,restore}){
  const input=el('lesson-input'), playButton=el('lesson-play');
  const progress=el('lesson-progress'), title=el('lesson-title'), prompt=el('lesson-prompt');
  const note=el('lesson-note'), skip=el('lesson-skip');
  const layout=layoutHole(spec.tee,spec.hole,spec.par);
  layout.theme=game.theme;
  layout.teeDistance=2;
  let example;
  function switchView(active){
    resetCamera();
    el('map').replaceChildren();
    document.body.classList.toggle('learning',active);
    for(const id of ['lesson-head','lesson-bar','lesson'])el(id).hidden=!active;
    fitBoard();
    window.scrollTo({top:0,behavior:'instant'});
  }
  function open(){
    if(example||document.body.matches('.sinking,.celebrating'))return;
    howto.close();
    example=holeFromSpec(spec);
    switchView(true);
    progress.textContent='Practice · Shot 1 of 2';
    skip.hidden=false;
    title.textContent='What comes after SCHOOL?';
    prompt.textContent='Tap the word that makes a familiar phrase.';
    el('lesson-choices').hidden=false;
    el('lesson-shot').hidden=el('lesson-result').hidden=true;
    input.value='';
    note.textContent='';
    show(example,layout,false);
    el('lesson-head').querySelector('h2').focus({preventScroll:true});
  }
  function leave(){
    if(!example)return;
    put('links-lesson',{done:true});
    example=null;
    switchView(false);
    restore();
    const target=getState().holed?el('end-title'):el('rule');
    target.tabIndex=-1;
    target.focus({preventScroll:true});
    if(getState().holed)target.scrollIntoView({block:'center'});
  }
  function finish(){
    if(!example)return;
    const state=getState();
    const resume=state.strokes>0||state.caddie||state.holed;
    progress.textContent='Practice complete · 2 shots';
    skip.hidden=true;
    el('lesson-head').hidden=true;
    title.textContent='You made a word chain!';
    prompt.innerHTML='You played <b>STOP</b>. It joins <b>WATCH</b> to make <b>stopwatch</b>, so the ball goes in automatically.';
    el('lesson-result').hidden=false;
    const here=state.path.at(-1).toUpperCase();
    el('lesson-transfer').textContent=state.holed?'Practice doesn’t change your score.':
      'Your turn. Type a word that follows '+here+' and tap Play. Keep making phrases until you reach '+state.hole.toUpperCase()+'.';
    playButton.textContent=state.holed?'Back to your score':resume?'Continue your hole →':
      game.match?'Play your challenge →':game.practice||game.explicit?'Play your hole →':'Play today’s puzzle →';
    title.focus({preventScroll:true});
    el('lesson').scrollIntoView({block:'nearest'});
  }
  el('lesson-choices').onclick=e=>{
    const button=e.target.closest('button');
    if(!button||!example||example.strokes)return;
    if(button.value!=='bus'){
      note.textContent='Think of the ride to school. Try BUS.';
      return;
    }
    example=play(example,'bus',course).state;
    note.textContent='';
    progress.textContent='Practice · Shot 2 of 2';
    el('lesson-choices').hidden=true;
    el('lesson-shot').hidden=false;
    title.textContent='School bus! Now start with BUS.';
    prompt.innerHTML='Type <b>STOP</b> and tap <b>Play</b> to make <b>bus stop</b>.';
    show(example,layout,true);
    title.focus({preventScroll:true});
  };
  el('lesson-shot').onsubmit=e=>{
    e.preventDefault();
    if(!example||example.strokes!==1)return;
    const word=course.resolve('bus',input.value);
    if(word!=='stop'){
      note.textContent=course.shot('bus',word)?'That works too. Try STOP to reach WATCH.':'Type STOP in the box, then tap Play.';
      input.focus({preventScroll:true});
      input.select();
      return;
    }
    example=play(example,word,course).state;
    input.blur();
    fitBoard();
    el('lesson-shot').hidden=true;
    title.textContent='Bus stop!';
    prompt.textContent='STOP + WATCH';
    note.textContent='';
    show(example,layout,true,finish);
  };
  input.oninput=()=>{note.textContent=''};
  input.onfocus=fitBoard;
  input.onblur=()=>requestAnimationFrame(fitBoard);
  skip.onclick=playButton.onclick=leave;
  el('teach').onclick=el('lesson-replay').onclick=open;
  document.addEventListener('keydown',event=>{
    if(example&&event.key==='Escape')leave();
  });
  const url=new URL(location.href);
  const requested=game.learn;
  if(requested){
    url.searchParams.delete('learn');
    history.replaceState(null,'',url);
  }
  const state=getState();
  if(requested||(!get('links-lesson').done&&!game.count&&!state.holed&&!state.strokes&&!state.caddie))open();
}
