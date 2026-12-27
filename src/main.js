import * as THREE from 'three';
import { Sim, HABITS, LX, DIM, EAT } from './sim.js';
import * as VEH from './vehicles.js';
import { carStart, carStep, crashStart, crashStep, crashClear } from './motion.js';
import { DESTS, makeTrip, setTrip, stageAt } from './levels.js';
import { ALL_OPEN, createMeta } from './meta.js';
import { createAudio } from './audio.js';
import { createLook } from './look.js';
import { bend, follow } from './lib.js';
import { place, setRoad } from './path.js';
import { near, wallOf, walk } from './junctions.js';
import { Street } from './street.js';
import { Life } from './life.js';
import { Vehicle, VehiclePool } from './vehicles.js';
import { DYE, LOOK, TONE, defaultLook, fixLook, makeAvatar, makePin } from './characters.js';
import { CUES, createIntro } from './intro.js';
import { createEatScene } from './eatscene.js';
import { createEffects, haptic } from './effects.js';
import { Smoke, Minds, project } from './fx.js';
import { createUI, fill, pick, placeName } from './ui.js';
import * as COPY from './copy.js';
import { Coins } from './coins.js';
import { CARS } from './cars.js';

import { FOODS, NOPORK } from './food.js';
const JOLT = Math.PI / 4.2, jolt = (S) => Math.abs(Math.sin(S * JOLT)); // one bump every 4.2 m, same as in bumps.js
let rough = 0, roughSaid = false, turnSaid = new Set();
const DEV = location.hash.includes('dev');
const store = (() => { try { const s = window.localStorage; s.getItem('x'); return s; } catch { return null; } })();
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const CAST = COPY.CAST || [], IDLE_S = 330; // where the parked car waits behind the menus

async function boot() {
  await Promise.all(['900 20px Nunito', '400 20px Bungee', '600 20px "Barlow Semi Condensed"'].map((f) => document.fonts.load(f).catch(() => {}))); // shop signs are painted on canvas, so fonts must be in first
  const canvas = document.getElementById('c');
  let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { document.getElementById('ui').innerHTML = `<p style="padding:40px 24px;font-size:20px">${COPY.UI.noWebgl}</p>`; return; }

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.3, 700); scene.add(camera);
  const street = new Street(scene), look = createLook(renderer, scene, camera), smoke = new Smoke(scene), minds = new Minds(scene), pool = new VehiclePool(scene), effects = createEffects(scene, { calm }), life = new Life(scene, street, camera), coins = new Coins(scene), feel = effects.feel;
  const uncle = new Vehicle('uncle'); scene.add(uncle); const cars = {}; let car, avatar = null, me = null;
  const pin = makePin(); pin.visible = false; scene.add(pin);
  const meta = createMeta(store, { allOpen: ALL_OPEN }), audio = createAudio(); life.sound = (kind, side, T) => audio.life(kind, side, T);
  let stage = 1, shown = 'player', spinT = 0, warned = null; // the car on the showroom floor, and the stall we already shouted about
  // state: menu cast map garage | intro run pause dying arrived over
  let W = 1, H = 1, tall = 0, quality = 2, state = 'menu', sim = null, trip = null, only = null, dest = null, runSeed = 1, menuS = 40, time = 0, shake = 0, endT = 0, endInfo = null, uncleZ = 11, yaw = 0, yawV = 0, spin = 0, hop = 0, tierNow = '', zoneNow = '', st = stageAt(0), met = new Set(), hurry = 0, intro = null, introT = 0, almost = false, hurt = false;
  let meal = null; // the food stop being played, see eatscene.js
  let sig = 0, sigT = 0, sigOff = 0, signals = 0; // my own blinker: just for show
  const cam = { x: 0, y: 5, z: 9 };

  function dress() { // the chosen person, standing and behind the wheel
    const v = meta.view(); me = v.look ? fixLook(v.look) : defaultLook(v.castId || CAST[0]?.id); if (avatar) { scene.remove(avatar); avatar.userData.free(); }
    avatar = makeAvatar(me); avatar.visible = false; scene.add(avatar); car?.setDriver?.(me);
  }
  function setCar(id) { if (car) scene.remove(car); try { car = cars[id] ||= new Vehicle(id); } catch { car = cars.player ||= new Vehicle('player'); } scene.add(car); if (me) car.setDriver?.(me); }
  if (!meta.view().castId && CAST[0]) meta.setCast(CAST[0].id);
  setCar(meta.view().car || 'player'); dress();
  const who = () => CAST.find((c) => c.id === meta.view().castId) || CAST[0];
  const myName = () => meta.view().name || who()?.name || 'Ah Kao';
  const vars = (o = {}) => ({ name: myName(), place: placeName(trip?.dest || dest), from: placeName(trip?.from || 'bridge'), energy: Math.max(0, Math.round(sim?.energy ?? 100)), left: sim ? Math.ceil(Math.max(0, trip.total - sim.S)) : 0, ...o });
  const line = (a, o) => fill(pick(a), vars(o));

  function resize() {
    W = innerWidth || 1; H = innerHeight || 1; const a = W / H; tall = clamp((1.25 - a) / 0.75, 0, 1);
    camera.aspect = a; look.resize(W, H, Math.min(devicePixelRatio || 1, [1, 1.5, 2][quality])); camera.updateProjectionMatrix();
  }
  function stand() { // slides the picture so the showroom car sits in the space the card leaves free
    const c = state === 'garage' && document.getElementById('show')?.getBoundingClientRect(); if (!c || !c.height) { if (camera.view?.enabled) camera.clearViewOffset(); return; }
    const side = c.left > W * 0.4, top = Math.min(84, H * 0.13), low = side ? H : c.top - 6, cx = side ? c.left / 2 : W / 2, cy = side ? H * 0.54 : (top + low) / 2, w = side ? c.left : W;
    stage = Math.max((H * (side ? 0.66 : 0.5)) / Math.max(90, low - top), (H * 0.6) / Math.max(200, w)); camera.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H); }
  addEventListener('resize', () => { resize(); stand(); }); addEventListener('orientationchange', () => setTimeout(resize, 200));
  const setQuality = (q) => { quality = q; look.setQuality(q); effects.setQuality(q, street); life.setQuality(q); resize(); };

  const ui = createUI((a, v, k) => {
    if (a === 'talk') return audio.talk?.();
    audio.unlock(); if (!['sig', 'horn', 'name', 'count', 'buy'].includes(a)) audio.play('click');
    if (a === 'play') { if (meta.view().trips || meta.view().name) toMap(); else toCast(); } else if (a === 'cast') toCast();
    else if (a === 'castprev' || a === 'castnext') { const i = CAST.indexOf(who()), n = CAST[(i + (a === 'castnext' ? 1 : -1) + CAST.length) % CAST.length]; const typed = meta.view().name; meta.setCast(n.id); if (!typed || CAST.some((c) => c.name === typed)) meta.setName(n.name); dress(); hop = 0.2; ui.cast(meta.view(), who(), me); }
    else if (a === 'tab') ui.tab(v, meta.view(), who(), me); else if (a === 'opt') { meta.setLook({ ...me, [k]: v }); dress(); ui.cast(meta.view(), who(), me); }
    else if (a === 'name') meta.setName(v); else if (a === 'castok') { if (!meta.view().name) meta.setName(who()?.name || 'Ah Kao'); toMap(); }
    else if (a === 'tomap') toMap(); else if (a === 'mapback') toMenu(); else if (a === 'dest') { sfx('map_pick', 'click'); dest = v; ui.map(meta.view(), dest, tod); }
    else if (a === 'tod') { setTime(v); ui.map(meta.view(), dest, tod); }
    else if (a === 'surprise') { const p = meta.view().unlocked.filter((d) => d !== dest); dest = pick(p.length ? p : [dest]); ui.map(meta.view(), dest, tod); }
    else if (a === 'go') { if (meta.view().unlocked.includes(dest)) begin(null, true); } else if (a === 'skip') state === 'intro' ? intro?.skip() : skipMeal(); else if (a === 'power') sim?.usePower();
    else if (a === 'again') begin(only); else if (a === 'practise') begin(v); else if (a === 'sig') signal(+v); else if (a === 'horn') act('u');
    else if (a === 'pause') pause(); else if (a === 'resume') resume(); else if (a === 'menu') toMenu(); else if (a === 'close') ui.closeSheet();
    else if (a === 'mute') { audio.setMuted(!audio.muted); ui.mute(audio.muted); try { store?.setItem('penang-drift-mute', audio.muted ? '1' : ''); } catch {} }
    else if (a === 'licence' || a === 'food') ui[a](meta.view()); else if (a === 'garage') toGarage();
    else if (a === 'count') sfx('count', 'click', { step: v }); else if (a === 'garageback') toMenu();
    else if (a === 'carprev' || a === 'carnext') browse(a === 'carnext' ? 1 : -1); else if (a === 'carto') { if (CARS.some((c) => c.id === v)) show(v); }
    else if (a === 'car') { if (meta.select(v)) { show(v); sfx('engine_start', 'rev'); hop = 0.2; } }
    else if (a === 'buy') { const r = meta.buy(v); if (!r.ok) { sfx('broke', 'bump'); haptic('bump'); return ui.broke?.(r.short); } show(v); sfx('buy', 'newbest'); haptic('read'); effects.buyBurst?.(0, 0, 0.6); hop = 0.2; spinT = 0; ui.bought?.(v, meta.view()); }
  }, { LOOK, SWATCH: { ...TONE, ...DYE } });
  try { if (store?.getItem('penang-drift-mute')) audio.setMuted(true); } catch {}
  ui.mute(audio.muted);

  try { indexedDB.deleteDatabase('penang-drift'); store?.removeItem('penang-drift-arcade'); } catch { /* nothing kept */ } // older versions could keep a player's own songs here

  function clean() { // back to an empty road
    if (state === 'garage') { setCar(meta.view().car); camera.clearViewOffset(); } coins.clear(); audio.hungry?.(0); audio.rush?.(false); warned = null;
    if (state === 'pause' && sim && !sim.over && !sim.won && !only) meta.finish(sim);
    crash = null; crashClear?.(car); if (police) police.visible = false; document.body.classList.remove('wasted'); audio.siren?.(false);
    sim = null; slide = null; endInfo = null; intro?.dispose(); intro = null; meal?.dispose(); meal = null; document.body.classList.remove('eating'); if (avatar) scene.add(avatar); uncleZ = 11; uncle.visible = false; q.length = 0; ui.closeSheet(); ui.clear(); ui.calm(); pool.sweep(new Set()); minds.update({ npcs: [] }, false); pin.visible = false; feel.reset(); sig = 0; yaw = yawV = 0; audio.engine(0, false);
    setTrip(makeTrip({ dest: DESTS[0].id, seed: 3 })); street.reset(); menuS = IDLE_S; idleT = 0; tierNow = '';
  }
  function toMenu() { clean(); street.setTime?.(tod); const d = setTrip(makeTrip({ dest: 'mural', seed: 3 })); street.reset(); menuS = d.total - 172; state = 'menu'; ui.screen('menu'); ui.home(meta.view(), meta.nextDest?.()); audio.music('menu'); }
  function show(id) { shown = id; setCar(id); ui.garage(meta.view(), id); stand(); }
  const browse = (d) => { const i = CARS.findIndex((c) => c.id === shown); hop = 0.2; show(CARS[(i + d + CARS.length) % CARS.length].id); };
  // opens on the car you can buy next, if you can: that's why you came
  function toGarage(id) { clean(); street.setTime?.(tod); const d = setTrip(makeTrip({ dest: 'mural', seed: 3 })); street.reset(); menuS = d.total - 172; state = 'garage'; spinT = 0; const v = meta.view(); ui.screen('garage'); show(id || v.cars.find((c) => !c.owned && c.afford)?.id || v.car); audio.music('menu'); }
  function toCast() { clean(); street.setTime?.('morning'); const d = setTrip(makeTrip({ dest: 'mural', seed: 3 })); street.reset(); menuS = d.total - 170; state = 'cast'; ui.screen('cast'); ui.cast(meta.view(), who(), me); audio.music('menu'); }
  function toMap() { clean(); street.setTime?.(tod); state = 'map'; const v = meta.view(); dest = !dest || v.visited.includes(dest) || !v.unlocked.includes(dest) ? meta.nextDest() || v.unlocked[0] : dest; ui.screen('map'); ui.map(v, dest, tod); audio.music('map'); }

  function begin(habit, scene1 = false) { audio.warmTalk?.();
    clean(); only = habit; const v = meta.view(); dest = dest || v.unlocked[0]; met = new Set(habit ? [] : v.seen);
    roughSaid = false; turnSaid.clear(); trip = makeTrip({ dest, seed: runSeed = (Math.random() * 2 ** 31) | 0, avoid: ['malay', 'jawi-peranakan'].includes(who()?.group || who()?.community) ? NOPORK : [], ease: meta.ease?.(dest) || 0 }); setTrip(trip); street.reset();
    sim = new Sim({ trip, seed: runSeed, only, seen: v.seen, veteran: v.seen.length >= HABITS.length, gentle: v.gentle, ability: v.ability });
    slide = null; signals = 0; almost = hurt = false; uncleZ = 11; spin = hop = 0; lesson = !habit && !v.trips ? 0 : 9; ui.begin(dest, habit ? 0 : last.get(dest) || 0); cam.x = 0; cam.y = 4.3 + tall * 2.1; cam.z = 8 + tall * 2.3;
    if (!scene1) return go();
    state = 'intro'; ui.screen('skip'); draw(0.001); ui.big(placeName(dest), COPY.DEST[dest]?.zh || '');
    camera.updateMatrixWorld(); const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
    introT = 0; intro = createIntro({ scene, camera, car, avatar, bend, cam: { pos: camera.position.clone(), look: camera.position.clone().addScaledVector(dir, 12), fov: camera.fov } });
  }
  function go() { intro?.dispose(); intro = null; scene.add(avatar); avatar.visible = false; /* getting into the car took them out of the scene */ car.setDoor?.(0); car.position.set(0, 0, 0); state = 'run'; uncleZ = 5.2; ui.clear(); ui.screen('hud'); ui.hud(sim, stageAt(sim.S)); audio.play('rev');
    { const hi = COPY.TRIP.start.filter((t) => trip.from === 'bridge' || !/bridge/i.test(t)); ui.line(3, () => ui.big(line(hi.length ? hi : COPY.TRIP.start))); } after(2.7, () => { if (state === 'run') ui.line(2, () => ui.bubble(pick(COPY.UNCLE.start), atUncle)); }); }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (state === 'intro') intro?.skip(); pause(); ui.lost(true); }); canvas.addEventListener('webglcontextrestored', () => ui.lost(false));
  function pause() { if (state !== 'run') return; state = 'pause'; ui.paused(); audio.hungry?.(0); audio.engine(0, false); audio.setIntensity(0); }
  function resume() { if (state !== 'pause') return; ui.closeSheet(); state = 'run'; hurry = 0.6; }
  addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('blur', () => { if (!DEV) pause(); });

  // Other drivers never get speech bubbles: they hid the road. Only the player, the uncle and people on foot speak.
  function signal(d) { if (performance.now() - swiped < 350) return; // changes nothing on the road. The locals are just surprised
    if (state !== 'run') return; sig = sig === d ? 0 : d; sigT = 0; sigOff = 0; ui.sig(sig); if (!sig) return; signals++; haptic('lane');
  }

  // ---- input
  const act = (k) => { if (state !== 'run' || !sim) return; if (sim.stopping) return; /* eating: only the Skip button or its key, so a stray tap doesn't cut it short */ if (k === 'l') sim.move(-1); else if (k === 'r') sim.move(1); else if (k === 'u') sim.horn(); else sim.brake(); };
  const skipMeal = () => { if (state === 'run' && sim?.stopping && sim.eatT > 0.1 && sim.eatT < EAT) { sim.eatT = EAT; meal?.skip(); haptic('lane'); } };
  const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', Space: 'u', KeyH: 'u', ArrowDown: 'd', KeyS: 'd' };
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; audio.unlock(); const k = KEY[e.code], tag = document.activeElement?.tagName;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (state === 'run') pause(); else if (state === 'pause') resume(); else if (state === 'intro') intro?.skip(); else if (ui.sheetOpen && state === 'menu') ui.closeSheet(); else if (state === 'cast' || state === 'map' || state === 'garage') toMenu(); return; }
    if (state === 'garage' && (k === 'l' || k === 'r')) { if (!e.repeat) browse(k === 'r' ? 1 : -1); return; }
    if (state === 'run' && e.code === 'KeyQ') { if (!e.repeat) sim?.usePower(); return; } if (state === 'run' && (e.code === 'KeyZ' || e.code === 'KeyC')) { if (!e.repeat) signal(e.code === 'KeyZ' ? -1 : 1); return; }
    if (state === 'run' && sim?.stopping && (k === 'u' || e.code === 'Enter')) { e.preventDefault(); if (!e.repeat) skipMeal(); return; }
    if (state === 'run' && k) { e.preventDefault(); if (!e.repeat) act(k); return; }
    if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && (tag !== 'BUTTON' || !document.activeElement.offsetParent) && tag !== 'INPUT') {
      const f = { over: () => (endInfo?.r.won ? toMap() : begin(only)), pause: resume, intro: () => intro?.skip(), menu: () => !ui.sheetOpen && (meta.view().name ? toMap() : toCast()), cast: toMap, map: () => begin(null, true) }[state]; if (f) { e.preventDefault(); f(); }
    }
  });
  let tp = null; // a swipe fires as soon as it is 22 px long. One touch does one thing: lift your finger before the next
  let swiped = 0; const road = (e) => e.target === canvas || e.target.closest?.('.sig,.pon,.pwr');
  addEventListener('pointerdown', (e) => { if (!road(e)) return; audio.unlock(); if (state === 'intro') return intro?.skip(); if (state === 'run') { tp = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY, t: performance.now(), used: false, sig: e.target !== canvas }; try { e.target.setPointerCapture(e.pointerId); } catch {} } });
  addEventListener('pointermove', (e) => { if (!tp || tp.used || e.pointerId !== tp.id) return; const dx = e.clientX - tp.x, dy = e.clientY - tp.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return; act(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'l' : 'r') : dy < 0 ? 'u' : 'd'); tp.used = true; swiped = performance.now(); });
  const up = (e) => { if (!tp || e.pointerId !== tp.id) return; const dx = e.clientX - tp.ox, dy = e.clientY - tp.oy, m = Math.max(Math.abs(dx), Math.abs(dy)); if (!tp.used && e.type === 'pointerup' && m > 9) { act(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'l' : 'r') : dy < 0 ? 'u' : 'd'); swiped = performance.now(); } else if (!tp.used && !tp.sig && e.type === 'pointerup' && performance.now() - tp.t < 260) act('u'); tp = null; };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  for (const t of ['touchmove', 'gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, (e) => { if (!e.target.closest?.('.scroll,.tabs,.opts,#mapbox,input')) e.preventDefault(); }, { passive: false });

  // ---- things that happen
  const q = []; const after = (t, f) => q.push({ t, f });
  const proj = (o, x, y, z) => project(camera, x, y, z, W, H, o);
  const atCar = (n) => (o) => (n.d < -7 ? null : proj(o, n.x, n.model === 'bus' ? 3.6 : n.model === 'moto' || n.model === 'bicycle' ? 2.2 : 2.5, -n.d));
  const atUncle = (o) => proj(o, uncle.position.x, 2.4, uncle.position.z); const atMe = (o) => proj(o, car.position.x, 2.4, slide ? car.position.z : 0);
  const pan = (n) => clamp(n.x / 5, -1, 1);
  const sfx = (a, b, o) => audio.play(audio.has?.(a) ? a : b, o);
  const SOUND = { gas: 'rev', gostan: 'beep', snake: 'motor', fly: 'fly', hog: 'motor', nosig: 'screech', insta: 'screech', follow: 'screech', wrong: 'blink', decor: 'blink', fake: 'blink', maybe: 'blink', door: 'bump', highbeam: 'horn', cross: 'oi', double: 'blink' };
  function onEvent(e) {
    if (!only) meta.event(e, sim);
    const n = e.n;
    switch (e.type) {
      case 'move': audio.play('move', { dir: e.dir }); haptic('lane'); if (sig) sigOff = sig === e.dir ? 0.55 : 0.01; break;
      case 'horn': if (sim.boosts?.horn > 0) sfx('superhorn', 'horn', { long: true }); else audio.play('horn'); haptic(e.super ? 'bump' : 'horn'); hop = 0.2; ui.pon(); effects.horn(sim.x, e.super); if (e.super) { feel.punch(0.8); shake = Math.max(shake, 0.25); } break;
      case 'brake': audio.play('screech', { vol: 0.5, power: clamp(sim.v / 40, 0.2, 1) }); for (const s of [-0.7, 0.7]) for (let i = 0; i < 3; i++) smoke.puff(s, 0.2, 1.6, { size: 0.6 }); break;
      case 'near': if ((HABITS.includes(e.habit) || e.habit === 'stroll') && !met.has(e.habit)) { met.add(e.habit); ui.line(2.5, () => ui.tell(e.habit), 6); } break;
      case 'act': { const h = e.habit, s = ['fake', 'nosig', 'insta', 'wrong', 'proper', 'follow'].includes(h) ? (n.on ? 'blink' : 'screech') : SOUND[h]; if (s) audio.play(s, { pan: pan(n), secs: h === 'fly' ? n.T : undefined, vol: h === 'highbeam' || s === 'screech' ? 0.35 : undefined }); /* a fake must not sound different from a real one */ break; }
      case 'part': audio.play('motor', { pan: pan(n) }); break;
      case 'close': if (Math.random() < 0.3) ui.line(1, () => ui.bubble(pick(COPY.LINES.close), atMe)); break;
      case 'read': audio.play('read', { combo: e.combo }); if (e.combo % 4 === 0) ui.line(1, () => ui.big(pick(COPY.LINES.read), '', true)); break;
      case 'bump': smash(n); sfx('crash_light', 'bump'); haptic('bump'); feel.hitStop(0.05); after(0.5, () => audio.play('horn', { long: true, vol: 0.4, pitch: 0.8 })); shake = 0.5; ui.line(3, () => ui.bubble(pick(COPY.UNCLE.bump), atUncle, 3.4), 3.4); smoke.burst((sim.x + n.x) / 2, 0.9, 0, ['#fff', '#ffc93c'], 10); break;
      case 'hit': hurt = true; if (n && n.model !== 'person') smash(n); if (n?.model === 'person') { audio.play('screech'); audio.play('oi'); after(0.6, () => ui.bubble(pick(COPY.POLICE.walker), atMe, 1.6)); } else sfx(n && Math.abs(n.x - sim.x) > 1 ? 'crash_side' : 'crash_full', 'crash', { vol: 0.7 }); after(0.25, () => audio.play('gostan')); haptic('crash'); feel.hitStop(0.09); shake = 0.8; ui.line(3, () => ui.big(line(COPY.TRIP.hit), pick(COPY.LINES.gostan), false, 3.6), 3.6); after(0.3, () => smoke.burst(sim?.x || 0, 1.2, 1.4, ['#8f8791', '#cfc4c4'], 6)); smoke.burst(sim.x, 0.9, -1.8, ['#fff', '#ffc93c', '#e8392b'], 14); sig = 0; ui.sig(0); break;
      case 'coin': { const big = e.item?.kind === 'big'; sfx(big ? 'coin_big' : 'coin', 'click', { row: e.row }); effects.coinPop?.(e.item ? e.item.x : sim.x, 1, e.item ? sim.S - e.item.S : 0, big); if (big) haptic('pick'); if (e.row === 20) ui.line(1, () => ui.bubble(line(COPY.LINES.coins), atMe)); break; }
      case 'rush': sfx(e.on ? 'rush' : 'rush_end', 'click'); audio.rush?.(e.on); if (e.on) after(1.2, () => { if (state === 'run') ui.line(2, () => ui.big(line(COPY.LINES.rush), '', true)); }); break;
      case 'skipped': sfx('skipped', 'gostan'); if (COPY.LINES.skipfood) ui.line(2, () => ui.bubble(line(COPY.LINES.skipfood), atMe)); break;
      case 'low': if (e.on) { sfx('low', 'gostan', { vol: 0.5 }); ui.line(3, () => ui.big(line(COPY.LINES.low || ['I havent eaten gok!']))); } break;
      case 'stop': sig = -1; ui.sig(-1); sigOff = 0; ui.clear(); audio.play('beep', { vol: 0.5 }); after(0.25, () => audio.play('stall_in')); document.body.classList.add('eating'); meal?.dispose(); meal = createEatScene({ scene, camera, car, avatar, look: me, stop: e.stop, stall: street.stops.sets.find(([s]) => s === e.stop)?.[1], secs: EAT, on: (w) => atStall(w, e.stop), puff: (x, y, z) => { for (let i = 0; i < 9; i++) smoke.puff(x, y, z, { size: 0.7, life: 0.5, spread: 0.5 }); } }); break;
      case 'turn': { const k = e.j.type === 'hairpin' ? 'hairpin' : e.j.ring ? 'round' : 'turn'; if (!turnSaid.has(k)) ui.line(1, () => { turnSaid.add(k); ui.bubble(pick(COPY.LINES.turn[k]), atMe); }); } break;
      case 'corner': sfx('signal', 'blink', { vol: 0.9 }); haptic('lane'); { let seen = 0; try { seen = +(store?.getItem('penang-drift-turn') || 0); store?.setItem('penang-drift-turn', seen + 1); } catch {} if (seen < 2) ui.line(3, () => ui.hint(coarse ? COPY.UI.teachTurnTouch : COPY.UI.teachTurnKeys), 4); } break;
      case 'steer': sfx('coin', 'click'); haptic('pick'); sig = e.turn.dir; sigT = 0; ui.sig(sig); sigOff = 0; break; // the signal goes on by itself, everybody can see where you are going
      case 'turned': sigOff = 0.9; audio.play('screech', { vol: 0.25 }); for (const s of [-0.75, 0.75]) for (let i = 0; i < 5; i++) smoke.puff(sim.x + s, 0.15, 1.5, { size: 0.6, life: 0.5, vx: -e.turn.dir * 1.5 }); break;
      case 'rough': rough = 5; if (!roughSaid) { roughSaid = true; ui.line(2, () => ui.bubble(pick(COPY.LINES.rough), atMe)); } break;
      case 'eat': haptic('pick'); ui.clear(true); ui.skip(true, coarse); ui.eat({ ...e.stop, food: e.food, energy: Math.round(e.gain ?? e.stop.energy) }); break; // the sounds and words come from the scene: atStall
      case 'power': if (e.on) break; haptic('pick'); ui.used(); break;
      case 'go': ui.skip(false); if (sim.powers.length) after(0.5, () => sfx('coin_big', 'read')); sig = 0; ui.sig(0); audio.play('stall_go'); audio.play('rev', { vol: 0.6 }); after(0.2, () => { document.body.classList.remove('eating'); if (state === 'run') ui.clear(); }); break;
      case 'boost': if (e.on && e.id === 'turbo') { sfx('turbo', 'rev'); feel.punch(1); } if (e.on && e.id === 'horn') { let seen = 0; try { seen = +(store?.getItem('penang-drift-horn') || 0); store?.setItem('penang-drift-horn', seen + 1); } catch {} if (seen < 2) after(0.6, () => { if (state === 'run') ui.line(3, () => ui.hint(coarse ? COPY.UI.superTouch : COPY.UI.superKeys), 5); }); } break;
      case 'stage': { if (sim.time < 0.5) break; const s = stageAt(sim.S + 1), c = COPY.STAGE[s.stage.zone]; audio.play('stage'); const was = stageAt(sim.S - 9).stage.zone; if (c && was !== s.stage.zone) ui.line(2.6, () => { if (stageAt(sim.S - 130).stage.zone !== s.stage.zone) ui.area(s.stage.zone, c); }); break; }
      case 'set': if (e.phase === 'end' && e.clean) { audio.play('newbest', { vol: 0.6 }); ui.line(1, () => ui.big(pick(COPY.LINES.set), '', true)); } break;
      case 'split': audio.play('motor', { pan: pan(n), vol: 0.5 }); break;
      case 'parking': sig = -1; ui.sig(-1); sigOff = 0; audio.play('stage'); ui.clear(); break;
      case 'arrive': arrived(); break;
      case 'over': lost(e); break;
    }
  }
  const atHead = (o) => { const h = meal?.head(_v); return h ? proj(o, h.x, h.y, h.z) : null; };
  function atStall(what, stop) { // each sound and word at the moment it belongs to
    if (what === 'door_open') sfx('door_open', 'click'); else if (what === 'door') sfx('door', 'click'); else if (what === 'seat') sfx('seat', 'click'); else if (what === 'order') { audio.play('stall_eat'); ui.bubble(`${FOODS[stop.food]?.name || stop.sign}!`, atHead, 1.35); }
    else if (what === 'cook') sfx(['kopi', 'nutmeg', 'cendol', 'icekacang', 'durianice'].includes(stop.food) ? 'cup' : 'wok', 'click'); else if (what === 'bite') sfx('eat', 'kopi');
    else if (what === 'yum') { audio.play('read', { combo: 6 }); const h = meal?.head(_v); if (h) smoke.burst(h.x, h.y - 0.1, h.z, ['#ffc93c', '#fff', '#e8392b', '#2e9d6a'], 10); ui.bubble(line(COPY.LINES.food || COPY.LINES.kopi), atHead, 1.3); }
  }
  // You never turned: the car goes straight on into the barrier while the road bends away. Things stand on the road by its own count of metres, so work out where 'straight on' is on it
  let slide = null; const _p = {}, _n = {};
  function startSlide(t) { const w = wallOf(t.j, t.c), p = walk(t.j.arcs, t.c.s, {}); slide = { j: t.j, p, s0: t.c.s, run: 0, v: Math.max(12, sim.v), end: Math.max(3, w.d - 2.35), hit: false, cop: -16 };
    const S = Math.sin(p.h), C = Math.cos(p.h); if (t.j.type === 'hairpin') for (let f = 2; f < slide.end; f += 0.25) if (near(t.j, p.x + f * S + sim.x * C, p.z - f * C + sim.x * S, t.c.s, t.c.s + 30, 0.5).d > 4.1) { slide.end = f; break; } // the rail on the outside stops you
    for (const n of sim.npcs) { if (n.dead || n.d < -2 || n.d > 60) continue; const q = walk(t.j.arcs, sim.S + n.d - t.j.S0, {}), X = q.x + n.x * Math.cos(q.h) - p.x, Z = q.z + n.x * Math.sin(q.h) - p.z, f = X * S - Z * C, a = X * C + Z * S; if (f > 1 && Math.abs(a - sim.x) < 2.6) slide.end = Math.max(0.5, Math.min(slide.end, f - 4)); } } // somebody waits in the way: you stop at him
  function straight(o, run, x, yaw = 0) { // run metres on from the last moment, x across. Behind that point it is just the road
    if (run <= 0 || !slide) { o.position.x = x; o.position.z = -run; return; } const { p, j, s0 } = slide, S = Math.sin(p.h), C = Math.cos(p.h), q = near(j, p.x + run * S + x * C, p.z - run * C + x * S, s0, s0 + Math.max(4, run * 1.25), 0.5); walk(j.arcs, q.s, _n);
    o.position.x = q.x; o.position.z = -(q.s - s0); o.rotation.y = yaw + (_n.h - p.h); }
  function intoWall(o) { // the road went one way, you went the other
    startSlide(o.turn); const P = COPY.POLICE, L = COPY.LINES; audio.play('screech', { vol: 0.8 }); after(0.15, () => ui.bubble(pick(L.wall), atMe, 1.5)); const T = slide.end / slide.v;
    after(T, () => { slide.hit = true; const x = car.position.x, z = car.position.z; crash = crashStart({ x: sim.x, vx: 0, v: sim.v, dx: 0, dz: 1, model: 'lorry', kind: 'crash' }); crashWith = null; sfx('crash_full', 'crash'); haptic('crash'); feel.hitStop(0.12); shake = 1.2; smoke.burst(x, 0.9, z - 1.8, ['#fff', '#ffc93c', '#e8392b', '#ff9a3c'], 26); for (let i = 0; i < 10; i++) smoke.puff(x, 0.8, z - 1.6, { size: 1.1, life: 1, color: '#d8ccc8' }); });
    after(T + 0.5, () => audio.siren?.(true)); after(T + 0.7, () => { police ||= addPolice(); if (police) { police.position.y = 0; police.visible = true; } });
    after(T + 0.9, () => { document.body.classList.add('wasted'); sfx('wasted', 'caught'); ui.wasted(P.title || 'WASTED!'); }); after(T + 1.9, () => ui.bubble(pick(P.officer.filter((t) => !/hand/i.test(t))), (q) => proj(q, police ? police.position.x : 0, 2.7, police ? police.position.z : 0), 1.7)); return T;
  }
  let police = null; // time of day follows the player's own clock until they choose
  const hr = new Date().getHours(); let tod; const setTime = (k) => { tod = k; street.setTime?.(k); }; setTime(hr >= 6 && hr < 11 ? 'morning' : hr >= 11 && hr < 17 ? 'noon' : hr >= 17 && hr < 20 ? 'evening' : 'night'); const addPolice = () => { const g = VEH.makePolice?.(); if (g) scene.add(g); return g; };
  const last = new Map();
  function lost(o) {
    if (!only) last.set(trip.dest, Math.max(last.get(trip.dest) || 0, sim.S / trip.total));
    audio.hungry?.(0); audio.rush?.(false); state = 'dying'; endT = 0; ui.calm(); ui.clear(); audio.engine(0, false); const practice = !!only, r = practice ? { won: false, dest: trip.dest, progress: 0, unlocked: [] } : meta.finish(sim); endInfo = { o, r }; haptic('crash');
    if (o.habit === 'wall') { const T = intoWall(o); after(T + 3.6, () => { state = 'over'; audio.siren?.(false); ui.clear(); ui.screen(null); ui.result(o, r, sim, { practice, signals, fails: 0, title: COPY.POLICE.title, sub: line(COPY.LINES.wallEnd) }); audio.music('over'); }); return; }
    if (o.cause === 'uncle') { uncleZ = Math.min(uncleZ, 6); if (o.n && o.n.model !== 'person') smash(o.n, o.soft ? undefined : 'final'); sfx(o.soft ? 'crash_light' : 'crash_full', 'crash'); feel.hitStop(0.08); shake = 0.9; smoke.burst(sim.x, 0.9, -1.8, ['#fff', '#ffc93c', '#e8392b'], 16); after(0.5, () => { audio.play('caught'); shake = 0.7; ui.bubble(pick(COPY.UNCLE.caught), atUncle, 2.8); }); }
    else if (o.cause === 'crash') { smash(o.n, 'final'); sfx('crash_full', 'crash'); shake = 1.1; spin = (o.n.x - sim.x || Math.random() - 0.5) > 0 ? 1 : -1; smoke.burst(sim.x, 0.9, -1.8, ['#fff', '#ffc93c', '#e8392b', '#ff9a3c'], 26); for (let i = 0; i < 10; i++) smoke.puff(sim.x, 0.7, -1.7, { size: 1.1, life: 1, color: '#d8ccc8' }); after(0.45, () => ui.bubble(pick(COPY.UNCLE.caught), atUncle, 2.6)); }
    else if (o.cause === 'police') { // nobody is hurt: they sit on the road and scold you while the police arrive
      const P = COPY.POLICE || {}; audio.play('screech', { vol: 0.6 }); shake = 0.6; feel.hitStop(0.1); audio.siren?.(true); smoke.burst(sim.x, 0.6, -1.8, ['#fff', '#ffe28a'], 10);
      after(0.4, () => ui.bubble(pick((o.habit === 'stroll' ? P.walker : o.habit === 'fly' ? P.fly : P.person) || ['Eh! My hand is up!']), atCar(o.n), 1.6)); after(1.1, () => { police ||= addPolice(); if (police) { uncleZ = 14; police.visible = true; police.position.set(sim.x > 1 ? sim.x - 3.6 : sim.x + 3.6, 0, 16); } });
      after(1.7, () => { document.body.classList.add('wasted'); sfx('wasted', 'caught'); ui.wasted(P.title || 'WASTED!'); }); after(2.6, () => ui.bubble(pick((P.officer || ['Licence, please.']).filter((t) => o.habit !== 'fly' || !/hand/i.test(t))), (q) => proj(q, police ? police.position.x : 0, 2.7, police ? police.position.z : 0), 1.7));
      after(4.4, () => { state = 'over'; audio.siren?.(false); ui.clear(); ui.screen(null); ui.result(o, r, sim, { practice, signals, fails: (meta.ease?.(trip.dest) || 0) * 3, title: P.title || 'WASTED!', sub: line((o.habit === 'stroll' ? P.walkerLines : o.habit === 'fly' ? P.flyLines : P.lines) || ['Police come liao.']) }); audio.music('over'); }); return;
    } else if (o.cause === 'empty') { audio.play('gostan'); for (let i = 0; i < 12; i++) after(i * 0.1, () => smoke.puff(sim.x, 1, -1.6, { size: 0.9, life: 1.1, color: '#8d8790' })); after(0.3, () => ui.bubble(line(COPY.LINES.low), atMe, 2.4)); }
    else { audio.play('bump'); shake = 0.5; after(0.35, () => { audio.play('caught'); shake = 0.9; ui.bubble(pick(COPY.UNCLE.caught), atUncle, 2.6); }); }
    after(o.cause === 'uncle' ? 3.4 : 2.6, () => { state = 'over'; ui.clear(); ui.screen(null); ui.result(o, r, sim, { practice, signals, fails: (meta.ease?.(trip.dest) || 0) * 3, title: practice ? pick(COPY.HABIT[o.habit]?.dead || COPY.HABIT.block.dead) : line(COPY.TRIP.fail), sub: o.cause === 'uncle' ? pick(COPY.UNCLE.caught) : o.cause === 'empty' ? line(COPY.LINES.low) : practice ? '' : pick(COPY.HABIT[o.habit]?.dead || COPY.HABIT.block.dead) }); audio.music('over'); });
  }
  function arrived() { // out of the car, wave, neighbours cheer
    audio.hungry?.(0); audio.rush?.(false); state = 'arrived'; endT = 0; sig = 0; ui.calm(); ui.clear(); ui.screen(null); audio.engine(0, false); sfx('win', 'newbest'); after(0.5, () => sfx('cheer', 'read')); haptic('read'); const practice = !!only, r = practice ? { won: true, dest: trip.dest, progress: 1, unlocked: [] } : meta.finish(sim); endInfo = { o: null, r };
    ui.big(line(COPY.TRIP.win), '', true); avatar.visible = true; avatar.position.set(car.position.x + 2.3, 0, 1.6); avatar.rotation.set(0, 0, 0); avatar.scale.setScalar(1.15);
    for (let i = 0; i < 5; i++) after(i * 0.35, () => { if (!i) effects.arrive(car.position, sim.S); smoke.burst(car.position.x + (Math.random() - 0.5) * 5, 2 + Math.random() * 1.5, -1, ['#ffc93c', '#e8392b', '#fff', '#2e9d6a', '#3f9ed6'], 16); });
    const says = COPY.DEST[trip.dest]?.arrive || []; after(1.3, () => { ui.bubble(pick(says), (o) => proj(o, car.position.x, 1.95, 0), 99); });
    after(4.4, () => { state = 'over'; ui.clear(); if (r.opened || r.areaOpened) after(0.5, () => sfx('unlock', 'newbest')); if (r.areaOpened && COPY.LINES.area) after(1.6, () => sfx('cheer', 'read')); last.delete(trip.dest); ui.result(null, r, sim, { practice, signals, title: practice ? (COPY.UI.practiceDone || 'Practice done!') : line(COPY.TRIP.win), sub: practice || r.opened ? '' : pick(says) }); });
  }

  // ---- frame
  let idleT = 0, idleI = Math.floor(Math.random() * 50);
  function advance(dt) { // rules
    if (hurry > 0) { hurry -= dt; dt *= 0.35; }
    const n = Math.max(1, Math.ceil(dt * 60 - 0.01)); for (let i = 0; i < n && state === 'run'; i++) { sim.step(dt / n); const ev = sim.events.splice(0); for (const e of ev) onEvent(e); }
  }
  const ride = carStart(), rideIn = { x: 0, vx: 0, v: 0, brake: false, low: false }; let crash = null, crashWith; const smash = (n, kind) => { crash = crashStart({ x: sim.x, vx: sim.vx, v: sim.v, dx: n ? n.x - sim.x : 0, dz: n ? n.d : 1, model: n?.model, side: !!n && Math.abs(n.x - sim.x) > 1, kind }); crashWith = n && pool.live?.get(n.id); };
  const homeO = {}; let worldT = 0;
  const eye = new THREE.Vector3(), _v = new THREE.Vector3();
  let lesson = 9; const TEACH = [[25, COPY.UI.teachMoveTouch, COPY.UI.teachMoveKeys], [170, COPY.UI.teachHornTouch, COPY.UI.teachHornKeys], [330, COPY.UI.teachBrakeTouch, COPY.UI.teachBrakeKeys]], coarse = matchMedia('(pointer: coarse)').matches;
  function teach() { const k = TEACH[lesson]; if (k && !sim.stopping && sim.S > k[0] && ui.free) { ui.line(3, () => ui.hint(k[coarse ? 1 : 2]), 5); lesson++; } } // one thing at a time, on the very first trip
  function foodSign() { // next food stop on this trip, and what happens when you drive past it
    if (only) { ui.foodAhead(null); street.stopGlow?.(false); return; }
    const must = !!sim.mustEat, secs = sim.tank?.() ?? 0, f = (trip.stops || []).find((k) => k.S > sim.S - 6 && k.S - sim.S < (must ? 480 : 320)), on = f && !sim.stopping && f.S > sim.S;
    ui.foodAhead(on ? f : null, f ? f.S - sim.S : 0, { must, secs, more: !!f && (trip.stops || []).some((k) => k.S > f.S && k.S < sim.dryAt()) }); street.stopGlow?.(!!f && sim.lane === 0);
    if (on && must && warned !== f && f.S - sim.S < 260) { warned = f; sfx('hungry', 'gostan'); if (COPY.LINES.hungry) ui.line(3, () => ui.bubble(line(COPY.LINES.hungry), atMe, 2.8), 2.8); }
    audio.hungry?.(must && !sim.stopping ? clamp(1 - secs / 25, 0, 1) : 0);
  }
  function draw(dt) {
    if (meal) camera.fov = meal.fov; time += dt; if (police?.visible) { const k = Math.min(1, dt * 3.2); if (slide) { slide.cop += (slide.run - 0.6 - slide.cop) * k; straight(police, slide.cop, sim.x > 1 ? sim.x - 3.6 : sim.x + 3.6); } else { police.position.z += (-1.2 - police.position.z) * k; police.rotation.y = 0; } police.userData.flash?.(time); if (police.userData.officer) police.userData.officer.visible = slide ? slide.run - slide.cop < 2.2 : police.position.z < 0.4; } for (let i = q.length - 1; i >= 0; i--) if ((q[i].t -= dt) <= 0) q.splice(i, 1)[0].f();
    const live = !!sim, S = live ? sim.S : menuS, v = live ? (state === 'run' ? sim.v : 0) : 0, x = live ? sim.x : 0, still = state === 'menu' || state === 'cast' || state === 'map' || state === 'garage' || state === 'intro' || state === 'arrived' || state === 'over', vx = state === 'run' ? sim.vx : 0;
    follow(S); // the road takes its real shape for this frame
    st = street.update(S, time) || stageAt(S); life.update(S, time, dt, x, state === 'run' && !meal); const night = street.night || 0; const flyer = state === 'run' && sim ? sim.npcs.filter((n) => n.role === 'fly' && !n.off && !n.hit && n.T > -0.2).sort((a, b) => a.T - b.T)[0] : null; effects.fly(dt, flyer); ui.fly(flyer && flyer.T > 0 ? flyer : null); effects.update(dt, time, S, street, st, live && state === 'run' ? clamp((sim.v - 16) / 20, 0, 1) : 0, W / H);
    const tier = live && state !== 'intro' ? st.stage.tier : state === 'map' ? 'map' : 'menu'; if (st.stage.zone !== zoneNow) audio.ambience?.(zoneNow = st.stage.zone); if (tier !== tierNow && (state === 'run' || !live)) { tierNow = tier; audio.music(tier); }
    // my car: the nose swings with the slide and overshoots a little, that's the drift
    yawV += ((-vx * 0.034 - yaw) * 190 - yawV * 15) * dt; yaw = clamp(yaw + yawV * dt, -0.75, 0.75); hop = Math.max(0, hop - dt);
    const rumble = v > 2 ? Math.sin(time * 38) * 0.008 : 0; if (state !== 'intro') car.position.set(x, hop > 0 ? Math.sin((hop / 0.2) * Math.PI) * 0.12 : live && sim.rough ? jolt(sim.S) * 0.13 : rumble, 0); if (state !== 'intro') { car.rotation.y = yaw; car.rotation.x = live && sim.rough ? Math.cos(sim.S * JOLT) * 0.03 : 0; } if (live && sim.rough && state === 'run') { const w = Math.floor((sim.S * JOLT) / Math.PI); if (w !== rough) { rough = w; audio.play('rough'); } } car.visible = true;
    if (slide) { if (!slide.hit) slide.run = Math.min(slide.end, slide.run + slide.v * dt); straight(car, slide.run, x, yaw); if (slide.run < slide.end) for (const s of [-0.7, 0.7]) if (Math.random() < dt * 60) smoke.puff(car.position.x + s, 0.15, car.position.z + 1.5, { size: 0.6, life: 0.6 }); if (slide.hit && Math.random() < dt * 14) smoke.puff(car.position.x, 1.1, car.position.z - 1.4, { size: 0.7, life: 0.9, color: '#cfc4c4', vy: 2.2 }); }
    if (state === 'dying' || state === 'over') { endT += dt; if (endInfo?.o?.cause === 'crash') { if (Math.random() < dt * 14) smoke.puff(x, 1.1, -0.6, { size: 0.7, life: 0.9, color: '#cfc4c4', vy: 2.2 }); } }
    const gost = live && sim.gostanT > 0, hz = gost || (live && sim.invul > 0 && !sim.stopping && !sim.parking); if (sig && state === 'run') { if (sigT <= 0) { sigT = 0.62; sfx('signal', 'blink', { vol: 0.5 }); } sigT -= dt; if (sigOff > 0 && (sigOff -= dt) <= 0) { sig = 0; ui.sig(0); } } if (state !== 'intro') car.lights(hz || state === 'arrived' ? 2 : sig, live && (sim.brakeT > 0 || state === 'dying'), gost, time); if (car.beam) car.beam.visible = night > 0.3; if (hurt && !(sim?.invul > 0)) hurt = false;
    if (state === 'run' && Math.abs(vx) > 7) for (const s of [-0.75, 0.75]) if (Math.random() < dt * 55) smoke.puff(x + s, 0.15, 1.5, { size: 0.55, life: 0.5, vx: -vx * 0.12 }); if (state === 'run' && Math.random() < dt * 4) smoke.puff(x - 0.5, 0.3, 1.9, { size: 0.25, life: 0.35, color: '#c9bfc4' });
    if (state === 'run' && sim.low && Math.random() < dt * 9) smoke.puff(x + 0.3, 1.1, -1.6, { size: 0.6, life: 0.8, color: '#6f6670', vy: 1.8 }); if (state === 'run' && sim.boosts?.turbo > 0) for (const s of [-0.45, 0.45]) if (Math.random() < dt * 50) smoke.puff(x + s, 0.4, 2, { size: 0.4, life: 0.3, color: Math.random() < 0.5 ? '#ffc93c' : '#ff7a3c' });
    // uncle
    const near = live && state !== 'intro' && !sim.parking && !sim.won ? (state === 'dying' || state === 'over' ? 2.9 : sim.uncleT > 0 ? (sim.uncleArmed ? 4.1 : 4.9) : 11) : 11; uncleZ = damp(uncleZ, near, near < uncleZ ? 6 : 1.6, dt); uncle.position.set(damp(uncle.position.x, x + (endInfo ? (x > 1 ? -1.7 : 1.7) : Math.sin(time * 1.3) * 0.7 + (x > 1 ? -0.9 : 0.9)), 5, dt), 0, uncleZ); uncle.rotation.y = Math.sin(time * 2) * 0.08; if (slide) uncleZ = Math.min(uncleZ, 6); uncle.body.rotation.z = Math.sin(time * 2.6) * 0.07; uncle.visible = uncleZ < 10; if (uncle.arm) uncle.arm.rotation.x = endInfo && endT > 0.3 && endT < 0.6 ? -1.6 : Math.sin(time * 9) * 0.35 - 0.1; uncle.lights(0, false, false, time);
    // traffic
    if (live && state !== 'intro') coins.update(sim.items, sim.S, time, { x, rush: sim.rush || 0 });
    if (live) {
      const ids = new Set(); for (const n of sim.npcs) { if (n.d > 130 || n.d === 999 || meal?.hides(n)) continue; ids.add(n.id); if (n.role === 'fly' && n.acted && !n.byGone && !n.hit && n.T < 0.15) { n.byGone = true; sfx('fly_by', 'motor', { pan: pan(n) }); } const o = pool.get(n, sim), st2 = n.startle > 0 ? Math.abs(Math.sin(n.startle * 18)) * 0.28 : 0; const bad = trip.bumps?.some((b) => sim.S + n.d > b.S && sim.S + n.d < b.S + b.len); o.position.set(n.x, (n.y || 0) + st2 + (bad && n.model !== 'person' ? jolt(sim.S + n.d) * 0.1 : 0), -n.d); o.rotation.y = -n.yaw; o.body.rotation.z = n.roll; o.lights(n.startle > 0 ? 2 : n.blink, n.brake || n.startle > 0, n.rev, time + n.id * 0.13);
        if (n.model === 'person') o.scale.setScalar(1.25); if (o.beam) o.beam.visible = night > 0.3 || n.role === 'gas'; if (state === 'run') { if (n.role === 'gas' && (n.state === 'surge' || n.state === 'hold') && Math.random() < dt * (n.state === 'surge' ? 70 : 18)) smoke.puff(n.x - 0.4, 0.35, -n.d + 2.2, { size: 0.7, life: 0.6, color: '#8f8791' }); if (Math.abs(n.yaw) > 0.12 && n.model !== 'moto' && n.model !== 'bicycle' && n.role === 'cut' && Math.random() < dt * 40) smoke.puff(n.x + Math.sign(n.yaw) * 0.7, 0.2, -n.d + 1.6, { size: 0.6, life: 0.45 }); if (n.rev && !n.beepT) n.beepT = 0; if (n.rev && (n.beepT -= dt) <= 0) { n.beepT = 0.34; audio.play('beep', { pan: pan(n), vol: 0.6 }); } } }
      pool.sweep(ids, trip.legs); minds.update(sim, sim.boosts?.minds > 0 && state === 'run'); if (state === 'run') { ui.hud(sim, st); { const t = sim.corner; if (t && !sim.stopping) { t.span ??= Math.max(1, t.at - sim.S); ui.turn(t, clamp((t.at - sim.S) / t.span, 0, 1), coarse); } else ui.turn(null); } foodSign(); teach(); audio.engine(clamp((sim.v - 12) / 34, 0, 1), true); audio.traffic?.(sim.npcs, sim.x); audio.setIntensity(clamp(st.progress * 0.6 + (sim.uncleT > 0 && sim.uncleArmed ? 0.4 : 0), 0, 1)); if (!only && !almost && st.toGo < 420 && st.toGo > 120) { almost = true; ui.line(2, () => ui.big(line(COPY.TRIP.almost), '', true)); } }
          pin.visible = !only && trip.total - sim.S < 150 && !sim.won; if (pin.visible) { pin.position.set(-6.1, state === 'arrived' ? 3.4 : 2.4, sim.S - trip.total); pin.userData.bob?.(time); }
    } else if (state === 'menu' && (idleT -= dt) <= 0) { idleT = 5; ui.idle(COPY.LINES.idle[idleI++ % COPY.LINES.idle.length]); }
    if (state === 'cast' || state === 'arrived') { if (state === 'cast') { avatar.visible = true; avatar.position.set(0, 0, 3.2); avatar.scale.setScalar(1); avatar.rotation.y = Math.sin(time * 0.7) * 0.35; } if (state === 'arrived') (avatar.userData.cheer || avatar.userData.wave)?.(time); else if (time % 4 < 1.5) avatar.userData.wave?.(time); } else if (!live) avatar.visible = false;
    smoke.update(dt, v);
    if (state === 'menu') { avatar.visible = true; avatar.position.set(W <= H ? -1.18 : H < 521 ? -0.55 : -1.6, 0, 2.7); avatar.scale.setScalar(1.22); avatar.rotation.y = 0.12 + Math.sin(time * 0.7) * 0.12; if (time % 5 < 1.7) avatar.userData.wave?.(time); else avatar.userData.idle?.(time); }
    // camera: low and close on wide screens, higher and further back on tall phones
    if (state !== 'intro') { rideIn.x = x; rideIn.vx = vx; rideIn.v = v; rideIn.brake = !!(live && state === 'run' && sim.brakeT > 0) || state === 'dying'; rideIn.low = !!(live && sim.low); carStep(ride, dt, rideIn, car); }
    if (car.driver) car.driver.visible = state !== 'menu' && state !== 'cast' && state !== 'garage' && state !== 'arrived' && !(state === 'over' && endInfo?.r.won); // they are standing next to it
    if (state === 'menu') { car.position.set(W > H && H < 521 ? 2.1 : 0.95, 0, 0); car.rotation.set(0, Math.PI - 0.62, 0); }
    if (state === 'garage') { spinT += dt; car.position.set(0, hop > 0 ? Math.sin((hop / 0.2) * Math.PI) * 0.14 : 0, 0); car.rotation.set(0, Math.PI - 0.62 + (calm ? 0 : Math.sin(spinT * 0.55) * 1.15), 0); } // turns to show the face, then the back
    if (crash && crashStep(crash, dt, car, crashWith)) crash = null;
    if ((worldT -= dt) <= 0) { worldT = 0.25; audio.world?.({ time: tod, zone: state === 'map' ? null : st.stage.zone, speed: live && state === 'run' ? sim.v : 0, night, low: !!(live && sim.low) }); }
    if (state === 'intro' && intro) { const t0 = introT; introT += dt; for (const [at, s] of CUES) if (t0 < at && introT >= at) sfx(s, 'click'); if (intro.update(introT)) go(); }
    else {
      const menuK = live ? 0 : 1, sp = live ? clamp((sim.cruise - 18) / 18, 0, 1) : 0, ty = 4.3 + tall * 2.1 - menuK * (1.0 + tall * 0.6), tz = 8.0 + tall * 2.3 + menuK * 0.4;
      cam.x = damp(cam.x, x * (0.62 + tall * 0.14) + menuK * Math.sin(time * 0.3) * 1.6, 9, dt); cam.y = damp(cam.y, ty, 3, dt); cam.z = damp(cam.z, tz, 3, dt); shake = Math.max(0, shake - dt * 1.9); const k = calm ? 0 : shake * shake * 0.35;
      camera.position.set(cam.x + Math.sin(time * 71) * k, cam.y + Math.sin(time * 83) * k, cam.z); eye.set(cam.x * 0.82, 1.1 + tall * 0.5 - menuK * (0.6 + tall * 2.2), -9 - tall * 3); if (live) { const w = place(0, 17); if (!slide) eye.x += clamp(w.x * 0.62, -5.5, 5.5); else { const e = Math.min(1, slide.run / 12); eye.x += clamp(w.x * 0.62, -5.5, 5.5) * (1 - e); camera.position.z -= slide.run * 0.8; eye.z -= slide.run * 0.8; } } let fov = 56 + tall * 13 + sp * 7 + (live && sim.gostanT > 0 ? -5 : 0);
      if (state === 'cast') { const side = W > H; camera.position.set(side ? 1.15 : 0, 1.35, side ? 6.9 : 8.6); eye.set(side ? 1.15 : 0, side ? 0.85 : -0.15, 3.2); fov = side ? 42 : 44; } // the person fills the part the panel leaves free
      if (state === 'menu') { // low and close, the car's face and yours, shophouses rising behind
        const side = W > H, sway = calm ? 0 : Math.sin(time * 0.35) * 0.35; camera.position.set(sway + (side ? -0.2 : 0), side ? 1.7 : 1.75, side ? 10.6 : 12.6); eye.set(sway * 0.4, side ? 1.15 : 2.15, 0); fov = side ? 44 : 46; }
      if (state === 'garage') { camera.position.set(0, 1.0 + 1.7 * stage, 8.6 * stage); eye.set(0, 0.85, 0); fov = 40; }
      if (state === 'arrived' || (state === 'over' && endInfo?.r.won)) { const e = 1 - (1 - Math.min(1, endT / 1.4)) ** 3; endT += dt; camera.position.lerp(_v.set(x + 3.6, 2.9 + tall * 1.2, 9.5 + tall * 3), e); eye.lerp(_v.set(x - 1.2, 2.2, -4), e); }
      camera.lookAt(eye); camera.rotation.z += clamp(-vx * 0.0011, -0.03, 0.03); if (Math.abs(fov - camera.fov) > 0.05) { camera.fov = still && state !== 'arrived' && state !== 'over' ? fov : damp(camera.fov, fov, 4, dt); camera.updateProjectionMatrix(); } feel.apply(camera);
    }
    if (meal?.update(dt, { left: sim?.stopping ? sim.stopping.S - sim.S : 0, from: sim?.stopFrom, v: sim?.stopV, eatT: sim?.stopping ? sim.eatT : null, S: sim?.S })) meal = null;
    camera.updateMatrixWorld(); if (state === 'menu') ui.homeAt(proj(homeO, avatar.position.x, 2.05, 2.7) || homeO, W);
    street.root.updateMatrixWorld?.(); look.render(dt, { night, speed: live ? clamp((sim.cruise - 18) / 18, 0, 1) : 0 }); ui.tick(dt, proj, W, H);
  }
  let lastT = 0, slow = 0, good = 0, acc = 0, frames = 0; const fpsLog = [];
  function frame(t) {
    requestAnimationFrame(frame); const raw = (t - lastT) / 1000; lastT = t; if (frozen) return; const dt = clamp(raw, 0.001, 0.05);
    if (raw < 0.25) { acc += raw; if (fpsLog.length < 6000) fpsLog.push(raw * 1000); if (++frames === 50) { const ms = (acc / 50) * 1000; if (ms > 21 && time > 2) slow++; else slow = Math.max(0, slow - 0.5); if (slow >= 2 && quality > 0 && !DEV) { slow = 0; setQuality(quality - 1); } acc = frames = 0; } }
const g = feel.time(dt); if (state === 'run') advance(g); draw(state === 'pause' ? 0.0001 : state === 'dying' && endT < 0.35 ? g * 0.55 : g);
  }
  let frozen = false;
  setQuality(quality); toMenu();
  // compile shaders and upload every texture up front so the first run doesn't stutter
  for (const m of ['hatch', 'sedan', 'mpv', 'van', 'lorry', 'bus', 'trishaw', 'moto', 'flymoto', 'bicycle', 'person']) if (DIM[m]) { const n = { id: -1 - Math.random(), model: m, tint: 0 }; pool.get(n).position.set(0, -50, -20); }
  if ((police = addPolice())) { police.position.set(0, -50, -20); police.visible = false; }
  const all = []; scene.traverse((o) => { if (o.material) for (const k of ['map', 'emissiveMap']) if (o.material[k]) renderer.initTexture(o.material[k]); if (!o.visible) { all.push(o); o.visible = true; } }); renderer.compile(scene, camera); draw(0.001); all.forEach((o) => { o.visible = false; }); pool.sweep(new Set());
  requestAnimationFrame((t) => { lastT = t; frame(t); });

  if (DEV) { // used by tools/shot.mjs and the tester only
    const bot = { seen: new Map(), next: 0 };
    const drive = () => { if (!sim || sim.over || sim.stopping || sim.parking) return; if (sim.corner && !sim.corner.done) { if (sim.S > sim.corner.at - sim.corner.span * 0.7) sim.move(sim.corner.dir); return; } const fs = sim.nextStop?.(), fp = sim.patterns.find((k) => !k.done && sim.F < k.exit); if (fs && fs.S - sim.S < 110 && sim.lane > 0 && sim.time > bot.next && (!fp || sim.roadAt(fp.contact) > fs.S)) { sim.move(-1); bot.next = sim.time + 0.2; return; } for (const p of sim.patterns) if (p.revealed && !bot.seen.has(p.id) && (p.contact - sim.F) / sim.cN < 4) bot.seen.set(p.id, sim.time); const p = sim.patterns.find((k) => !k.done && sim.F < k.exit); if (!p || (p.contact - sim.F) / sim.cN > 4) return; if (sim.time - (bot.seen.get(p.id) ?? 1e9) < 0.2 || !p.safe.length || p.safe.includes(sim.lane) || sim.time < bot.next) return; const g = p.safe.reduce((a, b) => (Math.abs(b - sim.lane) < Math.abs(a - sim.lane) ? b : a)), d = Math.sign(g - sim.lane); if (sim.npcs.some((n) => !n.free && Math.abs(n.d) < n.hl + 2.6 && Math.abs(n.x - LX[sim.lane + d]) < 1.75)) return; sim.move(d); bot.next = sim.time + 0.12; };
    const api = { get sim() { return sim; }, get state() { return state; }, get quality() { return quality; }, get fps() { return fpsLog; }, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures }), drive, act, meta, bot,
      get trip() { return trip; }, get meal() { return meal; }, setQuality, begin(d, scene1) { dest = d; begin(null, scene1); }, get signals() { return signals; }, get sig() { return sig; },
      shot(o) { // draws one exact moment without waiting for real time
        frozen = true; if (o.time) { setTime(o.time); } if (o.q) setQuality(+o.q); if (o.car) setCar(o.car); if (o.cast) { meta.setCast(o.cast); dress(); } dest = o.dest || DESTS[0].id; const run = (n) => { for (let i = 0; i < n; i++) draw(1 / 60); };
        const s = { menu: toMenu, cast: toCast, map: toMap }[o.screen]; if (s) { s(); if (o.screen === 'map') { dest = o.dest || dest; ui.map(meta.view(), dest, tod); } if (o.s) menuS = +o.s; run(60); }
        else if (o.screen === 'garage') { if (o.coins) meta.finish({ coins: +o.coins, picked: 0, time: 1, S: 1, trip: { dest: 'chewjetty', total: 100 }, seen: [], eaten: [], meals: [] }); toGarage(o.car); run(+(o.play ?? 1) * 60); }
        else if (o.screen === 'licence' || o.screen === 'food') { toMenu(); ui[o.screen](meta.view()); run(60); }
        else if (o.screen === 'intro') { begin(null, true); run(Math.round((+(o.play ?? 1.5)) * 60)); }
        else { begin(o.only || null); trip = makeTrip({ dest, seed: +(o.seed || 7) }); setTrip(trip); street.reset(); const secs = +(o.play ?? 3), at = o.screen === 'arrive' || o.screen === 'won' ? trip.total - 90 : o.s !== undefined ? +o.s : o.leg !== undefined ? trip.legs[+o.leg].start + 60 : 60, n = Math.round(secs * 60);
          sim = new Sim({ trip, seed: +(o.seed || 7), only, veteran: true, seen: HABITS, ability: meta.view().ability, startS: Math.max(0, at - (o.screen === 'arrive' || o.screen === 'won' ? 0 : secs * 24)) }); if (o.meals) sim.meals = trip.stops; if (o.notraffic) sim.plan = function () { this.exit = this.F + 1e6; };
          for (let i = 0; i < n && state === 'run'; i++) { drive(); if (o.notraffic) sim.npcs = []; advance(1 / 60); draw(1 / 60); } if (o.screen === 'arrive' || o.screen === 'won') { for (let i = 0; i < 900 && state === 'run'; i++) { advance(1 / 60); draw(1 / 60); } run(o.screen === 'won' ? 260 : 100); }
          if (o.upto) for (let i = 0; i < 9000 && state === 'run' && sim.S < +o.upto; i++) { sim.energy = Math.max(sim.energy, 100); if (!sim.stopping) drive(); advance(1 / 60); draw(1 / 60); } // drive on to exactly there
          if (o.near) { const [r, m] = o.near.split(':'); for (let i = 0; i < 6000 && state === 'run' && !sim.npcs.some((n) => n.role === r && n.state !== 'wait' && n.d > 0 && n.d < +m); i++) { sim.energy = 100; if (!o.idle) drive(); advance(1 / 60); draw(1 / 60); } if (o.idle) { for (let i = 0; i < 400 && state !== 'over'; i++) { if (state === 'run') advance(1 / 60); draw(1 / 60); if (state === 'dying' && endT > +(o.at ?? 1)) break; } } }
          if (o.end) { const n = o.end === 'police' ? { id: 9901, model: 'person', role: 'cross', x: sim.x + 0.6, d: 3, dir: 1, hand: 1, walk: 0, mind: 2, state: 'sit', L: 1, yaw: 0, blink: 0, tint: 1, p: -1 } : null; if (o.end === 'crash' || o.end === 'hit') { const m = { id: 9902, model: o.model || 'sedan', role: 'block', x: sim.x + +(o.dx ?? 0.7), d: +(o.dz ?? 4.3), L: 1, yaw: 0, blink: 0, tint: 2, p: -1, hl: 2, len: 4, still: true }; sim.npcs = [m]; draw(1 / 60); const w = { type: o.end === 'hit' ? 'hit' : 'over', cause: 'crash', habit: 'block', n: m, energy: 60 }; if (o.end === 'hit') onEvent(w); else { sim.over = true; lost(w); } run(Math.round(+(o.at ?? 0.3) * 60)); return { state, S: Math.round(sim.S) }; } sim.npcs = n ? [n] : []; if (o.end === 'empty') sim.energy = 0; sim.over = true; lost({ type: 'over', cause: o.end, habit: n ? 'cross' : 'block', n }); run(Math.round((+(o.at ?? 3)) * 60)); }
          if (o.stop !== undefined) { const q = trip.stops[+o.stop]; for (let i = 0; i < 4000 && !(sim.stopping && sim.eatT > 0.2) && !sim.over && sim.S < q.S + 5; i++) { sim.energy = Math.max(sim.energy, 60); if (i > 0 && !sim.stopping && sim.S > q.S - 60) sim.lane && sim.move(-1); else if (i && !sim.stopping) drive(); advance(1 / 60); draw(1 / 60); } run(12); }
          if (o.eat) { sim.energy = 118; sim.boosts = { turbo: 3, shield: 1, calm: 0, minds: 6, horn: 0 }; onEvent({ type: 'eat', food: o.eat, stop: { food: o.eat, place: 'Lebuh Keng Kwee' } }); run(24); ui.hud(sim, st); } if (o.low) { sim.energy = 22; sim.low = true; onEvent({ type: 'low', on: true }); run(20); ui.hud(sim, st); }
          if (o.screen === 'pause') pause(); if (o.screen === 'over') { sim.over = { cause: 'crash', habit: 'fake', n: { x: 1, d: 4 } }; lost(sim.over); run(110); } }
        renderer.info.autoReset = false; renderer.info.reset(); draw(1 / 60); const r = { state, S: Math.round(sim ? sim.S : menuS), total: trip?.total, zone: st.stage.zone, energy: Math.round(sim?.energy ?? 0), stops: trip?.stops?.length, ...api.info() }; renderer.info.autoReset = true; return r;
      },
      tick(n = 1, bot2) { frozen = true; for (let i = 0; i < n && state === 'run'; i++) { bot2?.(sim); advance(1 / 60); draw(1 / 60); } return state; }, // the real game, one step at a time
      step(n = 1, dt = 1 / 60) { frozen = true; for (let i = 0; i < n; i++) { if (state === 'run') advance(dt); draw(dt); } return state; }, get intro() { return intro; }, get introT() { return introT; }, // tools/door.mjs: any screen, one step at a time
      get stage() { return { scene, camera, street, life, look, bend, setRoad, setTime, mine: [car, uncle, avatar, pin, police] }; }, // tools/spots.mjs takes the place pictures with its own camera
      live(sec) { frozen = false; fpsLog.length = 0; const id = setInterval(drive, 16); return new Promise((r) => setTimeout(() => { clearInterval(id); frozen = true; const f = fpsLog.slice(5).sort((a, b) => a - b); r({ frames: f.length, avgMs: +(f.reduce((a, b) => a + b, 0) / f.length).toFixed(1), p95: +f[Math.floor(f.length * 0.95)].toFixed(1), p99: +f[Math.floor(f.length * 0.99)].toFixed(1), worst: +f.at(-1).toFixed(1), quality, over: sim?.over?.habit, dist: sim && Math.round(sim.dist) }); }, sec * 1000)); } };
    window.__pd = api;
  }
}
boot();
