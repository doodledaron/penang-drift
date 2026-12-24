# Penang map
`src/map.js` + `src/map.css`. Island picture plus an enlarged George Town tray, because 12 of 16 places sit there.

## API
`createMap(el, { dests, unlocked, visited, current, onPick, copy }) -> { update(state), route(id), destroy() }`
- `el` needs a real width and height. Under 560 px high (330 px on its side) the map scrolls inside `el`.
- `onPick(id)` fires for open places only. A locked pin shakes and shows `UI.lockedPlace`.
- `update()` takes any of the state fields. New ids in `unlocked` play the unlock animation. A changed `current` clears the route.
- `route(id)` returns a promise, resolved when the line has arrived (about 1.6-1.9 s; at once with reduced motion).

## Coastline
Island, mainland, Jerejak and Aman were traced from the water colour of NASA GIBS layer `ASTER_GDEM_Color_Shaded_Relief`, then thinned to about 110 m, and compared with the 2000 Landsat layer on GIBS and with Natural Earth 10 m. Source credit: ASTER GDEM is a product of METI and NASA. The mainland beyond the traced box follows Natural Earth (public domain). No OpenStreetMap geometry.
- The coast is older than recent land reclamation (Gurney, Tanjung Tokong), so those are not shown.
- Hills sit where the relief is, but sizes are drawn for looks.
- The tray's coast is simplified by hand around published landmark points. The tray may stretch in height.

## Places
| id | lat, lon | Source | Status |
|---|---|---|---|
| chewjetty | 5.4124, 100.3406 | penang-traveltips.com/weld-quay.htm gives 5.41239, 100.33976 (Chew Jetty holiday home) | moved about 90 m towards the sea |
| clocktower | 5.41939, 100.34419 | Wikipedia | sourced |
| cornwallis | 5.4205, 100.3439 | Wikipedia | sourced |
| peranakan | 5.4180, 100.34119 | Wikipedia | sourced |
| mural | 5.4144, 100.33845 | Wikipedia Armenian Street 5.41474, 100.33811 | estimated, nearer the Beach St end |
| khookongsi | 5.41503, 100.33712 | Wikipedia | sourced |
| kapitan | 5.41667, 100.33739 | Wikipedia | sourced |
| chowrasta | 5.41812, 100.33143 | penang-traveltips.com/chowrasta-market.htm; same point as Wikipedia's Penang Road | sourced, may be the road and not the building |
| chendul | 5.4172, 100.33085 | street starts at Penang Road (penang-traveltips.com/keng-kwee-street.htm) | estimated |
| komtar | 5.41455, 100.3298 | Wikidata Q3305737 | sourced |
| bluemansion | 5.42141, 100.33495 | Wikipedia | sourced |
| ckt | 5.41868, 100.3355 | on Chulia Street | estimated, exact stall row not confirmed |
| gurney | 5.43656, 100.31256 | Wikipedia | sourced |
| keklok | 5.39953, 100.27373 | Wikipedia | sourced |
| hill | 5.40811, 100.27724 | penanghill.gov.my directions page, seen in a search summary only | sourced |
| ferringhi | 5.4683, 100.2420 | Wikipedia | sourced |

## Streets and bridges
Street lines are hand-plotted through Wikipedia points for the streets and buildings on them (Beach, Light, Chulia, Armenian, Pitt, Leith, Penang Road, Weld Quay). Junctions and island roads are estimates, good for a picture, not for navigation.
Penang Bridge ends were read off the Landsat image. The Second Bridge is faint: its middle is Wikipedia's 5.2497, 100.3514, its ends are approximate.
Pins that had to move to avoid overlap keep a line to a ring on their mapped spot.

## Check
`node tools/map-shot.mjs OUTDIR start,mid,full` takes screenshots at five sizes and tests overlap, 44 px targets, picking, locks, keys, unlock, route, reduced motion and network use.
