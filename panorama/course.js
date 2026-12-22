import { courses, horizons, landmarks, plants, weather } from './vistas.js?v=match1';
function hashSeed(s) {
  let h = 2166136261;
  for (const ch of s) h = (h ^ ch.charCodeAt(0)) * 16777619;
  return h >>> 0;
}

function rng(seed) {
  let s = seed || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const esc=s=>s.replace(/[^a-z ]/gi,'');
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const round=x=>Math.round(x*10)/10;
const group=(x,y,s,art)=>`<g transform="translate(${round(x)} ${round(y)}) scale(${round(s)})">${art}</g>`;
const tree=(light,mid,dark)=>`
  <ellipse cx="9" cy="0" rx="19" ry="5" fill="#0d412e" opacity=".3" transform="rotate(9)"/>
  <path fill="#643e23" d="M-2 0l1-21h2L2 0z"/>
  <path fill="${dark}" d="M0-51L-9-30l4-1-8 14 5-2-9 13 11-1-2 3 16-1 9-2-9-12 5 1-8-13 4 1z"/>
  <path fill="${mid}" d="M0-51L-9-30l4-1-8 14 5-2-9 13 12-3 4-5 6 3-5-10 6 2-6-14 4 1z"/>
  <path fill="${light}" d="M0-51l-9 21 6-4 2-6-1 11-3 1-8 11 9-4 1-5 1 8-6 3-9 9 9-3 3-5z"/>`;
const panorama=`
<rect width="390" height="140" fill="url(#sky)"/>
<circle cx="95" cy="57" r="37" fill="#fff9cc"/>
<g class="drifter" fill="#fffbe3" opacity=".82"><path d="M-5 52q18-4 39-4 8-15 24-3 19-5 24 3l45 4zM208 33l29-4q8-8 24-4 14-17 38 1 13-4 21 3l45 4zM128 65l28-4q10-10 24-2l24 6z"/></g>
<path fill="#99b9ac" d="M0 55L42 74 71 63 96 82 157 41 213 80 259 56 301 91 390 52V132H0Z"/>
<path fill="#528a88" d="M0 38L38 53 82 85 97 82 130 98 193 60 216 57 248 34 260 41 268 41 301 68 326 54 390 86V132H0Z"/>
<path fill="#326f70" d="M248 34L236 59 245 54 221 88 200 102 319 86 301 68 268 41 260 41Z"/>
<path fill="#f8f3da" d="M118 67l39-26 32 22-22-9 2 6-12-12-9 12 1-7zM196 65l20-8 32-23 12 7 8 0 22 18-24-11 2 6-17-11-6 11-5-5-15 11 2-5z"/>
<path fill="#205859" d="M0 71L37 77 86 99 149 110 240 105 322 75 353 48 390 35V130H0Z"/>
<path fill="#97d6bc" d="M0 101Q102 112 260 100L211 121H0Z"/>
<path stroke="#fff6c9" stroke-width="2" d="M104 107h49m-60 5h41m15 0h24"/>
<g stroke="#214c48" stroke-width="1.5" stroke-linecap="round" fill="none"><path d="M168 25q6-1 9 4 3-6 10-7M190 37q5-1 8 3 2-5 7-6M143 19q5-1 7 3 3-5 7-5"/></g>`;
const lodge=`
<ellipse rx="45" ry="6" fill="#346640" opacity=".55"/>
<path fill="#ffedbe" d="M-32 0v-19h61V0z"/>
<path fill="#c99d69" d="M15 0v-20h14V0z"/>
<path fill="#264b3d" d="M-29-14h54v10h-54z"/>
<path stroke="#fef2ce" stroke-width="2" d="M-24-16v12m8-12v12m8-12v12m8-12v12m8-12v12m8-12v12"/>
<path fill="#aa432c" d="M-36-16l9-16h49l13 16z"/>
<path fill="#e76636" d="M-36-18l9-14h49l-8 14z"/>
<path fill="#f9e6b0" d="M-9 0v-19l11-11 11 11v19z"/>
<path fill="#913927" d="M-13-19L2-34l15 15h-5L2-28-8-18Z"/>
<path fill="#285043" d="M-3 0v-11Q2-18 7-11V0z"/>
<circle cx="2" cy="-21" r="2.5" fill="#365047"/>
<path stroke="#f8edc8" stroke-width="1.5" d="M2-33v-15"/><path fill="#fa5728" d="M3-48l13 4-13 3z"/>`;

const W=390, H=260;
export function layoutHole(tee,hole,par) {
  const seed = hashSeed(tee+'|'+hole);
  const rand = rng(seed);
  const bend=(rand()-.5)*48;
  const start={x:43+rand()*36,y:143+rand()*26};
  const flag={x:306+rand()*34,y:111+rand()*40};
  const at=t=>({x:start.x+(flag.x-start.x)*t,
    y:start.y+(flag.y-start.y)*t+bend*Math.sin(t*Math.PI),nx:.12,ny:1});
  const pond=rand()>.5;
  const bunkers=[{x:111+rand()*39,y:110+rand()*13},{x:250+rand()*30,y:174+rand()*13}];
  return {at,seed,H,par,pond,bunkers,water:pond?{x:197,y:195}:{x:177,y:186}};
}

export function placeStop(g,lie,t,i=0) {
  if (lie==='tee') return g.at(0);
  if (lie==='holed') return g.at(1);
  if (lie==='water') return {...g.water};
  if (lie==='bunker') return {...g.bunkers[t<.45?0:1]};
  const f=g.at(1);
  if (lie==='green') return {x:f.x-44,y:f.y+6};
  const p=g.at(Math.max(.11, Math.min(.72,t)));
  if(lie==='rough') p.y+=i%2?-37:42;
  p.y=Math.max(88,Math.min(188,p.y));
  return p;
}

// The tee line runs across the shot. Leave room behind it for the ball.
function teeBox(start,pin){
  const angle=Math.atan2(pin.y-start.y,pin.x-start.x)*180/Math.PI;
  return group(start.x,start.y,1,`<g class="tee-box" transform="rotate(${round(angle)})">
    <rect x="-19" y="-21" width="37" height="44" rx="7" fill="#367537" opacity=".55"/>
    <rect x="-19" y="-22" width="37" height="43" rx="6" fill="#cbe777" stroke="#72b94d" stroke-width="2"/>
    <path d="M-10-20V19M5-20V19" stroke="#b5d961" stroke-width="7"/>
    <path d="M11-17V17" stroke="#fffcd8" stroke-width="1.5"/>
    ${[-17,17].map(y=>group(11,y,1,`<g class="tee-marker">
      <ellipse cx="1" cy="2.5" rx="4.5" ry="2.6" fill="#407130" opacity=".6"/>
      <rect x="-4" y="-2" width="8" height="5.5" rx="1.8" fill="#ad3926" stroke="#fffae0"/>
      <rect x="-4" y="-3" width="8" height="4" rx="1.4" fill="#f45a32" stroke="#fffae0"/>
    </g>`)).join('')}
  </g>`);
}

function landscape(g) {
  const theme=g.theme??0;
  const {sky,ground,turf}=courses[theme];
  const plant=plants[theme];
  const rand=rng(g.seed);
  const b=g.at(.5).y, t=g.at(0), f=g.at(1), [left,right]=g.bunkers;
  const pine=(x,y,s,i)=>group(x,y,s,`<use href="#fir${i%2}"/>`);
  const sand=(x,y,a)=>group(x,y,1,`<g transform="rotate(${a})">
    <path fill="#ffe69e" stroke="#699b41" stroke-width="2" d="M-26 0Q-23-15-6-10T10-10C29-17 34 6 17 9S7 4-8 9-28 10-26 0"/>
    <path fill="#d99e56" d="M-25 1Q-22-13-7-9T10-9Q23-15 27-3Q20-10 11-6T-6-5Q-19-10-25 1"/>
    <path fill="none" stroke="#fff5c9" stroke-width="2" d="M-17 4q6-6 17-3t19 0"/></g>`);
  const creek=`M182 95 C224 110 199 132 194 ${b} S139 192 213 219 Q243 231 230 281`;
  const bridge=group(194,b,1,`<g transform="rotate(8)">
    <rect x="-24" y="-8" width="54" height="26" fill="#1d574d" opacity=".5" rx="3"/>
    <rect x="-27" y="-12" width="54" height="24" fill="#884a2d"/>
    ${many(10,i=>`<rect x="${i*5.3-26}" y="-10" width="4.6" height="20" fill="${i%2?'#edb369':'#ffcd81'}"/>`)}
    ${[-12,11].map(y=>group(0,y,1,`<path d="M-28 0H28" stroke="#663321" stroke-width="4"/><path d="M-28-1H28" stroke="#fde097" stroke-width="1.6"/>
    ${many(4,i=>group(i*18-27,0,1,'<rect x="-2" y="-6" width="4" height="8" fill="#874329"/><circle cy="-6" r="2.5" fill="#fad98c"/>'))}`)).join('')}</g>`);
  const water=g.pond?`<path d="M138 189C161 176 183 190 216 177S269 204 228 209S125 222 138 189Z" stroke="#a7c967" stroke-width="5" fill="#40b6b0"/>
    <path class="shimmer" d="M158 198h19m26-4h13m-26 9h20" stroke="#caf5d4" stroke-width="2"/>`:
    `<g fill="none">${['#629845','#b3ca64','#f8d589','#80d8bd','#32b5b2','#249b9c'].map((c,i)=>`<path stroke="${c}" stroke-width="${[37,33,29,26,21,12][i]}" d="${creek}"/>`).join('')}
    <path class="rapids" stroke="#c9fee4" stroke-dasharray="3 12 12 23" stroke-width="1.6" transform="translate(5 0)" d="${creek}"/>
    <path class="rapids" stroke="#8ae2c8" stroke-dasharray="8 13 4 18" stroke-width="1.5" transform="translate(-7 0)" d="${creek}"/></g>${bridge}`;
  const ribbon=`M${t.x} ${t.y}C113 ${t.y} 121 ${b+8} 194 ${b}S284 ${f.y-4} ${f.x} ${f.y}`;
  return `<defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky[0]}"/><stop offset=".64" stop-color="${sky[1]}"/></linearGradient>
    <linearGradient id="meadow" x2="0" y2="1"><stop stop-color="${ground[0]}"/><stop offset=".58" stop-color="#62aa4e"/><stop offset="1" stop-color="${ground[1]}"/></linearGradient>
    <radialGradient id="pearl" cx=".3" cy=".24" r=".78"><stop stop-color="white"/><stop offset=".62" stop-color="#fffef4"/><stop offset="1" stop-color="#a2b7af"/></radialGradient>
    <pattern id="cut" width="46" height="50" patternUnits="userSpaceOnUse" patternTransform="rotate(26)"><rect width="23" height="50" fill="#368b3a" opacity=".22"/></pattern>
    <g id="fir0">${plant||tree('#78ae4d','#2e834f','#145440')}</g><g id="fir1">${plant||tree('#439257','#14664b','#083f39')}</g>
  </defs>
  ${horizons[theme]||`<g transform="scale(1 .77)">${panorama}</g>`}
  <path d="M0 98Q86 78 170 87T390 79V260H0Z" fill="url(#meadow)"/>
  ${many(theme===1?54:22,i=>pine((theme===1?7.5:18)*i,90+Math.sin(i*.3)*4,.12+rand()*.28,i))}
  <path d="M0 127Q47 105 131 113T390 94V260H0Z" fill="#307b48" opacity=".32"/>
  <path stroke="#d7d081" stroke-width="4" fill="none" d="M65 110Q56 126 104 130L-8 172"/>
  ${group(66,108,.8,landmarks[theme]||lodge)}
  ${many(18,i=>pine(i<7?i*6-5:80+i*6,114+rand()*10,.32+rand()*.48,i))}
  ${many(10,i=>pine(228+i*7,99+rand()*7,.25+rand()*.38,i))}
  ${many(125,()=>group(rand()*390,114+rand()*146,.3+rand()*.7,'<path fill="#d4ed73" opacity=".5" d="M0 0l-3-4 4 2 3-5-1 7z"/>'))}
  <g fill="none" stroke-linecap="round">${['#589f4c','#76b948',turf,'url(#cut)'].map((c,i)=>`<path d="${ribbon}" stroke="${c}" stroke-width="${[90,76,61,61][i]}"/>`).join('')}</g>
  ${water}
  ${g.pond?'':many(12,i=>pine(151+i*4,100+rand()*10,.3+rand()*.25,i))}
  ${sand(left.x,left.y,10)}${sand(right.x,right.y,-13)}
  ${group(f.x-3,f.y,1,'<ellipse rx="54" ry="32" fill="#69b450"/><ellipse rx="49" ry="28" fill="#95d258"/><ellipse rx="42" ry="23" fill="#d8ef77"/><ellipse rx="33" ry="18" fill="#c5e96e"/>')}
  ${teeBox(t,f)}
  ${many(6,i=>pine(386+i*3,122+rand()*27,.7+rand()*.7,i))}
  ${many(theme===1?58:26,i=>{const x=rand()*410-10;return (x>175&&x<252)?'':pine(x,241+rand()*35,.6+rand()*.73,i)})}
  <g class="wildgrass">${many(24,i=>group(rand()*390,218+rand()*42,.6+rand()*.6,`<path stroke="#96c65a" stroke-width="2" d="M0 0l-4-9m6 8 3-12"/><circle cx="-4" cy="-9" r="2" fill="#ffd351"/><circle cx="5" cy="-13" r="2" fill="#fff6be"/>`))}
  </g>
  <path class="cloud-shade" d="M-40 120Q50 99 123 135T315 144Q373 171 310 178T132 168Q36 168-40 142Z" fill="#083854"/>
  ${theme===6||theme===8?'<rect width="390" height="260" fill="#11224f" opacity=".32"/>':''}
  ${weather(theme)}
`;
}

export function renderMap(g,stops,{tee,hole,holed,overlay=false}) {
  const f=g.at(1), s=g.at(0), last=stops.at(-1),prev=stops.at(-2);
  const used=[...stops.map(p=>({...p,w:25})),{x:f.x+14,y:f.y-32,w:59},{...f,w:23}];
  function tag(p,word,dy,active=false,fixed=false) {
    const w=word.length*10+18;
    const candidates=fixed?[[0,dy]]:[[0,dy],[0,-dy],[0,-60],[0,60],[-48,32],[48,-32],[-59,-32],[59,32],[0,-90],[0,90],[-98,-32],[98,32]];
    for (const [a,b] of candidates){
      const x=Math.max(w/2+4,Math.min(W-w/2-4,p.x+a)), y=Math.max(67,Math.min(p===s?207:200,p.y+b));
      if(!fixed && used.some(u=>Math.abs(u.y-y)<26&&Math.abs(u.x-x)<(w+u.w)/2+3))continue;
      used.push({x,y,w});
      return `<path d="M${p.x} ${p.y}L${x} ${y}" stroke="#133926" stroke-width="1.5"/>`+
        group(x,y,1,`<g class="${active&&last.justMoved?'arrive':''}">
          <rect x="${-w/2}" y="-11" width="${w}" height="26" rx="6" fill="#092e27" opacity=".3"/>
          <rect x="${-w/2}" y="-13" width="${w}" height="26" rx="6" fill="${active?'#fffbe8':'#103e34'}" stroke="${active?'#184739':'#fff7dc'}" stroke-width="1.5"/>
          <text y="5" text-anchor="middle" fill="${active?'#103e34':'#fffbe8'}" font-family="Arial,sans-serif" font-size="14" font-weight="bold" letter-spacing=".4">${esc(word).toUpperCase()}</text>
        </g>`);
    }
    // Very long detours may crowd out earlier tags, never the active word.
    if (active) return tag(p,word,-42,true,true);
    return '';
  }
  const coords=stops.slice(0,-1).map(p=>p.x+','+p.y).join(' ');
  const labels=tag(f,holed&&last.word!==hole?last.word+' '+hole:hole,33,false,true)+tag(s,tee,39,stops.length===1,true)+
    stops.slice(1).reverse().map(p=>p.lie==='holed'?'':tag(p,p.word,p.y<150?-34:34,p.current)).join('');
  const splash=last.lie==='water', grit=last.lie==='bunker';
  const spray=many(8,i=>`<circle r="${i%2+1.5}" fill="${splash?'#d5fffa':grit?'#ffe49f':'#548b33'}" style="--dx:${(i-3.5)*6}px;--dy:${-10-i%3*7}px"/>`);
  const route=`<g class="markers">
    <g fill="none" stroke-linecap="round"><polyline points="${coords}" stroke="#295838" opacity=".52" stroke-width="5"/><polyline points="${coords}" stroke="#fffbe8" stroke-width="3.3" stroke-dasharray="1 7"/></g>
    ${prev?`<g class="next-leg" fill="none" stroke-linecap="round">
      <path d="M${prev.x} ${prev.y}L${last.x} ${last.y}" stroke="#295838" opacity=".52" stroke-width="5"/>
      <path d="M${prev.x} ${prev.y}L${last.x} ${last.y}" stroke="#fffbe8" stroke-width="3.3" stroke-dasharray="1 7"/>
    </g>`:''}
    ${labels}
    ${stops.slice(0,-1).map(p=>group(p.x,p.y,1,'<circle r="4" fill="#fcfff3" stroke="#1c513f" stroke-width="2"/>')).join('')}
  </g>
  <path class="arc" stroke="#fffada" stroke-width="2.7" fill="none" opacity="0" stroke-linecap="round"/>
  ${group(last.x,last.y,1,`<g class="ball-stop ${holed?'sunk':''}">
    <g class="impact">${splash?'<ellipse class="wake" rx="13" ry="5" fill="none" stroke="#e7fffa" stroke-width="2"/>':''}${spray}</g>
    <ellipse class="shadow" cx="3" cy="5" rx="10" ry="5" fill="#124927" opacity=".45"/>
    <g class="ball">
      <circle r="14" fill="none" stroke="#fffde9" stroke-width="2"/>
      <circle r="10" fill="url(#pearl)" stroke="#245e42" stroke-width="1.2"/>
      <path d="M2 4h1m1-3h1m-6 5h1" stroke="#b6c8ba" stroke-width="1.5" stroke-linecap="round"/>
    </g>
  </g>`)}`;
  if(overlay)return route;
  return `<svg viewBox="0 0 390 260" role="img" aria-label="${esc(tee)} to ${esc(hole)}" xmlns="http://www.w3.org/2000/svg">
  <g class="world">${g.art??=landscape(g)}
   ${group(f.x,f.y,1,`<g class="flag-group"><path d="M0 0l23 6 9-1-8 4-24-6" fill="#538e39" opacity=".6"/><ellipse rx="9" ry="4.4" fill="#174333" stroke="#f6ffcf" stroke-width="1.5"/><path d="M0 0V-46" stroke="#15493d" stroke-width="4"/><path d="M0 0V-46" stroke="#fffbe9" stroke-width="2"/><g class="cloth"><path fill="#fb4727" stroke="#fff5ca" stroke-width="1" d="M1-45Q13-50 21-45T38-45L32-35 38-28Q29-24 19-28T1-27Z"/><path d="M18-46q8 5 18 2l-5 9 5 6q-8 3-16 0z" fill="#c93621"/></g></g>`)}

  <g class="shots">${route}</g></g></svg>`;
}
