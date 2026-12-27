// Screens and HUD. No game rules here: it shows state and calls on(action, value).
import { areaTitle } from './areas.js';
import * as COPY from './copy.js';
import { HABITS } from './sim.js';
import { DESTS } from './levels.js';
import { createMap } from './map.js';
import * as FOOD from './food.js';
import { dish } from './foodart.js';
import { title, ICON, COIN } from './title.js';
import { CARS as SHOP } from './cars.js';
import { SPOTS } from './spots.js';
const { HABIT, UI, STAGE, CARS, DEST } = COPY;
const spot = (id, head = '') => { const q = SPOTS[id]; return q ? `<div class="spot"><img src="${q.img}" alt="${esc(DEST[id]?.name || id)}" width="480" height="270"><div>${head}<p class="abt">${esc(q.about)}</p></div></div>` : head; }; // picture and one line about a place
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const I = {
  pause: '<path d="M8 5v14M16 5v14"/>', on: '<path d="M4 9v6h4l5 4V5L8 9H4zM16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12"/>', off: '<path d="M4 9v6h4l5 4V5L8 9H4zM17 9l5 6M22 9l-5 6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', tick: '<path d="M4 13l5 5L20 7"/>',
  left: '<path d="M14 5l-8 7 8 7v-4h6V9h-6z"/>', right: '<path d="M10 5l8 7-8 7v-4H4V9h6z"/>', back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', rise: '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 4v5M9 7l3-3 3 3"/>', sun: '<circle cx="12" cy="12" r="4.500"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>', dusk: '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 4v6M9 7l3 3 3-3"/>', car: '<path d="M3 16v-3.500l2.500-1L8 7h8l2.500 4.500 2.500 1V16zM7 11.500h10"/><circle cx="7.500" cy="17" r="2"/><circle cx="16.500" cy="17" r="2"/>', moon: '<path d="M19 14.500A8 8 0 1 1 9.500 5a6.500 6.500 0 0 0 9.500 9.500z"/>', note: '<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>', bowl: '<path d="M3 11h18a9 9 0 0 1-6 8.5V21H9v-1.500A9 9 0 0 1 3 11z"/><path d="M12 10l7-7M9 10l6-7"/>', flag: '<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>',
};
const MOTO = '<svg viewBox="0 0 64 44" aria-hidden="true"><g stroke="#2a1c22" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><circle cx="13" cy="33" r="8" fill="#fff6e6"/><circle cx="51" cy="33" r="8" fill="#fff6e6"/><path d="M13 33l8-9h20l10 9" fill="none" stroke-width="5"/><path d="M17 26l4-7h19l5 8-9 5H22z" fill="#e8392b"/><path d="M8 18l20-6 14 3 5 5-7 1-12-2-16 4z" fill="#ffc93c"/><circle cx="46" cy="11" r="7" fill="#fff6e6"/></g></svg>';
const HORN = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="11" cy="30" r="8.500" fill="#e8392b" stroke="#2a1c22" stroke-width="3"/><path d="M8 27q2-3 5-2.500" stroke="#ff9a86" stroke-width="2.500" fill="none" stroke-linecap="round"/><path d="M18 26.500q9 0 17-12l5 21q-9-5-21-3z" fill="#ffc93c" stroke="#2a1c22" stroke-width="3" stroke-linejoin="round"/><ellipse cx="38" cy="25" rx="4.500" ry="11.500" transform="rotate(-13 38 25)" fill="#fff0b8" stroke="#2a1c22" stroke-width="3"/></svg>';
const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
export const pick = (a) => (Array.isArray(a) ? a[Math.floor(Math.random() * a.length)] : a);
export const fill = (t, v) => String(t ?? '').replace(/\{(\w+)\}/g, (m, k) => (v[k] ?? m));
const touch = matchMedia('(pointer: coarse)').matches;
const T = (k, d) => UI[k] || d;
const fmt = (n) => Math.floor(n).toLocaleString('en-US');
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const placeName = (id) => (id === 'bridge' ? STAGE.bridge.en : DEST[id]?.name || id);
const areaName = (id) => COPY.AREA?.[id]?.name || '';
const destOf = (id) => DESTS.find((d) => d.id === id) || {};
const TIERS = ['easy', 'mid', 'hard', 'siao'];
const tierName = (t) => { const v = COPY.TIER?.[t]; return (v && (v.name || v.label || v)) || { easy: 'Easy', mid: 'Medium', hard: 'Hard', siao: 'Very hard' }[t]; };
const tierTag = (t) => `<span class="tier ${t}">${'<i></i>'.repeat(TIERS.indexOf(t) + 1)}${esc(tierName(t))}</span>`;
const nice = (id) => { const s = String(id).replace(/^baju(?=[a-z])/, 'baju ').replace(/[-_]/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replace(/^baju (.)/, (m, c) => 'baju ' + c.toUpperCase()); return s[0].toUpperCase() + s.slice(1); };

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const again = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); }; // play a CSS animation once more
// the four bars, straight from the ability numbers in cars.js. 40% = the normal car, 100% = the best car we sell
const POWER = { health: (a) => a.hp, tummy: (a) => 1 - a.hunger, coinBar: (a) => a.coin - 1 + a.magnet * 0.5, tough: (a) => 1 - a.crash + (1 - a.scrape) * 0.3 + (a.rough ? 0.1 : 0) };
const TOP = Object.fromEntries(Object.entries(POWER).map(([k, f]) => [k, Math.max(...SHOP.map((c) => f(c.ability)))]));
const pct = (v) => `${Math.round(v * 100)}%`;
// what the one sentence leaves out
const extras = (id, a) => [a.hp && id !== 'mpv' && fill(UI.exHealth, { n: a.hp }), a.crash < 1 && fill(UI.exCrash, { n: pct(1 - a.crash) }), a.hunger < 1 && id !== 'sedan' && fill(UI.exHungry, { n: pct(1 - a.hunger) }), a.coin > 1 && id !== 'taxi' && fill(UI.exCoins, { n: pct(a.coin - 1) }), a.rough && UI.exRough, a.boost > 1 && id !== 'ev' && fill(UI.exBoost, { n: pct(a.boost - 1) })].filter(Boolean);
const award = (k) => (k === 'sel' ? FOOD.AWARD.sel : `Michelin ${k === 'star' ? 'star' : FOOD.AWARD[k]}`);

export function createUI(on, { LOOK = {}, SWATCH = {} } = {}) {
  const ui = document.getElementById('ui'), fx = document.getElementById('fx');
  ui.innerHTML = `<div id="danger"></div><div id="hunger"></div>
  <section id="menu"><h1>${title(UI.sub)}</h1><div class="pill" id="places"></div><button class="purse" id="purse" data-a="garage"></button><p id="idle"></p><div class="floor"></div>
   <div class="dock"><button class="btn go" data-a="play"><b>${esc(UI.play)}</b><small id="nextup"></small></button><div class="row">${[['cast', T('character', 'Character')], ['garage', UI.garage], ['licence', UI.tileDrivers], ['food', UI.tileFood]].map(([k, l]) => `<button class="tile ${k}" data-a="${k}">${ICON[k]}<span>${esc(l)}</span>${k === 'garage' ? `<em id="newcar" hidden>${esc(UI.newCar)}</em>` : ''}</button>`).join('')}</div></div></section>
  <section id="cast" hidden><div class="panel"><div class="who"><button class="ico dark" data-a="castprev" aria-label="Previous person">${svg('back')}</button><div class="nm"><input id="name" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" aria-label="${esc(UI.nameTitle)}"><p id="cline"></p></div><button class="ico dark" data-a="castnext" aria-label="Next person">${svg('next')}</button></div>
    <div class="tabs" id="tabs" role="tablist"></div><div class="opts" id="opts"></div>
    <div class="acts"><button class="btn alt" data-a="menu">${esc(UI.back || 'Back')}</button><button class="btn" data-a="castok">${esc(UI.nameOk || 'This one')}</button></div></div></section>
  <section id="map" hidden><div id="mapbox"></div><header><button class="ico dark" data-a="mapback" id="mapup" aria-label="${esc(UI.back)}">${svg('back')}<span>${esc(UI.mapIsland)}</span></button><h2 id="mapt">${esc(T('mapTitle', 'Where to?'))}</h2><b id="mapn"></b></header><div class="card" id="card"></div></section>
  <section id="garage" hidden><header><button class="ico dark" data-a="garageback" aria-label="${esc(UI.back || 'Back')}">${svg('back')}</button><h2>${esc(UI.garage)}</h2><div class="purse" id="gpurse"></div></header>
   <button class="arr l" data-a="carprev" aria-label="${esc(UI.prevCar)}">${svg('back')}</button><button class="arr r" data-a="carnext" aria-label="${esc(UI.nextCar)}">${svg('next')}</button><div id="yay" aria-live="polite"></div><div class="panel" id="show"></div></section>
  <section id="hud" hidden><div class="top"><div class="lft"><div class="energy" id="energy" role="meter" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(T('energy', 'Energy'))}">${ICON.food}<b><i id="ebar"></i><u id="xbar"></u><span id="etxt"></span></b><em id="egain"></em></div><div class="money" id="money" hidden>${COIN}<b id="cn">0</b></div></div><div class="mid"><div class="dest cap" id="dest"></div><div class="route"><b><i id="sbar"></i><i id="dry" hidden></i></b><s id="far" hidden></s><q id="marks"></q><s id="dryx" hidden></s><u id="dot"></u>${svg('flag')}</div><div class="togo cap" id="togo"></div></div><button class="ico right" data-a="pause" aria-label="${esc(UI.paused)}">${svg('pause')}</button></div>
   <div class="chips"><div class="chip rush" id="crush" hidden>${COIN}<strong>x2</strong><span></span></div><div class="chip un" id="cun" hidden><span>${esc(UI.uncle || 'Uncle!')}</span><b><i></i></b></div><div class="chip" id="cfood" hidden></div><div id="boosts"></div></div>
   <button class="sig l" id="sl" data-a="sig" data-v="-1" aria-label="Signal left">${svg('left')}</button><button class="sig r" id="sr" data-a="sig" data-v="1" aria-label="Signal right">${svg('right')}</button><button class="pon" id="pon" data-a="horn" aria-label="${esc(UI.hornName)}"><i></i>${HORN}<b></b></button><button class="pwr" id="power" data-a="power" hidden></button></section>
  <button class="skip" id="skip" data-a="skip" hidden>${esc(T('skip', 'Skip'))}</button>
  <button class="ico corner" id="mute" data-a="mute" aria-label="Sound"></button>
  <div id="gone" role="alert" hidden><p>${esc(UI.stuck)}</p><button class="btn" onclick="location.reload()">${esc(UI.reload)}</button></div><div id="big" aria-live="polite"></div><div id="tell" hidden></div><div id="fly" hidden aria-hidden="true">${MOTO}<b></b></div><div id="turn" hidden aria-live="assertive"><i><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M22 92V56a20 20 0 0 1 20-20h14V14l34 32-34 32V56H44v36z"/></svg></i><b></b><s><u></u></s></div><div class="scrim" id="scrim" hidden></div><section class="sheet" id="sheet" role="dialog" aria-modal="true" hidden></section>`;
  const $ = (id) => document.getElementById(id), show = (e, b) => { if (e.hidden === b) e.hidden = !b; };
  const last = {}; const text = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } }; const bar = (el, v) => { el.style.transform = `scaleX(${Math.max(0, Math.min(1, v)).toFixed(3)})`; };
  const say = (b, keys) => { if (b.dataset.a === 'mapback' && map?.back(keys)) return;  if (b.dataset.a !== 'opt' || b.getAttribute('aria-pressed') !== 'true') on(b.dataset.a, b.dataset.v, b.dataset.k); };
  ui.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b || b.dataset.a === 'sig' || b.dataset.a === 'horn') return; e.preventDefault(); if (e.detail || !b.closest('#garage')) b.blur(); say(b, !e.detail); });
  ui.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-a=sig],[data-a=horn]'); if (b) { e.preventDefault(); say(b); } }); // no click delay while driving
  $('name').addEventListener('focus', (e) => setTimeout(() => e.target.select(), 30)); $('name').addEventListener('input', (e) => on('name', e.target.value)); $('name').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.target.blur(); on('castok'); } });
  let peak = {}, tellT = 0, lineT = 0, lineL = 0, quietT = 0, superMax = 0; const waiting = []; let  tab = LOOK.top ? 'top' : Object.keys(LOOK)[0], map = null, mapKey = '', opening = false; let cur = null, dry = null, counting = 0, buyT = 0; const bubbles = [], P = { x: 0, y: 0, ok: false };
  const sheet = (html, id = '') => { clearInterval(counting); const s = $('sheet'); s.innerHTML = html; s.dataset.k = id; show(s, true); show($('scrim'), true); s.style.animation = 'none'; void s.offsetWidth; s.style.animation = ''; };
  const wrap = (id, html) => ($('hud').inert = true) && sheet(`<div id="${id}" style="display:contents">${html}</div>`, id);
  const scr = { menu: 1, cast: 1, map: 1, garage: 1, hud: 1 };
  const purse = (e, n) => { e.innerHTML = `${COIN}<b>${fmt(n || 0)}</b>`; e.setAttribute('aria-label', `${UI.purse}: ${fmt(n || 0)}`); };
  // showroom: swipe anywhere on the picture to see the next car
  let sw = null; const G = $('garage'); G.addEventListener('pointerdown', (e) => { sw = e.isPrimary ? { x: e.clientX, y: e.clientY } : null; });
  addEventListener('pointerup', (e) => { if (!sw || G.hidden) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { on(dx < 0 ? 'carnext' : 'carprev'); swiped = performance.now(); } }); addEventListener('pointercancel', () => { sw = null; });
  let swiped = -1e9; G.addEventListener('click', (e) => { if (e.detail && performance.now() - swiped < 300) { e.stopPropagation(); e.preventDefault(); } }, true); // a swipe that started on a button doesn't press it
  // the strip above the map: the whole island, or the area you are looking at
  let total = [0, 0]; const where = (z) => { $('mapup').classList.toggle('up', !!z); $('mapup').setAttribute('aria-label', z ? UI.mapIsland : UI.back); $('mapt').textContent = z ? z.name : UI.mapTitle; const [n, all] = z ? [z.reached, z.total] : total; $('mapn').textContent = `${n}/${all}`; $('mapn').setAttribute('aria-label', fill(UI.placesReached, { n, all })); };
  const api = {
    // which full screen is up: menu, cast, map, hud, skip (opening scene) or null
    screen(name) { opening = name === 'map'; for (const k in scr) show($(k), k === name); show($('skip'), name === 'skip'); show($('mute'), name === 'menu' || name === 'cast'); if (name !== 'cast') $('name').blur(); },
    // One line at a time while driving. 3 = you must see it, 2 = waits for its turn, 1 = small talk, only when nothing else is up
    line(level, show, secs = 2.6) { if ($('big').querySelector('.strip')) return; // eating: nothing covers the scene
      if (lineT > 0 ? level >= 3 || level > lineL : level > 1 || quietT <= 0) { api.clear(true); show(); lineL = level; lineT = secs; }
      else if (level > 1) { waiting.push({ level, show, secs, ttl: 4 }); if (waiting.length > 2) waiting.shift(); }
    },
    get free() { return $('tell').hidden; },
    lost(b) { show($('gone'), b); },
    closeSheet() { clearInterval(counting); $('hud').inert = false; show($('sheet'), false); show($('scrim'), false); }, get sheetOpen() { return !$('sheet').hidden; },
    mute(m) { $('mute').innerHTML = svg(m ? 'off' : 'on'); $('mute').setAttribute('aria-pressed', m); },
    idle(t) { const e = $('idle'); e.textContent = t; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; },
    home(v, next) { const n = v.visited.length; $('places').innerHTML = `${ICON.pin}<b>${n}<i>/${DESTS.length}</i></b><span>${esc(UI.placesWord)}</span>`; $('places').setAttribute('aria-label', fill(UI.placesReached, { n, all: DESTS.length })); purse($('purse'), v.coins); show($('newcar'), (v.cars || []).some((c) => !c.owned && c.afford)); $('nextup').textContent = !next || n >= DESTS.length ? UI.allReached : fill(n ? UI.nextUpArea : UI.firstUp, { place: COPY.SHORT[next] || placeName(next), area: areaName(destOf(next).area) }); },
    homeAt(o, w) { const e = $('idle'), half = e.offsetWidth / 2; e.style.left = `${Math.max(half + 10, Math.min(w - half - 10, o.x)).toFixed(1)}px`; e.style.top = `${o.y.toFixed(1)}px`; e.style.setProperty('--tip', `${(o.x - Math.max(half + 10, Math.min(w - half - 10, o.x))).toFixed(0)}px`); },
    cast(v, who, look = {}) { // v = meta view, who = CAST entry
      if (document.activeElement !== $('name')) $('name').value = v.name || who?.name || ''; $('cline').textContent = who?.line || '';
      const label = (k) => T('look_' + k, UI.look?.[k] || UI[k] || nice(k));
      $('tabs').innerHTML = Object.keys(LOOK).map((k) => `<button data-a="tab" data-v="${esc(k)}" role="tab" aria-selected="${k === tab}">${esc(label(k))}</button>`).join('');
      const pos = $('opts').dataset.t === tab ? $('opts').scrollLeft : 0; $('opts').dataset.t = tab;
      $('opts').innerHTML = (LOOK[tab] || []).map((o) => { const id = o?.id ?? o, c = o?.c || o?.color || SWATCH[id] || '', at = look[tab] === id; return `<button data-a="opt" data-k="${esc(tab)}" data-v="${esc(id)}" aria-pressed="${at}" ${c ? `class="sw" style="--c:${esc(c)}" aria-label="${esc(o?.name || nice(id))}"` : ''}>${c ? '' : esc(o?.name || COPY.OPTION[id] || nice(id))}</button>`; }).join(''); $('opts').scrollLeft = pos;
    },
    tab(k, v, who, look) { tab = k; api.cast(v, who, look); },
    map(v, sel, tod) {
      total = [v.visited.length, DESTS.length]; const state = { unlocked: v.unlocked, visited: v.visited, areas: v.areas, current: sel };
      if (!map) map = createMap($('mapbox'), { dests: DESTS, ...state, onPick: (id) => on('dest', id), onView: where, copy: COPY }); else map.update({ ...state, home: opening }); opening = false;
      requestAnimationFrame(() => { const box = $('mapbox').firstElementChild, pin = box?.querySelector(`.pm-pin[data-id="${sel}"]`); if (!pin || box.scrollHeight <= box.clientHeight) return; const a = box.getBoundingClientRect(), b = pin.getBoundingClientRect(), card = $('card').getBoundingClientRect(); const low = card && card.top > a.top ? Math.min(a.bottom, card.top) : a.bottom; if (b.top < a.top + 40 || b.bottom > low - 10) box.scrollTop += (b.top + b.bottom) / 2 - (a.top + low) / 2; });
      if (mapKey !== sel) { mapKey = sel; if (v.unlocked.includes(sel)) map.route(sel); }
      const i = DESTS.findIndex((d) => d.id === sel), d = DESTS[i], c = DEST[sel] || {}, open = v.unlocked.includes(sel), need = DESTS.find((k) => v.unlocked.includes(k.id) && !v.visited.includes(k.id));
      $('card').innerHTML = `${spot(sel, `<div class="ttl"><h3>${esc(c.name || sel)} <span>${esc(c.zh || '')}</span></h3></div>`)}<p class="frm">${svg('car')}<span>${esc(fill(UI.mapFrom, { place: COPY.SHORT[d.from] || placeName(d.from || 'bridge') }))}</span>${tierTag(d.tier)}</p><p>${open ? esc(c.why || '') : esc(need ? fill(T('lockedPlace', 'Reach {place} first'), { place: placeName(need.id) }) : UI.placeLocked)}</p>${open && v.best[sel] ? `<p class="best">${esc(UI.best)} ${clock(v.best[sel])}</p>` : ''}
        <div class="tod" role="group" aria-label="${esc(T('time', 'Time of day'))}">${[['morning', 'Morning', 'rise'], ['noon', 'Noon', 'sun'], ['evening', 'Evening', 'dusk'], ['night', 'Night', 'moon']].map(([k, n, i]) => `<button data-a="tod" data-v="${k}" aria-pressed="${tod === k}">${svg(i)}<span>${esc(T(k, n))}</span></button>`).join('')}</div>
        <div class="acts"><button class="btn alt" data-a="surprise">${esc(T('surprise', 'Surprise me'))}</button><button class="btn" data-a="go" ${open ? '' : 'disabled'}>${esc(open ? T('go', 'Gia!') : UI.locked)}</button></div>`;
    },
    begin(id, far = 0) { const n = COPY.SHORT[id] || placeName(id); show($('far'), far > 0.03); $('far').style.left = `calc((100% - 24px) * ${far.toFixed(3)} + 5px)`; text('dest', n); api.sig(0); last.e = last.boost = last.coins = last.marks = last.dry = last.rush = null; cur = null; $('egain').textContent = ''; $('energy').classList.remove('fed', 'hurt'); api.foodAhead(null); },
    energy(sim) { // reads as hunger: full, getting empty, hungry
      const e = sim.energy, full = sim.startEnergy || 100, max = sim.maxEnergy || 130; bar($('ebar'), e / full); bar($('xbar'), (e - full) / Math.max(1, max - full)); const k = Math.round(e); if (last.e === k) return;
      const el = $('energy'), d = last.e == null ? 0 : k - last.e, mood = sim.low ? 'low' : e < full * 0.55 ? 'half' : 'ok'; el.dataset.h = mood; el.classList.toggle('low', !!sim.low); text('etxt', sim.low ? UI.hungry : e > full * 0.95 ? UI.full : '');
      if (Math.abs(d) > 5) { el.classList.remove('hurt', 'fed'); again(el, d < 0 ? 'hurt' : 'fed'); $('egain').textContent = d > 0 ? `+${d}` : `${d}`; again($('egain'), 'go'); }
      last.e = k; el.setAttribute('aria-valuemax', max); el.setAttribute('aria-valuenow', k); el.setAttribute('aria-valuetext', `${k}${sim.low ? `, ${UI.hungry}` : ''}`); },
    coins(sim) { // coins this trip, and the seconds of double coins left
      const n = sim.only || !Number.isFinite(sim.coins) ? null : sim.coins; show($('money'), n !== null); if (n !== null && last.coins !== n) { if (n > (last.coins ?? n)) again($('money'), 'pop'); last.coins = n; $('cn').textContent = fmt(n); }
      const r = Math.ceil(sim.rush || 0); if (last.rush !== r) { last.rush = r; show($('crush'), r > 0); $('money').classList.toggle('x2', r > 0); $('crush').querySelector('span').textContent = fill(UI.secs, { n: r }); } },
    route(sim) { // a bowl at every stall still ahead, red from the place where your energy finishes
      const t = sim.trip, all = sim.only || !t ? [] : (t.stops || []).filter((q) => q.S > sim.S), at = (S) => `calc((100% - 24px) * ${(S / t.total).toFixed(3)})`, must = !sim.only && !!sim.mustEat, key = all.map((q) => q.S).join() + must;
      if (last.marks !== key) { last.marks = key; $('marks').innerHTML = all.map((q, i) => `<i class="${must && !i ? 'must' : ''}" style="left:${at(q.S)}">${ICON.food}</i>`).join(''); }
      const d = must ? sim.dryAt?.() : null, k = Number.isFinite(d) && d < t.total ? Math.round(Math.max(d, sim.S) / 8) * 8 : null; if (last.dry !== k) { last.dry = k; show($('dry'), k !== null); show($('dryx'), k !== null); if (k !== null) { $('dry').style.left = `${((k / t.total) * 100).toFixed(1)}%`; $('dryx').style.left = at(k); } } },
    boosts(sim) { // one chip per booster that is running
      const on = Object.entries(sim.boosts || {}).filter(([k, v]) => v > 0 && k !== 'horn'), key = on.map(([k]) => k).join(); if (last.boost !== key) { last.boost = key; $('boosts').innerHTML = on.map(([k]) => `<div class="chip b-${k}"><span>${esc(FOOD.BOOST?.[k]?.name || nice(k))}</span>${k === 'shield' ? '' : `<b><i data-k="${k}"></i></b>`}</div>`).join(''); peak = {}; }
      for (const [k, v] of on) { peak[k] = Math.max(peak[k] || 0, v); const el = $('boosts').querySelector(`[data-k=${k}]`); if (el) bar(el, v / peak[k]); }
    },
    // the next stall: dish, street, how far. must = without it you will not arrive. secs = real seconds of energy left
    foodAhead(f, m, { must = false, secs = null, more = false } = {}) {
      const e = $('cfood'); show(e, !!f); if (!f) return;
      if (last.fa !== f || last.must !== must) { last.fa = f; last.must = must; last.fm = last.fs = null; e.classList.toggle('must', must); const nm = esc(FOOD.FOODS[f.food]?.name || f.sign), st = esc(f.where || f.place);
        e.innerHTML = `${dish(f.food)}<div>${must ? `<h3>${esc(more ? UI.eatSoon : UI.eatNow)}</h3><p>${nm}, ${st}</p><p class="es"></p>` : `<h3>${nm}</h3><p>${st}</p>${f.award ? `<i>${esc(award(f.award))}</i>` : ''}`}</div><strong>${svg('left')}<span></span><small>${esc(UI.keepLeft)}</small></strong>`; }
      const s = `${Math.ceil(m / 10) * 10} m`; if (last.fm !== s) { last.fm = s; e.querySelector('strong span').textContent = s; }
      if (must) { const k = Number.isFinite(secs) ? Math.max(0, Math.ceil(secs)) : null; if (last.fs !== k) { last.fs = k; e.querySelector('.es').textContent = k === null ? '' : fill(UI.energyLeft, { n: k }); } } },
    eat(food) { // a slim strip under the eating scene: what, where, what it gives
      show($('tell'), false); tellT = 0; const got = cur && last.e != null ? Math.round(cur.energy) - last.e : 0, plus = got > 0 ? got : food.energy; // the tank has a top, so show what you really got
      const f = FOOD.FOODS[food.food] || { name: food.food }, b = FOOD.BOOST?.[f.boost]; $('big').innerHTML = `<section class="strip">${dish(food.food)}<h3>${esc(f.name)} <span>${esc(f.zh || '')}</span></h3><p><b>${esc(food.place || '')}</b>${food.where ? `<i>${esc(food.where)}</i>` : ''}</p><aside>${plus ? `<em>${esc(fill(UI.plusEnergy, { n: plus }))}</em>` : ''}${b ? `<em class="b-${esc(f.boost)}">${esc(b.name)}</em>` : ''}</aside></section>`; },
    // the booster you ate, waiting: its dish, its name and how to set it off
    power(sim) {
      const p = sim.stopping || sim.parking ? null : sim.powers?.[0], key = p ? p.id + p.food + sim.powers.length : ''; if (last.power === key) return; last.power = key; const e = $('power'); show(e, !!p); if (!p) return;
      const touch = matchMedia('(pointer: coarse)').matches, name = FOOD.BOOST[p.id].name; e.className = `pwr b-${p.id}`; e.setAttribute('aria-label', name);
      e.innerHTML = `<span><b>${esc(name)}</b>${esc(touch ? UI.powerTouch : UI.powerKeys)}</span><i>${dish(p.food)}${touch ? '' : '<kbd>Q</kbd>'}${sim.powers.length > 1 ? `<u>${sim.powers.length}</u>` : ''}</i>`; },
    used() { last.power = null; },
    skip(on, touch) { const b = $('skip'); b.innerHTML = esc(T('skip', 'Skip')) + (on && !touch ? ' <kbd>Space</kbd>' : ''); show(b, on); },
    horn(sim) { // the horn button. Super horn: big, gold, with the seconds left around it
      const v = sim.boosts?.horn || 0, b = $('pon'); if (v > superMax) superMax = v; if (v <= 0) superMax = 0; const k = Math.ceil(v); if (last.horn === k && k <= 0) return;
      b.classList.toggle('super', v > 0); if (v > 0) b.style.setProperty('--left', (v / superMax).toFixed(3)); if (last.horn !== k) { last.horn = k; b.querySelector('b').textContent = k > 0 ? k : ''; } },
    fly(n) { // who is flying in, and from which side: a badge on that edge of the screen
      const key = n ? `${n.dir}${n.from}` : ''; if (last.fly === key) return; last.fly = key; const e = $('fly'); e.hidden = !n; if (n) e.className = `${n.dir > 0 ? 'l' : 'r'} ${n.from}`; },
    turn(t, left = 1, touch = false) { // the corner you must take: which way, how long you still have, and a tick once you did it
      const key = t ? `${t.at}${t.done}` : ''; if (last.turn !== key) { last.turn = key; const e = $('turn'); show(e, !!t); if (t) { e.className = `${t.dir < 0 ? 'l' : 'r'}${t.done ? ' ok' : ''}`; e.querySelector('b').innerHTML = t.done ? esc(UI.turnOk) : `${esc(t.dir < 0 ? UI.turnLeft : UI.turnRight)}<small>${esc(touch ? UI.turnTouch : UI.turnKeys)} ${t.dir < 0 ? '←' : '→'}</small>`; } }
      if (t && !t.done) { bar($('turn').querySelector('u'), left); $('turn').classList.toggle('now', left < 0.4); } },
    pon() { again($('pon'), 'go'); },
    sig(d) { $('sl').classList.toggle('on', d === -1); $('sr').classList.toggle('on', d === 1); },
    hud(sim, st) {
      cur = sim; api.energy(sim); api.coins(sim); api.route(sim); api.boosts(sim); api.horn(sim); api.power(sim); bar($('sbar'), st.progress); $("dot").style.left = `calc((100% - 24px) * ${st.progress.toFixed(4)})`; text('togo', `${fmt(Math.ceil(st.toGo / 10) * 10)} m ${UI.toGo || 'to go'}`);
      const u = sim.uncleT > 0 && sim.uncleArmed; show($('cun'), u); if (u) bar($('cun').querySelector('i'), sim.uncleT / (sim.chase || 7.5)); $('danger').classList.toggle('on', u); $('hunger').classList.toggle('on', !u && !!sim.low && !sim.stopping);
    },
    calm() { api.turn(null); $('danger').classList.remove('on'); $('hunger').classList.remove('on'); },
    area(z, c) { areaTitle($('big'), z, c, esc); }, // crossing into a new area: areas.js
    big(t, small = '', yel = false, secs = 2.6) { $('big').innerHTML = `<div class="cap${yel ? ' yel' : ''}" style="animation-duration:${secs}s">${esc(t)}${small ? `<small>${esc(small)}</small>` : ''}</div>`; },
    tell(h) { const t = HABIT[h]; if (!t) return; const e = $('tell'); e.innerHTML = `<h3>${esc(t.name)}<span>${esc(t.zh)}</span></h3><p>${esc(t.tell)}</p>`; show(e, true); e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; tellT = 6; },
    hint(t) { const e = $('tell'); e.innerHTML = `<p>${esc(t)}</p>`; show(e, true); tellT = 5; },
    bubble(t, target, life = 2.4) { if (!t) return; on('talk'); for (const b of bubbles.splice(0)) b.el.remove(); const el = document.createElement('div'); el.className = 'bub'; el.textContent = t; fx.append(el); bubbles.push({ el, target, life, max: life, w: 0 }); },
    clear(keep) { if (!keep) { waiting.length = 0; quietT = 0; } lineT = lineL = 0; bubbles.splice(0).forEach((b) => b.el.remove()); show($('tell'), false); tellT = 0; $('big').innerHTML = ''; },
    tick(dt, proj, w, h) {
      for (const k of waiting) k.ttl -= dt; while (waiting[0]?.ttl <= 0) waiting.shift();
      if (lineT > 0) { if ((lineT -= dt) <= 0) quietT = 1.2; } else { quietT -= dt; if (waiting.length && quietT < 1) { const k = waiting.shift(); api.line(k.level, k.show, k.secs); } }
      if (tellT > 0 && (tellT -= dt) <= 0) show($('tell'), false);
      for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; b.life -= dt; const p = b.target(P, proj); if (b.life <= 0 || !p) { b.el.remove(); bubbles.splice(i, 1); continue; }
        if (!b.w) { b.w = b.el.offsetWidth; b.h = b.el.offsetHeight; } const k = Math.min(1, (b.max - b.life) / 0.12);
        const x = Math.max(8, Math.min(w - b.w - 8, p.x - b.w / 2)), y = Math.max(h * 0.2, Math.min(h - b.h - 90, p.y - b.h - 12)); b.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${k})`; b.el.style.opacity = Math.min(1, b.life / 0.2); }
    },
    paused() { wrap('pz', `<h2>${esc(UI.paused)}</h2><p class="help">${esc(touch ? UI.helpTouch : UI.helpKeys)}</p><p class="help">${esc(touch ? UI.helpSignalTouch : UI.helpSignalKeys)}</p><div class="acts"><button class="btn alt" data-a="menu">${esc(UI.menu)}</button><button class="btn" data-a="resume">${esc(UI.resume)}</button></div><p class="osm">${esc(UI.mapdata)}</p>`); },
    licence(v) { wrap('li', `<h2>${esc(UI.habits)} ${v.seen.length}/${HABITS.length}</h2><div class="scroll">${HABITS.map((k) => v.seen.includes(k) && HABIT[k] ? `<button class="item" data-a="practise" data-v="${k}"><h4>${esc(HABIT[k].name)}</h4><span class="tag">${esc(UI.practise || 'Practise')}</span><p>${esc(HABIT[k].tell)}</p></button>` : `<div class="item lock"><h4>???</h4><p>${esc(UI.notMet || 'Havent meet this one gok.')}</p></div>`).join('')}</div><div class="acts one"><button class="btn" data-a="close">${esc(UI.back || 'Back')}</button></div>`); },
    food(v) { // every famous stop on the road, then the whole Penang Michelin list
      const F = FOOD, ate = (id) => v.places.includes(id), M = F.MICHELIN, got = M.filter((k) => ate(k.stop)).length;
      const row = (n, what, where, tag, id, pic) => `<div class="item eat ${id && ate(id) ? 'on' : ''}">${pic ? dish(pic) : ''}<div><h4>${esc(n)}</h4><p>${esc(what)}${where ? `<br><b>${esc(where)}</b>` : ''}</p>${tag ? `<span class="tag">${esc(tag)}</span>` : ''}</div></div>`;
      const list = (k) => M.filter((m) => m.award === k).map((m) => row(m.name, m.what, m.where, m.stop ? (ate(m.stop) ? UI.ateIt : UI.onRoad) : '', m.stop, m.food)).join('');
      wrap('fo', `<h2>${esc(UI.foodTitle)}</h2><p class="help show">${esc(fill(UI.foodCount, { n: v.places.length, all: F.PLACES.length, m: got }))}</p><div class="scroll"><h3>${esc(UI.foodOld)}</h3>${F.PLACES.filter((q) => !q.award).map((q) => row(q.place, `${F.FOODS[q.food].name}. ${q.fact}`, q.where, ate(q.id) ? UI.ateIt : UI.onRoad, q.id, q.food)).join('')}
      ${['bib', 'star', 'sel'].map((k) => `<h3>${esc(F.AWARD[k])} ${F.GUIDE_YEAR} (${M.filter((m) => m.award === k).length})</h3>${list(k)}`).join('')}<p class="help show">${esc(fill(UI.foodNote, { year: F.GUIDE_YEAR }))}</p></div><div class="acts one"><button class="btn" data-a="close">${esc(UI.back || 'Back')}</button></div>`); },
    // the showroom. The 3D car stands in the free part above (or beside) the card
    garage(v, id = v.car) {
      const i = Math.max(0, v.cars.findIndex((c) => c.id === id)), c = v.cars[i], w = CARS[c.id] || { name: nice(c.id), line: '', ability: '' }, a = c.ability, mine = c.owned && c.id === v.car, short = Math.max(0, c.price - (v.coins || 0));
      clearTimeout(buyT); $('yay').innerHTML = ''; purse($('gpurse'), v.coins); const ex = a ? extras(c.id, a) : [];
      const bars = a ? Object.entries(POWER).map(([k, f]) => { const p = Math.max(0, f(a) / (TOP[k] || 1)); return `<div class="pw"><span>${esc(UI[k])}</span><b role="img" aria-label="${Math.round(40 + p * 60)}%"><i style="width:${(40 + p * 60).toFixed(0)}%" class="${p ? 'up' : ''}"></i><u></u></b></div>`; }).join('') : '';
      $('show').innerHTML = `<div class="ttl"><h3>${esc(w.name)}</h3><span class="tag ${c.owned ? 'own' : ''}">${c.owned ? `${svg('tick')}${esc(UI.yours)}` : `${svg('lock')}${COIN}${fmt(c.price)}`}</span></div><p class="ln">${esc(w.line)}</p>
        <p class="abl">${esc(w.ability)}</p>${ex.length ? `<p class="ex">${ex.map((t) => `<span>${esc(t)}</span>`).join('')}</p>` : ''}<div class="pws">${bars}</div>
        ${mine ? `<div class="btn on" role="status">${svg('tick')}${esc(UI.using)}</div>` : c.owned ? `<button class="btn" data-a="car" data-v="${c.id}">${esc(UI.use)}</button>` : short ? `<button class="btn no" data-a="buy" data-v="${c.id}" aria-label="${esc(fill(UI.need, { n: fmt(short) }))} ${esc(UI.coins)}"><i style="transform:scaleX(${((v.coins || 0) / c.price).toFixed(3)})"></i><span>${COIN}${esc(fill(UI.need, { n: fmt(short) }))}</span></button>` : `<button class="btn buy" data-a="buy" data-v="${c.id}"><span>${esc(UI.buy)} ${COIN}${fmt(c.price)}</span></button>`}
        <div class="dots" role="img" aria-label="${i + 1} of ${v.cars.length}">${v.cars.map((k, j) => `<span data-a="carto" data-v="${k.id}" class="${j === i ? 'at' : ''} ${k.owned ? 'own' : ''}"></span>`).join('')}</div>`;
    },
    bought(id) { // two seconds of noise, then back to normal
      const C = ['#ffc93c', '#e8392b', '#fff', '#35b7bd', '#5fbb63', '#ec6f9d']; $('yay').innerHTML = `<div class="yay"><b>${esc(pick(COPY.LINES.bought))}</b>${Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * 6.283, r = 90 + (i % 4) * 34; return `<i style="--x:${(Math.cos(a) * r * 1.15).toFixed(0)}px;--y:${(Math.sin(a) * r).toFixed(0)}px;--r:${i * 67}deg;background:${C[i % 6]}"></i>`; }).join('')}</div>`;
      again($('show'), 'won'); again($('gpurse'), 'pop'); clearTimeout(buyT); buyT = setTimeout(() => { $('yay').innerHTML = ''; }, 2400); },
    broke(short) { const b = $('show').querySelector('.btn.no'); if (b) again(b, 'shake'); again($('gpurse'), 'shake'); $('yay').innerHTML = `<div class="oops">${esc(fill(pick(COPY.LINES.broke), { n: fmt(short) }))}</div>`; clearTimeout(buyT); buyT = setTimeout(() => { $('yay').innerHTML = ''; }, 1900); },
    // won or lost. o = sim.over (lost) or null, r = meta.finish()
    wasted(t) { $('big').innerHTML = `<div class="wst">${esc(t)}</div>`; },
    result(o, r, sim, { title, sub, practice, signals, fails = 0 }) {
      const t = o && (o.habit === 'wall' ? { name: UI.wallName, zh: UI.wallZh, tell: UI.wallTell } : o.cause === 'uncle' ? { name: UI.caughtName, zh: UI.caughtZh, tell: o.start ? UI.caughtStart : UI.caughtTell } : o.cause === 'empty' ? { name: UI.noEnergy, zh: UI.noEnergyZh, tell: UI.noEnergyTell } : HABIT[o.habit] || HABIT.block), c = DEST[r.dest] || {}, $c = practice ? null : r.coins, nc = r.nextCar || (r.nextGoal?.kind === 'car' && r.nextGoal.unit === 'coins' ? r.nextGoal : null), price = nc && (nc.price || SHOP.find((k) => k.id === nc.id)?.price || 1), car = nc && (CARS[nc.id]?.name || nc.id);
      const was = $c && nc ? Math.max(0, Math.min(1, ($c.purse - $c.total) / price)) : 0, now = nc ? Math.max(0, Math.min(1, (price - nc.left) / price)) : 0;
      wrap('res', `<div class="hd"><p class="stamp ${r.won ? '' : 'bad'}">${esc(practice ? UI.practise : r.won ? UI.arrived : UI.failed)}</p><h2>${esc(title)}</h2>${sub ? `<p class="mid">${esc(sub)}</p>` : ''}</div><div class="scroll">
      ${r.won && !practice ? spot(r.dest) : ''}${r.areaOpened ? `<div class="newarea"><b>${esc(UI.newArea)}</b><h3>${esc(areaName(r.areaOpened))} <span>${esc(COPY.AREA[r.areaOpened]?.zh || '')}</span></h3><p>${esc(pick(COPY.LINES.area))}</p></div>` : r.areaDone ? `<p class="done">${esc(fill(UI.areaFinished, { area: areaName(r.areaDone) }))}</p>` : ''}
      ${practice || r.won ? '' : `<div class="trip"><b><i style="transform:scaleX(${(r.progress).toFixed(3)})"></i></b><div><span>${esc(placeName(sim.trip?.from || destOf(r.dest).from || 'bridge'))}</span><span>${esc(c.name || r.dest)}</span></div></div>`}
      ${t ? `<div class="why"><b>${esc(t.name)}</b> ${esc(t.zh)}<br>${esc(t.tell)}</div>` : ''}
      ${$c ? `<div class="cash"><div class="sum">${COIN}<b id="rsum" aria-label="${fmt($c.total)} ${esc(UI.coins)}">0</b></div><div class="prt"><span>${esc(UI.picked)} <b id="rp">0</b></span><span>${esc(UI.bonus)} <b id="rb">+0</b></span></div><div class="have"><span>${esc(UI.purse)}</span><b id="rpurse">0</b></div>
        ${nc ? `<${nc.left ? 'div' : 'button data-a="garage"'} class="nx"><span>${esc(nc.left ? fill(UI.moreFor, { n: fmt(nc.left), car }) : fill(UI.canBuy, { car }))}</span>${nc.left ? '' : svg('next')}<b><i id="rbar" style="transform:scaleX(${was.toFixed(3)})"></i></b></${nc.left ? 'div' : 'button'}>` : `<p class="nx"><span>${esc(UI.allCars)}</span></p>`}</div>` : ''}
      ${(r.meals || []).length ? `<div class="ate">${r.meals.map((k) => `<div>${dish(k.food)}<p><b>${esc(FOOD.FOODS[k.food]?.name || k.place)}</b>${esc(k.place)}</p></div>`).join('')}</div>` : ''}${r.opened && !r.areaOpened ? `<p class="done">${esc(T('opened', 'New place open:'))} ${esc(placeName(r.opened))}</p>` : ''}${r.newBest ? `<p class="done">${esc(UI.newBest)}</p>` : ''}
      <div class="stats"><div><b>${clock(sim.time - (sim.stall || 0))}</b>${esc(UI.time)}</div><div><b>${sim.reads}</b>${esc(UI.reads)}</div><div><b>${signals}</b>${esc(UI.signals)}</div></div></div>
      <div class="acts">${o && !practice && HABIT[o.habit] && o.cause !== 'empty' && fails > 2 ? `<button class="btn alt wide" data-a="practise" data-v="${esc(o.habit)}">${esc(UI.practiseThis)}</button>` : ''}${practice && r.won ? `<button class="btn alt" data-a="menu">${esc(UI.menu)}</button><button class="btn" data-a="again">${esc(UI.again)}</button>` : r.won ? `<button class="btn alt" data-a="again">${esc(T('replay', 'Drive again'))}</button><button class="btn" data-a="tomap">${esc(UI.next)}</button>` : `<button class="btn alt" data-a="${practice ? 'menu' : 'tomap'}">${esc(practice ? UI.menu : T('map', 'Map'))}</button><button class="btn" data-a="again">${esc(UI.again)}</button>`}</div>`);
      if (!$c) return;
      const A = Math.min(7, $c.picked), B = Math.min(12 - A, 5, $c.bonus), n = A + B, el = (id) => $(id); // picked first, then the bonus on top
      const put = (i) => { const p = !A ? $c.picked : Math.round($c.picked * Math.min(1, i / A)), b = !B ? $c.bonus : Math.round($c.bonus * Math.max(0, (i - A) / B)); el('rp').textContent = fmt(p); el('rb').textContent = `+${fmt(b)}`; el('rsum').textContent = fmt(p + b); el('rpurse').textContent = fmt($c.purse - $c.total + p + b); if (el('rbar')) bar(el('rbar'), was + (now - was) * ((p + b) / Math.max(1, $c.total))); };
      if (calm.matches || !n) return put(n); put(0); let i = -4; // a short breath before it starts
      counting = setInterval(() => { if (++i < 1) return; put(i); again(el('rsum').parentNode, 'pop'); on('count', i); if (i >= n) clearInterval(counting); }, 85);
    },
  };
  return api;
}
