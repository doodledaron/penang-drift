# Levels

A destination is a level. The table is `DESTS` in `src/levels.js`; how tight each level is comes from `HARD` in the same file.
The level sets speed, gaps, warning time and which drivers exist. The street sets the vehicle mix, the habits it favours and its set piece.

## The 35 levels
Measured 26 December 2026 (before the collision rebuild; every level was rechecked against its target on 27 December) with `test/sim.mjs`. Speed is m/s. Tight is `HARD`: larger is harder (shorter warnings, smaller gaps, more double blocks). Above about 1.3 it hardly changes anything, so the size of a meal (`PLATE`) does the fine tuning.
Traffic is vehicles met per minute (time at stalls included). Hit is the energy one collision costs. Meal is what a stall gives. Fly is flying motors a trip.
Empty at = how far a full tank takes the ordinary car, clean, without eating. Left = energy on arrival after a clean trip with every meal.
Coins: average player, arriving / not arriving. The last six columns are arrival rates for human-like bots. "Improving" goes from 700 ms on level 1 to 350 ms on level 35.
Target for the average player: a straight line from 91% on level 1 to 35% on level 35. Part P fails when a level is more than 8 points off. This replaces the 16 separate targets from before the areas.

| # | Place | Area | Tier | New thing | Metres | Speed | Tight | Traffic | Hit | Stalls | Meal | Empty at | Left | Fly | Coins | slow 700 ms | casual 600 | average 500 | good 350 | sharp 250 | improving |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | queensbay | bayanlepas | easy | nosig | 1536 | 25 to 26 | 1.17 | 64 | 21 | 1 | 100 to 108 | 86% | 68 | 0.0 | 64 / 33 | 55% | 67% | 84% | 100% | 100% | 44% |
| 2 | snaketemple | bayanlepas | easy | fake (+ decor) | 1536 | 26 to 27 | 1.06 | 66 | 21.2 | 1 | 100 to 108 | 86% | 68 | 0.0 | 64 / 35 | 58% | 83% | 89% | 97% | 100% | 65% |
| 3 | airport | bayanlepas | easy | fly | 1632 | 27 to 27 | 1.9 | 53 | 21.5 | 2 | 29 to 37 | 80% | 49 | 2.5 | 78 / 49 | 65% | 78% | 88% | 100% | 100% | 67% |
| 4 | sampoh | bayanlepas | easy | straddle | 1632 | 27 to 28 | 1.28 | 52 | 21.7 | 2 | 48 to 56 | 80% | 87 | 0.6 | 99 / 37 | 67% | 77% | 84% | 98% | 100% | 72% |
| 5 | warmuseum | bayanlepas | easy | moto | 1728 | 28 to 28 | 1.26 | 56 | 22 | 2 | 41 to 49 | 80% | 72 | 0.8 | 101 / 63 | 65% | 72% | 84% | 98% | 100% | 64% |
| 6 | chewjetty | georgetown | easy | wrong | 1728 | 28 to 29 | 1.24 | 48 | 22.2 | 2 | 46 to 54 | 79% | 78 | 1.1 | 93 / 41 | 43% | 67% | 80% | 100% | 100% | 53% |
| 7 | clocktower | georgetown | mid | trishaw | 1824 | 29 to 29 | 1.22 | 48 | 22.4 | 2 | 44 to 52 | 79% | 77 | 1.8 | 99 / 50 | 48% | 72% | 85% | 97% | 100% | 65% |
| 8 | cornwallis | georgetown | mid | double | 1824 | 29 to 30 | 1.4 | 46 | 22.7 | 2 | 41 to 49 | 79% | 67 | 1.0 | 114 / 66 | 47% | 58% | 81% | 98% | 100% | 60% |
| 9 | peranakan | georgetown | mid | - | 1920 | 30 to 30 | 1.18 | 47 | 22.9 | 2 | 53 to 61 | 79% | 91 | 2.3 | 111 / 49 | 50% | 65% | 81% | 98% | 100% | 56% |
| 10 | mural | georgetown | mid | cross | 1920 | 30 to 30 | 1.16 | 41 | 23.2 | 2 | 42 to 50 | 79% | 71 | 1.8 | 109 / 54 | 47% | 57% | 74% | 97% | 100% | 57% |
| 11 | khookongsi | georgetown | mid | hog | 1920 | 30 to 31 | 1.14 | 43 | 23.4 | 2 | 46 to 54 | 79% | 80 | 2.2 | 115 / 52 | 50% | 57% | 74% | 92% | 100% | 56% |
| 12 | kapitan | georgetown | mid | snake | 2016 | 31 to 31 | 1.12 | 53 | 23.6 | 2 | 45 to 53 | 79% | 78 | 1.9 | 120 / 56 | 47% | 65% | 74% | 98% | 100% | 60% |
| 13 | chowrasta | georgetown | mid | - | 2016 | 31 to 31 | 1.1 | 51 | 23.9 | 2 | 42 to 50 | 79% | 72 | 2.5 | 122 / 70 | 40% | 57% | 73% | 97% | 100% | 60% |
| 14 | chendul | georgetown | mid | maybe | 2112 | 31 to 32 | 1.1 | 51 | 24.1 | 2 | 47 to 55 | 78% | 74 | 1.9 | 133 / 65 | 35% | 55% | 75% | 100% | 100% | 57% |
| 15 | komtar | georgetown | mid | insta (+ follow) | 2112 | 32 to 32 | 1.09 | 55 | 24.4 | 2 | 48 to 56 | 78% | 74 | 1.8 | 125 / 67 | 27% | 58% | 70% | 97% | 100% | 53% |
| 16 | bluemansion | georgetown | mid | - | 2208 | 32 to 33 | 1.08 | 51 | 24.6 | 2 | 47 to 55 | 78% | 71 | 2.0 | 135 / 75 | 27% | 38% | 70% | 98% | 100% | 57% |
| 17 | ckt | georgetown | mid | gas | 2208 | 33 to 33 | 1.08 | 50 | 24.8 | 2 | 39 to 47 | 78% | 64 | 1.3 | 124 / 69 | 28% | 38% | 65% | 100% | 100% | 51% |
| 18 | suffolk | airitam | hard | door | 2304 | 33 to 33 | 0.98 | 54 | 25.4 | 2 | 48 to 56 | 78% | 74 | 1.9 | 127 / 69 | 30% | 47% | 62% | 95% | 100% | 57% |
| 19 | keklok | airitam | hard | - | 2304 | 33 to 33 | 1.06 | 56 | 25.8 | 2 | 48 to 56 | 78% | 78 | 1.9 | 143 / 74 | 27% | 45% | 65% | 98% | 100% | 63% |
| 20 | hill | airitam | hard | gostan | 2304 | 33 to 34 | 0.92 | 50 | 26.2 | 2 | 47 to 55 | 78% | 75 | 1.5 | 131 / 76 | 30% | 37% | 64% | 97% | 100% | 68% |
| 21 | botanic | airitam | hard | highbeam | 2400 | 34 to 34 | 1.24 | 45 | 26.6 | 2 | 44 to 52 | 78% | 69 | 1.8 | 133 / 80 | 23% | 35% | 60% | 93% | 100% | 68% |
| 22 | gurney | gurney | hard | - | 2400 | 34 to 34 | 0.94 | 54 | 27.1 | 2 | 53 to 61 | 78% | 85 | 2.5 | 128 / 59 | 25% | 25% | 62% | 98% | 100% | 63% |
| 23 | watchaya | gurney | hard | - | 2496 | 34 to 35 | 1.03 | 58 | 27.5 | 2 | 53 to 61 | 77% | 68 | 2.1 | 129 / 66 | 17% | 30% | 59% | 95% | 100% | 70% |
| 24 | burmese | gurney | hard | - | 2496 | 35 to 35 | 1.08 | 59 | 27.9 | 2 | 56 to 64 | 77% | 90 | 2.8 | 129 / 63 | 12% | 20% | 58% | 93% | 100% | 68% |
| 25 | tikus | gurney | hard | - | 2592 | 35 to 35 | 1.01 | 57 | 28.3 | 2 | 54 to 62 | 77% | 70 | 2.6 | 131 / 69 | 13% | 25% | 54% | 87% | 100% | 68% |
| 26 | floatmosque | gurney | hard | - | 2592 | 35 to 36 | 1.06 | 57 | 28.7 | 2 | 57 to 65 | 77% | 92 | 2.7 | 129 / 65 | 17% | 27% | 53% | 97% | 100% | 76% |
| 27 | ferringhi | ferringhi | siao | - | 2592 | 36 to 36 | 1.0 | 57 | 29.1 | 2 | 53 to 61 | 77% | 85 | 2.6 | 135 / 70 | 8% | 30% | 55% | 90% | 100% | 73% |
| 28 | spicegarden | ferringhi | siao | - | 2688 | 36 to 36 | 0.99 | 55 | 29.5 | 2 | 54 to 62 | 77% | 87 | 2.8 | 140 / 65 | 7% | 28% | 51% | 90% | 100% | 73% |
| 29 | tbahang | ferringhi | siao | - | 2688 | 36 to 36 | 0.98 | 53 | 29.9 | 2 | 53 to 61 | 77% | 85 | 3.0 | 138 / 72 | 5% | 18% | 49% | 97% | 100% | 73% |
| 30 | entopia | ferringhi | siao | - | 2784 | 36 to 37 | 0.97 | 53 | 30.3 | 2 | 55 to 63 | 77% | 88 | 2.9 | 144 / 72 | 3% | 28% | 48% | 95% | 100% | 79% |
| 31 | natpark | ferringhi | siao | - | 2784 | 37 to 37 | 0.97 | 55 | 30.7 | 2 | 55 to 63 | 76% | 88 | 2.9 | 144 / 76 | 0% | 30% | 45% | 92% | 100% | 79% |
| 32 | balikpulau | balikpulau | siao | - | 2880 | 37 to 37 | 0.86 | 49 | 31.1 | 2 | 57 to 65 | 76% | 90 | 3.2 | 155 / 84 | 2% | 25% | 45% | 92% | 100% | 82% |
| 33 | paddy | balikpulau | siao | - | 2880 | 37 to 37 | 0.9 | 49 | 31.6 | 2 | 58 to 66 | 76% | 92 | 2.7 | 159 / 91 | 17% | 15% | 43% | 93% | 100% | 91% |
| 34 | durianfarm | balikpulau | siao | - | 2976 | 37 to 38 | 0.89 | 49 | 32 | 2 | 58 to 66 | 76% | 91 | 2.8 | 157 / 90 | 3% | 15% | 37% | 90% | 100% | 85% |
| 35 | pasirpanjang | balikpulau | siao | - | 2976 | 38 to 38 | 0.88 | 48 | 32.4 | 2 | 59 to 67 | 76% | 93 | 2.8 | 159 / 91 | 3% | 10% | 38% | 92% | 100% | 93% |

Trips per number: average 250, improving 120, sharp 30, the others 60, so those are good to about 13 points at worst.
Speed climbs steadily. `HARD` doesn't: some drivers are easier to read than others, so it is tuned per level to keep the average player's curve smooth.
Fakes and cut-ins without a signal (`nosig`, `insta`) drive like everybody else until you are near, then the move is quick: it starts 0.96 to 1.2 s before you are level (`START` in sim.js, 0.06 s more on level 1, gone by level 4). Usual distance to his bumper at the first visible move: 16 m on level 1, 17 on 10, 19 on 20, 22 on 35, about 60% of what it was (24, 28, 34, 38). Both draw from the same range, so when he starts doesn't tell a fake from a real one. A 500 ms reader still gets past every one of them untouched. Test part S.
Fakes: five kinds, all seen before any repeats back to back: slide, jab, nose, brake, swing. They share one tell: he stops at the line, a real one keeps coming. Which kind he picks has its own dice, so it never changes the other traffic.
Bracketed habits are close cousins of the new thing (same trick, same way out). They come alone the first time too.
Cars, vans, motorbikes and bicycles are there from level 1. Motorbike pairs, buses and lorries start at level 2, trishaws at 7. Level 5 is the motorbike lesson: it has twice as many.
Most slow traffic comes in lines of two or three in the same lane, so the road is full but the way out never changes.

## Rules
- Trip 1 starts on the bridge. Every other trip starts in the street of the place before it (`from`), so the island is one journey. Inside George Town the streets in between change every trip; other routes are fixed in `VIA`. A long road is several legs in the same street, each with its own set piece.
- Stalls must be on the way (`LOCAL` in levels.js): Teluk Kumbar only for airport, sampoh and warmuseum; the stall up Penang Hill only at the end of the hill trip; the Gelugor stall only on the way to Queensbay; the two in Tanjung Bungah only for the floating mosque.
- On the bridge nothing reverses, parks, weaves in packs, crosses on foot or pedals.
- The new thing appears alone, twice, as early as the street allows. Nothing from later levels shows up.
- Sitting in one lane is not a plan: after a while the slow ones end up in front of you. A car that never steers never arrives.
- Traffic comes in waves, then a gap. No quiet stretch is longer than 6 s. Every trip has a set piece. Traffic keeps coming until about 80 to 90 m before the destination, then the car pulls over by itself for the last 45 m. The road is empty for about 2 s before that. No three vehicles are ever level across all three lanes.
- Trips grow with the level from 1536 to 2976 m in blocks of 96, never over 3000. The first leg is short, the last one the longest.
- Energy: start 100, max 130. A light scrape costs 8. A collision costs one amount: 4 are survived from full on easy and medium, 3 on hard and very hard. After any collision you are safe for 2.6 s, and whoever you hit drives off.
- Hunger goes by the metre, not by the second (`trip.full` = metres 100 energy lasts), so `sim.dryAt()` is an exact place and `sim.tank()` real seconds. Braking, calm or turbo don't change it. Practice keeps the old slow drain.
- Nobody arrives without eating in the ordinary car: the tank is empty at 76 to 88% of the trip. One stall on levels 1 and 2 (a big plate), two from level 3.
- The first stall is always early in the second leg, in reach even after a crash before it (25 energy or more left). The second is on the next street or the last one, in reach on a full tank, so whoever drives past the first still has a chance.
- Dishes differ by 8 points at most (40 to 48 plus `PLATE` for the level), so avoiding some dishes doesn't make a trip harder.
- Under 30 energy the whole road plays at 88% speed, so slower steering is still enough.
- Boosters: turbo 8 s, calm 16 s, thoughts 26 s, super horn 18 s, shield one hit.
- `double`: 2 to 4 parked cars with hazards on in a kerb lane, sometimes a second row on the other side. There is always a clear lane.
- `straddle` (two-lane driver): both of his lanes are shut. Close by he stops swaying and leans 0.42 m over the lane you are in, so staying there or cutting past him is a full crash. He never leans towards somebody in, or moving to, the free lane. Test part Z.
- `fly` (flying motor), from level 3: he rides in along the edge, from ahead or from behind, then cuts across in 1.4 s and is level with you in one lane only (`n.k`). Warning 2.7 s on level 3, 2.3 s on the last, never under 1.4 s even on turbo. From level 9 a car may take a second lane, or he comes back the other way. Touching him ends the trip whatever protects you, except in the seconds after a crash. Never with somebody crossing, at a stall or on the last stretch. Own dice. Test part Y.
- `stroll`: a tour group walks up one lane behind a yellow flag, about one group a trip. Never on the bridge or near a food stall. The other lanes are never all blocked. On easy trips they jump clear and it costs a normal collision; from medium on, hitting them brings the police and ends the trip.
- `cross`: someone waits at the kerb, then walks out with a palm up. Brake or change lane. A horn makes them stop and stare. Hitting them ends the trip whatever your energy or booster; nobody is hurt. Not on the bridge, not within 60 m of a stall, one person at a time.
- Food stops sit at least 150 m into their street and the road goes quiet before each one. `makeTrip({ avoid })` swaps dishes someone doesn't eat, keeping the same number of stops.
- Hidden help: `makeTrip({ ease })` with `meta.ease(id)`, 1 after 3 failures in a row at a place, 2 after 6, gone on arrival. Quitting doesn't count as a failure.

## Coins
- On the road: a coin is 1, a big one 5. Eating starts 9 s of double value, counted while you drive. Bonuses: read 1, close call 1, 10 patterns in a row 2, clean set piece 3, meal 3, arrival 8 + level. Values are in `COIN` in `src/sim.js`.
- Ordinary traffic: the trail runs through an open lane and starts in the lane you come from, so it shows the way across.
- Tricks (cutting in, fakes, doors, reversing, crossing ...): coins only before them, in a lane picked blind, so they never tell you what he'll do. The lane is picked evenly from three, so it is right about one time in three for real ones and fakes alike.
- Risky ones (`risk`): right behind somebody's bumper or in a lane about to close. There is always half a second to get out. Never behind people on foot. Leaving one doesn't break `coinRow`.
- Five in the left lane lead into every stall, a few more to the parking space. None in the last 45 m, none in practice. More of them in the stretch after a stall, where they count double.
- Coins have their own dice: the traffic is the same with or without them.
- After a crash or braking the traffic is met later. Coins more than 60 m away move along with it, near ones that would end up inside a car disappear.
- The car's `coin` multiplier counts for everything. The part of a coin left over is kept for the next one.

## Cars
Average player, 200 trips each: arrival rate and coins per trip, failed ones included.

| Car | Level 17 | Level 26 | Level 35 |
|---|---|---|---|
| player | 67%, 105 | 56%, 102 | 36%, 115 |
| mpv | 83%, 113 | 73%, 111 | 62%, 131 |
| defender | 91%, 119 | 87%, 117 | 84%, 146 |
| racer | 93%, 167 | 83%, 161 | 72%, 195 |

Prices: tiny 120, sedan 280, taxi 480, mpv 750, vintage 950, ev 1,200, defender 1,600, racer 2,200.
No car can arrive without eating. Extra health is a bigger tank with bigger meals: hunger empties it just as fast, but a crash takes a smaller part of it.

## What the tests prove (`node test/sim.mjs`)
- A reader with a 300 ms reaction arrives untouched on every level (40 trips each). With 400 ms, levels 1 to 26.
- Each habit alone, the flying motor included, 4 levels, 40 tries each: no hits. The same on low energy, with each booster, and at 30, 144 and uneven frame rates.
- Two-lane driver: staying in either of his lanes, or changing between them beside him, is a full crash every time on all 35 levels; the third lane is never touched, and moving out 0.35 s (near lane) or 0.7 s (far lane) before him always works.
- Flying motor: always an open lane, never through anybody, 1.4 s of warning or more also with braking, crashes and boosters.
- Every stall can be reached, also from the far lane; every famous stall is on some trip; never eating never arrives, in any car.
- Never three vehicles across, never long empty road before the destination (4 s at most).
- 300 random-input trips, and 300 more with every button and booster at once, each end exactly once.
- Coins: the perfect reader takes the safe ones and the risky ones without a scratch, and they don't tell a fake from a real one.

## About the bots
The human-like bot looks at one pattern at a time, with a varying reaction, and sometimes picks a wrong lane and has to correct:
20% of the time at 700 ms, 17% at 600, 15% at 500, 10% at 350, 5% at 250. Half of them brake for people. While hearing thoughts they misread 70% less, which is an assumption.
It eats at every stall and goes for about three in four trails and three in ten risky coins, when there is time.
It is a model, not a measurement of people. Expect to retune `HARD` after real play.

`node test/sim.mjs only PB` runs just those parts. `node test/sim.mjs P 2 8` runs one bot on one level.

## Bumpy roads and food stops (25 December 2026)

- Bumpy road: painted humps (bonggol) or potholes, 25 m long, never on the bridge, near a food stop or on the way home. One a street on levels 1 to 7, two a street after that (six at most). The whole road slows to 68% for about a second. No damage, no energy lost. A yellow sign stands 50 m before. Test part O.
- A food stop now lasts 2.8 s at the stall, so the place, street and story can be read. The banner shows from 320 m.
- High beam: once you have steered away he no longer counts it as a hit.
- Targets for the average player: see the table at the top.
