# Penang map
`src/map.js` + `src/map.css`. Two steps: the whole island with six area buttons, then one area with its places. George Town uses the enlarged street picture, the other areas zoom into the island. Phones never have to read 35 pins at once.

## API
`createMap(el, { dests, unlocked, visited, areas, current, onPick, onView, copy }) -> { update(state), route(id), back(keys), view, destroy() }`
- `dests` need `area`, `from`, `level`, `tier`. Areas and their order come from `dests`. `areas` = `meta.view().areas` (open or not). Without it an area is open when one of its places is.
- `el` needs a real width and height. When it is very low the map scrolls inside `el`. CSS numbers `--pm-top` and `--pm-left` on `el` keep room for a header that lies over the map. `--pm-right` (a CSS length) does the same for a card on the right: the scenery goes on behind it to the edge, pins stay clear of it.
- `onPick(id)` fires for open places only. A locked place or area shakes and says what to finish first. Tapping an open area zooms in and picks its next place, so `onPick` fires there too.
- `onView(area)` fires on every change of view or progress: `null` = whole island, else `{ id, name, reached, total, open, done }`. `src/ui.js` writes the header from it.
- `update()` takes any of the state fields. A new `current` always shows its own area. `home: true` = the screen was just opened, go to the area of `current`. New ids in `unlocked` play the unlock animation.
- `route(id)` draws the way from the place before (`from`) and returns a promise. A start outside the picture begins where its road comes in, with a red car and "You are here". Otherwise the car sits on the pin.
- `back()` = out to the island, false if already there. Keyboard: arrows move, Enter picks, Escape goes out to the island, Escape again leaves the map.

## Coastline
Island, mainland, Jerejak and Aman were traced from the water colour of NASA GIBS layer `ASTER_GDEM_Color_Shaded_Relief`, then thinned to about 110 m, and compared with the 2000 Landsat layer on GIBS and with Natural Earth 10 m. Source credit: ASTER GDEM is a product of METI and NASA. The mainland beyond the traced box follows Natural Earth (public domain). No OpenStreetMap geometry.
- The coast is older than recent land reclamation (Gurney, Tanjung Tokong), so those are not shown.
- Hills sit where the relief is, but sizes are drawn for looks.
- The coast of the George Town view is simplified by hand around published landmark points. That view may stretch in height (at most 1.5 times).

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
| queensbay | 5.3343, 100.3089 | penang-traveltips.com/queensbay.htm (Queens Waterfront Residences 5.33427, 100.30886) | sourced; used as "the waterfront" |
| snaketemple | 5.31394, 100.28520 | Wikipedia | sourced |
| airport | 5.29714, 100.27686 | Wikipedia | sourced |
| sampoh | 5.28505, 100.29078 | penang-traveltips.com/sam-poh-footprint-temple.htm | sourced |
| warmuseum | 5.28142, 100.28872 | penang-traveltips.com/penang-war-museum.htm | sourced |
| suffolk | 5.41074, 100.30546 | Wikipedia (penang-traveltips.com: 5.41043, 100.30659) | sourced |
| botanic | 5.43996, 100.28833 | Wikipedia | sourced |
| watchaya | 5.43180, 100.31341 | Wikipedia | sourced |
| burmese | 5.43093, 100.31426 | Wikipedia (penang-traveltips.com: 5.43139, 100.31439) | sourced |
| tikus | 5.43052, 100.31204 | penang-traveltips.com/pulau-tikus-market.htm | sourced |
| floatmosque | 5.46867, 100.27831 | Wikipedia, Wikidata Q24943918 | sourced |
| spicegarden | 5.46338, 100.22925 | Wikidata Q137924067 (penang-traveltips.com: 5.46336, 100.22912) | sourced |
| tbahang | 5.45694, 100.21250 | Wikipedia, Teluk Bahang | sourced; the village as a whole |
| entopia | 5.44759, 100.21522 | Wikidata Q137938768 (penang-traveltips.com: 5.44777, 100.21574) | sourced |
| natpark | 5.46010, 100.20603 | penang-traveltips.com/penang-national-park.htm, the entrance | sourced |
| balikpulau | 5.35067, 100.23478 | penang-traveltips.com/balik-pulau.htm, the roundabout | sourced |
| paddy | 5.3445, 100.1995 | between Kuala Sungai Burong (5.33908, 100.19633) and Paddy Fields Diner (5.35317, 100.20048), same page | estimated |
| durianfarm | 5.3740, 100.2460 | none: the orchard has no name and stands for the hills above the town | invented spot |
| pasirpanjang | 5.3000, 100.1833 | aroundus.com/p/164556391-pasir-panjang | sourced. penang-traveltips.com/pasir-panjang.htm gives 5.29507, 100.20398, which is inland on our coastline, so not used |

## Streets and bridges
Street lines are hand-plotted through Wikipedia points for the streets and buildings on them (Beach, Light, Chulia, Armenian, Pitt, Leith, Penang Road, Weld Quay). Junctions and island roads (coast roads, Air Itam, Bayan Lepas, Teluk Kumbar, the road up the west side) are estimates, good for a picture, not for navigation.
Penang Bridge ends were read off the Landsat image. The Second Bridge is faint: its middle is Wikipedia's 5.2497, 100.3514, its ends are approximate.
Pins that had to move to avoid overlap keep a line to a ring on their mapped spot.

## Check
Pins and area buttons were tested in the real game for overlap, 44 px targets and staying inside the map at 360x640, 360x740, 390x844, 640x360, 844x390, 768x1024, 1024x768 and 1440x900. On 360x640 and 640x360 George Town scrolls inside its box (73 and 116 px), so its 12 pins do not touch. `tools/map-shot.mjs` still expects the old single map with 16 pins and needs an update.
