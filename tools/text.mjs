// Every word the player sees, out to a spreadsheet and back.
//   node tools/text.mjs out list.json          all texts with an id, the text now and where it shows
//   node tools/text.mjs in edits.json [--write] checks the edits, then (with --write) puts them in the source files
// Spreadsheet side: tools/text-sheet.py. Texts the game never shows are left out (see SKIP).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DEST } from '../src/copy.js';
const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');

// plain string literals with their position. Comments and templates are stepped over; these files have no quotes inside a regex.
function literals(s) {
  const out = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '/' && s[i + 1] === '/') { i = s.indexOf('\n', i); if (i < 0) break; }
    else if (c === '/' && s[i + 1] === '*') i = s.indexOf('*/', i) + 1;
    else if (c === '`') { for (i++; s[i] !== '`'; i++) if (s[i] === '\\') i++; }
    else if (c === "'" || c === '"') { const a = i; for (i++; s[i] !== c; i++) if (s[i] === '\\') i++; out.push({ a, b: i + 1, q: c, text: (0, eval)(s.slice(a, i + 1)) }); }
  }
  return out;
}
// run a copy of the file where every literal is a marker, so each value can be traced back to its place in the source
async function trace(src, lits) {
  let s = '', at = 0; lits.forEach((l, i) => { s += src.slice(at, l.a) + JSON.stringify(`\u0001${i}\u0001`); at = l.b; }); s += src.slice(at);
  const m = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(s)), found = [], seen = new Set();
  const walk = (v, p) => { if (typeof v === 'string') { const k = /^\u0001(\d+)\u0001$/.exec(v); if (k && !seen.has(k[1])) { seen.add(k[1]); found.push([p, lits[k[1]]]); } } else if (v && typeof v === 'object') for (const k of Object.keys(v)) walk(v[k], [...p, k]); };
  for (const k of Object.keys(m)) walk(m[k], [k]); return found;
}

const SKIP = [/^(SHOPS|NAMES|SEP|STOPS\.\w+\.\d+\.(id|food|place|where|source))\b/, /^HABIT\.\w+\.calls/, /^LINES\.(kopi|stage|siao|streak|moto|traffic|signal|nosignalback|scold|rain|jam|kl)\b/, /^STAGE\.\w+\.line/, /^TIER\.\w+\.sub/, /^DEST\.\w+\.sign/, /^TRIP\.(leg|next)\b/,
  /^CAST\.\d+\.(id|community|look)/, /^(FOODS|BOOST)\.\w+\.(line|boost)$/, /^NOPORK/, /^SPOTS\.\w+\.img/,
  /^UI\.(title|namePick|nameType|nameChange|chooseWho|customise|signalLeft|signalRight|places|placeNew|tripTo|from|lowEnergy|extraHealth|foodAhead|eaten|tasted|tastedNone|eating|boosters|hits|trips|wins|reached|newHabit|distance|metres|crash|kopi|shield|done|sound|mute|stage|swipe|horn|brake|loading|rotate)$/];
const LINES = { read: 'You dodge well, big text', rough: 'On a bumpy road', low: 'Energy is low', food: 'Just ate', skipfood: 'Drove past a food stall', hungry: 'Must eat now', coins: 'Many coins in a row', rush: 'Coins count double', bought: 'Bought a new car', broke: 'Not enough coins. {n} = coins short', gostan: 'After a crash, reversing', idle: 'Bubble on the main menu', set: 'Got through heavy traffic', close: 'Near miss' };
const TRIP = { start: 'Start of the trip', almost: 'Nearly there', win: 'Arrived', fail: 'Did not arrive', hit: 'Hit something but can still drive' };
const POLICE = { title: 'Big text when you hit a person', lines: 'Result page after hitting a person', officer: 'The police officer says', walker: 'Tourist you hit says', walkerLines: 'Result page after hitting a tourist', person: 'Person crossing, after you hit them' };
const UNCLE = { start: 'Uncle, start of the trip', bump: 'Uncle, when you bump something', caught: 'Uncle, when he catches you' };
const PART = { name: 'name', zh: 'Chinese name', tell: 'tip', dead: 'line after you hit this driver', why: 'reason to go, on the map card', arrive: 'said when you arrive', line: 'short line', ability: 'what the car does', en: 'English name', sign: 'signboard', fact: 'fact shown when you eat', about: 'line under the picture' };
const SECTION = [[/^(next|picked|bonus|placeLocked)$/, 'Result page and others'], [/^(nextCar|allCars)$/, 'Car page'], [/^(tile|places|first|next|all|coins|purse|play|sub)/, 'Main menu'], [/^(name|character|base|skin|hair|top|color|bottom|extra)/, 'Character page'], [/^(map|level|surprise|locked|opened|newT|startPin|morning|noon|evening|night|go$|best)/, 'Map page'], [/^(food|ateIt|onRoad)/, 'Food guide page'], [/^(ex[A-Z]|garage|use|using|buy|need|yours|newCar|prevCar|nextCar|health|tummy|coinBar|tough)/, 'Car page'], [/^(habits|practi|notMet)/, 'Driver types page'], [/^(teach|helpS|helpT|helpK|paused|resume)/, 'Pause and how to play'], [/^(stuck|reload|noWebgl)/, 'Error message'], [/^(energy|uncle|eat|keep|hungry|full|secs|toGo|plus|skip)/, 'While driving']];
function describe(p, M) { // [tab, where]
  const [g, a, b] = p, c = M[g]?.[a], who = (x) => x?.name || x?.place || a;
  if (g === 'LINES') return ['Talking', LINES[a] || a]; if (g === 'TRIP') return ['Talking', TRIP[a] || a]; if (g === 'POLICE') return ['Talking', POLICE[a] || a]; if (g === 'UNCLE') return ['Talking', UNCLE[a] || a];
  if (g === 'DEST') return [b === 'why' || b === 'arrive' ? 'Talking' : 'Places, people, cars', `${who(c)}: ${PART[b]}`];
  if (g === 'SPOTS') return ['Places, people, cars', `${DEST[a]?.name || a}: ${PART[b]}`];
  if (g === 'HABIT') return ['Bad drivers', `${who(c)}: ${PART[b]}`];
  if (g === 'UI') return ['Buttons and labels', (SECTION.find(([r]) => r.test(a)) || [0, 'Result page and others'])[1]];
  if (g === 'TIER') return ['Buttons and labels', 'Difficulty on the map']; if (g === 'OPTION') return ['Buttons and labels', 'Clothes and hair choices']; if (g === 'SHORT') return ['Places, people, cars', 'Short place name while driving'];
  if (g === 'STAGE') return ['Places, people, cars', `Street: ${PART[b]}`]; if (g === 'CAST') return ['Places, people, cars', `Character ${c.name}: ${PART[b]}`]; if (g === 'CARS') return ['Places, people, cars', `Car ${c.name}: ${PART[b]}`];
  if (g === 'BOOST') return ['Food', 'Booster name']; if (g === 'FOODS') return ['Food', `${c.name}: ${PART[b]}`]; if (g === 'STOPS') { const s = c[b]; return ['Food', `${s.place}: ${PART[p[3]]}`]; }
  return ['Buttons and labels', g];
}
const isSign = (t) => /[A-Za-z]{2,}|[\u4e00-\u9fff]/.test(t) && !/^[a-z]+$|^#|^\.\/|^[a-z]\w*\.js$|px |^\d+$/.test(t);

export async function all() {
  const out = [];
  for (const file of ['copy.js', 'spots.js', 'food.js', 'signs.js']) {
    const src = read(file), lits = literals(src);
    if (file === 'signs.js') { // drawn straight on canvas, so take the literals from the sign tables
      const from = src.indexOf('export const PLATE'), end = src.indexOf('\n};', src.indexOf('const ART')); lits.forEach((l, i) => { if (l.a > from && l.a < end && isSign(l.text)) out.push({ id: `SIGN.${i}`, tab: 'Road signs', where: src.slice(src.lastIndexOf('\n', l.a) + 1, l.a).includes('HOTEL =') ? 'Hotel name (invented)' : 'Road sign or signboard', text: l.text, file, l }); }); continue;
    }
    const cut = file === 'food.js' ? src.slice(0, src.indexOf('// Every famous stop once')) : src, M = await import(pathToFileURL(path.join(SRC, file)));
    for (const [p, l] of await trace(cut, literals(cut).filter((l) => l.a > src.indexOf('\nexport const')))) { // helpers above the first list are code, not text
      const id = p.join('.'); if (SKIP.some((r) => r.test(id)) || (!l.text && p.at(-1) !== 'zh')) continue; const [tab, where] = describe(p, M); out.push({ id, tab, where, text: l.text, list: /^\d+$/.test(p.at(-1)), file, l }); }
  }
  return out;
}
const marks = (t) => (t.match(/\{\w+\}/g) || []).sort();
const quote = (t, q) => { const s = JSON.stringify(t); if (q === '"' || t.includes("'")) return s; return `'${s.slice(1, -1).replace(/\\"/g, '"')}'`; };

// edits: [{id, was, text}]. text 'DELETE' removes a line (or empties a Chinese name). Several lines in one cell = several lines, for the random ones.
export async function plan(edits) {
  const now = new Map((await all()).map((t) => [t.id, t])), bad = [], warn = [], todo = [], gone = {};
  for (const e of edits) {
    const t = e.nth === undefined ? now.get(e.id) : [...now.values()].filter((x) => x.id.startsWith('SIGN.') && x.text === e.was)[e.nth], say = (m) => bad.push(`${e.id}: ${m}`); if (!t) { say('not in the game any more'); continue; }
    if (t.text !== e.was) { say(`the game text changed since the export ("${t.text}")`); continue; }
    if (e.text.trim() === 'DELETE') { if (t.list) { const g = e.id.replace(/\.\d+$/, ''); gone[g] = (gone[g] || 0) + 1; todo.push({ t, code: null }); } else if (/\.zh$|Zh$/.test(e.id)) todo.push({ t, code: "''" }); else say('this one cannot be removed, it needs some text'); continue; }
    const lines = e.text.split(/\r?\n/).map((x) => x.trim()).filter(Boolean); if (!lines.length) { say('empty'); continue; } if (lines.length > 1 && !t.list) { say('only one line fits here'); continue; }
    const group = t.list ? [...now.values()].filter((x) => x.id.replace(/\.\d+$/, '') === e.id.replace(/\.\d+$/, '')).flatMap((x) => marks(x.text)) : marks(t.text), ok = new Set([...group, ...(/^(TRIP|LINES|POLICE)\./.test(e.id) ? ['{name}', '{place}'] : [])]);
    for (const x of lines) { const no = marks(x).filter((m) => !ok.has(m)); if (no.length) say(`${no.join(' ')} does not work here`); if (/[<>]/.test(x)) say('no < or >'); if (!t.list || /^LINES\.broke/.test(e.id)) for (const m of marks(t.text)) if (!x.includes(m)) say(`${m} is missing`); if (x.length > Math.max(14, t.text.length * 1.5)) warn.push(`${e.id}: much longer than before, check that it fits: "${x}"`); }
    todo.push({ t, code: lines.map((x) => quote(x, t.l.q)).join(', ') });
  }
  for (const [g, n] of Object.entries(gone)) if ([...now.values()].filter((x) => x.list && x.id.replace(/\.\d+$/, '') === g).length <= n) bad.push(`${g}: keep at least one line`);
  return { bad, warn, todo };
}
export function apply(todo) {
  const files = {}; for (const x of todo) (files[x.t.file] ||= []).push(x);
  for (const [f, list] of Object.entries(files)) { let s = read(f); for (const { t: { l }, code } of list.sort((a, b) => b.t.l.a - a.t.l.a)) { let { a, b } = l; if (code === null) { const after = /^\s*,\s*/.exec(s.slice(b)); if (after) b += after[0].length; else a -= /(,\s*)?$/.exec(s.slice(0, a))[0].length; } s = s.slice(0, a) + (code ?? '') + s.slice(b); } fs.writeFileSync(path.join(SRC, f), s); }
}
const [, me, cmd, file, w] = process.argv;
if (me === fileURLToPath(import.meta.url)) {
  if (cmd === 'out') { const t = (await all()).map(({ l, file: f, ...x }) => x); fs.writeFileSync(file, JSON.stringify(t)); console.log(`${t.length} texts`); }
  else if (cmd === 'in') { const { bad, warn, todo } = await plan(JSON.parse(fs.readFileSync(file, 'utf8'))); for (const x of warn) console.log('CHECK', x); for (const x of bad) console.log('PROBLEM', x); console.log(`${todo.length} edits ready, ${bad.length} problems`); if (bad.length) process.exit(1); if (w === '--write') { apply(todo); console.log('written'); } }
  else console.log('node tools/text.mjs out list.json | in edits.json [--write]');
}
