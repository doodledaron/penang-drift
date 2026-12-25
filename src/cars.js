// The cars you can buy with coins, and what each one really does. Pure data. Names and lines: copy.js CARS. Models: vehicles.js.
// Every car has the same hit size and speed, so the road stays fair; the abilities are what you pay for.
// hp = extra health: a bigger tank, so a crash takes a smaller part of it. It doesn't let you skip food: every car must eat.
// hunger = how fast energy runs down (never under 0.9, or a clean driver could arrive without eating). crash / scrape = share of the damage you take.
// coin = coins are worth this much more. magnet = lanes to each side it pulls coins from. boost = how long boosters last.
// rough = bumpy road doesn't slow you. start = booster you set off with.
export const BASE = { hp: 0, hunger: 1, crash: 1, scrape: 1, coin: 1, magnet: 0, boost: 1, rough: false, start: null };
// need = arrivals that gave you this car before coins existed. People who had it keep it.
const C = (id, price, ability, need = null) => ({ id, price, need, ability: { ...BASE, ...ability } });
export const CARS = [
  C('player', 0, {}, 0),
  C('tiny', 120, { scrape: 0.35 }, 1),
  C('sedan', 280, { hunger: 0.9 }, 2),
  C('taxi', 480, { coin: 1.5 }, 6),
  C('mpv', 750, { hp: 30 }, 4),
  C('vintage', 950, { magnet: 1 }, 10),
  C('ev', 1200, { boost: 1.7, hunger: 0.92 }),
  C('defender', 1600, { crash: 0.85, scrape: 0.5, rough: true, hp: 35 }),
  C('racer', 2200, { magnet: 1, coin: 1.25, boost: 1.4, start: 'turbo' }),
];
export const carOf = (id) => CARS.find((c) => c.id === id) || CARS[0];
