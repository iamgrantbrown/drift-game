// The horizon, landmarks and plants share a palette. Coordinates are in course units.
export const courses = [
 {name:'Beacon Bay', sky:['#62bfd5','#ffe9b5'], ground:['#bdd861','#2e8565'], turf:'#b3df72', accent:'#0e5257'},
 {name:'Cedar Pass',sky:['#58bbdc','#ffdf99'],ground:['#a8d262','#226e4c'],turf:'#b4df65',accent:'#1a4b36'},
 {name:'Cherry Hollow',sky:['#a1c4ed','#ffe1ce'],ground:['#bada82','#498467'],turf:'#c8e77d',accent:'#53425c'},
 {name:'Painted Mesa',sky:['#c78292','#ffcf83'],ground:['#f1bf75','#bc6540'],turf:'#b4d773',accent:'#713e33'},
];
const sky=(x,y,r)=>`
<rect width="390" height="145" fill="url(#sky)"/>
<circle cx="${x}" cy="${y}" r="${r+9}" fill="#fff3ad" opacity=".2"/>
<circle cx="${x}" cy="${y}" r="${r}" fill="#fff5bd"/>
<g class="drifter" fill="#fffbe6" opacity=".84">
 <path d="M-50 34l41-4q12-18 30-9 17-19 43 4 17-4 29 5l43 4z"/>
 <path d="M232 25l22-3q7-8 19-6 15-16 34 1 16-1 21 5l34 3zM134 48l30-3q12-11 23-5 11-14 28 2l31 6z"/>
</g>
<g class="gulls" stroke="#204650" stroke-linecap="round" fill="none" stroke-width="1.6">
 <path d="M135 19q6-1 10 4 4-6 11-6M164 30q5-1 8 3 3-5 8-5M113 29q5-1 8 3 2-5 7-5"/>
</g>`;
const bay=sky(227,42,29)+`
<path fill="#7497a1" d="M0 45L34 58 75 50 124 71 168 68 209 81H0ZM390 35L344 51 328 50 278 71 237 77H390Z"/>
<path fill="#2c727b" d="M0 59L81 67 127 79H0ZM390 45L339 60 320 73 264 81H390Z"/>
<path fill="#2c9eb3" d="M0 75H390V132H0Z"/>
<path fill="#69c7bf" d="M0 88L187 82 138 89 370 83 289 93 390 90V126H0Z"/>
<path d="M215 77h25m-36 4h45m-32 5h19m-29 4h45" stroke="#fff2bb" stroke-width="1.7"/>
<g transform="translate(156 83)"><g class="boat"><path d="M-12 0H12L7 4H-7Z" fill="#163e50"/><path d="M0-25V-2H-11Z" fill="#fffee9"/><path d="M2-17L11-2H2Z" fill="#f47340"/></g></g>
<path d="M0 68Q50 56 88 81L102 83 116 98H0ZM390 60L346 83 299 88 291 100H390Z" fill="#246452"/>
<path d="M0 91Q55 70 105 88T258 93Q342 72 390 82V113H0Z" fill="#9cbd5c"/>`;
const coast=`
<ellipse rx="39" ry="5" fill="#38664d" opacity=".5"/>
<path d="M-15 0l6-66H9L15 0" fill="#fff6d9"/><path d="M5-66h5L15 0H5Z" fill="#d9d4b8"/>
<path fill="#dc482b" d="M-13-18l2-16h23l1 16zM-10-49l1-15H9l2 15Z"/>
<path fill="#204545" d="M-15-65h30v5h-30zM-8-80H8v15H-8zM-4 0v-10a4 4 0 018 0V0Z"/>
<path d="M-6-77H5v9H-6Z" fill="#ffd775"/><path d="M-13-80L0-92 13-80Z" fill="#c03727"/><path d="M0-92v-7M-15-66v-8h30v8M0-77v9" stroke="#234944" stroke-width="2" fill="none"/>
<path fill="#fff6d8" d="M13 0v-17h26V0z"/><path fill="#d74a2b" d="M10-14l8-12h16l9 12Z"/><path d="M18-11h6v6h-6zm11 0h6v11h-6z" fill="#204545"/>`;
const blossom=sky(99,43,27)+`
<path fill="#ab98ac" d="M0 43L93 70 136 57 202 80 291 55 390 27V105H0Z"/>
<path fill="#52658b" d="M67 91Q154 76 198 23H221Q255 60 350 88Z"/>
<path fill="#7984a5" d="M92 90Q143 78 198 23H215L179 65 198 55 182 81Z"/>
<path fill="#fff5e5" d="M158 57L198 23H221L262 54 228 41 237 52 215 37 206 53 204 38 181 57 189 42Z"/>
<path fill="#624762" d="M0 56Q32 31 119 77L188 95H0ZM390 51Q348 40 306 67L250 93H390Z"/>
<path fill="#95c5ba" d="M0 80Q135 87 390 78V120H0Z"/><path stroke="#f6f4d5" stroke-width="2" d="M113 86h86m-29 5h41m5-5h28"/>`;
const temple=`
<ellipse rx="43" ry="6" fill="#274951" opacity=".3"/>
<path d="M-24 0V-24H-18V-46H-12V-67H12V-46H18V-24H24V0Z" fill="#bf453a"/>
<path d="M-18-2v-19H18V-2ZM-13-26v-13H13v13ZM-9-47v-10H9v10Z" fill="#ffcb7f"/>
<path stroke="#5e343b" stroke-width="4" d="M0 0v-66M-9 0v-46M9 0v-46"/>
<path fill="#2c3446" d="M-40-27Q-18-26 0-43Q18-26 40-27L30-19H-30ZM-31-47Q-15-45 0-61Q16-45 31-47L24-39H-24ZM-24-65Q-8-65 0-82Q9-65 24-65L17-57H-17Z"/>
<path stroke="#422831" stroke-width="2" d="M0-74V-94"/><circle cy="-90" r="3" fill="#ffce54"/>`;
const mesa=sky(119,53,38)+`
<path fill="#cf7960" d="M0 31H29L51 67 76 78H149L179 53 210 51 222 33H259L275 58 354 54 390 45V126H0Z"/>
<path fill="#a34942" d="M84 94L140 62 150 31H177L184 58 198 60 200 46H211L216 72 270 92ZM254 90L279 67 299 62 307 16H336L344 45 367 51 372 32H390V118Z"/>
<path d="M120 79L140 62 150 31H169L154 59 160 57 143 71ZM279 67L299 62 307 16H330L315 46 305 41Z" fill="#f29b5e"/>
<path fill="#693744" d="M0 54L45 68 111 90 167 76 214 95 300 68 390 55V116H0Z"/>
<path fill="#ea9b5d" d="M0 92Q98 70 173 88T390 83V115H0Z"/>`;
const balloon=`<g class="drifter"><path d="M-7-30L-4-14H5L8-30" fill="none" stroke="#43283e" stroke-width="2"/><path fill="#623337" d="M-6-15H7L5-4H-4Z"/>
<path fill="#e34f2e" d="M-9-28C-76-108 74-108 9-28Z"/><path fill="#ffda80" d="M-6-28C-38-105 38-105 6-28Z"/><path fill="#b2362a" d="M-2-28C-10-106 12-106 2-28Z"/></g>`;
export const horizons=[bay,null,blossom,mesa];
export const landmarks=[coast,null,temple,balloon];
export const plants=[
 `<path fill="#766d3f" d="M-3 0Q0-24-8-37Q5-26 3 0Z"/><path fill="#18644b" d="M-6-31Q-22-32-25-17Q-12-27-8-25Q-15-21-10-10Q-6-22-3-27Q8-26 17-13Q17-29 0-32Q14-37 20-29Q16-48-7-35Q-18-52-29-40Q-12-40-6-31Z"/><path fill="#64a044" d="M-6-32Q0-50 13-44ZM-7-33Q-18-35-27-24Q-22-41-7-33Z"/>`,
 null,
 `<path d="M0 0L-1-25M0-8l-13-12M0-14l14-15" stroke="#54403e" stroke-width="4"/><path fill="#af5569" d="M-22-23Q-29-36-12-38Q0-58 12-41Q22-40 20-30Q33-21 14-16Q3-8-7-14Q-30-11-22-23Z"/><g fill="#fb96a1"><circle cy="-36" r="13"/><circle cx="-14" cy="-29" r="11"/><circle cx="11" cy="-26" r="11"/><circle cx="-4" cy="-23" r="10"/></g><path fill="#ffcfcb" d="M-23-31q0-9 11-9 11-17 21-2Q-6-43-9-31Z"/>`,
 `<ellipse rx="16" ry="3" fill="#713f35" opacity=".35"/><path d="M0 0v-43M0-18Q-13-16-13-23v-8M0-10Q13-9 13-18v-7" fill="none" stroke="#205e48" stroke-width="9" stroke-linecap="round"/><path d="M-2-2v-41M-15-31v10M11-24v7" stroke="#7ba353" stroke-width="3"/><circle cx="11" cy="-30" r="4" fill="#ff582f"/>`
];

courses.push(
 {name:'Kestrel Cliffs',sky:['#429cc4','#ffe6ba'],ground:['#c9d87c','#326c59'],turf:'#9ed95a',accent:'#144565'},
 {name:'Heather Moor',sky:['#6b8baf','#f5c8a8'],ground:['#bdb764','#665953'],turf:'#b4c863',accent:'#5c394d'},
 {name:'Firefly Reach',sky:['#212e64','#e28699'],ground:['#799d77','#163953'],turf:'#66a986',accent:'#323368'},
 {name:'Tulip Fields',sky:['#5dbccc','#fff1c0'],ground:['#b8d75c','#17785e'],turf:'#a3d45b',accent:'#853d35'},
 {name:'Northern Lights',sky:['#111e46','#418c98'],ground:['#8ba893','#162b50'],turf:'#82c5ae',accent:'#124c5a'}
);
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const stars=repeat(32,i=>`<circle class="twinkle" cx="${(17+i*53)%385}" cy="${(i*43)%72}" r="${i%5===0?1.4:.68}" style="animation-delay:-${i*.61}s" fill="#fff8c7"/>`);
const night=`<rect width="390" height="130" fill="url(#sky)"/>${stars}
  <circle cx="244" cy="35" r="29" fill="#ffefda" opacity=".13"/><circle cx="244" cy="35" r="20" fill="#fffadc"/>`;
const sea=`<path fill="#27889d" d="M0 67H390V118H0Z"/><path fill="#54c4bc" d="M0 80l222-6-97 8 265-4v24H0Z"/>
  <g class="breakers" fill="none" stroke="#fffee0" stroke-width="1.5" stroke-linecap="round">
  <path d="M14 78h28m15 4h33m41-11h18m29 8h29m12-8h44m-52 4h37m-27 9h28m24-3h36m28 0h30"/>
  <path d="M0 86q24-7 49 0t42 0m45 1q34-5 75 0m86-8q24-7 53 1"/></g>`;
const cliffs=sky(266,45,27)+sea+`
 <path fill="#576076" d="M0 29l47 10 36 26 28 13H0ZM390 29l-44 13-49 29h93"/>
 <path fill="#423f52" fill-rule="evenodd" d="M92 83l17-23 9-18 39 2 25 35-15 3-6-10-10 9H92Zm30 0c7-39 32-36 29 0Z"/>
 <path d="M98 76l12-16 9-16 12 1-9 16-7 16zm45-31 13 2 16 23-11-7z" fill="#af7860"/>
 <path fill="#94bb63" d="M108 55l9-16 40 2 9 14-17-8h-27Z"/>
 <path class="breakers" d="M74 83l23-7 16 5 10-2-3 5 29-2 4-7 8 4 4-4 14 6 13 2" stroke="#fffedb" fill="none" stroke-width="3"/>
 <path d="M0 64l67 20 30 17H0ZM390 54l-90 13-31 24 121 12Z" fill="#345957"/>
 <path d="M287 82l17-22 32-5 23-11 31-2v17l-53 9-26-2Z" fill="#b3c861"/>`;
const moor=sky(224,52,22)+`
 <path d="M0 65L81 25l79 48 86-36 48 8 50-31 46 35v60H0Z" fill="#837792"/>
 <path d="M0 75Q46 17 142 70T302 55Q340 36 390 70V112H0Z" fill="#4e6a74"/>
 <path d="M0 77Q120 42 201 78Q336 45 390 79V120H0Z" fill="#90915a"/>
 <path d="M0 80Q90 46 192 85T390 64V115H0Z" fill="#626a4d"/>
 <path d="M70 84Q100 68 198 87T390 75" fill="none" stroke-width="6" stroke="#b16e87"/>`;
const twilight=night+`<path fill="#72547c" d="M0 45L62 61 126 36 213 78 291 54 318 56 390 25V100H0Z"/>
 <path fill="#384268" d="M0 61L60 46 111 65 179 56 215 77 323 43 390 56V110H0Z"/>
 <path fill="#174154" d="M0 75Q47 44 170 72T390 56V110H0Z"/>
 <path fill="#a674a5" d="M85 96L111 73H390V93Z"/><path class="shimmer" d="M193 78h81m-46 4h35m-28 4h41" stroke="#ffe0bf" stroke-width="2"/>`;
const tulip=sky(153,41,27)+`<path fill="#6caa77" d="M0 76Q58 41 152 72T390 59V120H0Z"/>
 <path fill="#f8cf67" d="M0 76H390V120H0Z"/>
 ${repeat(11,i=>`<path d="M${i*40} 76h15l${i*7-50} 32h-44Z" fill="${['#ed6852','#ed9bb4','#994063'][i%3]}"/>`)}`;
const northern=night+`<g class="curtain" opacity=".75">
 ${repeat(82,i=>`<path d="M${i*5} -25l-28 ${57+Math.sin(i/7)*17+i*.18}" stroke="${i%3?'#5fe9bb':'#b7f5ca'}" stroke-width="5" opacity="${.28+Math.sin(i/8)*.22}"/>`)}</g>
 <path d="M0 45L36 22 105 68 142 55 193 76 267 47 288 63 333 19 390 57V110H0Z" fill="#35477a"/>
 <path fill="#aee2df" d="M0 45l36-23 44 30-31-11-4 5-10-13-18 13 5-9ZM290 61l43-42 57 38-29-8-22-19-7 13-2-9Z"/>
 <path d="M0 75Q55 44 111 66T254 77L390 49V116H0Z" fill="#172e50"/>`;
const castle=`<path fill="#50445b" d="M-38 2V-49h-4v-10h7v5h6v-5h6v5h6v-5h6v11h-4v13h28v-34h-4v-12h7v5h7v-5h7v5h6v-5h7v12h-5V2Z"/>
 <path d="M-35 0v-48h11V0Zm51 0v-68h13V0Z" fill="#b9937c"/><path fill="#d9b698" d="M-17 0v-32h30V0Z"/>
 <path d="M-8 0v-12a6 6 0 0 1 12 0V0M-32-39h4v10h-4Zm53-19h4v11h-4Zm0 24h4v10h-4Z" fill="#323246"/>
 <path d="M25-79v-28" stroke="#473552" stroke-width="2"/><path fill="#ce554d" d="M26-107l24 6-24 6Z"/>`;
const mill=`<path d="M-21 0l9-56h24l10 56Z" fill="#fff4ce"/><path d="M7-55h6l10 55H9Z" fill="#cca179"/><path fill="#ac4636" d="M-18-53L0-73 18-53Z"/>
 <rect x="-6" y="-19" width="12" height="19" rx="5" fill="#483440"/>
 <g transform="translate(0 -48)"><g class="sails">${repeat(4,i=>`<g transform="rotate(${i*90})"><path d="M0-42v42" stroke="#663e34" stroke-width="3"/><path d="M2-42h9l-4 32H2Z" fill="#fff6d7" stroke="#954430"/></g>`)}<circle r="5" fill="#ba452a"/></g></g>`;
const cabin=`<path d="M-34 0v-27l34-18 32 18V0" fill="#442d47"/><path fill="#151e3d" d="M-45-23l44-30 45 30-43-17Z"/>
 <path fill="#ffce67" d="M-26-21h11v12h-11ZM13-21h11v12H13ZM-4 0v-23h9V0Z"/>
 <path d="M-25-36v-20h8v16" fill="#273557"/><path class="mist" fill="none" stroke="#fff1ed" stroke-width="5" stroke-linecap="round" d="M-19-58q14-10 3-18t13-20"/>`;
horizons.push(cliffs,moor,twilight,tulip,northern);
landmarks.push(coast,castle,cabin,mill,cabin);
plants.push('<path d="M-3 0l-5-29 9 16 9-24-6 32 16-9-8 14Z" fill="#1a5c50"/>',
  '<path d="M-15 0q-8-22 10-22t22 22" fill="#545745"/><path d="M-16-10q0-23 17-16t12 10Z" fill="#ad749e"/>',
  null, '<path d="M0 0l-13-29 11 11 3-17 6 16 6-7-6 26Z" fill="#217659"/><path fill="#ff6459" d="M-7-31l5 5 3-8 4 6 6-6Q6-8-7-31"/>',null);
export function weather(theme) {
  if(theme===2)return repeat(15,i=>`<ellipse class="petal" cx="${(i*79)%350}" cy="${(i*53)%214}" rx="3.1" ry="1.6" fill="#fff1f2" style="animation-delay:-${i*1.63}s"/>`);
  if(theme===6||theme===8)return repeat(23,i=>`<circle class="spark" cx="${(i*61)%382}" cy="${81+i*31%164}" r="${i%3?1.4:2.3}" fill="${theme===6?'#fffb8c':'#aafdff'}" style="animation-delay:-${i*.92}s"/>`);
  if(theme===1||theme===5)return `<path class="mist" fill="#fff7dc" d="M16 59Q122 45 188 64T390 53L390 70Q280 85 155 66Z"/>`;
  return '';
}
