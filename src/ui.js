// Screens and HUD. No game rules here: it shows state and calls on(action, value).
import * as COPY from './copy.js';
import { HABITS } from './sim.js';
import { DESTS } from './levels.js';
import { createMap } from './map.js';
import * as FOOD from './food.js';
import { dish } from './foodart.js';
const { HABIT, UI, STAGE, CARS, DEST } = COPY;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const I = {
  pause: '<path d="M8 5v14M16 5v14"/>', on: '<path d="M4 9v6h4l5 4V5L8 9H4zM16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12"/>', off: '<path d="M4 9v6h4l5 4V5L8 9H4zM17 9l5 6M22 9l-5 6"/>',
  left: '<path d="M14 5l-8 7 8 7v-4h6V9h-6z"/>', right: '<path d="M10 5l8 7-8 7v-4H4V9h6z"/>', back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', rise: '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 4v5M9 7l3-3 3 3"/>', sun: '<circle cx="12" cy="12" r="4.500"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>', dusk: '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 4v6M9 7l3 3 3-3"/>', moon: '<path d="M19 14.500A8 8 0 1 1 9.500 5a6.500 6.500 0 0 0 9.500 9.500z"/>', note: '<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>', bowl: '<path d="M3 11h18a9 9 0 0 1-6 8.5V21H9v-1.500A9 9 0 0 1 3 11z"/><path d="M12 10l7-7M9 10l6-7"/>', flag: '<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>',
};
const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
export const pick = (a) => (Array.isArray(a) ? a[Math.floor(Math.random() * a.length)] : a);
export const fill = (t, v) => String(t ?? '').replace(/\{(\w+)\}/g, (m, k) => (v[k] ?? m));
const touch = matchMedia('(pointer: coarse)').matches;
const T = (k, d) => UI[k] || d;
const fmt = (n) => Math.floor(n).toLocaleString('en-US');
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const placeName = (id) => DEST[id]?.name || id;
const TIERS = ['easy', 'mid', 'hard', 'siao'];
const tierName = (t) => { const v = COPY.TIER?.[t]; return (v && (v.name || v.label || v)) || { easy: 'Easy', mid: 'Medium', hard: 'Hard', siao: 'Very hard' }[t]; };
const newThing = (k) => HABIT[k]?.name || { moto: 'Motorbikes', bicycle: 'Bicycles', trishaw: 'Trishaws' }[k] || '';
const tierTag = (t) => `<span class="tier ${t}">${'<i></i>'.repeat(TIERS.indexOf(t) + 1)}${esc(tierName(t))}</span>`;
const nice = (id) => { const s = String(id).replace(/^baju(?=[a-z])/, 'baju ').replace(/[-_]/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replace(/^baju (.)/, (m, c) => 'baju ' + c.toUpperCase()); return s[0].toUpperCase() + s.slice(1); };

const award = (k) => (k === 'sel' ? FOOD.AWARD.sel : `Michelin ${k === 'star' ? 'star' : FOOD.AWARD[k]}`);

export function createUI(on, { LOOK = {}, SWATCH = {} } = {}) {
  const ui = document.getElementById('ui'), fx = document.getElementById('fx');
  ui.innerHTML = `<div id="danger"></div>
  <section id="menu"><div><h1 class="cap">Penang<br> <span class="yel">Drift</span></h1><p class="sub cap">${esc(UI.sub)}</p><p class="idle cap" id="idle"></p></div>
   <div class="dock"><button class="btn" data-a="play">${esc(UI.play)}</button><div class="row"><button class="btn alt" data-a="cast">${esc(T('character', 'Character'))}</button><button class="btn alt" data-a="garage">${esc(UI.garage)}</button><button class="btn alt" data-a="licence">${esc(UI.habits)}</button><button class="btn alt" data-a="food">Food</button></div></div></section>
  <section id="cast" hidden><div class="panel"><div class="who"><button class="ico dark" data-a="castprev" aria-label="Previous person">${svg('back')}</button><div class="nm"><input id="name" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" aria-label="${esc(UI.nameTitle)}"><p id="cline"></p></div><button class="ico dark" data-a="castnext" aria-label="Next person">${svg('next')}</button></div>
    <div class="tabs" id="tabs" role="tablist"></div><div class="opts" id="opts"></div>
    <div class="acts"><button class="btn alt" data-a="menu">${esc(UI.back || 'Back')}</button><button class="btn" data-a="castok">${esc(UI.nameOk || 'This one')}</button></div></div></section>
  <section id="map" hidden><div id="mapbox"></div><header><button class="ico dark" data-a="mapback" aria-label="${esc(UI.back || 'Back')}">${svg('back')}</button><h2>${esc(T('mapTitle', 'Where to?'))}</h2><b id="mapn"></b></header><div class="card" id="card"></div></section>
  <section id="hud" hidden><div class="top"><div class="energy" id="energy" role="meter" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(T('energy', 'Energy'))}">${svg('bowl')}<b><i id="ebar"></i><u id="xbar"></u></b></div><div class="mid"><div class="dest cap" id="dest"></div><div class="route"><b><i id="sbar"></i></b><s id="far" hidden></s><u id="dot"></u>${svg('flag')}</div><div class="togo cap" id="togo"></div></div><button class="ico right" data-a="pause" aria-label="${esc(UI.paused)}">${svg('pause')}</button></div>
   <div class="chips"><div class="chip un" id="cun" hidden><span>${esc(UI.uncle || 'Uncle!')}</span><b><i></i></b></div><div class="chip" id="cfood" hidden></div><div id="boosts"></div></div>
   <button class="sig l" id="sl" data-a="sig" data-v="-1" aria-label="Signal left">${svg('left')}</button><button class="sig r" id="sr" data-a="sig" data-v="1" aria-label="Signal right">${svg('right')}</button></section>
  <button class="skip" id="skip" data-a="skip" hidden>${esc(T('skip', 'Skip'))}</button>
  <button class="ico corner two" id="songs" data-a="songs" aria-label="My songs">${svg('note')}</button>
  <button class="ico corner" id="mute" data-a="mute" aria-label="Sound"></button>
  <div id="gone" role="alert" hidden><p>The picture stopped. Wait a while, or reload. Your places are saved.</p><button class="btn" onclick="location.reload()">Reload</button></div><div id="big" aria-live="polite"></div><div id="tell" hidden></div><div class="scrim" id="scrim" hidden></div><section class="sheet" id="sheet" role="dialog" aria-modal="true" hidden></section>`;
  const $ = (id) => document.getElementById(id), show = (e, b) => { if (e.hidden === b) e.hidden = !b; };
  const last = {}; const text = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } }; const bar = (el, v) => { el.style.transform = `scaleX(${Math.max(0, Math.min(1, v)).toFixed(3)})`; };
  const say = (b) => { if (b.dataset.a !== 'opt' || b.getAttribute('aria-pressed') !== 'true') on(b.dataset.a, b.dataset.v, b.dataset.k); };
  ui.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b || b.dataset.a === 'sig') return; e.preventDefault(); b.blur(); say(b); });
  ui.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-a=sig]'); if (b) { e.preventDefault(); say(b); } }); // no click delay while driving
  ui.addEventListener('change', (e) => { const f = e.target.dataset.song && e.target.files[0]; if (f) on('song', e.target.dataset.song, f); });
  $('name').addEventListener('focus', (e) => setTimeout(() => e.target.select(), 30)); $('name').addEventListener('input', (e) => on('name', e.target.value)); $('name').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.target.blur(); on('castok'); } });
  let peak = {}, tellT = 0, tab = LOOK.top ? 'top' : Object.keys(LOOK)[0], map = null, mapKey = ''; const bubbles = [], P = { x: 0, y: 0, ok: false };
  const sheet = (html, id = '') => { const s = $('sheet'); s.innerHTML = html; s.dataset.k = id; show(s, true); show($('scrim'), true); s.style.animation = 'none'; void s.offsetWidth; s.style.animation = ''; };
  const wrap = (id, html) => ($('hud').inert = true) && sheet(`<div id="${id}" style="display:contents">${html}</div>`, id);
  const scr = { menu: 1, cast: 1, map: 1, hud: 1 };
  const api = {
    // which full screen is up: menu, cast, map, hud, skip (opening scene) or null
    screen(name) { for (const k in scr) show($(k), k === name); show($('skip'), name === 'skip'); show($('mute'), name === 'menu' || name === 'cast'); show($('songs'), name === 'menu'); if (name !== 'cast') $('name').blur(); },
    get free() { return $('tell').hidden; }, get songsOpen() { return !$('sheet').hidden && !!$('so'); },
    lost(b) { show($('gone'), b); },
    closeSheet() { $('hud').inert = false; show($('sheet'), false); show($('scrim'), false); }, get sheetOpen() { return !$('sheet').hidden; },
    mute(m) { $('mute').innerHTML = svg(m ? 'off' : 'on'); $('mute').setAttribute('aria-pressed', m); },
    idle(t) { $('idle').textContent = t; },
    cast(v, who, look = {}) { // v = meta view, who = CAST entry
      if (document.activeElement !== $('name')) $('name').value = v.name || who?.name || ''; $('cline').textContent = who?.line || '';
      const label = (k) => T('look_' + k, UI.look?.[k] || UI[k] || nice(k));
      $('tabs').innerHTML = Object.keys(LOOK).map((k) => `<button data-a="tab" data-v="${esc(k)}" role="tab" aria-selected="${k === tab}">${esc(label(k))}</button>`).join('');
      const pos = $('opts').dataset.t === tab ? $('opts').scrollLeft : 0; $('opts').dataset.t = tab;
      $('opts').innerHTML = (LOOK[tab] || []).map((o) => { const id = o?.id ?? o, c = o?.c || o?.color || SWATCH[id] || '', at = look[tab] === id; return `<button data-a="opt" data-k="${esc(tab)}" data-v="${esc(id)}" aria-pressed="${at}" ${c ? `class="sw" style="--c:${esc(c)}" aria-label="${esc(o?.name || nice(id))}"` : ''}>${c ? '' : esc(o?.name || nice(id))}</button>`; }).join(''); $('opts').scrollLeft = pos;
    },
    tab(k, v, who, look) { tab = k; api.cast(v, who, look); },
    map(v, sel, tod) {
      const state = { unlocked: v.unlocked, visited: v.visited, current: sel };
      if (!map) map = createMap($('mapbox'), { dests: DESTS, ...state, onPick: (id) => on('dest', id), copy: COPY }); else map.update(state);
      requestAnimationFrame(() => { const box = $('mapbox').firstElementChild, pin = box?.querySelector(`.pm-pin[data-id="${sel}"]`); if (!pin || box.scrollHeight <= box.clientHeight) return; const a = box.getBoundingClientRect(), b = pin.getBoundingClientRect(), card = $('card').getBoundingClientRect(); const low = card && card.top > a.top ? Math.min(a.bottom, card.top) : a.bottom; if (b.top < a.top + 40 || b.bottom > low - 10) box.scrollTop += (b.top + b.bottom) / 2 - (a.top + low) / 2; });
      if (mapKey !== sel) { mapKey = sel; if (v.unlocked.includes(sel)) map.route(sel); }
      $('mapn').textContent = `${v.visited.length}/${DESTS.length}`; $('mapn').setAttribute('aria-label', `${v.visited.length} of ${DESTS.length} places reached`);
      const i = DESTS.findIndex((d) => d.id === sel), d = DESTS[i], c = DEST[sel] || {}, open = v.unlocked.includes(sel), need = DESTS.find((k) => v.unlocked.includes(k.id) && !v.visited.includes(k.id));
      $('card').innerHTML = `<div class="ttl"><h3>${esc(c.name || sel)} <span>${esc(c.zh || '')}</span></h3>${tierTag(d.tier)}</div><p>${open ? esc(c.why || '') : esc(need ? fill(T('lockedPlace', 'Reach {place} first'), { place: placeName(need.id) }) : UI.placeLocked)}</p>${open && !v.visited.includes(sel) && newThing(d.intro) ? `<p class="best">${esc(T('newThing', 'New today:'))} ${esc(newThing(d.intro))}</p>` : ''}${open && v.best[sel] ? `<p class="best">${esc(UI.best)} ${clock(v.best[sel])}</p>` : ''}
        <div class="tod" role="group" aria-label="${esc(T('time', 'Time of day'))}">${[['morning', 'Morning', 'rise'], ['noon', 'Noon', 'sun'], ['evening', 'Evening', 'dusk'], ['night', 'Night', 'moon']].map(([k, n, i]) => `<button data-a="tod" data-v="${k}" aria-pressed="${tod === k}">${svg(i)}<span>${esc(T(k, n))}</span></button>`).join('')}</div>
        <div class="acts"><button class="btn alt" data-a="surprise">${esc(T('surprise', 'Surprise me'))}</button><button class="btn" data-a="go" ${open ? '' : 'disabled'}>${esc(open ? T('go', 'Gia!') : UI.locked)}</button></div>`;
    },
    begin(id, far = 0) { const n = { mural: 'Armenian Murals', kapitan: 'Kapitan Keling', chendul: 'Penang Rd Cendol', bluemansion: 'Blue Mansion', ckt: 'Chulia Stalls', peranakan: 'Peranakan', clocktower: 'Clock Tower', chowrasta: 'Chowrasta' }[id] || placeName(id); show($('far'), far > 0.03); $('far').style.left = `calc((100% - 24px) * ${far.toFixed(3)} + 5px)`; text('dest', n); api.sig(0); last.e = last.boost = null; api.foodAhead(null); },
    energy(sim) { const e = sim.energy; bar($('ebar'), e / 100); bar($('xbar'), (e - 100) / 30); const k = Math.round(e); if (last.e !== k) { $('energy').classList.toggle('low', !!sim.low); if (last.e - k > 5 || k - last.e > 5) { const c = k < last.e ? 'hurt' : 'fed'; $('energy').classList.remove('hurt', 'fed'); void $('energy').offsetWidth; $('energy').classList.add(c); } last.e = k; $('energy').setAttribute('aria-valuenow', k); } },
    boosts(sim) { // one chip per booster that is running
      const on = Object.entries(sim.boosts || {}).filter(([, v]) => v > 0), key = on.map(([k]) => k).join(); if (last.boost !== key) { last.boost = key; $('boosts').innerHTML = on.map(([k]) => `<div class="chip b-${k}"><span>${esc(FOOD.BOOST?.[k]?.name || nice(k))}</span>${k === 'shield' ? '' : `<b><i data-k="${k}"></i></b>`}</div>`).join(''); peak = {}; }
      for (const [k, v] of on) { peak[k] = Math.max(peak[k] || 0, v); const el = $('boosts').querySelector(`[data-k=${k}]`); if (el) bar(el, v / peak[k]); }
    },
    foodAhead(f, m) { // the next stall: dish, street, how far. Keep left and the car stops by itself
      const e = $('cfood'); show(e, !!f); if (!f) return;
      if (last.fa !== f) { last.fa = f; last.fm = null; e.innerHTML = `${dish(f.food)}<div><h3>${esc(FOOD.FOODS[f.food]?.name || f.sign)}</h3><p>${esc(f.where || f.place)}</p>${f.award ? `<i>${esc(award(f.award))}</i>` : ''}</div><strong>${svg('left')}<span></span></strong>`; }
      const s = `${Math.ceil(m / 10) * 10} m`; if (last.fm !== s) { last.fm = s; e.querySelector('strong span').textContent = s; } },
    eat(food) { // the dish slides in while the car stops for tapau
      show($('tell'), false); tellT = 0;
      const f = FOOD.FOODS[food.food] || { name: food.food }, b = FOOD.BOOST?.[f.boost]; $('big').innerHTML = `<div class="dish">${dish(food.food)}<h3>${esc(f.name)} <span>${esc(f.zh || '')}</span></h3><p><b>${esc(food.place || '')}</b></p>${food.where ? `<p class="st">${esc(food.where)}</p>` : ''}${food.fact ? `<p class="fact">${esc(food.fact)}</p>` : ''}<p class="tags">${food.award ? `<i>${esc(award(food.award))} ${FOOD.GUIDE_YEAR}</i>` : ''}${food.energy ? `<em>+${food.energy} energy</em>` : ''}${b ? `<em>${esc(b.name)}</em>` : ''}</p></div>`; },
    sig(d) { $('sl').classList.toggle('on', d === -1); $('sr').classList.toggle('on', d === 1); },
    hud(sim, st) {
      api.energy(sim); api.boosts(sim); bar($('sbar'), st.progress); $("dot").style.left = `calc((100% - 24px) * ${st.progress.toFixed(4)})`; text('togo', `${fmt(Math.ceil(st.toGo / 10) * 10)} m ${UI.toGo || 'to go'}`);
      const u = sim.uncleT > 0 && sim.uncleArmed; show($('cun'), u); if (u) bar($('cun').querySelector('i'), sim.uncleT / 7.5); $('danger').classList.toggle('on', u);
    },
    calm() { $('danger').classList.remove('on'); },
    big(t, small = '', yel = false) { $('big').innerHTML = `<div class="cap${yel ? ' yel' : ''}">${esc(t)}${small ? `<small>${esc(small)}</small>` : ''}</div>`; },
    tell(h) { const t = HABIT[h]; if (!t) return; const e = $('tell'); e.innerHTML = `<h3>${esc(t.name)}<span>${esc(t.zh)}</span></h3><p>${esc(t.tell)}</p>`; show(e, true); e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; tellT = 4.2; },
    hint(t) { const e = $('tell'); e.innerHTML = `<p>${esc(t)}</p>`; show(e, true); tellT = 4.5; },
    bubble(t, target, life = 1.7) { if (!t) return; on('talk'); for (const b of bubbles.splice(0)) b.el.remove(); const el = document.createElement('div'); el.className = 'bub'; el.textContent = t; fx.append(el); bubbles.push({ el, target, life, max: life, w: 0 }); },
    clear() { bubbles.splice(0).forEach((b) => b.el.remove()); show($('tell'), false); tellT = 0; $('big').innerHTML = ''; },
    tick(dt, proj, w, h) {
      if (tellT > 0 && (tellT -= dt) <= 0) show($('tell'), false);
      for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; b.life -= dt; const p = b.target(P, proj); if (b.life <= 0 || !p) { b.el.remove(); bubbles.splice(i, 1); continue; }
        if (!b.w) { b.w = b.el.offsetWidth; b.h = b.el.offsetHeight; } const k = Math.min(1, (b.max - b.life) / 0.12);
        const x = Math.max(8, Math.min(w - b.w - 8, p.x - b.w / 2)), y = Math.max(h * 0.2, Math.min(h - b.h - 90, p.y - b.h - 12)); b.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${k})`; b.el.style.opacity = Math.min(1, b.life / 0.2); }
    },
    paused() { wrap('pz', `<h2>${esc(UI.paused)}</h2><p class="help">${esc(touch ? UI.helpTouch : UI.helpKeys)}</p><p class="help">${esc(T('helpSignal', touch ? 'Arrow buttons: your signal. Nobody forces you.' : 'Q / E: your signal. Nobody forces you.'))}</p><div class="acts"><button class="btn alt" data-a="menu">${esc(UI.menu)}</button><button class="btn" data-a="resume">${esc(UI.resume)}</button></div>`); },
    songs(have, arcade, bad) { // the player's own audio files. They stay on this device
      const S = { main: ['Main song', 'Menu, map and easy roads'], drive: ['Driving song', 'Medium roads and worse'], sad: ['Sad song', 'When you havent arrive gok'] };
      wrap('so', `<h2>My songs</h2><p class="help">Pick songs you have on this device. The game plays them arcade style. They never leave your device.</p><div class="scroll">${Object.entries(S).map(([k, [n, w]]) => `<div class="item"><h4>${n}</h4><span class="tag">${have[k] ? esc(typeof have[k] === 'string' ? have[k].slice(0, 22) : 'Your song') : 'Built-in tune'}</span><p>${bad === k ? '<b style="color:var(--red)">Cannot play that file. Try an MP3 or M4A.</b>' : w}</p><div class="acts"><button class="btn alt" data-a="songclear" data-v="${k}" ${have[k] ? '' : 'disabled'}>Remove</button><label class="btn alt pickf">Choose a song<input type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac" data-song="${k}"></label></div></div>`).join('')}</div>
      <div class="acts"><button class="btn alt" data-a="arcade" aria-pressed="${arcade}">Arcade ${arcade ? 'on' : 'off'}</button><button class="btn" data-a="close">${esc(UI.back || 'Back')}</button></div>`); },
    licence(v) { wrap('li', `<h2>${esc(UI.habits)} ${v.seen.length}/${HABITS.length}</h2><div class="scroll">${HABITS.map((k) => v.seen.includes(k) && HABIT[k] ? `<button class="item" data-a="practise" data-v="${k}"><h4>${esc(HABIT[k].name)}</h4><span class="tag">${esc(UI.practise || 'Practise')}</span><p>${esc(HABIT[k].tell)}</p></button>` : `<div class="item lock"><h4>???</h4><p>${esc(UI.notMet || 'You have not met this driver yet.')}</p></div>`).join('')}</div><div class="acts one"><button class="btn" data-a="close">${esc(UI.back || 'Back')}</button></div>`); },
    food(v) { // every famous stop on the road, then the whole Penang Michelin list
      const F = FOOD, ate = (id) => v.places.includes(id), M = F.MICHELIN, got = M.filter((k) => ate(k.stop)).length;
      const row = (n, what, where, tag, id, pic) => `<div class="item eat ${id && ate(id) ? 'on' : ''}">${pic ? dish(pic) : ''}<div><h4>${esc(n)}</h4><p>${esc(what)}${where ? `<br><b>${esc(where)}</b>` : ''}</p>${tag ? `<span class="tag">${esc(tag)}</span>` : ''}</div></div>`;
      const list = (k) => M.filter((m) => m.award === k).map((m) => row(m.name, m.what, m.where, m.stop ? (ate(m.stop) ? 'Eaten' : 'On the road') : '', m.stop, m.food)).join('');
      wrap('fo', `<h2>Penang food guide</h2><p class="help show">You ate at ${v.places.length} of ${F.PLACES.length} famous stops. ${got} of them are Michelin places.</p><div class="scroll"><h3>Old favourites</h3>${F.PLACES.filter((q) => !q.award).map((q) => row(q.place, `${F.FOODS[q.food].name}. ${q.fact}`, q.where, ate(q.id) ? 'Eaten' : 'On the road', q.id, q.food)).join('')}
      ${['bib', 'star', 'sel'].map((k) => `<h3>${esc(F.AWARD[k])} ${F.GUIDE_YEAR} (${M.filter((m) => m.award === k).length})</h3>${list(k)}`).join('')}<p class="help show">From the Michelin Guide ${F.GUIDE_YEAR} list for Penang. This game is not connected to Michelin. Check opening days before you go.</p></div><div class="acts one"><button class="btn" data-a="close">${esc(UI.back || 'Back')}</button></div>`); },
    garage(v) { wrap('ga', `<h2>${esc(UI.garage)}</h2><div class="scroll">${v.cars.map((c) => `<button class="item ${c.id === v.car ? 'on' : ''} ${c.owned ? '' : 'lock'}" data-a="car" data-v="${c.id}" ${c.owned ? '' : 'disabled'}><h4>${esc(CARS[c.id]?.name || c.id)}</h4><span class="tag">${c.owned ? (c.id === v.car ? esc(UI.using || 'Driving') : esc(UI.use || 'Use')) : ''}</span><p>${esc(c.owned ? CARS[c.id]?.line : fill(UI.unlock, { n: c.need }))}</p></button>`).join('')}</div><div class="acts one"><button class="btn" data-a="close">${esc(UI.back || 'Back')}</button></div>`); },
    // won or lost. o = sim.over (lost) or null, r = meta.finish()
    wasted(t) { $('big').innerHTML = `<div class="wst">${esc(t)}</div>`; },
    result(o, r, sim, { title, sub, practice, signals, fails = 0 }) {
      const t = o && (o.cause === 'empty' ? { name: 'No energy', zh: '没力', tell: 'Crashes and time drain you. When you see a yellow food sign, go to the left lane and the car stops to eat.' } : HABIT[o.habit] || HABIT.block), c = DEST[r.dest] || {};
      wrap('res', `${r.won ? `<p class="stamp">${esc(practice ? UI.practise : UI.arrived)}</p>` : `<p class="stamp bad">${esc(practice ? UI.practise : UI.failed)}</p>`}<h2>${esc(title)}</h2>${sub ? `<p class="mid">${esc(sub)}</p>` : ''}
      ${practice ? '' : `<div class="trip"><b><i style="transform:scaleX(${(r.progress).toFixed(3)})"></i></b><div><span>${esc(STAGE.bridge.en)}</span><span>${esc(c.name || r.dest)}</span></div></div>`}
      ${t ? `<div class="why"><b>${esc(t.name)}</b> ${esc(t.zh)}<br>${esc(t.tell)}</div>` : ''}
      <div class="stats"><div><b>${clock(sim.time)}</b>${esc(UI.time)}</div><div><b>${sim.reads}</b>${esc(UI.reads)}</div><div><b>${signals}</b>${esc(UI.signals)}</div></div>
      ${(r.meals || []).length ? `<div class="ate">${r.meals.map((k) => `<div>${dish(k.food)}<p><b>${esc(k.place)}</b>${esc(k.where || '')}</p></div>`).join('')}</div>` : ''}${r.opened ? `<p class="done">${esc(T('opened', 'New place open:'))} ${esc(placeName(r.opened))}</p>` : ''}${(r.unlocked || []).map((k) => `<p class="done">${esc(UI.unlocked)} ${esc(CARS[k]?.name || k)}</p>`).join('')}${r.newBest ? `<p class="done">${esc(UI.newBest)}</p>` : ''}
      <div class="acts">${o && !practice && o.habit && o.cause !== 'empty' && fails > 2 ? `<button class="btn alt wide" data-a="practise" data-v="${esc(o.habit)}">Practise this driver</button>` : ''}${practice && r.won ? `<button class="btn alt" data-a="menu">${esc(UI.menu)}</button><button class="btn" data-a="again">${esc(UI.again)}</button>` : r.won ? `<button class="btn alt" data-a="again">${esc(T('replay', 'Drive again'))}</button><button class="btn" data-a="tomap">${esc(UI.next)}</button>` : `<button class="btn alt" data-a="${practice ? 'menu' : 'tomap'}">${esc(practice ? UI.menu : T('map', 'Map'))}</button><button class="btn" data-a="again">${esc(UI.again)}</button>`}</div>`);
    },
  };
  return api;
}
