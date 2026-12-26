# Pictures and lines about the 35 places
`src/spots.js` holds one picture and one line (`about`) per destination. The map card and the result page show them.

**Pictures** are taken from the game's own 3D models, not from photos. After a landmark changes: `node build.mjs && node tools/spots.mjs --only <id> && node build.mjs`. Camera, lens and time of day per place are in `VIEW` in `tools/spots.mjs`. `--dry --out folder` saves the pictures without touching the game. The tool never changes the `about` lines.

**Lines** can be edited in `src/spots.js` or through the text spreadsheet (tab "Places, people, cars"). Keep them under about 85 characters: plain facts, no jokes.

## Sources (read December 2026; "search" = seen in search results only, page not opened)
W = en.wikipedia.org/wiki/, T = penang-traveltips.com/
| id | Source | Note |
|---|---|---|
| queensbay | W Queensbay_Mall | opening year, floors, shops |
| snaketemple | W Snake_Temple |  |
| airport | W Penang_International_Airport | completed 1935 |
| sampoh | timeout.com/penang and lonelyplanet.com (search) | 85 cm from one source; Hindus say Hanuman, Malays a giant |
| warmuseum | timeout.com/penang, lonelyplanet.com (search) |  |
| chewjetty | W Clan_Jetties | the first of all the jetties, not Chew Jetty itself |
| clocktower | W Jubilee_Clock_Tower |  |
| cornwallis | W Fort_Cornwallis |  |
| peranakan | W Pinang_Peranakan_Mansion |  |
| mural | T little-children-on-a-bicycle-mural.htm, W Ernest_Zacharevic (search) | our picture shows the game's own mural |
| khookongsi | W Khoo_Kongsi |  |
| kapitan | W Kapitan_Keling_Mosque |  |
| chowrasta | theedgemalaysia.com/node/375588, freemalaysiatoday.com (search) |  |
| chendul | vulcanpost.com/833103, timeout.com/penang (search) |  |
| komtar | W Komtar | 231.7 m; extended in 2015 |
| bluemansion | W Cheong_Fatt_Tze_Mansion |  |
| ckt | W Chulia_Street,_George_Town | about the street, not the stalls |
| suffolk | W Suffolk_House,_Penang | the house standing now came after Light |
| keklok | W Kek_Lok_Si |  |
| hill | W Penang_Hill | public opening 21 October 1923 |
| botanic | botanicalgardens.penang.gov.my (search), W Penang_Botanic_Gardens |  |
| gurney | W Gurney_Drive |  |
| watchaya | W Wat_Chayamangkalaram | 32 to 33 m |
| burmese | W Dhammikarama_Burmese_Temple |  |
| tikus | penang-traveltips.com/how-pulau-tikus-got-its-name.htm, W Pulau_Tikus (search) |  |
| floatmosque | W Penang_Floating_Mosque; capacity from two travel sites (search) |  |
| ferringhi | W Batu_Ferringhi |  |
| spicegarden | W Teluk_Bahang, timeout.com/penang (search) | some sites count herbs only |
| tbahang | W Teluk_Bahang |  |
| entopia | W Teluk_Bahang, butterflycircle.blogspot.com (search) | butterfly numbers left out, sources differ |
| natpark | W Penang_National_Park |  |
| balikpulau | W Balik_Pulau |  |
| paddy | W Balik_Pulau, T balik-pulau.htm |  |
| durianfarm | thestar.com.my 23 March 2024, malaymail.com 28 June 2015 (search) | moves with the weather |
| pasirpanjang | T pasir-panjang.htm, onpenang.com (search) |  |
