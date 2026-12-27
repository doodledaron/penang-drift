# Junctions

The road used to be straight all the way. Now every trip goes through the junctions it really passes: 1 to 4 per trip, 105 over the 35 trips. The way is fixed, but you have to turn yourself: miss the turn and you hit the wall.

## What is there

| Kind | Examples |
|---|---|
| Roundabout, clockwise, island on your right | Gurney Drive, Balik Pulau, Teluk Bahang, Air Itam, Bayan Baru, Batu Maung |
| T | Jalan Gottlieb, Lebuh Downing |
| Y | Air Itam market, Jalan Bharu, Lebuh Light by the clock tower |
| Crossroads | Pulau Tikus, Lebuh Pantai with Lebuh Chulia |
| Five roads | Jalan Magazine, Jalan Penang with Lebuh Chulia |
| Hairpin | Batu Ferringhi, the hill road to Balik Pulau, Bukit Penara |

Traffic lights stand only where the research found them. They are always green for you, there is no red light to wait for. Order, direction and lights come from the map. Distances are squeezed to fit a trip under 3000 m, and a junction moves a little when a food stop, bumps, a border between areas or the arrival is in the way. `tbahang` and `natpark` have only one, because the real road has only one worth showing.

Gurney Drive is the old roundabout, before the new bridge there. The things on the islands are our own simple shapes, not copies of the real artwork. Where the research was unsure what stands in the middle, there is grass and trees.

## What you have to do

**Turn.** An arrow shows about 3 seconds before the corner on level 1 and 2 seconds on the last level. Press or swipe that way, the same controls as for a lane. Miss it and the car goes straight into the red and white barrier: police, WASTED. Nothing saves you there, no shield and no turbo.

- The press is for the corner. It only changes your lane when somebody is standing in yours.
- Roundabouts are left to go in and left again to come out. On a small one the way out comes too quickly after the way in, so it is one press.
- Every hairpin in the hills is its own turn.
- Straight over a crossing and long gentle bends need no press. On a straight crossing somebody waits in your own lane, so you still have to do something.

**After the corner.** A parked row stands about 10 m round the corner on the inside, then traffic comes closer together than usual for the next 3 to 5 groups. The first thing to dodge comes about 0.9 seconds after the corner (it was 1.5 to 2 seconds before).

The car slows down a little by itself. Each thing below shows itself early and always leaves a lane open.

| What | How you see it | What to do |
|---|---|---|
| Queue | Cars standing at the line with brake lights | Take a lane without a queue. Sometimes both outer lanes wait: go through the middle |
| Nose | A car creeping out of a side road | Move away from that side |
| Join | A car waiting at the roundabout, then driving in | Leave the lane next to it |
| Leave | A car on the inside going across to its exit | Stay behind it or change lane |
| Wide | A lorry or bus in a hairpin, swinging out | Take the inside |

From the start of a junction to its end no other traffic pattern is planned. If you stand still in front of a queue (after a crash), it drives off, and a nose goes back in, so nobody can get stuck.

## What it does to a trip

A junction takes the place of some ordinary traffic. Set pieces start on a stretch without a junction, and flying motors and tour groups are asked for more often. Trips with three or more junctions still get fewer flying motors: there is no room for them. After the junctions came in, the meals were made smaller so every level is as hard as planned again (docs/levels.md). From level 4 nothing happens for 6.5 seconds at the very most (test part R).

## How it works

- `src/path.js`: the shape of the road. The game still counts in a straight line: metres along, metres from the middle. Curvature is summed up every 2 m into a small table, and the shader puts every point on the curve. `place()` is the same sum in JS, for things placed by hand.
- `src/junctions.js`: the list of junctions, which trip passes which, and where they fit.
- `src/turning.js`: the cars at a junction.
- `src/crossing.js`: how it looks: tar, kerbs, markings, lights, signs, islands. It uses the street's own drawing buffers, so it adds few draw calls.

Turns sharper than 165 degrees are drawn at 165.

## Checks

`node test/junctions.mjs`, about 10 seconds: places on 12 versions of every trip, the real shader against the JS, one lane always open, a careful driver always gets through, and a driver who does nothing does get hit.

Map data © OpenStreetMap contributors
