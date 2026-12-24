# Audio: music sources, rights and sounds

All sound is synthesised in `src/audio.js`. No recordings, samples or lyrics are used.

## Songs that are not in the game
一百萬, 爱拼才会赢 and 酒後的心聲 are in copyright. A chiptune version is still the same tune, so it needs permission. No part of them is in the game: no melody, hook, riff or lyric, and their scores were not looked up. Two things replace that:
1. **Built-in tracks are new tunes** in the same moods.
2. **Players can load their own copy** of a song. It stays on their device and plays through a live arcade filter.

## Tracks
| Track | BPM | Tune | Slot |
|---|---|---|---|
| menu, easy | 126, 132 | Original ANTHEM: loud koh-tai party song, big dreams, gaps to clap in | main |
| map | 104 | 望春風 (Bāng Chhun-hong), 16 bars, plus an original 8-bar bridge | main |
| mid, hard, siao | 138, 154, 176 | Original FIGHT: never-give-up song, minor key. Key goes up each tier, runs get wilder | drive |
| over | 72 | Original TIPSY: slow heartbreak ballad, deep vibrato and bends | sad |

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
- `ambience(zone | null)`: also gurney (sea, evening crowd) and airitam (bus, hill town).
- `setSong(slot, arrayBuffer) -> Promise<bool>`, `clearSong(slot)`, `songs()`, `setArcade(bool)`. Slots: main, drive, sad.
  - False for unreadable, silent, under 1 s or over 15 min files. Never throws.
  - Kept as 32 kHz mono, about 7.7 MB of memory a minute. Freed on clear.
  - Position is kept for main and drive. `sad` always starts from the top.
  - Arcade filter: band-limit, 11 kHz sample-and-hold, square-ish drive, 5-bit steps. If worklets are blocked the sample-and-hold is skipped.
  - No added beat layer. Tempo detection was not built: a beat that drifts off the song sounds broken.
- `music`, `ambience`, `setIntensity` and `setSong` work before `unlock()`. `play` before `unlock()` is dropped.
- iPhone: the ring/silent switch may mute game sound. We leave that alone on purpose.
- Checks: `node test/audio.mjs`, or add `--render` to measure peak and loudness in Chrome.
