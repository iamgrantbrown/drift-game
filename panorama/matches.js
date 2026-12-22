import {mode,roundUrl,tourInfo,isSolo} from './rounds.js?v=match1';

// A match is a pair of local cards. Only the layout, strokes and assists travel.
// IDs distinguish rematches and keep a player's own link from becoming a rival.
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>x.toString(16).padStart(2,'0')).join('');
const valid=id=>/^[a-f0-9]{12}$/.test(id);
const matchKey=f=>'links-match:'+f.id+':'+f.round+':'+f.match;
const address=f=>roundUrl(f,f.round,1).replace('&hole=1','');
const el=id=>document.getElementById(id);
const lastKey='links-last-match';
const total=card=>card.reduce((sum,h)=>sum+h.strokes,0);
export function encodeCard(player,holes){
  return [player,...holes.map(h=>h.strokes+(isSolo(h)?'s':'a'))].join('.');
}
export function parseCard(value,player){
  const [id,...fields]=String(value).split('.');
  if(!valid(id)||id===player||fields.length!==3||fields.some(v=>!/^[1-9][0-9]{0,3}[as]$/.test(v)))return null;
  return fields.map(v=>({strokes:Number(v.slice(0,-1)),assist:v.endsWith('a')}));
}
export function verdict(you,them){
  const diff=you-them;
  if(!diff)return 'All square';
  return (diff<0?'You win by ':'Friend wins by ')+Math.abs(diff)+(Math.abs(diff)===1?' stroke':' strokes');
}
function remember(f,put){
  put(lastKey,{match:f.match,round:f.round,pro:f.pro});
}
export function enterMatch(params,f,round,n,{read,get,put}){
  let match=params.get('match');
  if(params.get('play')==='match'){
    f=mode(3,false);
    match=token();
    const current=get('links-pan-tour-casual3').round||1;
    const same=tourInfo(f,current,read);
    const first=same.done||same.holes.some(h=>h.strokes)?current+1:current;
    round=get('links-match-rotation').next||(first-1)%72+1;
    const previous=get(lastKey);
    if(!previous.pro && (previous.round-1)%72===round-1)round=round%72+1;
    put('links-match-rotation',{next:round%72+1});
    n=1;
  }
  if(f.size!==3||!valid(match)||!Number.isInteger(round)||round<1||round>=1000000)return;
  const format={...f,match,round};
  const key=matchKey(format), record=get(key);
  record.player??=token();
  const card=parseCard(params.get('card'),record.player);
  if(card){
    record.peer=card;
    record.reply=params.get('reply')===record.player;
    record.sender=params.get('card').split('.')[0];
  }
  put(key,record);
  remember(format,put);
  format.home=!!record.home;
  format.peer=record.peer;
  const tour=tourInfo(format,round,read);
  if(!Number.isInteger(n)||n<1||n>3)n=tour.next||3;
  history.replaceState(null,'',roundUrl(format,round,n));
  return {f:format,round,n};
}
function shareControls(root,label,url){
  root.innerHTML=`<button type="button" class="go match-send"></button>
    <button type="button" class="match-copy">Copy link</button>
    <input hidden aria-label="Challenge link" readonly><small role="status"></small>`;
  const [send,copy]=root.querySelectorAll('button');
  const input=root.querySelector('input'), status=root.querySelector('small');
  send.textContent=label;
  copy.hidden=!navigator.share;
  const copyLink=async()=>{
    try{
      await navigator.clipboard.writeText(url);
      status.textContent='Copied. Paste the link into a message.';
    }catch{
      input.hidden=false;
      input.value=url;
      input.focus();
      input.select();
      status.textContent='Select and copy the link above.';
    }
  };
  copy.onclick=copyLink;
  send.onclick=async()=>{
    if(!navigator.share)return copyLink();
    const scored=new URL(url).searchParams.has('card');
    const text=scored?'Here’s my three-hole scorecard. Open it to compare.':'Fancy three holes of Links? Send me your scores when you finish.';
    try{await navigator.share({title:'Links · Three holes',text,url})}
    catch(error){if(error.name!=='AbortError')await copyLink()}
  };
}
function comparison(tour){
  const peer=tour.peer, theirs=total(peer);
  const row=(name,holes,sum)=>`<tr><th scope="row">${name}</th>${holes.map(h=>`<td>${h.strokes}${h.assist?'*':''}</td>`).join('')}<td>${sum}</td></tr>`;
  const yours=tour.holes.map(h=>({strokes:h.strokes,assist:!isSolo(h)}));
  return `<small class="match-kicker">THREE-HOLE CHALLENGE</small><h3>${verdict(tour.strokes,theirs)}</h3>
  <table class="match-card"><thead><tr><th>Hole</th><th>1</th><th>2</th><th>3</th><th>Total</th></tr></thead>
  <tbody>${row('You',yours,tour.strokes)}${row('Friend',peer,theirs)}</tbody></table>
  <small>${[...peer,...yours].some(h=>h.assist)?'* Assisted hole · ':''}${tour.kind} · Par ${tour.par}</small>`;
}
export function matchUI(game,tour,{read,get,put}){
  const latest=get(lastKey), resume=el('last-match'), invite=el('invite');
  resume.replaceChildren();
  invite.hidden=true;
  if(valid(latest.match)){
    const f={...mode(3,!!latest.pro),...latest};
    f.home=!!get(matchKey(f)).home;
    const saved=tourInfo(f,f.round,read);
    const link=document.createElement('a');
    link.href=address(f);
    link.className='past-round';
    link.textContent=saved.next?'Resume challenge · Hole '+saved.next+' of 3 →':'View last challenge · '+saved.strokes+' shots →';
    resume.append(link);
  }
  if(!game.practice||game.size!==3)return;
  if(tour.next){
    if(!game.match)return;
    invite.hidden=false;
    if(game.peer){
      invite.textContent='Friend’s card received. Finish all three to compare.';
    }else{
      shareControls(invite,'Invite a friend',new URL(address(game),location.href).href);
    }
    return;
  }
  const root=el('round-final');
  if(tour.peer)root.innerHTML=comparison(tour);
  // A completed standard round can host a match without duplicating its scores.
  const issued='links-issued:'+game.id+':'+game.round;
  const f=game.match?game:{...game,match:get(issued).match||token()};
  const key=matchKey(f), record=get(key);
  if(!game.match){
    put(issued,{match:f.match});
    record.home=true;
  }
  record.player??=token();
  put(key,record);
  const url=new URL(address(f),location.href);
  url.searchParams.set('card',encodeCard(record.player,tour.holes));
  if(record.sender)url.searchParams.set('reply',record.sender);
  const actions=document.createElement('div');
  actions.className='match-actions';
  root.append(actions);
  const label=record.reply?'Share my scores':tour.peer?'Send scores back':game.match?'Send my scores':'Challenge a friend';
  shareControls(actions,label,url.href);
  actions.addEventListener('click',()=>remember(f,put));
  const note=document.createElement('small');
  note.textContent=record.reply?'You both have the results.':tour.peer?'Send your link so your friend can compare too.':'Share all three scores. Open their reply here to compare.';
  root.append(note);
}
