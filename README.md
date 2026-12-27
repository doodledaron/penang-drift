# Penang Drift

**Drive until u siao!**

A 3D driving game set in Penang, Malaysia. Pick a Penang character, choose a famous place on the island map, and drive there from Penang Bridge. You win by arriving. The other drivers may not help.

![Driving through George Town](docs/img/drive.png)

## Play
Open `dist/index.html` in a modern browser. It is one file and works offline, on phone, tablet and desktop.

| | Phone and tablet | Keyboard |
|---|---|---|
| Change lane | Swipe left or right | Left / Right, A / D |
| Horn | Tap or swipe up | Up, W, Space |
| Brake | Swipe down | Down, S |
| Your signal (gives nothing, surprises everyone) | Arrow buttons | Z / C |
| Use the power from your food | Tap the food button | Q |
| Skip the meal | Skip button | Space, Enter |
| Pause | Pause button | P, Esc |

- **Destinations:** 35 places in six areas, from the bridge to Bayan Lepas, George Town, Air Itam, Gurney, Batu Ferringhi and Balik Pulau. Each trip starts where the last one ended, and it gets harder as you go. All of them are open while the game is in development.
- **Drivers:** some signal left and go right, some sit on the line, some double-park. Everybody starts to move at the same distance, signal or no signal, so a blinker proves nothing: watch if the car crosses the line.
- **Food:** driving makes you hungry and crashes cost energy. Nobody arrives without eating. Take the left lane at a food sign to stop, eat and get a booster. Keep it, and set it off when you need it. Coins count double for a few seconds after.
- **Coins and cars:** pick up coins on the road and buy cars. Each one does something different: more health, slower hunger, more coins, a coin magnet.
- **People:** if someone steps out with a hand up, brake or go round behind them.

## Build
```bash
npm install
npm run build
npm test
```
Screenshot and play-test tools in `tools/` use a local copy of Google Chrome on macOS.

## How it works
Plain JavaScript with [Three.js](https://threejs.org), bundled by esbuild into one HTML file. No external assets: models, signs, dishes, music and sounds are all made in code.
- `src/sim.js`, `src/levels.js`: the rules, with no drawing. Bots in `test/` drive every level to check it is fair, and `test/crash.mjs` checks that nobody flies or drives through anybody.
- `src/main.js`, `src/ui.js`: game flow and screens.
- `src/junctions.js`, `src/path.js`, `src/turning.js`, `src/crossing.js`: real junctions, the turns you have to take, the curved road, who gets in your way there and how they look.
- `src/street.js`, `src/places2.js`, `src/map.js`: streets, landmarks and the island map.
- `src/areas.js`, `src/scenes.js`, `src/liveries.js`: the look of each area: road, light, gate, buildings and traffic.
- `src/life.js`, `src/lifecast.js`, `src/lifemoves.js`: people and animals along the road.
- `src/cabin.js`, `src/board.js`: the inside of the car, and getting in and out.
- `src/audio.js`: music and sound, played live.

## Sources and accuracy
Research notes with links are in `docs/`: [places](docs/geography.md), [food](docs/food.md), [language](docs/penang-lang.md), [map](docs/map.md), [music](docs/audio.md). Shops and stalls change, so some may have moved or closed. Real place and shop names are used only to describe the streets; none of them sponsors or endorses this game.

Corrections from Penang people are welcome, especially on the Hokkien.

## Credits

Junctions: map data © OpenStreetMap contributors (which roads meet where, see docs/junctions.md).

See [THIRD_PARTY.md](THIRD_PARTY.md). The map melody is 望春風 by 鄧雨賢 (1933), without lyrics. All other music is original.
