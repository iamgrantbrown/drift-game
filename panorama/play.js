import {setupLesson} from './lesson.js?v=lesson1';
import {configureSound} from './sound.js?v=shots3';
import { archiveSpec, resumeSpec, tip, revealMeaning, buildSeason, dailyHole, clue, helpLabel, relative } from './season.js?v=tide1';
import { meanings } from './meanings.js?v=tide1';
import { session, updateClub, get, put, suggestionUI, routesPanel } from './club.js?v=lesson1';
import { courses } from './vistas.js?v=match1';
import {drawHole,resetCamera,rejectShot,quick} from './motion.js?v=shots3';
import {challengeUrl,challengeResult} from './rounds.js?v=tide1';
let game, activeCourse;
import { renderShareImage } from "./scorecard.js?v=match1";
import { clubBird } from "../js/links-delight.js?v=20260904h";
/* Links: word golf. Rules in links-game.js, the drawn hole in
 * course.js; this file wires them to the page and speaks for the caddie. */
import {
  CADDIE_STAGES,
  askCaddie,

  drop,
  undo,
  selectHole,
  distances,
  holeFromSpec,
  holeShots,
  lieOf,
  play,
  routeDistances,
  scoreName,
  shareCard,
  yardage,
} from "../js/links-game.js?v=20260904h";
import { layoutHole, placeStop } from "./course.js?v=grove1";
import {
  daysBetween,
  millisecondsUntilNextPacificMidnight,
  pacificDateString,
  puzzleNumber,
} from "../js/calendar.js?v=20260904h";

const STORAGE_KEY = "links-pan-v1";
const SHARE_URL = "https://iamgrantbrown.github.io/drift-game/panorama/";

const $ = (id) => document.getElementById(id);
const up = (w) => w.toUpperCase();
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[c]);
}

function setStatus(msg, kind = "") {
  $("suggest").hidden=true;
  const el = $("status");
  el.textContent = msg || "";
  el.className = "status " + kind;
}

/* ---------- the caddie ---------- */

function shotLine(r, state) {
  const phrase = cap(r.phrase);
  const lie = lieOf({ before: r.before, after: r.after }, r.holed);
  if (r.holed && r.phrase===state.finalPhrase) return phrase+". In the hole!";
  if (lie === "holed") return `${phrase}. ${cap(state.finalPhrase)}. ${cap(scoreName(state.strokes, state.par))}!`;
  if (lie === "water") return `${phrase}. In the water. ${(game.pro||state.undoUsed)?"Drop back.":"Use your free undo."}`;
  if (!game.count) return phrase+". Now start with "+up(state.path.at(-1))+".";
  if (lie === "bunker") return `${phrase}. Into the bunker, ${yardage(r.after)}.`;
  if (lie === "rough") return `${phrase}. Rough. Still ${yardage(r.after)}.`;
  if (lie === "green") {
    const recovery=state.log.slice(0,-1).some(e=>e.drop||e.after>=e.before);
    return recovery?`${phrase}. Great save! 1 out.`:`${phrase}. On the green, 1 out.`;
  }
  return `${phrase}. Fairway, ${yardage(r.after)}.`;
}

function endLine(state) {
  const diff = state.strokes - state.par;
  if (diff <= -2) return "Two under par. You found the shortcut!";
  if (diff === -1) return "One under par. Beautifully linked.";
  if (diff === 0) return "Right on par. Nicely played.";
  if (diff <= 2) return "In, with a detour.";
  return "In. The long way round.";
}

/* ---------- the hole on the map ---------- */

/** Turn the ball's path into stops on the drawn hole. */
function stopsFor(state, dist, geo, justPlayed) {
  const D0 = Math.max(1, geo.teeDistance ?? state.par);
  const stops = [];
  let sideIndex = 0;
  state.path.forEach((word, i) => {
    if (i === 0) {
      const p = placeStop(geo, "tee", 0);
      stops.push({ word, lie: "tee", ...p, current: state.path.length === 1 && !state.holed });
      return;
    }
    const entry = [...state.log].reverse().find((e) => !e.drop && e.word === word);
    const isLast = i === state.path.length - 1;
    const lie = entry ? lieOf(isLast && !state.holed ? { ...entry, after: dist.get(word) } : entry, isLast && state.holed) : "fairway";
    const after = entry?.after;
    const progress = after === undefined ? 0 : (D0 - after) / D0;
    if (lie === "rough" || lie === "bunker") sideIndex++;
    const p = placeStop(geo, lie, progress, sideIndex);
    // two stops with the same yardage would land on the same spot; nudge the
    // newer one sideways so every ball position stays visible
    let nudge = 0;
    while (lie !== "holed" && stops.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < 22) && nudge < 6) {
      nudge++;
      const side = nudge % 2 ? 1 : -1;
      const k = Math.ceil(nudge / 2) * 26;
      const q = geo.at(Math.max(0.03, Math.min(0.93, progress)));
      p.x = Math.max(24, Math.min(390 - 24, p.x + q.nx * side * k));
      p.y = Math.max(84, Math.min(193, p.y + q.ny * side * k));
    }
    stops.push({ word, lie, ...p, current: isLast && !state.holed, justMoved: isLast && justPlayed });
  });
  return stops;
}

function renderHole(state, dist, geo, puzNum, justPlayed = false) {
  const stops = stopsFor(state, dist, geo, justPlayed);
  const finish=justPlayed&&state.holed;
  if(finish) {
    document.body.classList.add('sinking');
    $('hole-view').scrollIntoView({block:'nearest',behavior:'instant'});
  }
  drawHole(geo,stops,state,justPlayed,soundEnabled,finish?()=>celebrateWin(state,dist,geo,puzNum):null);
  $("chip-hole").innerHTML = `<span><b>Hole</b>${puzNum}</span><span><b>Par</b>${state.par}</span>`;
  const here = state.path[state.path.length - 1];
  const d = dist.get(here)===0 && !state.holed ? 1 : dist.get(here);
  const out = state.holed ? "in" : d === undefined ? "water" : `${d} shot${d===1?"":"s"}`;
  $("chip-score").innerHTML = `<span><b>Strokes</b>${state.strokes}</span><span><b>${state.holed ? "Score" : "Minimum"}</b>${state.holed ? escapeHtml(scoreName(state.strokes, state.par)) : escapeHtml(out)}</span>`;
}

/* ---------- the shot row and the trail ---------- */

/** Reading the green: the words that finish the hole, visible from the tee. */
function renderGreen(state, course) {
  if(game.pro){$("green-guide").hidden=true;return}
  const el = $("green-read");
  const finishers = holeShots(course, state.hole).filter((f) => !state.path.includes(f.word));
  $("green-guide").hidden = state.holed || finishers.length === 0;
  $("green-preview").hidden = state.holed || finishers.length === 0;
  $("finisher-count").textContent = `${finishers.length} finishing phrases`;
  if (state.holed || finishers.length === 0) {
    el.innerHTML = "";
    return;
  }
  // each chip is the finishing phrase with the word you'd play in bold: play
  // "moon" from anywhere it fits and moonwalk sinks it
  const chip = (f) => {
    const i = f.phrase.indexOf(f.word);
    const head = f.phrase.slice(0, i);
    const tail = f.phrase.slice(i + f.word.length);
    return `<span class="finisher">${escapeHtml(head)}<b>${escapeHtml(f.word)}</b>${escapeHtml(tail)}</span>`;
  };
  el.innerHTML = finishers.map(chip).join("");
  // Delay route searches until the player actually opens the guide.
  if (!$("green-guide").open) return;
  const here = state.path.at(-1);
  const reachable = finishers.map(f => ({ ...f, distance: f.word === here ? 0 : distances(course, f.word, state.path.slice(0, -1)).get(here) }))
    .filter(f => f.distance !== undefined)
    .sort((a, b) => a.distance - b.distance || a.word.length - b.word.length || a.word.localeCompare(b.word)).slice(0, 3);
  $("green-preview").innerHTML = `<h2>Plan your finish</h2><p>Reach one of these words through a phrase to sink it.</p><div class="green-read">${reachable.map(chip).join("")}</div>${reachable[0] ? `<p class="finish-example">Reach <b>${escapeHtml(up(reachable[0].word))}</b> and “${escapeHtml(reachable[0].phrase)}” sinks it automatically.</p>` : ""}`;
}

function renderShot(state, dist, course) {
  const root = $("fairway");
  $("shot-prompt").textContent="";
  const here = state.path.at(-1);
  if (state.holed) {
    root.replaceChildren();
    return;
  }
  if (!dist.has(here)) {
    root.innerHTML = `<div class="recovery"><strong>No route from ${escapeHtml(up(here))}.</strong><span>${(game.pro||state.undoUsed)?"Drop back one word for one stroke.":"Your free undo removes this shot."}</span></div>`;
    return;
  }
  const lastEntry = [...state.log].reverse().find(e => !e.drop && e.word === here);
  const hereLie = state.path.length === 1 ? "tee" : lastEntry ? lieOf(lastEntry) : "fairway";
  const open = [...course.from(here).keys()].filter((w) => !state.path.includes(w)).length;
  // Preserve the focused node and keyboard across shots.
  if (!$("shot")) {
    root.innerHTML = `<form class="shot" autocomplete="off">
      <span class="from"><b></b><small></small></span><span class="plus" aria-hidden="true">+</span>
      <input id="shot" aria-describedby="shot-prompt" type="text" enterkeyhint="go" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" maxlength="30" placeholder="Next word" />
      <button type="submit" class="swing">Play</button>
    </form>`;
  }
  root.querySelector("form").className = "shot at-" + hereLie;
  root.querySelector(".from b").textContent = here;
  root.querySelector(".from small").textContent = open + (open === 1 ? " option" : " options");
  $("shot").setAttribute("aria-label", "Next word after " + here);
  $("shot-prompt").textContent="What word comes after "+up(here)+"?";
  $("trail").innerHTML = state.log.map(e => e.drop
    ? '<span class="trail-item lie-drop">drop</span>'
    : `<span class="trail-item lie-${lieOf(e)}"><i></i>${escapeHtml(e.phrase)}</span>`).join("");
}

/** Hints stay on the page and are only revealed when requested. */
function renderCaddie(state, course, dist) {
  const el = $("caddie");
  const here = state.path[state.path.length - 1];
  const stage = state.caddie && state.caddie.at === here ? state.caddie.stage : 0;
  if (state.holed || stage === 0) {
    el.hidden = true;
    el.textContent = "";
    return;
  }
  el.hidden = false;
  const shot=tip(state,course);
  el.textContent = clue(stage,shot);
  const meaning=stage===3 && revealMeaning(shot);
  if (meaning) {
    const note=document.createElement("span");
    note.className="meaning";
    note.textContent=meaning;
    el.append(note);
  }
}

function renderActions(state, dist) {
  const box = $("actions");
  box.innerHTML = "";
  if (state.holed) return;
  const here = state.path[state.path.length - 1];
  const stage = state.caddie && state.caddie.at === here ? state.caddie.stage : 0;
  const parts = [];
  const stuck = !dist.has(here);
  if (game.pro&&!state.hints&&!stuck) {
    parts.push('<button type="button" class="caddie-btn" id="caddie-btn">Length clue · +1 stroke</button>');
  } else if (!game.pro && !stuck && stage < CADDIE_STAGES) {
    const label = stage === 0 ? "Get a hint · free" : stage === 1 ? "Letter · +1 hint" : "Reveal · +1 hint";
    parts.push(`<button type="button" class="caddie-btn" id="caddie-btn">${label}</button>`);
  }
  if (!game.pro && state.path.length >= 2 && !state.undoUsed && !state.log.at(-1)?.drop) {
    parts.push(`<button type="button" class="caddie-btn" id="undo-btn">Undo shot · free</button>`);
  }
  if (state.path.length >= 2 && (game.pro || state.undoUsed || state.log.at(-1)?.drop)) {
    parts.push(`<button type="button" class="${stuck ? "caddie-btn" : "link-btn"}" id="drop-btn">Drop back · +1</button>`);
  }
  box.innerHTML = parts.join("");
}

function renderEnd(state, puzNum, { arrival = false } = {}) {
  const panel = $("end");
  panel.hidden = false;
  const comparison=challengeResult(game.vs,state);
  $("comparison").textContent=comparison;
  $("comparison").hidden=!comparison;
  $("card-hole").textContent = `Hole ${puzNum}`;
  const hints = state.hints ? ` · ${state.hints} ${state.hints === 1 ? "hint" : "hints"}` : "";
  $("card-par").textContent = `Par ${state.par} · ${state.strokes} ${state.strokes === 1 ? "stroke" : "strokes"}${hints}`;
  $("end-title").textContent = scoreName(state.strokes, state.par);
  $("end-body").textContent = endLine(state);
  $("card-bird").innerHTML = state.strokes < state.par ? clubBird() : "";
  $("card-bird").hidden = state.strokes >= state.par;
  updateClub(game);
  routesPanel(state,activeCourse);
  $("personal").textContent=`${helpLabel(state)} · ${state.strokes} shots · ${relative(state.strokes-state.par)} to par${state.undoUsed?' · Undo used':''}`;
  const route = $("route");
  route.innerHTML = "";
  let n = 0;
  if(game.pro&&state.hints){
    route.innerHTML='<li class="drop-row"><span>Length clue</span><i>+1 stroke</i></li>';
  }
  for (const e of state.log) {
    n++;
    const li = document.createElement("li");
    if (e.drop) {
      li.className = "drop-row";
      li.innerHTML = `<span>${n}. drop</span><i>back to ${escapeHtml(e.word)}</i>`;
    } else {
      li.innerHTML = `<span>${n}. <b>${escapeHtml(e.word)}</b></span><i>${escapeHtml(e.phrase)}</i>`;
    }
    route.appendChild(li);
  }
  const fin = document.createElement("li");
  fin.innerHTML = `<span>⛳ <b>${escapeHtml(state.hole)}</b></span><i>${escapeHtml(state.finalPhrase || "")}</i>`;
  if (state.path.at(-1)!==state.hole) route.appendChild(fin);
  const notes=$("route-notes");
  notes.replaceChildren();
  for(const phrase of new Set([...state.log.map(e=>e.phrase),state.finalPhrase])){
    if (!meanings.has(phrase)) continue;
    const p=document.createElement("p");
    const b=document.createElement("strong");
    b.textContent=cap(phrase)+" · ";
    p.append(b,meanings.get(phrase));
    notes.append(p);
  }
  const shared=shareCard({ puzzleNumber: puzNum, state, url: SHARE_URL, title:game.practice?'Links '+game.kind+' · '+game.size+' holes ·':'Links' });
  $("share-text").textContent=shared.slice(0,shared.lastIndexOf('https://')).trimEnd()+
    '\n'+helpLabel(state)+' · '+courses[game.theme].name+'\n\n'+SHARE_URL+challengeUrl(game.url.split('&match=')[0],state);
  prepareShareImage(state, puzNum);
  if(!game.practice) startCountdown();
  panel.classList.toggle("arriving", arrival && !reducedMotion());
  if (arrival) {
    $("end-title").focus({ preventScroll: true });
    panel.scrollIntoView({ behavior: reducedMotion() ? "instant" : "smooth", block: "start" });
  }
}

let shareImageFile = null;
let imageGeneration = 0;
function prepareShareImage(state, number) {
  const generation = ++imageGeneration;
  shareImageFile = null;
  $("share-btn").disabled = true;
  $("download-card").disabled = true;
  renderShareImage($("share-image"), { state, puzzleNumber: number, date: state.date, game, help:helpLabel(state), venue:courses[game.theme].name }).then(blob => {
    if (generation !== imageGeneration || !blob) return;
    shareImageFile = new File([blob], `links-${number}-${state.date}.png`, { type:'image/png' });
    $("share-btn").textContent = navigator.canShare?.({ files:[shareImageFile] }) ? 'Share scorecard' : 'Download scorecard';
    $("share-btn").disabled = false;
    $("download-card").disabled = false;
  }).catch(() => setStatus('The image could not be prepared. Copy text is still available.'));
}

let countdownTimer = null;
function startCountdown() {
  const el = $("countdown");
  if (countdownTimer) clearInterval(countdownTimer);
  const tick = () => {
    if (game.day!==pacificDateString()) { el.hidden=true; return; }
    const left = Math.max(0, Math.ceil(millisecondsUntilNextPacificMidnight(new Date()) / 1000));
    const h = String(Math.floor(left / 3600)).padStart(2, "0");
    const m = String(Math.floor((left % 3600) / 60)).padStart(2, "0");
    const s = String(left % 60).padStart(2, "0");
    el.textContent = `next tee in ${h}:${m}:${s}`;
  };
  tick();
  countdownTimer = setInterval(tick, 1000);
}

function wireDialog(dialogId, openBtnId, closeBtnId) {
  const d = $(dialogId);
  const open = () => (typeof d.showModal === "function" ? d.showModal() : d.setAttribute("open", ""));
  const close = () => (typeof d.close === "function" && d.open ? d.close() : d.removeAttribute("open"));
  if (openBtnId) $(openBtnId).addEventListener("click", open);
  if (closeBtnId) $(closeBtnId).addEventListener("click", close);
  d.addEventListener("click", (ev) => {
    if (ev.target === d) close();
  });
  return { open, close };
}

function focusShot() {
  const input = $("shot");
  if (input) input.focus({ preventScroll: true });
}

let celebrating = false;
let finishTimer;
let finishCallback;

let soundEnabled = false;
function closeFinish() {
  clearTimeout(finishTimer);
  $("finish-stage").hidden=true;
  document.body.classList.remove("sinking","celebrating","eagle");
  resetCamera();
  celebrating=false;
  $("replay-btn").disabled=false;
  const callback=finishCallback;
  finishCallback=null;
  callback?.();
}

function celebrateWin(state,dist,geo,puzNum) {
  if(celebrating)return;
  celebrating=true;
  $("replay-btn").disabled=true;
  const stage=$("finish-stage"), diff=state.strokes-state.par;
  const under=diff<0;
  $("finish-bird").innerHTML=clubBird();
  stage.querySelector(".finish-kicker").textContent=diff<=-2?'TWO UNDER PAR':under?'ONE UNDER PAR':!diff?'RIGHT ON TARGET':'IN THE CUP';
  $("finish-title").textContent=cap(scoreName(state.strokes,state.par));
  $("finish-subtitle").textContent=state.log.some(e=>e.after>=e.before)&&diff<=0?'What a recovery!':courses[game.theme].name+' · '+helpLabel(state);
  $("finish-phrase").textContent=state.finalPhrase;
  finishCallback=()=>renderEnd(state,puzNum,{arrival:true});
  if(reducedMotion()){queueMicrotask(closeFinish);return}
  stage.hidden=false;
  document.body.classList.toggle("eagle",diff<=-2);
  document.body.classList.add("celebrating");
  finishTimer=window.setTimeout(closeFinish,quick()?550:diff<=-2?1250:1000);
}

/* ---------- main ---------- */

async function main() {
  const howto = wireDialog("howto", "howto-btn", "howto-close");
  $("howto-play").addEventListener("click", () => {
    howto.close();
    focusShot();
  });


  try { soundEnabled = localStorage.getItem("links-pan-sound") === "on"; } catch {}
  const renderSound = () => {
    configureSound(soundEnabled);
    $("sound-btn").textContent = soundEnabled ? "Shots only" : "Sound off";
    $("sound-btn").setAttribute("aria-pressed", String(soundEnabled));
  };
  renderSound();
  $("sound-btn").addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    try { localStorage.setItem("links-pan-sound", soundEnabled ? "on" : "off"); } catch {}
    renderSound();
  });
  wireDialog("rounds",null,"rounds-close");
  wireDialog("challenge","challenge-tab","challenge-close");
  const pace=$("quick-mode");
  pace.checked=!!get("links-pace").quick;
  const applyPace=()=>document.documentElement.classList.toggle("quick",pace.checked);
  applyPace();
  pace.onchange=()=>{applyPace();put("links-pace",{quick:pace.checked});};
  wireDialog("scorebook", "scorebook-btn", "scorebook-close");
  wireDialog("suggestions-modal",null,"suggestions-close");
  suggestionUI();
  $("archive-btn").onclick=()=>{
    $("scorebook").showModal();
    document.querySelector(".archive")?.scrollIntoView({block:'center'});
  };
  $("finish-close").addEventListener("click", closeFinish);
  $("finish-continue").addEventListener("click", closeFinish);
  document.addEventListener("keydown",ev=>{if(celebrating&&ev.key==="Escape") closeFinish()});

  const [shots,layout,curated,schedule,extra] = await Promise.all([
    ...["../data/course.json","../data/holes.json","../data/holes-curated.json","./schedule.json?v=tide1"].map(url=>fetch(url).then(r=>r.json())),
    fetch("./phrases.txt?v=tide1").then(r=>r.text())
  ]);
  const today=pacificDateString();
  game=session(schedule,today);
  const {day:todayDate, practice}=game;
  const k=daysBetween(layout.epoch,todayDate);
  const puzNum=practice?game.n:puzzleNumber(todayDate,layout.epoch);
  let store=get(STORAGE_KEY+":"+game.key);
  const course=buildSeason(shots,extra);
  const scheduled=game.spec??(todayDate<schedule.epoch
    ? archiveSpec(schedule,selectHole(layout,curated,todayDate,{}))
    : dailyHole(schedule,todayDate));
  const spec=resumeSpec(scheduled,store,course);
  const legacy=store.hole===spec.tee+'|'+spec.hole && !store.edition && (store.holed || store.strokes>0);
  activeCourse=course;
  $("level").textContent=spec.level||"Classic";
  if(game.vs && game.vs.startsWith(spec.tee+'.'+spec.hole+'.')) $("level").textContent="Challenge";
  let state={...holeFromSpec(spec,k),line:spec.line,date:todayDate,assistVersion:legacy?0:1};
  const checkDay=()=>{
    if(practice||pacificDateString()===today)return;
    if(!document.body.classList.contains("learning")&&!game.explicit&&state.holed&&store.finishedOn!==pacificDateString()&&!celebrating&&!$("end").hidden&&!document.querySelector("dialog[open]"))location.reload();
    else $("new-day").hidden=false;
  };
  if(!practice){
    setInterval(checkDay,1000);
    document.addEventListener("visibilitychange",checkDay);
  }
  let dist = routeDistances(state, course);
  const geo = layoutHole(state.tee, state.hole, state.par);
  geo.theme=game.theme;
  geo.teeDistance = dist.get(state.tee);
  const holeKey = `${state.tee}|${state.hole}`;
  const persist = () => {
    store = {
      date: todayDate,
      edition:legacy?undefined:3,
      pro:game.pro,
      theme:game.theme,
      finishedAt:state.holed?(store.finishedAt||Date.now()):undefined,
      assistVersion:state.assistVersion,
      freeClues:state.freeClues||0,
      readGreen:!!state.readGreen,
      finishedOn:state.holed?(store.finishedOn||pacificDateString()):undefined,
      hole: holeKey,
      par: state.par,
      undoUsed: !!state.undoUsed,
      path: state.path,
      strokes: state.strokes,
      holed: state.holed,
      log: state.log,
      finalPhrase: state.finalPhrase,
      hints: state.hints || 0,
      caddie: state.caddie || null,
    };
    put(STORAGE_KEY+":"+game.key, store);
  };
  if (store.hole === holeKey && Array.isArray(store.path) && store.path[0] === state.tee) {
    state = {
      ...state,
      path: store.path,
      par:spec.par,
      freeClues:store.freeClues||0,
      readGreen:!!store.readGreen,
      strokes: Number(store.strokes) || 0,
      holed: !!store.holed,
      log: Array.isArray(store.log) ? store.log : [],
      finalPhrase: store.finalPhrase || null,
      hints: Number(store.hints) || 0,
      caddie: store.caddie || null,
      undoUsed: !!store.undoUsed,
    };
  } else {
    persist();
  }
  if(Number.isInteger(store.theme)&&courses[store.theme]&&(!practice||state.strokes>0||state.holed))game.theme=geo.theme=store.theme;
  updateClub(game);
  if(!practice&&todayDate!==today){ $("new-day").textContent="Return to today’s hole →"; $("new-day").hidden=false; }
  $("rule").textContent = `${cap(state.tee)} to ${cap(state.hole)}`;
  function fitBoard() {
    const viewport = window.visualViewport;
    const height = Math.floor(viewport?.height ?? innerHeight);
    const learning=document.body.classList.contains("learning");
    const compact = (learning || !state.holed) && height < 560 && innerWidth <= 800 &&
      (viewport?.scale ?? 1) <= 1.03 && (document.activeElement === $(learning?"lesson-input":"shot") || height < innerHeight - 100);
    document.body.classList.toggle("aiming", compact);
    document.body.classList.toggle("tight", compact && height < 352);
    document.documentElement.style.setProperty("--space", height+"px");
    if (compact) requestAnimationFrame(() => {
      if (!document.body.classList.contains("aiming")) return;
      const board = document.querySelector(".board");
      if (Math.abs(board.getBoundingClientRect().top - (viewport?.offsetTop || 0)) > 3)
        board.scrollIntoView({block:"start",behavior:"instant"});
    });
  }

  const render = (justPlayed = false) => {
    dist = routeDistances(state, course);

    if(state.holed)$("green-guide").hidden=true;
    else renderGreen(state, course);
    renderShot(state, dist, course);
    renderCaddie(state, course, dist);
    renderActions(state, dist);
    document.body.classList.toggle("finished",state.holed);
    $("intro").hidden = state.holed || game.count>0;
    $("trail").hidden = state.holed;
    $("weekly").hidden = practice;
    $("quick-round").hidden=practice||state.holed;
    fitBoard();
    renderHole(state,dist,geo,puzNum,justPlayed);
  };
  $("green-guide").addEventListener("toggle", () => {
    if (!game.pro && $("green-guide").open && !state.holed) {
      state={...state,readGreen:true};persist();
      renderGreen(state,course);
    }
  });
  $("bird").innerHTML = clubBird();
  // Cancel mouse focus only. Canceling touch pointerdown also drops the click in WebKit.
  $("play-area").addEventListener("mousedown", event => {
    if (event.target.closest("button") && document.activeElement === $("shot")) event.preventDefault();
  });
  $("fairway").addEventListener("focusin", fitBoard);
  $("fairway").addEventListener("focusout", () => requestAnimationFrame(fitBoard));
  window.visualViewport?.addEventListener("resize", fitBoard);
  window.addEventListener("resize", fitBoard);
  render();
  if (state.holed) {
    renderEnd(state, puzNum);
    if(game.match && !$("round-final").hidden)$("round-final").scrollIntoView({block:"nearest"});
  }

  setupLesson({
    course, game, howto, fitBoard, getState:()=>state,
    show:(example,layout,moving,done)=>{
      const distances=routeDistances(example,course);
      drawHole(layout,stopsFor(example,distances,layout,moving),example,moving,soundEnabled,done);
    },
    restore:()=>renderHole(state,dist,geo,puzNum)
  });

  let pendingShot = null;
  const clearWarning = () => { pendingShot = null; $("shot-warning").hidden = true; };
  $("cancel-shot").addEventListener("click", () => { clearWarning(); focusShot(); $("shot")?.select(); });
  $("fairway").addEventListener("input", () => {
    clearWarning();
    if(!$("suggest").hidden){setStatus("");renderCaddie(state,course,dist)}
  });
  $("confirm-shot").addEventListener("click", () => { if (pendingShot) submitShot(true); });
  const submitShot = (confirmed = false) => {
    const input = $("shot");
    if (!input) return;
    const here=state.path.at(-1);
    const word=course.resolve?.(here,input.value)??input.value;
    const r = play(state, word, course);
    if (!r.ok) {
      rejectShot();
      $("caddie").hidden = true;
      const typed = up(input.value.trim());
      if (r.reason === "unknown") {
        const reverse=course.shot(word,here);
        setStatus(reverse?`“${cap(reverse)}” runs backwards.`:"Try a word after "+up(here)+". No shot lost.", "no");
        $("suggest").dataset.phrase=here+' '+word;
        $("suggest").hidden=false;
      }
      else if (r.reason === "revisit") setStatus(`You’ve already played through ${typed}.`, "no");
      else if (r.reason === "invalid") setStatus("Type a word after "+up(here)+".", "no");
      input.classList.remove("refuse");
      void input.offsetWidth;
      input.classList.add("refuse");
      input.select();
      return;
    }
    if (!r.holed && r.after === undefined && (!confirmed || pendingShot !== input.value)) {
      pendingShot = input.value;
      $("warning-text").textContent = `“${cap(r.phrase)}” works, but there’s no route from ${up(r.state.path.at(-1))} to ${up(state.hole)} without going back. No stroke taken yet.`;
      $("shot-warning").hidden = false;
      $("cancel-shot").focus();
      $("shot-warning").scrollIntoView({block:"nearest"});
      return;
    }
    clearWarning();
    state = {...r.state,caddie:null};
    persist();
    input.value = "";
    input.classList.remove("refuse");
    render(true);
    const lie = lieOf({ before: r.before, after: r.after }, r.holed);

    $("status").classList.remove("shot-connected");
    void $("status").offsetWidth;
    setStatus(shotLine(r, state), lie === "holed" || lie === "fairway" || lie === "green" ? "yes" : lie === "water" || lie === "bunker" ? "no" : "");
    const wordAt = r.phrase.lastIndexOf(r.state.path.at(-1));
    const line = shotLine(r, state);
    $("status").innerHTML = `<span class="joined-phrase"><span class="phrase-first">${escapeHtml(cap(r.phrase.slice(0, wordAt)))}</span><span class="phrase-second">${escapeHtml(r.phrase.slice(wordAt))}</span>.</span><span class="landing-note">${escapeHtml(line.slice(r.phrase.length + 1))}</span>`;
    $("status").classList.add("shot-connected");
    if (state.holed) return;
    if (!dist.has(state.path.at(-1))) {
      ($("undo-btn")||$("drop-btn"))?.focus({ preventScroll: true });
      return;
    }
    focusShot();
  };
  $("fairway").addEventListener("submit", ev => { ev.preventDefault(); submitShot(); });

  $("actions").addEventListener("click", (ev) => {
    if (ev.target.closest("#caddie-btn")) {
      if(game.pro&&state.hints)return;
      const r = askCaddie(state);
      if (!r.ok) return;
      state = r.state;
      if(game.pro){
        state.hints=1;
        state.strokes++;
        renderHole(state,dist,geo,puzNum);
      } else if(state.caddie.stage===1)state.freeClues=(state.freeClues||0)+1;
      persist();
      setStatus("");
      renderCaddie(state, course, dist);
      renderActions(state, dist);
      focusShot();
      return;
    }
    if (!game.pro && ev.target.closest("#undo-btn")) {
      const r = undo(state);
      if (!r.ok) return;
      clearWarning(); state = r.state; if($("shot"))$("shot").value=""; persist(); render();
      setStatus(`Back to ${up(state.path.at(-1))}. Shot removed. Your free undo is used.`, "yes");
      focusShot(); return;
    }
    const btn = ev.target.closest("#drop-btn");
    if (!btn) return;
    clearWarning();
    const r = drop(state);
    if (!r.ok) return;
    state = {...r.state,caddie:null};
    if($("shot"))$("shot").value="";
    persist();
    render();
    const here = state.path[state.path.length - 1];
    setStatus(`Drop. Back on ${up(here)}, one stroke added. ${cap(yardage(dist.get(here)))}.`, "");
    focusShot();
  });

  $("replay-btn").addEventListener("click", () => {
    if(!state.holed||celebrating||document.body.classList.contains("sinking"))return;
    $("end").hidden=true;
    $("map").scrollIntoView({block:"center"});
    renderHole(state,dist,geo,puzNum,true);
  });

  const downloadCard = () => {
    if (!shareImageFile) return;
    const url = URL.createObjectURL(shareImageFile);
    const a = document.createElement('a'); a.href = url; a.download = shareImageFile.name;
    a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    $("share-status").textContent="Scorecard saved.";
  };
  const copyCard = async () => {
    try {
      await navigator.clipboard.writeText($("share-text").textContent);
      $("share-status").textContent="Copied with a link to this hole.";
    } catch {
      document.querySelector('.text-card').open = true;
      $("share-status").textContent="Select the text above to copy.";
    }
  };
  $("copy-feedback").onclick=async()=>{
    const note=[
      "Links · "+game.kind+" · 3 holes",
      $("round-final").querySelector("h3")?.textContent,
      "Best shot · "+$("best-moment").value,
      "Got stuck · "+$("friction").value,
      "Play tomorrow · "+$("returning").value,
    ].join("\n");
    try{
      await navigator.clipboard.writeText(note);
      $("feedback-status").textContent="Copied. Paste it into a message when you’re ready.";
    }catch{$("feedback-status").textContent=note;}
  };
  $("download-card").addEventListener('click', downloadCard);
  $("copy-card").addEventListener('click', copyCard);
  $("share-btn").addEventListener('click', async () => {
    if (!shareImageFile) return;
    if (!navigator.canShare?.({ files: [shareImageFile] })) { downloadCard(); return; }
    try {
      await navigator.share({ files: [shareImageFile], text: $("share-text").textContent, title: `Links #${puzNum}` });
    } catch (err) {
      if (err.name !== 'AbortError') setStatus('Sharing was unavailable. Use Save image or Copy text.');
    }
  });


}

main().catch((err) => {
  console.error(err);
  setStatus("Couldn’t load today’s hole.", "no");
});
