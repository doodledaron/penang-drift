# Levels

A destination is a level. The table is `DESTS` in `src/levels.js`; how tight each level is comes from `HARD` in the same file.
The level sets speed, gaps, warning time and which drivers exist. The street sets the vehicle mix, the habits it favours and its set piece.

## The 16 levels
Speed is m/s. Tight is `HARD`: shorter warnings, smaller gaps, more double blocks. Traffic is vehicles met per minute. Hit is the energy one collision costs. Seconds is a clean trip with food.
The last six columns are arrival rates for human-like bots. "Improving" goes from 700 ms on level 1 to 350 ms on level 16.

| # | Place | Tier | New thing | Legs | Metres | Speed | Tight | Traffic | Hit | Stops | Seconds | slow 700 ms | casual 600 | average 500 | good 350 | sharp 250 | improving |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | chewjetty | easy | nosig | 2 | 1152 | 19 to 21 | 0 | 11 | 18 | 1 | 63 | 100% | 100% | 100% | 100% | 100% | 100% |
| 2 | clocktower | easy | fake (+ decor) | 2 | 1344 | 21 to 23 | 0.38 | 23 | 18 | 1 | 67 | 100% | 100% | 100% | 100% | 100% | 100% |
| 3 | cornwallis | easy | straddle | 3 | 1440 | 23 to 24 | 0.75 | 22 | 18 | 2 | 72 | 100% | 100% | 100% | 100% | 100% | 100% |
| 4 | peranakan | easy | moto | 3 | 1728 | 24 to 25 | 1.1 | 39 | 18 | 2 | 81 | 100% | 100% | 100% | 100% | 100% | 100% |
| 5 | mural | mid | trishaw | 3 | 2016 | 25 to 26 | 1.16 | 40 | 23 | 2 | 89 | 73% | 92% | 97% | 100% | 100% | 87% |
| 6 | khookongsi | mid | wrong | 3 | 2208 | 26 to 27 | 1.04 | 44 | 24 | 2 | 93 | 57% | 78% | 90% | 100% | 100% | 80% |
| 7 | kapitan | mid | double | 4 | 2496 | 27 to 28 | 1.19 | 49 | 24 | 2 | 101 | 42% | 65% | 85% | 100% | 100% | 73% |
| 8 | chowrasta | mid | cross | 4 | 2592 | 28 to 29 | 1.17 | 44 | 24 | 2 | 101 | 23% | 50% | 80% | 98% | 100% | 69% |
| 9 | chendul | hard | hog | 4 | 2784 | 29 to 30 | 1.05 | 51 | 26 | 2 | 105 | 25% | 50% | 76% | 100% | 100% | 77% |
| 10 | komtar | hard | snake | 4 | 2880 | 30 to 31 | 1.18 | 61 | 27 | 2 | 105 | 23% | 53% | 70% | 98% | 100% | 80% |
| 11 | bluemansion | hard | maybe | 4 | 3264 | 31 to 31 | 0.95 | 54 | 28 | 2 | 115 | 8% | 37% | 61% | 98% | 100% | 74% |
| 12 | ckt | hard | insta (+ follow) | 4 | 3360 | 31 to 32 | 0.93 | 56 | 29 | 2 | 116 | 13% | 27% | 58% | 95% | 100% | 80% |
| 13 | gurney | siao | gas | 4 | 3744 | 32 to 33 | 1.03 | 53 | 30 | 2 | 127 | 8% | 25% | 51% | 97% | 100% | 82% |
| 14 | keklok | siao | door | 4 | 3840 | 33 to 34 | 0.945 | 55 | 30 | 2 | 125 | 2% | 15% | 42% | 93% | 100% | 83% |
| 15 | hill | siao | gostan | 4 | 4224 | 34 to 34 | 0.96 | 52 | 30 | 2 | 134 | 3% | 12% | 40% | 97% | 100% | 86% |
| 16 | ferringhi | siao | highbeam | 4 | 4512 | 34 to 35 | 1.01 | 46 | 30 | 2 | 142 | 2% | 10% | 32% | 87% | 100% | 88% |

Trips per number: average 600, improving 120, sharp 30, the others 60, so those are good to about 13 points at worst.
Speed climbs steadily. `HARD` doesn't: some drivers are easier to read than others, so it is tuned per level to keep the average player's curve smooth.
Bracketed habits are close cousins of the new thing (same trick, same way out). They come alone the first time too.
Vans start at level 2, buses and lorries at 3, single motorbikes at 4, motorbike pairs, trishaws and bicycles at 5.

## Rules
- Every trip starts on the bridge. Nothing reverses, parks, weaves in packs, crosses on foot or pedals there.
- The new thing appears alone, twice, as early as the street allows. Nothing from later levels shows up.
- Sitting in one lane is not a plan: after a while the slow ones end up in front of you. A car that never steers never arrives.
- Traffic comes in waves, then a gap. From level 4 on, no quiet stretch is longer than 6 s (longest measured 5.7 s). Every trip has a set piece. The last 250 m are clear.
- Energy: start 100, max 130. A light scrape costs 8. A collision costs one amount: 5 are survived from full on easy, 4 on medium, 3 on hard and very hard. After any collision you are safe for 2.6 s, and whoever you hit drives off.
- Drain per second: easy 0.12, mid 0.5, hard 0.42, siao 0.4. Under 30 the whole road plays at 88% speed, so slower steering is still enough.
- Boosters: turbo 8 s, calm 16 s, thoughts 26 s, super horn 18 s, shield one hit.
- `double`: 2 to 4 parked cars with hazards on in a kerb lane, sometimes a second row on the other side. There is always a clear lane.
- `cross`: someone waits at the kerb, then walks out with a palm up. Brake or change lane. A horn makes them stop and stare. Hitting them ends the trip whatever your energy or booster; nobody is hurt. Not on the bridge, not within 60 m of a stall, one person at a time.
- Food stops sit at least 150 m into their street and the road goes quiet before each one. `makeTrip({ avoid })` swaps dishes someone doesn't eat, keeping the same number of stops.
- Hidden help: `makeTrip({ ease })` with `meta.ease(id)`, 1 after 3 failures in a row at a place, 2 after 6, gone on arrival. Quitting doesn't count as a failure.

## What the tests prove (`node test/sim.mjs`)
- A reader with a 300 ms reaction arrives untouched on every level (640 of 640 trips). With 400 ms, levels 1 to 12 (480 of 480).
- Each habit alone, 4 levels, 40 tries each: no hits.
- The same reader stays untouched on low energy, with calm, with super horn, and with turbo coming and going (levels 6, 11, 16), and at 30, 144 and uneven frame rates.
- A person crossing is on show at least 2.4 s ahead. Braking alone always clears them, also when tired or on a booster. No parked car or person overlaps traffic.
- All 360 food stops tested can be reached, also from the far lane. Driving past is always possible.
- 300 random-input trips, and 300 more with every button and booster at once, each end exactly once.
- never eats: level 1 average 100% good 100%, level 8 average 9% good 55%, level 12 average 6% good 50%, level 16 average 0% good 25%
- Level 12, 470 ms, the same meal with each booster, 600 trips each: none 56%, turbo 74%, shield 77%, calm 65%, thoughts 65%, super horn 76%.

## About the bots
The human-like bot looks at one pattern at a time, with a varying reaction, and sometimes picks a wrong lane and has to correct:
20% of the time at 700 ms, 17% at 600, 15% at 500, 10% at 350, 5% at 250. Half of them brake for people. While hearing thoughts they misread 70% less, which is an assumption.
It is a model, not a measurement of people. Expect to retune `HARD` after real play.

`node test/sim.mjs only PB` runs just those parts. `node test/sim.mjs P 2 8` runs one bot on one level.
