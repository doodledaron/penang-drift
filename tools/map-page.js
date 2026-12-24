// Test page entry for the map: hash = state (start | mid | full).
import { createMap } from '../src/map.js';
import { DESTS } from '../src/levels.js';
import * as copy from '../src/copy.js';
const ids = DESTS.map((d) => d.id), n = { start: [3, 0], mid: [8, 5], full: [16, 13] }[location.hash.slice(1)] || [3, 0];
window.picked = [];
window.map = createMap(document.getElementById('m'), { dests: DESTS, unlocked: ids.slice(0, n[0]), visited: ids.slice(0, n[1]), current: ids[n[1]], copy, onPick: (id) => { window.picked.push(id); window.map.update({ current: id }); window.last = window.map.route(id); } });
window.ids = ids;
