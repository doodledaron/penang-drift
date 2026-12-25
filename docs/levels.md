# Levels

A destination is a level. The table is `DESTS` in `src/levels.js`; how tight each level is comes from `HARD` in the same file.
The level sets speed, gaps, warning time and which drivers exist. The street sets the vehicle mix, the habits it favours and its set piece.

## The 16 levels
Speed is m/s. Tight is `HARD`: shorter warnings, smaller gaps, more double blocks. Traffic is vehicles met per minute. Hit is the energy one collision costs. Seconds is a clean trip with food.
The last six columns are arrival rates for human-like bots. "Improving" goes from 700 ms on level 1 to 350 ms on level 16.

| # | Place | Tier | New thing | Legs | Metres | Speed | Tight | Traffic | Hit | Stops | Seconds | slow 700 ms | casual 600 | average 500 | good 350 | sharp 250 | improving |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | chewjetty | easy | nosig | 2 | 1536 | 25 to 27 | 1.5 | 53 | 22 | 1 | 64 | 67% | 70% | 89% | 98% | 100% | 68% |
| 2 | clocktower | easy | fake (+ decor) | 2 | 1728 | 27 to 28 | 1.12 | 59 | 22 | 1 | 68 | 72% | 83% | 94% | 100% | 100% | 75% |
| 3 | cornwallis | easy | straddle | 3 | 2016 | 28 to 29 | 1.9 | 54 | 23 | 2 | 81 | 77% | 90% | 98% | 100% | 100% | 87% |
| 4 | peranakan | easy | moto | 3 | 2016 | 29 to 30 | 1.95 | 58 | 23 | 2 | 78 | 92% | 93% | 98% | 100% | 100% | 91% |
| 5 | mural | mid | trishaw | 3 | 2304 | 30 to 31 | 1.85 | 56 | 24 | 2 | 86 | 53% | 70% | 90% | 97% | 100% | 72% |
| 6 | khookongsi | mid | wrong | 3 | 2592 | 31 to 32 | 1.4 | 57 | 24 | 2 | 93 | 30% | 43% | 75% | 100% | 100% | 48% |
| 7 | kapitan | mid | double | 4 | 2784 | 32 to 32 | 1.65 | 60 | 25 | 2 | 97 | 30% | 52% | 77% | 95% | 100% | 63% |
| 8 | chowrasta | mid | cross | 4 | 2880 | 32 to 33 | 1.2 | 53 | 25 | 2 | 98 | 23% | 58% | 75% | 100% | 100% | 65% |
| 9 | chendul | hard | hog | 4 | 3168 | 33 to 34 | 1.05 | 59 | 27 | 2 | 105 | 20% | 53% | 74% | 97% | 100% | 72% |
| 10 | komtar | hard | snake | 4 | 3456 | 34 to 34 | 1.13 | 68 | 28 | 2 | 111 | 28% | 42% | 66% | 95% | 100% | 74% |
| 11 | bluemansion | hard | maybe | 4 | 3648 | 34 to 35 | 0.98 | 61 | 29 | 2 | 115 | 2% | 23% | 58% | 97% | 100% | 66% |
| 12 | ckt | hard | insta (+ follow) | 4 | 3744 | 35 to 36 | 0.95 | 64 | 30 | 2 | 115 | 8% | 30% | 56% | 97% | 100% | 80% |
| 13 | gurney | siao | gas | 4 | 4128 | 36 to 36 | 1.02 | 64 | 31 | 2 | 127 | 7% | 13% | 44% | 88% | 100% | 84% |
| 14 | keklok | siao | door | 4 | 4416 | 36 to 37 | 0.91 | 62 | 32 | 2 | 130 | 3% | 15% | 36% | 92% | 100% | 84% |
| 15 | hill | siao | gostan | 4 | 4512 | 37 to 37 | 0.94 | 58 | 32 | 2 | 131 | 7% | 15% | 33% | 85% | 97% | 87% |
| 16 | ferringhi | siao | highbeam | 4 | 4896 | 37 to 38 | 1 | 57 | 32 | 2 | 141 | 0% | 7% | 30% | 83% | 100% | 84% |

Trips per number: average 600, improving 120, sharp 30, the others 60, so those are good to about 13 points at worst.
Speed climbs steadily. `HARD` doesn't: some drivers are easier to read than others, so it is tuned per level to keep the average player's curve smooth.
Fakes start only when you are close: 1.5 to 2.1 s ahead (23 to 43 m, was 3.4 s). Five kinds, all seen before any repeats back to back: slide, jab, nose, brake, swing. They share one tell: he stops at the line, a real one keeps coming. Which kind he picks has its own dice, so it never changes the other traffic.
Bracketed habits are close cousins of the new thing (same trick, same way out). They come alone the first time too.
Cars, vans, motorbikes and bicycles are there from level 1. Motorbike pairs, buses and lorries start at level 2, trishaws at 5. Level 4 is still the motorbike lesson: it has twice as many.
Most slow traffic comes in lines of two or three in the same lane, so the road is full but the way out never changes.

## Rules
- Every trip starts on the bridge. Nothing reverses, parks, weaves in packs, crosses on foot or pedals there.
- The new thing appears alone, twice, as early as the street allows. Nothing from later levels shows up.
- Sitting in one lane is not a plan: after a while the slow ones end up in front of you. A car that never steers never arrives.
- Traffic comes in waves, then a gap. No quiet stretch is longer than 6 s (longest measured 5.9 s). Every trip has a set piece. Traffic keeps coming until about 90 m before the destination, then the car pulls over by itself for the last 45 m. The road is empty for about 2 s before that. No three vehicles are ever level across all three lanes.
- Energy: start 100, max 130. A light scrape costs 8. A collision costs one amount: 4 are survived from full on easy and medium, 3 on hard and very hard. After any collision you are safe for 2.6 s, and whoever you hit drives off.
- Drain per second: easy 0.35, mid 0.5, hard 0.42, siao 0.4. Under 30 the whole road plays at 88% speed, so slower steering is still enough.
- Boosters: turbo 8 s, calm 16 s, thoughts 26 s, super horn 18 s, shield one hit.
- `double`: 2 to 4 parked cars with hazards on in a kerb lane, sometimes a second row on the other side. There is always a clear lane.
- `stroll`: a tour group walks up one lane behind a yellow flag, about one group a trip. Never on the bridge or near a food stall. The other lanes are never all blocked. On easy trips they jump clear and it costs a normal collision; from medium on, hitting them brings the police and ends the trip.
- `cross`: someone waits at the kerb, then walks out with a palm up. Brake or change lane. A horn makes them stop and stare. Hitting them ends the trip whatever your energy or booster; nobody is hurt. Not on the bridge, not within 60 m of a stall, one person at a time.
- Food stops sit at least 150 m into their street and the road goes quiet before each one. `makeTrip({ avoid })` swaps dishes someone doesn't eat, keeping the same number of stops.
- Hidden help: `makeTrip({ ease })` with `meta.ease(id)`, 1 after 3 failures in a row at a place, 2 after 6, gone on arrival. Quitting doesn't count as a failure.

## What the tests prove (`node test/sim.mjs`)
- A reader with a 300 ms reaction arrives untouched on every level (640 of 640 trips). With 400 ms, levels 1 to 12 (480 of 480).
- Each habit alone, 4 levels, 40 tries each: no hits.
- The same reader stays untouched on low energy, with calm, with super horn, and with turbo coming and going (levels 6, 11, 16), and at 30, 144 and uneven frame rates.
- A person crossing is on show at least 3.2 s ahead. Braking alone always clears them, also when tired or on a booster. No parked car or person overlaps traffic.
- All 360 food stops tested can be reached, also from the far lane. Driving past is always possible.
- 300 random-input trips, and 300 more with every button and booster at once, each end exactly once.
- never eats: level 1 average 57% good 99%, level 8 average 4% good 54%, level 12 average 4% good 43%, level 16 average 1% good 33%
- Level 12, 470 ms, the same meal with each booster, 600 trips each: none 51%, turbo 64%, shield 77%, calm 57%, thoughts 64%, super horn 66%.

## About the bots
The human-like bot looks at one pattern at a time, with a varying reaction, and sometimes picks a wrong lane and has to correct:
20% of the time at 700 ms, 17% at 600, 15% at 500, 10% at 350, 5% at 250. Half of them brake for people. While hearing thoughts they misread 70% less, which is an assumption.
It is a model, not a measurement of people. Expect to retune `HARD` after real play.

`node test/sim.mjs only PB` runs just those parts. `node test/sim.mjs P 2 8` runs one bot on one level.

## Bumpy roads and food stops (25 December 2026)

- Bumpy road: painted humps (bonggol) or potholes, 25 m long, never on the bridge, near a food stop or on the way home. One a street on levels 1 to 5, two a street after that. The whole road slows to 68% for about a second. No damage, no energy lost. A yellow sign stands 50 m before. Test part O.
- A food stop now lasts 2.8 s at the stall, so the place, street and story can be read. The banner shows from 320 m.
- High beam: once you have steered away he no longer counts it as a hit.
- Levels 6 and 14 were a bit harder than their neighbours, so they came down slightly. Average player over 500 trips a level: 87, 91, 96, 98, 92, 84, 79, 73, 72, 69, 58, 54, 54, 46, 39, 34%.
