import assert from 'node:assert/strict';
import { createMeta, KEY, CARS } from '../src/meta.js';
import { Sim } from '../src/sim.js';
import { DESTS, makeTrip } from '../src/levels.js';
const mem = (init) => { const m = new Map(init ? [[KEY, init]] : []); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const run = (o = {}) => ({ won: false, time: 100, energy: 0, eaten: [], S: 1000, startS: 0, trip: makeTrip({ dest: o.dest || 'ckt' }), ...o });
const tests = {
  'null, throwing, corrupt and old-format storage all still play'() {
    const boom = { getItem() { throw 1; }, setItem() { throw 1; } };
    for (const st of [null, undefined, boom, mem('{oops'), mem('null'), mem('[]'), mem('"x"'), mem('{"best":5400,"biscuits":80,"missions":[1],"owned":["tiny"],"car":"tiny","visited":"ckt","wins":"9","name":{},"last":"kl"}')]) {
      const m = createMeta(st), v = m.view();
      assert.deepEqual([v.name, v.wins, v.trips, v.car, v.visited, v.best], ['', 0, 0, 'player', [], {}]);
      const r = m.finish(run()); assert.equal(r.won, false); assert.equal(m.view().trips, 1); const n = m.nextDest(); assert.ok(DESTS.some((d) => d.id === n));
    }
  },
  'a win adds the place, survives a reload'() {
    const st = mem(), m = createMeta(st); m.setName('  Ah   Hock '); m.event({ type: 'act', habit: 'nosig' });
    const r = m.finish(run({ won: true, coins: 200, picked: 150, time: 121.34, energy: 61.6, eaten: ['cendol', 'cendol', '<b>'], dest: 'komtar' }));
    assert.deepEqual([r.won, r.dest, r.seconds, r.energyLeft, r.progress, r.newPlace], [true, 'komtar', 121.3, 62, 1, true]);
    assert.ok(m.buy('tiny').ok); assert.ok(m.select('tiny')); assert.equal(m.select('vintage'), false); assert.equal(m.select('x'), false);
    const v = createMeta(st).view(); assert.deepEqual([v.name, v.wins, v.visited, v.car, v.best, v.seen, v.tasted], ['Ah Hock', 1, ['komtar'], 'tiny', { komtar: 121.3 }, ['nosig'], ['cendol']]);
  },
  'a failed trip says how far was left and changes nothing else'() {
    const m = createMeta(mem()), s = run({ S: 3000 }), r = m.finish(s);
    assert.deepEqual(r.nextGoal, { kind: 'place', id: 'ckt', left: s.trip.total - 3000, unit: 'm' }); assert.ok(r.progress > 0.8 && r.progress < 1);
    assert.deepEqual([m.view().wins, m.view().visited], [0, []]); assert.equal(m.finish(s), r); assert.equal(m.view().trips, 1);
  },
  'best time only improves, dev starts do not count'() {
    const m = createMeta(mem()); m.finish(run({ won: true, time: 120 })); assert.equal(m.finish(run({ won: true, time: 130 })).newBest, false); assert.equal(m.finish(run({ won: true, time: 110 })).newBest, true);
    assert.equal(m.view().best.ckt, 110); m.finish(run({ won: true, time: 5, startS: 3000 })); assert.equal(m.view().best.ckt, 110); assert.equal(m.view().wins, 3);
  },
  'places open one by one: a new place opens the next, a replay does not'() {
    const st = mem(), m = createMeta(st); assert.deepEqual(m.view().unlocked, DESTS.slice(0, 3).map((d) => d.id));
    for (let i = 0; i < 16; i++) {
      const d = m.nextDest(); assert.equal(d, DESTS[i].id); assert.equal(m.view().level(d), i + 1);
      assert.equal(m.finish(run({ dest: d })).opened, null);
      const r = m.finish(run({ won: true, dest: d })); assert.equal(r.opened, DESTS[i + 3]?.id ?? null); assert.equal(m.finish(run({ won: true, dest: d })).opened, null);
    }
    const v = createMeta(st).view(); assert.equal(v.unlocked.length, 16); assert.equal(v.visited.length, 16); assert.equal(m.nextDest(), DESTS[0].id);
    assert.deepEqual(createMeta(mem('{"visited":["ferringhi","x",3]}')).view().unlocked, [...DESTS.slice(0, 4).map((d) => d.id), 'ferringhi']);
  },
  'development phase: every place is open, and the save still remembers only what was reached'() {
    const st = mem(), m = createMeta(st, { allOpen: true }); assert.equal(m.view().unlocked.length, 16); assert.equal(m.nextDest(), DESTS[0].id);
    const r = m.finish(run({ won: true, dest: 'ferringhi' })); assert.deepEqual([r.newPlace, r.opened, m.view().visited], [true, null, ['ferringhi']]);
    assert.equal(createMeta(st).view().unlocked.length, 5);
  },
  'look and cast are saved, rubbish is dropped'() {
    const st = mem(), m = createMeta(st); assert.equal(m.view().look, null); m.setCast('ah-hock'); m.setLook({ base: 'uncle', skin: 2, hair: {}, top: 'x'.repeat(99), evil: 1 });
    const v = createMeta(st).view(); assert.deepEqual([v.castId, v.look], ['ah-hock', { base: 'uncle', skin: 2 }]); v.look.skin = 9; assert.equal(m.view().look.skin, 2);
    assert.equal(m.setCast('<b>'), null); assert.equal(m.setLook('no'), null); const w = createMeta(mem('{"look":[1],"castId":{}}')).view(); assert.deepEqual([w.look, w.castId], [null, null]);
  },
  'help after 3 failures in a row, per place, gone on arrival, saved'() {
    const st = mem(), m = createMeta(st), lose = (dest) => m.finish(run({ dest, over: { cause: 'crash' } })); assert.equal(m.ease('ckt'), 0);
    lose('ckt'); lose('ckt'); m.finish(run({})); assert.equal(m.ease('ckt'), 0); lose('mural'); lose('ckt'); assert.deepEqual([m.ease('ckt'), m.ease('mural'), createMeta(st).ease('ckt')], [1, 0, 1]);
    for (let i = 0; i < 9; i++) lose('ckt'); assert.equal(m.ease('ckt'), 2); m.finish(run({ won: true })); assert.equal(m.ease('ckt'), 0);
    for (const f of ['[1]', '"x"', '{"ckt":"9","mural":-4,"x":9}', 'null', '{"ckt":{}}']) { const w = createMeta(mem(`{"fails":${f}}`)); assert.equal(w.ease('ckt') + w.ease('mural') + w.ease('nope'), 0); }
    const L = makeTrip({ dest: 'ckt', ease: 9 }); assert.equal(L.ease, 2); assert.equal(makeTrip({ dest: 'ckt', ease: NaN }).ease, 0);
  },
  'names: trimmed, no markup, any script'() {
    const m = createMeta(mem()); assert.equal(m.setName('<b>Ah Kao</b>'), 'bAh Kao/b'); assert.equal(m.setName('阿福'), '阿福'); assert.equal(m.setName(null), ''); assert.equal(m.setName('x'.repeat(50)).length, 14);
  },
  'coins: kept win or lose, paid once, never from practice or dev starts'() {
    const st = mem(), m = createMeta(st), s = run({ coins: 40, picked: 33, over: { cause: 'crash' } }), r = m.finish(s);
    assert.deepEqual(r.coins, { picked: 33, bonus: 7, total: 40, purse: 40 }); m.finish(s); assert.equal(m.view().coins, 40);
    m.finish(run({ won: true, coins: 60, picked: 20 })); m.finish(run({ won: true, coins: 60, startS: 500 })); m.finish(run({ coins: 60, only: 'fake' })); m.finish(run({ coins: NaN })); m.finish(run({ coins: -5 }));
    assert.equal(m.view().coins, 100); assert.equal(createMeta(st).view().coins, 100);
  },
  'shop: pay once, drive it, cannot overspend, survives a reload'() {
    const st = mem(), m = createMeta(st); assert.deepEqual(m.buy('tiny'), { ok: false, id: 'tiny', coins: 0, short: 120 }); assert.equal(m.select('tiny'), false);
    const r = m.finish(run({ coins: 130, picked: 130 })); assert.deepEqual([r.canBuy, r.nextCar], [['tiny'], { id: 'tiny', price: 120, left: 0 }]);
    assert.deepEqual(m.buy('tiny'), { ok: true, id: 'tiny', coins: 10, short: 0 }); assert.equal(m.buy('tiny').ok, false); assert.equal(m.buy('nope').ok, false); assert.equal(m.view().coins, 10);
    const v = createMeta(st).view(); assert.deepEqual([v.car, v.coins, v.cars.filter((c) => c.owned).map((c) => c.id), v.ability.scrape], ['tiny', 10, ['player', 'tiny'], CARS[1].ability.scrape]);
    assert.ok(m.select('player')); assert.equal(m.view().ability.scrape, 1);
  },
  'cars earned before coins existed are kept, new cars are not given away'() {
    const st = mem('{"wins":6,"car":"mpv","visited":["ckt"]}'), v = createMeta(st).view();
    assert.deepEqual([v.car, v.coins, v.cars.filter((c) => c.owned).map((c) => c.id)], ['mpv', 0, ['player', 'tiny', 'sedan', 'taxi', 'mpv']]);
    const m = createMeta(st); m.finish(run({ won: true, coins: 5 })); for (let i = 0; i < 9; i++) m.finish(run({ won: true })); assert.equal(createMeta(st).view().cars.filter((c) => c.owned).length, 5);
    for (const bad of ['{"coins":1e99,"owned":"x"}', '{"coins":-4,"owned":[1]}', '{"coins":"9","owned":["racer"]}', '{"coins":5,"owned":["evil","ev"],"car":"evil"}']) { const w = createMeta(mem(bad)).view(); assert.ok(w.coins >= 0 && w.coins <= 1e6 && w.cars[0].owned && w.car === 'player'); assert.ok(!w.cars.find((c) => c.id === 'racer').owned); }
  },
  'works with a real trip'() {
    const m = createMeta(mem()), s = new Sim({ trip: makeTrip({ dest: 'mural' }) }); while (!s.over) { s.step(1 / 60); for (const e of s.events) m.event(e, s); s.events.length = 0; }
    const r = m.finish(s); assert.equal(r.won, false); assert.equal(r.energyLeft, 0); JSON.stringify([m.view(), r]);
  },
};
let bad = 0;
for (const [name, fn] of Object.entries(tests)) { try { fn(); console.log('ok  ', name); } catch (e) { bad++; console.log('FAIL', name, '\n', e.message, e.stack.split('\n').find((l) => l.includes('meta.mjs'))); } }
console.log(bad ? `FAILED: ${bad}` : 'ALL PASS'); process.exit(bad ? 1 : 0);
