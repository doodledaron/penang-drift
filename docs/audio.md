# Audio: music sources, rights and sounds

All sound is synthesised in `src/audio.js` and `src/voice.js`. No recordings, samples or lyrics are used.

## Songs that are not in the game
一百萬, 爱拼才会赢 and 酒後的心聲 are in copyright. A chiptune version is still the same tune, so it needs permission. No part of them is in the game: no melody, hook, riff or lyric, and their scores were not looked up. The game uses **new tunes** in the same moods.

## Tracks
| Track | BPM | Tune |
|---|---|---|
| menu, easy | 139, 145 | Original ANTHEM: loud koh-tai party song, big dreams, gaps to clap in |
| map | 114 | 望春風 (Bāng Chhun-hong), 16 bars, plus an original 8-bar bridge |
| mid, hard, siao | 152, 169, 194 | Original FIGHT: never-give-up song, minor key. Key goes up each tier, runs get wilder |
| over | 79 | Original TIPSY: slow heartbreak ballad, deep vibrato and bends |

Every track is 16 to 32 bars before it loops, with a hook in bars 1-4 and at least one other section.

## Why the borrowed tune is safe
**望春風 (melody only).** Written in 1933 by Teng Yu-hsien 鄧雨賢 (1906-1944). The composer died in 1944. Life + 50 ended in 1994 and life + 70 ended in 2014. Taiwan's IP office says in a reply letter that the melody is in the public domain.
**The words are not free:** the lyricist 李臨秋 died in 1979. Never add or display them without permission.
- IP office letter: https://www.rootlaw.com.tw/LetterContent.aspx?LCode=13&SOID=256686
- Notes read from violin 1, bars 6-21, of the Taiwan Arts Education Center score: https://ed.arte.gov.tw/uploadfile/Book/3552_70_編曲集-望春風.pdf

That PDF is a modern arrangement that is in copyright. We took only the old melody line, not the harmonies.

Malaysia's term for musical works is life + 50 (Copyright Act 1987, s.17), checked through a summary: https://commons.wikimedia.org/wiki/Commons:Copyright_rules_by_territory/Malaysia

## Not verified
- 丟丟銅仔 (Yilan folk song) was tried and removed: its collector 呂泉生 may have shaped part of the tune.
- 雨夜花 (Teng Yu-hsien, 1934) should be free on the same dates, but we found only its opening notes, not a full score, so it is not used.
- 天黑黑 / 天烏烏: no score found, not used.
- The original tunes have not been run through a melody-matching service, and were not compared with the three requested songs. Someone who knows those songs should listen once before release.
- 望春風 is Taiwanese Hokkien. No Penang-specific public-domain tune was found.
- This is research, not legal advice.

## Penang colour
| Sound | Where | Basis |
|---|---|---|
| "Tok tok" wood block | In the music's drum part and the street bed | Tok tok mee sellers: https://www.pressreader.com/malaysia/new-straits-times/20180506/282265256058650 |
| Brass bell, three rings | Armenian and Penang Road beds | George Town roti man: https://www.thestar.com.my/news/nation/2023/08/23/the-roti-man-always-rings-thrice |
| Koh-tai stage keyboard | Pulse lead with bends, late vibrato, auto-arpeggio, cha-cha beat | Koh-tai is documented, the exact keyboard sound is our guess |
| Trishaw bell, kopitiam cups, wok, kapcai, ferry horn, bridge joints, bus, waves, crowd | Street beds | Our design. Not matched to recordings |

No religious calls or chants are imitated. The morning bed has one plain, distant temple bell. Birds, cicadas, crickets, mahjong tiles and market sounds are synthesised guesses, not matched to recordings.

## API notes
- `play(name, { vol, pan, pitch, combo, long })`, `has(name)`. `signal` is one tick-tock, repeat it every 0.62 s.
- `traffic(list, playerX)` every frame. Four fixed voices follow the nearest vehicles within 45 m: car, van, lorry, bus, kapcai, pedal (trishaw or bicycle, with bell). Pass-by pitch drop is gentle.
- `world({ time, zone, speed, night, low })` about 4 times a second: time-of-day sounds (morning, noon, evening, night), wind, tyres, and a rattle when energy is low. Traffic and road noise fade out 0.7 s after the calls stop.
- `talk()`: call when a speech bubble opens. Music and street drop back for a second.
- `screech` takes `power` 0..1. `move` takes `dir` and pans.
- Horns, `oi` and crashes push the street down so nothing covers them. A soft limiter keeps output under 0.95.
- `siren(bool)`: our own two-tone police siren, fades in and lowers the music. `oi` and `wasted` are also original.
- `life(kind, side, T)`: something beside the road (life.js) will be level with the car in T seconds. side is -1 left, 1 right. Kinds: dog, cat, wings, myna, rooster, monkey, kids, bell, egret, chat, uncles, kopi, wok, waves, temple, eagle. Most calls are dropped on purpose: at most two at once, never the same twice running, 1.5 to 4 s between starts, none within a second of a horn or crash. Plays on the street bus, so horns push it down.
- `ambience(zone | null)`: also gurney (sea, evening crowd) and airitam (bus, hill town).
- `music`, `ambience` and `setIntensity` work before `unlock()`. `play` before `unlock()` is dropped.
- iPhone: the ring/silent switch may mute game sound. We leave that alone on purpose.
- Checks: `node test/audio.mjs`, or add `--render` to measure peak and loudness in Chrome.

## Coins, hunger and buying
All synthesised like the rest: no coin, stomach or voice recordings.
- `play('coin', { row })`: a two-note ping from one voice. Row 1 to 12 climbs the five-note scale of the tune that is playing (about 520 to 2350 Hz), then rocks between the top notes. Pitch and level vary a little. Coins closer than 45 ms share one ping; a dense trail and a recent horn or crash make it softer. Without `row` it counts by itself.
- `coin_big`, `rush`, `rush_end`, `hungry` (stomach growl, then a spoon on an empty bowl), `skipped` (a sung "aiyo"), `buy` (coins, fanfare, car horn, 1.5 s), `broke`, `count` (`{ step }` 0..12 rises).
- `hungry(level)` every frame: 0 = off, 1 = nearly empty. A soft double thump from every 1.15 s to every 0.65 s, with a growl every fourth one. Stops on 0, on mute, on a menu, map or trip-over tune, and 0.7 s after the calls stop.
- `rush(on)`: the tune runs 4% faster with a bright layer on top. Forgotten when a menu, map or trip-over tune starts.

Measured in Chrome (loudest 100 ms, dB, from `--render`): coin about -19, coin trail -19 to -20, coin_big -19.6, player's horn -14.9, another car's horn -19.4, oi -15.0, crashes -11.6 to -15.6. A coin is 1 to 9 dB above each driving tune's loudest moment at the coin's own pitch. Hunger runs from -27 (0.2) to -19 (1). Highest peak in any render 0.905.
Not checked: nobody has listened. Whether coins stay pleasant after hundreds, whether "aiyo" and the growl read as that, and whether the hunger thump is heard on small phone speakers all need a human ear.

## Stall talk
- `stall_in`, `stall_eat`, `stall_go`: people speaking Penang Hokkien while you stop to eat. Three different visits take turns, with other tables further back. The music dips while they talk.
- The voices are synthesised in `src/voice.js` (a buzzing source through four moving resonances, plus hiss for consonants). No recordings.
- Words come from `docs/penang-lang.md`. The tones are our own best effort and have not been checked by a Penang Hokkien speaker.
- `warmTalk()` prepares the lines a few milliseconds at a time at the start of a trip.
