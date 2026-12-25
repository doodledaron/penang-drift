# Levels

A destination is a level. The table is `DESTS` in `src/levels.js`; how tight each level is comes from `HARD` in the same file.
The level sets speed, gaps, warning time and which drivers exist. The street sets the vehicle mix, the habits it favours and its set piece.

## The 16 levels
Measured 25 December 2026, after the coins revamp. Speed is m/s. Tight is `HARD`: larger is harder (shorter warnings, smaller gaps, more double blocks). Above about 1.3 it hardly changes anything.
Traffic is vehicles met per minute of open road (time at stalls left out), at most 2 lower and 3 higher than before the trips got shorter. Hit is the energy one collision costs. Meal is what a stall gives.
Empty at = how far a full tank takes the ordinary car, clean, without eating. Left = energy on arrival after a clean trip with every meal. Seconds is that same trip.
Coins: average player, arriving / not arriving. The last six columns are arrival rates for human-like bots. "Improving" goes from 700 ms on level 1 to 350 ms on level 16.

| # | Place | Tier | New thing | Legs | Metres | Speed | Tight | Traffic | Hit | Stalls | Meal | Empty at | Left | Seconds | Coins | slow 700 ms | casual 600 | average 500 | good 350 | sharp 250 | improving |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | chewjetty | easy | nosig | 2 | 1536 | 25 to 27 | 1.17 | 74 | 20 | 1 | 100 to 108 | 88% | 69 | 65 | 69 / 26 | 68% | 75% | 92% | 100% | 100% | 56% |
| 2 | clocktower | easy | fake (+ decor) | 2 | 1632 | 27 to 28 | 1.06 | 79 | 20 | 1 | 100 to 108 | 88% | 66 | 66 | 71 / 47 | 65% | 75% | 94% | 100% | 100% | 70% |
| 3 | cornwallis | easy | straddle | 3 | 1728 | 28 to 29 | 1.88 | 75 | 23 | 2 | 90 to 98 | 80% | 91 | 76 | 98 / 20 | 75% | 85% | 93% | 98% | 100% | 80% |
| 4 | peranakan | easy | moto | 3 | 1824 | 29 to 30 | 1.93 | 79 | 23 | 2 | 90 to 98 | 80% | 93 | 77 | 104 / 13 | 95% | 92% | 98% | 100% | 100% | 95% |
| 5 | mural | mid | trishaw | 3 | 1920 | 30 to 31 | 1.66 | 77 | 24 | 2 | 80 to 88 | 79% | 94 | 78 | 111 / 53 | 58% | 85% | 95% | 98% | 100% | 86% |
| 6 | khookongsi | mid | wrong | 3 | 2016 | 31 to 32 | 1.12 | 70 | 24 | 2 | 65 to 73 | 79% | 90 | 80 | 111 / 36 | 48% | 68% | 86% | 97% | 100% | 73% |
| 7 | kapitan | mid | double | 4 | 2112 | 32 to 32 | 1.5 | 73 | 25 | 2 | 60 to 68 | 79% | 95 | 78 | 123 / 68 | 40% | 60% | 81% | 95% | 100% | 66% |
| 8 | chowrasta | mid | cross | 4 | 2208 | 32 to 33 | 1.12 | 66 | 25 | 2 | 55 to 63 | 78% | 89 | 77 | 114 / 69 | 27% | 53% | 73% | 92% | 100% | 67% |
| 9 | chendul | hard | hog | 4 | 2304 | 33 to 34 | 1 | 70 | 27 | 2 | 55 to 63 | 78% | 90 | 78 | 133 / 79 | 32% | 48% | 75% | 98% | 97% | 76% |
| 10 | komtar | hard | snake | 4 | 2400 | 34 to 34 | 1.12 | 82 | 28 | 2 | 55 to 63 | 78% | 89 | 80 | 137 / 88 | 25% | 55% | 70% | 97% | 100% | 71% |
| 11 | bluemansion | hard | maybe | 4 | 2496 | 34 to 35 | 1.08 | 73 | 29 | 2 | 55 to 63 | 78% | 89 | 83 | 147 / 96 | 22% | 35% | 61% | 97% | 100% | 79% |
| 12 | ckt | hard | insta (+ follow) | 4 | 2592 | 35 to 36 | 1 | 74 | 30 | 2 | 55 to 63 | 77% | 88 | 85 | 143 / 89 | 17% | 33% | 60% | 97% | 100% | 76% |
| 13 | gurney | siao | gas | 4 | 2688 | 36 to 36 | 1.3 | 71 | 31 | 2 | 53 to 61 | 77% | 81 | 90 | 131 / 79 | 23% | 25% | 50% | 95% | 100% | 68% |
| 14 | keklok | siao | door | 4 | 2784 | 36 to 37 | 0.87 | 70 | 32 | 2 | 60 to 68 | 77% | 88 | 87 | 144 / 96 | 10% | 32% | 46% | 95% | 93% | 83% |
| 15 | hill | siao | gostan | 4 | 2880 | 37 to 37 | 0.95 | 68 | 32 | 2 | 54 to 62 | 76% | 84 | 89 | 134 / 82 | 12% | 20% | 38% | 90% | 100% | 78% |
| 16 | ferringhi | siao | highbeam | 4 | 2976 | 37 to 38 | 1.5 | 61 | 32 | 2 | 45 to 53 | 76% | 68 | 94 | 131 / 75 | 8% | 30% | 34% | 80% | 100% | 80% |

Trips per number: average 250, improving 120, sharp 30, the others 60, so those are good to about 13 points at worst.
Speed climbs steadily. `HARD` doesn't: some drivers are easier to read than others, so it is tuned per level to keep the average player's curve smooth.
Fakes start only when you are close: 1.5 to 2.1 s ahead (23 to 43 m, was 3.4 s). Five kinds, all seen before any repeats back to back: slide, jab, nose, brake, swing. They share one tell: he stops at the line, a real one keeps coming. Which kind he picks has its own dice, so it never changes the other traffic.
Bracketed habits are close cousins of the new thing (same trick, same way out). They come alone the first time too.
Cars, vans, motorbikes and bicycles are there from level 1. Motorbike pairs, buses and lorries start at level 2, trishaws at 5. Level 4 is still the motorbike lesson: it has twice as many.
Most slow traffic comes in lines of two or three in the same lane, so the road is full but the way out never changes.

## Rules
- Every trip starts on the bridge. Nothing reverses, parks, weaves in packs, crosses on foot or pedals there.
- The new thing appears alone, twice, as early as the street allows. Nothing from later levels shows up.
- Sitting in one lane is not a plan: after a while the slow ones end up in front of you. A car that never steers never arrives.
- Traffic comes in waves, then a gap. No quiet stretch is longer than 6 s (longest measured 5.4 s). Every trip has a set piece. Traffic keeps coming until about 80 to 90 m before the destination, then the car pulls over by itself for the last 45 m. The road is empty for about 2 s before that. No three vehicles are ever level across all three lanes.
- Trips are (15 + level) x 96 m: 1536 to 2976, never over 3000. The bridge is short, the last street is the longest.
- Energy: start 100, max 130. A light scrape costs 8. A collision costs one amount: 4 are survived from full on easy and medium, 3 on hard and very hard. After any collision you are safe for 2.6 s, and whoever you hit drives off.
- Hunger goes by the metre, not by the second (`trip.full` = metres 100 energy lasts), so `sim.dryAt()` is an exact place and `sim.tank()` real seconds. Braking, calm or turbo don't change it. Practice keeps the old slow drain.
- Nobody arrives without eating in the ordinary car: the tank is empty at 76 to 88% of the trip. One stall on levels 1 and 2 (a big plate), two from level 3.
- The first stall is always on the first street, in reach even after a crash on the bridge (27 energy or more left). The second is on the next street or the last one, in reach on a full tank, so whoever drives past the first still has a chance.
- Dishes differ by 8 points at most (40 to 48 plus `PLATE` for the level), so avoiding some dishes doesn't make a trip harder.
- Under 30 energy the whole road plays at 88% speed, so slower steering is still enough.
- Boosters: turbo 8 s, calm 16 s, thoughts 26 s, super horn 18 s, shield one hit.
- `double`: 2 to 4 parked cars with hazards on in a kerb lane, sometimes a second row on the other side. There is always a clear lane.
- `stroll`: a tour group walks up one lane behind a yellow flag, about one group a trip. Never on the bridge or near a food stall. The other lanes are never all blocked. On easy trips they jump clear and it costs a normal collision; from medium on, hitting them brings the police and ends the trip.
- `cross`: someone waits at the kerb, then walks out with a palm up. Brake or change lane. A horn makes them stop and stare. Hitting them ends the trip whatever your energy or booster; nobody is hurt. Not on the bridge, not within 60 m of a stall, one person at a time.
- Food stops sit at least 150 m into their street and the road goes quiet before each one. `makeTrip({ avoid })` swaps dishes someone doesn't eat, keeping the same number of stops.
- Hidden help: `makeTrip({ ease })` with `meta.ease(id)`, 1 after 3 failures in a row at a place, 2 after 6, gone on arrival. Quitting doesn't count as a failure.

## Coins
- On the road: a coin is 1, a big one 5. Eating starts 9 s of double value, counted while you drive. Bonuses: read 1, close call 1, 10 patterns in a row 2, clean set piece 3, meal 3, arrival 8 + level. Values are in `COIN` in `src/sim.js`.
- Ordinary traffic: the trail runs through an open lane and starts in the lane you come from, so it shows the way across.
- Tricks (cutting in, fakes, doors, reversing, crossing ...): coins only before them, in a lane picked blind, so they never tell you what he'll do. Coins stood in the lane of a real one 35% of the time, of a fake one 39%.
- Risky ones (`risk`): right behind somebody's bumper or in a lane about to close. There is always half a second to get out. Never behind people on foot. Leaving one doesn't break `coinRow`.
- Five in the left lane lead into every stall, a few more to the parking space. None in the last 45 m, none in practice. More of them in the stretch after a stall, where they count double.
- Coins have their own dice: the traffic is the same with or without them.
- After a crash or braking the traffic is met later. Coins more than 60 m away move along with it, near ones that would end up inside a car disappear.
- The car's `coin` multiplier counts for everything. The part of a coin left over is kept for the next one.

## Cars
Average player, 200 to 300 trips each: arrival rate and coins per trip, failed ones included.

| Car | Level 8 | Level 12 | Level 16 |
|---|---|---|---|
| player | 74%, 103 | 57%, 122 | 34%, 94 |
| tiny | 74%, 102 | 63%, 123 | 40%, 96 |
| sedan | 77%, 103 | 71%, 125 | 47%, 100 |
| taxi | 73%, 153 | 59%, 179 | 34%, 141 |
| mpv | 82%, 106 | 73%, 126 | 52%, 105 |
| vintage | 74%, 113 | 59%, 133 | 34%, 104 |
| ev | 80%, 105 | 79%, 130 | 54%, 104 |
| defender | 94%, 111 | 91%, 136 | 74%, 115 |
| racer | 85%, 147 | 81%, 186 | 60%, 152 |

Prices: tiny 120, sedan 280, taxi 480, mpv 750, vintage 950, ev 1,200, defender 1,600, racer 2,200.
No car can arrive without eating. Extra health is a bigger tank with bigger meals: hunger empties it just as fast, but a crash takes a smaller part of it.

## What the tests prove (`node test/sim.mjs`)
- A reader with a 300 ms reaction arrives untouched on every level (640 of 640 trips). With 400 ms, levels 1 to 12 (480 of 480).
- Each habit alone, 4 levels, 40 tries each: no hits.
- The same reader stays untouched on low energy, with calm, with super horn, and with turbo coming and going (levels 6, 11, 16), and at 30, 144 and uneven frame rates.
- A person crossing is on show at least 3.2 s ahead. Braking alone always clears them, also when tired or on a booster. No parked car or person overlaps traffic.
- All 360 food stops tested can be reached, also from the far lane. Driving past is always possible.
- 300 random-input trips, and 300 more with every button and booster at once, each end exactly once.
- Never eating: nobody arrives, at any level (H, 60 trips a level; N, human-like bots). Eating at every stall always does, for a clean driver.
- An average player who drives past one of two stalls arrives in 0 to 22% of trips from level 5 on. On levels 3 and 4: 3 to 8% without the first, about 60% without the second.
- The perfect reader takes every safe coin and, when told to, every risky one, without a scratch. No coin is inside anybody when you get there; with wild driving 10 in 6304 are.
- Level 12, 470 ms, the same meal with each booster, 120 trips each: none 43%, turbo 65%, shield 69%, calm 55%, thoughts 53%, super horn 60%.

## About the bots
The human-like bot looks at one pattern at a time, with a varying reaction, and sometimes picks a wrong lane and has to correct:
20% of the time at 700 ms, 17% at 600, 15% at 500, 10% at 350, 5% at 250. Half of them brake for people. While hearing thoughts they misread 70% less, which is an assumption.
It eats at every stall and goes for about three in four trails and three in ten risky coins, when there is time.
It is a model, not a measurement of people. Expect to retune `HARD` after real play.

`node test/sim.mjs only PB` runs just those parts. `node test/sim.mjs P 2 8` runs one bot on one level.

## Bumpy roads and food stops (25 December 2026)

- Bumpy road: painted humps (bonggol) or potholes, 25 m long, never on the bridge, near a food stop or on the way home. One a street on levels 1 to 5, two a street after that (six at most). The whole road slows to 68% for about a second. No damage, no energy lost. A yellow sign stands 50 m before. Test part O.
- A food stop now lasts 2.8 s at the stall, so the place, street and story can be read. The banner shows from 320 m.
- High beam: once you have steered away he no longer counts it as a hit.
- Targets for the average player, levels 1 to 16: 87, 91, 96, 98, 92, 84, 79, 73, 72, 69, 58, 54, 54, 46, 39, 34%. Part P fails when a level is more than 8 points off.
