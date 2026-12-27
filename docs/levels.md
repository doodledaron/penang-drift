# Levels

A destination is a level. The table is `DESTS` in `src/levels.js`; how tight each level is comes from `HARD` in the same file.
The level sets speed, gaps, warning time and which drivers exist. The street sets the vehicle mix, the habits it favours and its set piece.

## The 35 levels
Measured 27 December 2026 (with turns you take yourself, the uncle who catches you and busier roads after a junction) with `test/sim.mjs`. Speed is m/s. Tight is `HARD`: larger is harder (shorter warnings, smaller gaps, more double blocks). Above about 1.3 it hardly changes anything, so the size of a meal (`PLATE`) does the fine tuning.
Traffic is vehicles met per minute (time at stalls included). Hit is the energy one collision costs. Meal is what a stall gives. Fly is flying motors a trip.
Empty at = how far a full tank takes the ordinary car, clean, without eating. Left = energy on arrival after a clean trip with every meal.
Coins: average player, arriving / not arriving. The last six columns are arrival rates for human-like bots. "Improving" goes from 700 ms on level 1 to 350 ms on level 35.
Target for the average player: a straight line from 80% on level 1 to 35% on level 35 (it was 91% on level 1 before the uncle could catch you and corners were yours to take). Part P fails when a level is more than 8 points off. This replaces the 16 separate targets from before the areas.

| # | Place | Area | Tier | New thing | Metres | Speed | Tight | Traffic | Hit | Stalls | Meal | Empty at | Left | Fly | Coins | slow 700 ms | casual 600 | average 500 | good 350 | sharp 250 | improving |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | queensbay | bayanlepas | easy | nosig | 1536 | 25 to 26 | 1.17 | 56 | 21 | 1 | 104 to 112 | 86% | 68 | 0.0 | 61 / 14 | 50% | 72% | 77% | 93% | 100% | 45% |
| 2 | snaketemple | bayanlepas | easy | fake (+ decor) | 1536 | 26 to 27 | 1.06 | 40 | 21.2 | 1 | 48 to 56 | 86% | 42 | 0.0 | 64 / 45 | 45% | 52% | 77% | 98% | 100% | 42% |
| 3 | airport | bayanlepas | easy | fly | 1632 | 27 to 27 | 1.9 | 52 | 21.5 | 2 | 22 to 30 | 80% | 35 | 1.7 | 82 / 56 | 38% | 47% | 70% | 90% | 97% | 37% |
| 4 | sampoh | bayanlepas | easy | straddle | 1632 | 27 to 28 | 1.28 | 45 | 21.7 | 2 | 30 to 38 | 80% | 51 | 0.5 | 92 / 37 | 38% | 45% | 80% | 97% | 100% | 49% |
| 5 | warmuseum | bayanlepas | easy | moto | 1728 | 28 to 28 | 1.26 | 48 | 22 | 2 | 27 to 35 | 80% | 44 | 0.0 | 96 / 56 | 30% | 57% | 71% | 95% | 97% | 37% |
| 6 | chewjetty | georgetown | easy | wrong | 1728 | 28 to 29 | 1.24 | 46 | 22.2 | 2 | 36 to 44 | 79% | 58 | 0.4 | 94 / 33 | 45% | 67% | 76% | 95% | 100% | 51% |
| 7 | clocktower | georgetown | mid | trishaw | 1824 | 29 to 29 | 1.22 | 47 | 22.4 | 2 | 31 to 39 | 79% | 51 | 1.0 | 101 / 58 | 52% | 67% | 78% | 98% | 97% | 61% |
| 8 | cornwallis | georgetown | mid | double | 1824 | 29 to 30 | 1.4 | 47 | 22.7 | 2 | 21 to 29 | 79% | 27 | 0.9 | 102 / 63 | 32% | 50% | 73% | 97% | 100% | 47% |
| 9 | peranakan | georgetown | mid | - | 1920 | 30 to 30 | 1.18 | 44 | 22.9 | 2 | 64 to 72 | 79% | 94 | 0.8 | 100 / 10 | 50% | 50% | 67% | 83% | 100% | 57% |
| 10 | mural | georgetown | mid | cross | 1920 | 30 to 30 | 1.16 | 43 | 23.2 | 2 | 32 to 40 | 79% | 51 | 0.3 | 105 / 39 | 38% | 60% | 68% | 97% | 100% | 53% |
| 11 | khookongsi | georgetown | mid | hog | 1920 | 30 to 31 | 1.14 | 44 | 23.4 | 2 | 19 to 27 | 79% | 26 | 1.1 | 108 / 73 | 32% | 52% | 72% | 92% | 100% | 57% |
| 12 | kapitan | georgetown | mid | snake | 2016 | 31 to 31 | 1.12 | 55 | 23.6 | 2 | 21 to 29 | 79% | 30 | 0.0 | 113 / 64 | 28% | 48% | 66% | 93% | 100% | 55% |
| 13 | chowrasta | georgetown | mid | - | 2016 | 31 to 31 | 1.1 | 56 | 23.9 | 2 | 37 to 45 | 79% | 62 | 0.4 | 114 / 41 | 28% | 47% | 66% | 88% | 97% | 46% |
| 14 | chendul | georgetown | mid | maybe | 2112 | 31 to 32 | 1.1 | 52 | 24.1 | 2 | 42 to 50 | 78% | 71 | 0.7 | 122 / 47 | 25% | 48% | 62% | 93% | 97% | 48% |
| 15 | komtar | georgetown | mid | insta (+ follow) | 2112 | 32 to 32 | 1.09 | 51 | 24.4 | 2 | 62 to 70 | 78% | 74 | 0.8 | 118 / 29 | 28% | 42% | 61% | 88% | 100% | 53% |
| 16 | bluemansion | georgetown | mid | - | 2208 | 32 to 33 | 1.08 | 51 | 24.6 | 2 | 51 to 59 | 78% | 71 | 0.5 | 124 / 34 | 28% | 37% | 63% | 97% | 100% | 51% |
| 17 | ckt | georgetown | mid | gas | 2208 | 33 to 33 | 1.08 | 55 | 24.8 | 2 | 37 to 45 | 78% | 60 | 0.3 | 120 / 56 | 18% | 23% | 61% | 90% | 100% | 47% |
| 18 | suffolk | airitam | hard | door | 2304 | 33 to 33 | 0.98 | 52 | 25.4 | 2 | 42 to 50 | 78% | 68 | 0.2 | 119 / 54 | 20% | 35% | 62% | 95% | 100% | 61% |
| 19 | keklok | airitam | hard | - | 2304 | 33 to 33 | 1.06 | 50 | 25.8 | 2 | 27 to 35 | 78% | 38 | 0.5 | 131 / 65 | 13% | 25% | 56% | 93% | 100% | 53% |
| 20 | hill | airitam | hard | gostan | 2304 | 33 to 34 | 0.92 | 49 | 26.2 | 2 | 37 to 45 | 78% | 59 | 0.8 | 118 / 61 | 10% | 18% | 57% | 82% | 100% | 56% |
| 21 | botanic | airitam | hard | highbeam | 2400 | 34 to 34 | 1.24 | 49 | 26.6 | 2 | 23 to 31 | 78% | 31 | 0.2 | 123 / 67 | 15% | 33% | 53% | 95% | 100% | 57% |
| 22 | gurney | gurney | hard | - | 2400 | 34 to 34 | 0.94 | 56 | 27.1 | 2 | 44 to 52 | 78% | 69 | 0.8 | 123 / 37 | 22% | 30% | 53% | 87% | 100% | 58% |
| 23 | watchaya | gurney | hard | - | 2496 | 34 to 35 | 1.03 | 59 | 27.5 | 2 | 83 to 91 | 77% | 68 | 1.6 | 128 / 27 | 25% | 30% | 50% | 82% | 97% | 61% |
| 24 | burmese | gurney | hard | - | 2496 | 35 to 35 | 1.08 | 58 | 27.9 | 2 | 73 to 81 | 77% | 96 | 0.8 | 127 / 27 | 18% | 23% | 47% | 78% | 97% | 60% |
| 25 | tikus | gurney | hard | - | 2592 | 35 to 35 | 1.01 | 54 | 28.3 | 2 | 48 to 56 | 77% | 70 | 2.3 | 130 / 63 | 13% | 27% | 50% | 82% | 100% | 67% |
| 26 | floatmosque | gurney | hard | - | 2592 | 35 to 36 | 1.06 | 55 | 28.7 | 2 | 54 to 62 | 77% | 86 | 2.0 | 129 / 53 | 10% | 27% | 48% | 90% | 100% | 63% |
| 27 | ferringhi | ferringhi | siao | - | 2592 | 36 to 36 | 1.0 | 57 | 29.1 | 2 | 41 to 49 | 77% | 63 | 1.1 | 128 / 38 | 3% | 23% | 50% | 90% | 100% | 65% |
| 28 | spicegarden | ferringhi | siao | - | 2688 | 36 to 36 | 0.99 | 57 | 29.5 | 2 | 42 to 50 | 77% | 65 | 2.0 | 133 / 41 | 8% | 25% | 47% | 83% | 100% | 65% |
| 29 | tbahang | ferringhi | siao | - | 2688 | 36 to 36 | 0.98 | 54 | 29.9 | 2 | 51 to 59 | 77% | 81 | 2.2 | 136 / 51 | 5% | 22% | 40% | 87% | 100% | 62% |
| 30 | entopia | ferringhi | siao | - | 2784 | 36 to 37 | 0.97 | 56 | 30.3 | 2 | 50 to 58 | 77% | 78 | 1.5 | 144 / 50 | 3% | 27% | 42% | 87% | 100% | 71% |
| 31 | natpark | ferringhi | siao | - | 2784 | 37 to 37 | 0.97 | 54 | 30.7 | 2 | 50 to 58 | 76% | 78 | 2.8 | 139 / 56 | 8% | 15% | 36% | 87% | 100% | 73% |
| 32 | balikpulau | balikpulau | siao | - | 2880 | 37 to 37 | 0.86 | 49 | 31.1 | 2 | 53 to 61 | 76% | 82 | 1.3 | 146 / 69 | 8% | 18% | 41% | 85% | 100% | 79% |
| 33 | paddy | balikpulau | siao | - | 2880 | 37 to 37 | 0.9 | 53 | 31.6 | 2 | 56 to 64 | 76% | 88 | 2.5 | 153 / 69 | 3% | 3% | 30% | 82% | 100% | 79% |
| 34 | durianfarm | balikpulau | siao | - | 2976 | 37 to 38 | 0.89 | 54 | 32 | 2 | 43 to 51 | 76% | 65 | 1.2 | 155 / 69 | 5% | 10% | 35% | 85% | 100% | 80% |
| 35 | pasirpanjang | balikpulau | siao | - | 2976 | 38 to 38 | 0.88 | 56 | 32.4 | 2 | 56 to 64 | 76% | 87 | 1.6 | 158 / 67 | 3% | 12% | 34% | 83% | 97% | 86% |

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
- Energy: start 100, max 130. A light scrape costs 8. A collision costs one amount: 4 are survived from full on easy and medium, 3 on hard and very hard. After a collision nothing can hit you for 1.3 s (2.6 s when the shield took it), and whoever you hit drives off.
- **The uncle** (`CHASE` in sim.js). He is already behind you for the first 6 s of every trip: hit anything then and he has you. After any later collision or scrape he chases for about 5 s: hit again before he gives up and the trip ends. A shield still takes one hit. Eating shakes him off. For the average player that is about 4 in 10 of the failed trips (121 of 282, 700 trips measured).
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
| player | 59%, 93 | 47%, 89 | 35%, 98 |
| mpv | 72%, 99 | 54%, 93 | 56%, 112 |
| defender | 78%, 102 | 62%, 97 | 58%, 114 |
| racer | 91%, 159 | 80%, 154 | 62%, 172 |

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
