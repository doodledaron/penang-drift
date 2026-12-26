// The Penang Island map in two steps: the whole island with six areas, then one area with its places. SVG picture + real <button>s. No tiles, no network.
// Coast traced from public NASA ASTER elevation imagery, street points from published coordinates: see docs/map.md.

// All points are [lon, lat] in 1e-4 degrees from 100E 5N (island) or 1e-5 degrees from 100.3E 5.4N (town).
const { abs, max, min, hypot, cos, sin } = Math;
const pairs = (s) => s.split(' ').map((p) => p.split(',').map(Number));
const ISLAND = pairs('2548,4832 2590,4828 2615,4800 2702,4800 2745,4783 2770,4750 2777,4695 2848,4683 2917,4697 2952,4665 3002,4670 3012,4655 3080,4647 3090,4610 3127,4620 3145,4545 3127,4512 3140,4480 3122,4380 3230,4283 3297,4250 3410,4238 3447,4220 3458,4197 3438,4138 3377,4100 3347,4022 3267,3960 3233,3890 3177,3865 3187,3840 3148,3717 3162,3590 3113,3388 3070,3282 3005,3185 2938,2920 2903,2880 2908,2802 2827,2677 2827,2580 2742,2577 2662,2735 2590,2785 2560,2797 2480,2790 2472,2752 2437,2740 2392,2817 2290,2873 2250,2865 2218,2802 2172,2822 2117,2822 2050,2787 1970,2820 1900,2815 1852,2750 1857,2675 1835,2677 1810,2707 1805,2767 1770,2808 1770,2847 1838,2985 1820,3055 1885,3098 1945,3107 1945,3197 1935,3347 1912,3392 1915,3472 1805,3810 1808,3918 1847,4028 1880,4290 1765,4337 1797,4413 1773,4443 1787,4490 1812,4505 1835,4550 1808,4610 1808,4665 1765,4688 1743,4733 1762,4765 1850,4790 1865,4772 1860,4722 1905,4710 1953,4733 1977,4685 2032,4688 2025,4640 2065,4607 2130,4607 2218,4660 2377,4665');
const MAINLAND = pairs('3400,6300 3755,4880 3743,4783 3792,4672 3792,4535 3722,4215 3690,4167 3642,4162 3660,4100 3623,3978 3645,3855 3700,3853 3683,3818 3732,3665 3777,3578 3910,3455 4005,3208 3992,3133 4080,2940 4063,2837 4038,2822 4057,2757 4035,2562 4300,1900 4163,1596 4090,1267 9000,1000 9000,6300');
const JEREJAK = pairs('3207,3375 3263,3247 3245,3220 3250,3187 3222,3160 3127,3120 3137,3068 3102,3010 3077,3033 3060,3107 3088,3155 3088,3195 3120,3265 3185,3338');
const AMAN = pairs('3872,2862 3875,2795 3925,2675 3910,2610 3860,2565 3832,2575 3837,2627 3872,2662 3835,2692 3837,2748 3858,2790 3855,2855');
// hills [lon, lat, half width]
const HILLS = pairs('1850,4640,42 1930,4540,46 1985,4620,34 1890,4400,30 2330,4540,62 2560,4660,62 2690,4560,60 2450,4400,82 2610,4370,86 2380,4230,64 2510,4200,86 2620,4180,66 2905,4530,40 2840,4430,42 2470,4030,58 2570,3960,62 2870,3880,42 2895,3720,36 2560,3720,58 2470,3560,54 2590,3520,42 2360,3380,50 2480,3260,46 2250,3130,46 2130,3010,42 2370,3080,44 1960,2950,34 1860,2850,26 2790,2690,32');
const BRIDGE = pairs('3140,3552 3220,3560 3330,3545 3440,3530 3560,3528 3680,3515 3870,3500');
const BRIDGE2 = pairs('2880,2790 3050,2740 3280,2560 3514,2497 3780,2420 4050,2330 4200,2280');
// Every road the trip can take. Lines that share a point are joined there, so the same data draws the roads and finds the way.
const ROADS = ['3140,3552 3122,3640 3128,3730 3150,3830 3200,3900 3240,3965 3320,4035 3355,4105 3400,4160', // coast road, bridge to George Town
  '3400,4160 3330,4215 3225,4270 3126,4366 3095,4450 3100,4530 3040,4610 2950,4635 2800,4655 2783,4680 2700,4740 2580,4770 2490,4745 2420,4683 2292,4634 2200,4620 2147,4578', // north coast
  '3140,3552 3060,3660 3030,3820 2990,3950 2880,4010 2790,4020 2737,3995', '3311,4130 3180,4112 3055,4107 2900,4030 2880,4010', // to Air Itam
  '3311,4130 3210,4240 3143,4309 3134,4318 3120,4305 3126,4366', '3120,4305 3050,4300 2960,4360 2883,4400', '3050,4300 3090,4200 3055,4107', // Pulau Tikus and the gardens
  '3140,3552 3088,3400 3089,3343 3055,3270 2990,3170 2925,2960 2908,2851 2887,2814', '3088,3400 2990,3330 2900,3230 2852,3139 2805,3040 2769,2971 2810,2890 2908,2851', // Bayan Lepas and Batu Maung
  '2769,2971 2690,2870 2560,2850 2420,2880 2320,2895 2270,2990 2300,3200 2285,3350 2348,3507', '2348,3507 2215,3660 2160,3850 2127,3980 2150,4148 2205,4278 2137,4395 2152,4476 2147,4578 2125,4569 2061,4600', // round the south and up the west
  '2348,3507 2212,3532 2101,3517 1995,3445', '2348,3507 2190,3350 2080,3180 1990,3060 1900,3040 1842,2998', '2348,3507 2390,3620 2460,3740'].map(pairs); // Balik Pulau side roads
const RAIL = pairs('2790,4020 2772,4081');
const FERRY = pairs('3450,4138 3580,4090 3632,4050');
// Town junctions, then streets as lists of junctions. Same data draws the streets and finds the route.
const N = { w1: [4465, 1930], w2: [4410, 1700], w3: [4354, 1578], w4: [4240, 1465], w5: [4030, 1300], w6: [3860, 1130], w7: [3690, 940],
  b1: [4395, 1955], b2: [4314, 1827], b3: [4220, 1720], b4: [4142, 1625], b5: [4040, 1520], b6: [3920, 1385], b7: [3760, 1210],
  l1: [4121, 2040], l2: [3970, 2085], l3: [3843, 2077], l4: [3590, 2215], l5: [3395, 2290],
  p1: [3310, 2110], p2: [3143, 1812], p3: [3060, 1640], p4: [3035, 1500], p5: [3110, 1300],
  c1: [3440, 1955], c2: [3550, 1860], c3: [3812, 1700], c4: [4020, 1590],
  a1: [3811, 1474], a2: [3620, 1590], t1: [3924, 1898], t2: [3735, 1600], t3: [3645, 1455], h1: [4119, 1822], e1: [3491, 2112] };
const STREETS = { weld: 'w1 w2 w3 w4 w5 w6 w7', beach: 'w1 b1 b2 b3 b4 b5 b6 b7', light: 'b1 l1 l2 l3 l4 l5', penang: 'l5 p1 p2 p3 p4 p5',
  chulia: 'p1 c1 c2 c3 c4 b5 w4', armenian: 'b6 a1 a2', _pitt: 'l2 t1 c3 t2 t3', _church: 't1 h1 b2 w2', _leith: 'l4 e1 c1', _aceh: 't3 b7 w6', _camp: 'p3 a2 t2', _down: 'b3 w3' };
const TOWN = pairs('1000,2900 2560,2660 2750,2530 3150,2480 3600,2385 4000,2320 4250,2270 4480,2180 4600,2000 4630,1850 4500,1690 4430,1550 4370,1390 4200,1325 4000,1165 3850,975 3700,780 3500,300 1000,300');

// Where each place really is: i = island point, t = town point. Town places carry the junction nearest to them for the route line. Sources: docs/map.md
const AT = {
  queensbay: { i: [3089, 3343] }, snaketemple: { i: [2852, 3139] }, airport: { i: [2769, 2971] }, sampoh: { i: [2908, 2851] }, warmuseum: { i: [2887, 2814] },
  chewjetty: { t: [4060, 1235], n: 'w5' }, clocktower: { t: [4419, 1939], n: 'b1' }, cornwallis: { t: [4390, 2050], n: 'b1' }, peranakan: { t: [4119, 1800], n: 'h1' },
  mural: { t: [3845, 1440], n: 'a1' }, khookongsi: { t: [3712, 1503], n: 't3' }, kapitan: { t: [3739, 1667], n: 't2' }, chowrasta: { t: [3143, 1812], n: 'p2' },
  chendul: { t: [3085, 1720], n: 'p3' }, komtar: { t: [2980, 1455], n: 'p4' }, bluemansion: { t: [3495, 2141], n: 'e1' }, ckt: { t: [3550, 1868], n: 'c2' },
  suffolk: { i: [3055, 4107] }, keklok: { i: [2737, 3995] }, hill: { i: [2772, 4081] }, botanic: { i: [2883, 4400] },
  gurney: { i: [3126, 4366] }, watchaya: { i: [3134, 4318] }, burmese: { i: [3143, 4309] }, tikus: { i: [3120, 4305] }, floatmosque: { i: [2783, 4687] },
  ferringhi: { i: [2420, 4683] }, spicegarden: { i: [2292, 4634] }, tbahang: { i: [2125, 4569] }, entopia: { i: [2152, 4476] }, natpark: { i: [2061, 4600] },
  balikpulau: { i: [2348, 3507] }, paddy: { i: [1995, 3445] }, durianfarm: { i: [2460, 3740] }, pasirpanjang: { i: [1842, 2998] },
};
const isl = ([x, y]) => [3000 + x / 10, 4000 + y / 10]; // town point to island point
for (const k in AT) if (AT[k].t) AT[k].i = isl(AT[k].t);
const START = [3680, 3515]; // where trip 1 begins, on the bridge
// The six areas on the island: hub = where the road passes, icon, side = where the button likes to sit. see = extra ground to show in the area view
const ZONE = {
  bayanlepas: { hub: [2852, 3139], icon: 'airport', side: [-.1, .9], see: [[3170, 3540]] }, georgetown: { hub: [3311, 4130], icon: 'clocktower', side: [.8, -.2], town: true }, airitam: { hub: [2790, 4020], icon: 'keklok', side: [-.6, .5] },
  gurney: { hub: [3126, 4366], icon: 'gurney', side: [.7, -.8] }, ferringhi: { hub: [2420, 4683], icon: 'ferringhi', side: [-.2, -.9], see: [[2520, 4750]] }, balikpulau: { hub: [2348, 3507], icon: 'durianfarm', side: [-.5, .5] },
};
// On a phone the solver starts from these spots in George Town (percent), so the streets stay readable.
const PHONE = { chewjetty: [82, 85], clocktower: [87, 50], cornwallis: [82, 28], peranakan: [65, 46], mural: [60, 85], khookongsi: [34, 76], kapitan: [46, 53], chowrasta: [18, 36], chendul: [18, 58], komtar: [14, 80], bluemansion: [38, 10], ckt: [40, 32] };
const TIERS = ['easy', 'mid', 'hard', 'siao'];

// Icons, 24 x 24. White shapes; class k = cut-out in the pin colour.
const I = {
  chewjetty: '<path d="M4 11l8-6 8 6v2H4zM6 13h12v3H6zM2 16h20v2H2zM5 18h2v4H5zM11 18h2v4h-2zM17 18h2v4h-2z"/><path class="k" d="M10.5 13h3v3h-3z"/>',
  clocktower: '<path d="M12 1l3.5 4h-7zM8.5 5.5h7v9h-7zM7.5 15h9v5h-9zM6 20h12v2.5H6z"/><circle class="k" cx="12" cy="9.6" r="2.5"/><path class="k" d="M11 17.5h2V20h-2z"/>',
  cornwallis: '<path d="M3 9h3v2h3V9h3v2h3V9h2v11H3zM17.5 3h1.5v17h-1.5zM13 3h5v4h-5z"/><path class="k" d="M8 20v-3a2 2 0 014 0v3z"/>',
  peranakan: '<path d="M2 9l10-6 10 6-1 2H3zM4 11h16v10H4z"/><path class="k" d="M6 13h3v4H6zM15 13h3v4h-3zM10.5 14h3v7h-3z"/>',
  mural: '<path d="M10 6h4l3 8M7 15l4-6h5M11 9l2 6" class="s"/><circle cx="6.5" cy="16" r="3.8" class="s"/><circle cx="17.5" cy="16" r="3.8" class="s"/><path d="M8 7.5h4" class="s"/>',
  khookongsi: '<path d="M1 9q3 0 5-4h12q2 4 5 4l-2 3H3zM5 12.5h14V20H5zM3 20h18v2H3z"/><path class="k" d="M10 14.5h4V20h-4zM6.5 14.5H8V20H6.5zM16 14.5h1.5V20H16z"/>',
  kapitan: '<path d="M4.5 13q0-6 6.5-9 6.5 3 6.5 9zM3.5 14H18v7H3.5zM19 7h3v14h-3zM18.7 7q0-3 1.8-4 1.8 1 1.8 4z"/><path class="k" d="M9 21v-3.5q0-2 2-2.7 2 .7 2 2.7V21z"/>',
  chowrasta: '<path d="M3 4h18l1.5 6h-21zM4 12h16v9H4z"/><path class="k" d="M7 4h2.5L9 10H6zM14.5 4H17l1 6h-3zM6.5 14h11v3h-11z"/>',
  chendul: '<path d="M3 12h18q-1 7-6 8v2H9v-2q-5-1-6-8zM6 11q0-5 4-5 1-3 4-2 4 1 4 7z"/><path class="k" d="M8.5 13.5q2 3 4 0M13 14.5q2 2.5 4 0" style="fill:none;stroke:var(--c);stroke-width:1.5"/>',
  komtar: '<path d="M8 2h8v14H8zM3 16h18v6H3z"/><path class="k" d="M10 4h1.3v11H10zM12.7 4H14v11h-1.3zM5.5 18h13v1.5h-13z"/>',
  bluemansion: '<path d="M2 10l4-5h12l4 5zM4 10.5h16V21H4z"/><path class="k" d="M6 13h2.5v3H6zM15.5 13H18v3h-2.5zM10 21v-5a2 2 0 014 0v5zM6 17.5h2.5V21H6zM15.5 17.5H18V21h-2.5z"/>',
  ckt: '<path d="M2 11h15q-1 8-7.5 8T2 11zM16.5 10.5L23 7.5l.6 1.8-7 3.4zM5 21h9v1.5H5z"/><path class="s" d="M6 8q-1.5-2 0-3.5T6 2M10 8q-1.5-2 0-3.5T10 2M14 8q-1.5-2 0-3.5"/>',
  gurney: '<path d="M4 8h4.5v9H4zM10 3h5v14h-5zM16.5 7H20v10h-3.5z"/><path class="s" d="M2 20q2.5-2 5 0t5 0 5 0 5 0"/><path class="k" d="M11.5 5h2v1.5h-2zM11.5 8h2v1.5h-2zM11.5 11h2v1.5h-2zM5.3 10h2v1.5h-2z"/>',
  keklok: '<path d="M12 1l2 3h-4zM8.5 4.5h7l1.5 3H7zM8 8h8v2H8zM7 10.5h10l1.5 3h-13zM7.5 14h9v2h-9zM5.5 16.5h13L20 20H4zM5 20h14v2.5H5z"/>',
  hill: '<path d="M2 21L22 11v3L6 22H2z"/><path d="M6 9.5l11-5.5v7.5L6 17z"/><path class="k" d="M7.5 11l2.3-1.2v2.8L7.5 13.7zM11 9.3l2.3-1.2v2.8L11 12zM14.3 7.6L16 6.7v2.8l-1.7.9z"/>',
  ferringhi: '<path d="M12 3q8 1 9 8H3q1-7 9-8zM11.2 11h1.6v9h-1.6z"/><path d="M3 20q9-4 18 0v2H3z"/><path class="k" d="M9.3 11q0-5 2.7-7.5Q14.7 6 14.7 11h-1.2q0-4-1.5-6-1.5 2-1.5 6z"/>',
  queensbay: '<path d="M3 5h8v12H3zM12.5 2h6v15h-6z"/><path class="s" d="M2 20.500q2.500-2 5 0t5 0 5 0 5 0"/><path class="k" d="M5 7.500h1.600V9H5zM7.800 7.500h1.600V9H7.800zM5 11h1.600v1.500H5zM7.800 11h1.600v1.500H7.800zM14.700 4.500h1.600V6h-1.600zM14.700 8h1.600v1.500h-1.600zM14.700 11.500h1.600V13h-1.600z"/>',
  snaketemple: '<path class="s" d="M6 20h9q4 0 4-3t-4-3H9q-4 0-4-3.200T9 7.500h5" style="stroke-width:3.600"/><path d="M13 4.500h5q3.500 0 3.500 3t-3.500 3h-5z"/><circle class="k" cx="18" cy="6.600" r="1.100"/>',
  airport: '<path d="M10.500 3q1.500-2 3 0v6l8.500 5v2.500L13.500 14v4.500L16 20.500V22l-4-1-4 1v-1.500l2.500-2V14L2 16.500V14l8.500-5z"/>',
  sampoh: '<path d="M8 10q4.500-1.500 7 .5 1.800 3-.2 6.500Q14 22 10.500 22 7 21.500 8 17q.3-2-.6-3.500-1-2.500.6-3.500z"/><circle cx="7" cy="6.800" r="2.100"/><circle cx="10.700" cy="5" r="1.700"/><circle cx="13.700" cy="5" r="1.500"/><circle cx="16.200" cy="6" r="1.300"/><circle cx="18" cy="8" r="1.200"/>',
  warmuseum: '<path d="M3 13q0-6 9-6t9 6v7H3zM11 3h2v4h-2zM13 3h5v3h-5z"/><path class="k" d="M6 13h12v2.300H6zM10 17h4v3h-4z"/>',
  suffolk: '<path d="M2 8l10-5 10 5v2H2zM3.500 11h17v9h-17zM2 20.500h20V22H2z"/><path class="k" d="M6 12.500h1.800v7H6zM10.200 12.500h3.600v7h-3.600zM16.200 12.500H18v7h-1.800z"/>',
  botanic: '<path d="M11 22v-8Q3 14 3 5q8 0 9 6 1-7 9-8 0 9-8 10v9z"/><path class="k" d="M6 8q3 1 4.500 4l-.9.500Q8 10 5.700 9zM17.800 6q-3 2-4 5l-.900-.4Q14 7.500 17.300 5.200z"/>',
  watchaya: '<path d="M12 1l1.500 4L17 9H7l3.500-4zM5 9.500h14l2.500 4h-19zM5 14h14v7H5zM3 21h18v1.500H3z"/><path class="k" d="M10 21v-4q2-3 4 0v4zM7 15.500h1.600V19H7zM15.400 15.500H17V19h-1.600z"/>',
  burmese: '<path d="M11.300 1h1.400l.8 5q4 3 5 8h-13q1-5 5-8zM4.500 14.700h15v2.600h-15zM3 18h18v4H3z"/><path class="k" d="M8.500 10.500h7v1.300h-7zM10.300 18.500h3.400V22h-3.400z"/>',
  tikus: '<path d="M3 11h18l-2 10H5z"/><path class="s" d="M7 11q0-7 5-7t5 7"/><path class="k" d="M7.500 13.500h1.600l.4 5H8zM11.200 13.500h1.600v5h-1.600zM15 13.500h1.500l-.5 5h-1.500z"/>',
  floatmosque: '<path d="M5 12q0-5 5-7.500Q15 7 15 12zM4 12.500h12.500V18H4zM18 6h2.600v12H18zM17.800 6q0-2.500 1.500-3.500 1.500 1 1.500 3.500z"/><path class="k" d="M8.500 18v-3q1.500-2.200 3 0v3z"/><path class="s" d="M2 21q2.500-2 5 0t5 0 5 0 5 0"/>',
  spicegarden: '<path d="M12 2q3 3.500 0 8-3-4.500 0-8zM12 22q-3-3.500 0-8 3 4.500 0 8zM2 12q3.500-3 8 0-4.500 3-8 0zM22 12q-3.500 3-8 0 4.500-3 8 0zM5 5q4.500.3 5.700 5.700Q5.300 9.500 5 5zM19 19q-4.500-.3-5.700-5.700Q18.700 14.500 19 19zM19 5q-.3 4.500-5.700 5.700Q14.500 5.300 19 5zM5 19q.3-4.500 5.700-5.700Q9.500 18.700 5 19z"/>',
  tbahang: '<path d="M2 14h20l-3.500 6h-13zM11 3h1.800v10H11zM13.500 4l6 8.500h-6zM10.300 6v6.500H5z"/><path class="s" d="M3 22.300q2.300-1.500 4.500 0t4.500 0 4.500 0 4.500 0" style="stroke-width:1.400"/>',
  entopia: '<path d="M11.200 7h1.600v13h-1.600zM10.500 10Q7 3 2.500 4.500 1.500 12 9 13q-5 1-4.500 5.500 4.500 2 6-3.500zM13.500 10Q17 3 21.500 4.500 22.500 12 15 13q5 1 4.500 5.500-4.500 2-6-3.500z"/><path class="s" d="M11.500 7Q11 4 9 3M12.500 7Q13 4 15 3" style="stroke-width:1.200"/>',
  natpark: '<path d="M8 2l5 7h-2.500l4 6H9.200v5H6.800v-5H1.500l4-6H3zM17.500 8l4.500 7h-3.300v5h-2.400v-5H15l-2.500-4H15zM1 20.500h22V22H1z"/>',
  balikpulau: '<path d="M2 11l6-6 6 6zM3.500 11.500h9V19h-9zM14 14l4-4 4.500 4zM15 14.500h6.500V19H15zM1 20h22v2H1z"/><path class="k" d="M6.500 14h3v5h-3zM17 16h2.200v3H17z"/>',
  paddy: '<path class="s" d="M12 22V9M12 14Q7 13 5.500 7M12 17q5-1 6.500-7M12 9q-1-4 1.500-7"/><path d="M4 3q3 1 2.500 5Q3 7 4 3zM20 6q-3 1-2.500 5 3.500-1 2.500-5zM14 1q-3.500 2-1.500 5.500Q16 5 14 1zM3 20.500h18V22H3z"/>',
  durianfarm: '<path d="M11 1.500h2l-.3 3.300 2.300-1.300.3 2.500 2.800-.3-.6 2.700 2.800 1-1.700 2.200 2.200 2-2.500 1.300 1 2.700-2.800.2-.3 2.900-2.600-1L12 22l-1.600-2.300-2.600 1-.3-2.900-2.800-.2 1-2.700L3.200 13.600l2.200-2-1.700-2.200 2.800-1L5.900 5.700l2.800.3L9 3.500l2.300 1.300z"/><path class="k" d="M9 9.500l1.200 1.800H7.800zM15 9.500l1.200 1.800h-2.400zM12 12.500l1.200 1.800h-2.400zM9 15l1.200 1.800H7.800zM15 15l1.200 1.800h-2.400z"/>',
  pasirpanjang: '<circle cx="12" cy="9" r="5"/><path class="s" d="M12 1v1.500M4.500 9H3M21 9h-1.500M6.500 3.500l1 1M17.500 3.500l-1 1"/><path d="M2 14.500h20V17H2z"/><path class="s" d="M2 20.500q2.500-2 5 0t5 0 5 0 5 0"/>',
  _: '<path d="M12 2q7 0 7 7 0 5-7 13Q5 14 5 9q0-7 7-7z"/><circle class="k" cx="12" cy="9" r="2.6"/>',
};
const LOCK = '<svg viewBox="0 0 16 18"><path d="M4.5 8V5.5a3.5 3.5 0 017 0V8" fill="none" stroke="#fff6e6" stroke-width="2.2"/><rect x="2" y="7.5" width="12" height="9" rx="2.5" fill="#fff6e6"/><circle cx="8" cy="12" r="1.6" fill="#5b5058"/></svg>';
const FLAG = '<svg viewBox="0 0 18 20"><path d="M3 1.5V19" stroke="#6b4a2c" stroke-width="2.4"/><path d="M4 2.2q4-2 7 0t6 0v8q-3 2-6 0t-7 0z" fill="#ffc93c"/></svg>';
const CHILLI = '<path d="M1 2.5q3.5-.6 4.5 2.5T9 9.5Q3 10 1.5 5.5z" fill="#d8301f"/><path d="M.6 3Q1 1 2.6.6" stroke="#1f7a45" stroke-width="1.3" fill="none"/>';
const chillies = (n) => `<svg class="pm-hot" viewBox="0 0 ${n * 8 + 2} 10" style="width:${n * 7 + 2}px">${Array.from({ length: n }, (_, k) => `<g transform="translate(${k * 8})">${CHILLI}</g>`).join('')}</svg>`;

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const f1 = (v) => Math.round(v * 10) / 10;
const line = (q) => 'M' + q.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L');
// rounded path: curves through the midpoints, so traced corners turn into soft toy edges
function soft(q, closed) {
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], P = (p) => `${f1(p[0])} ${f1(p[1])}`, n = q.length;
  let d = `M${P(closed ? mid(q[n - 1], q[0]) : q[0])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) d += i || closed ? `Q${P(q[i])} ${P(mid(q[i], q[(i + 1) % n]))}` : `L${P(mid(q[0], q[1]))}`;
  return d + (closed ? 'Z' : `L${P(q[n - 1])}`);
}
function inside([x, y], q) {
  let r = false;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > y) !== (q[j][1] > y) && x < (q[j][0] - q[i][0]) * (y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) r = !r;
  return r;
}
function near([x, y], [a, b]) { // distance from a point to a segment
  const dx = b[0] - a[0], dy = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return hypot(x - a[0] - dx * t, y - a[1] - dy * t);
}
// one graph for the whole island: roads, bridge and the town streets
const G = {}, key = (p) => `${p[0]},${p[1]}`, PT = {};
const join = (a, b) => { const u = key(a), v = key(b), w = hypot(a[0] - b[0], a[1] - b[1]); PT[u] = a; PT[v] = b; (G[u] ||= []).push([v, w]); (G[v] ||= []).push([u, w]); };
const chain = (q) => q.forEach((p, i) => { if (q[i + 1]) join(p, q[i + 1]); });
[...ROADS, RAIL, [...BRIDGE.filter((p) => p[0] < START[0]), START]].forEach(chain); for (const n in STREETS) chain(STREETS[n].split(' ').map((k) => isl(N[k])));
join([3355, 4105], isl(N.w7)); join([3330, 4215], isl(N.l5)); join([3311, 4130], isl(N.p5));
const node = (id) => (id === 'bridge' || !AT[id] ? START : AT[id].n ? isl(N[AT[id].n]) : AT[id].i);
function way(from, to) { // shortest way along the roads
  const s = key(from), e = key(to), D = { [s]: 0 }, back = {}, open = new Set([s]);
  while (open.size) { const a = [...open].reduce((m, k) => (D[k] < D[m] ? k : m)); if (a === e) break; open.delete(a); for (const [b, w] of G[a] || []) if (!(D[a] + w >= D[b])) { D[b] = D[a] + w; back[b] = a; open.add(b); } }
  const r = [e]; while (back[r[0]] && r[0] !== s) r.unshift(back[r[0]]); return r.map((k) => PT[k] || to);
}
const trip = (from, to) => [...(AT[from]?.t ? [AT[from].i] : []), ...way(node(from), node(to)), ...(AT[to].t ? [AT[to].i] : [])];
const house = (x, y, s, c = '#d9503a', w = '#fff3dc') => `<path d="M${f1(x - s * .8)} ${f1(y)}v${f1(-s * .75)}h${f1(s * 1.6)}v${f1(s * .75)}z" fill="${w}"/><path d="M${f1(x - s)} ${f1(y - s * .7)}l${f1(s * .45)} ${f1(-s * .75)}h${f1(s * 1.1)}l${f1(s * .45)} ${f1(s * .75)}z" fill="${c}"/>`;
const tree = (x, y, r) => `<ellipse cx="${f1(x + r * .3)}" cy="${f1(y + r * .75)}" rx="${f1(r)}" ry="${f1(r * .4)}" fill="#1c0f22" opacity=".14"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="#3f8f52"/><circle cx="${f1(x - r * .25)}" cy="${f1(y - r * .3)}" r="${f1(r * .55)}" fill="#66b069"/>`;
const text = (x, y, s, size, o = '') => `<text x="${f1(x)}" y="${f1(y)}" font-size="${size}" ${o}>${esc(s)}</text>`;
const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

const CAR = '<ellipse cy="5" rx="8" ry="3" fill="#1c0f22" opacity=".25"/><path d="M-8 3v-4l4-1 2-4h6l2.5 4 2.5 1v4z" fill="#e8392b" stroke="#2b1420" stroke-width="1"/><path d="M-2-2l1.3-2.7h4L5-2z" fill="#d9f1f5"/><circle cx="-4.500" cy="3.500" r="2.200" fill="#2a262c"/><circle cx="5" cy="3.500" r="2.200" fill="#2a262c"/>';
const HERE = `<svg viewBox="-11 -9 22 18">${CAR}</svg>`;

// Boxes start on their true spot, then push apart until nothing overlaps. o = { p true spot, w, h, ax, ay = the point of the box that marks the spot, hx, hy = where it likes to be }.
// loose = groups of small boxes we only keep clear if there is room (street names)
function solve(boxes, fixed, rect, disc, room, R, loose = []) {
  const lim = (o) => { o.x = max(rect.x, min(rect.x + rect.w - o.w, o.x)); o.y = max(rect.y, min(rect.y + rect.h - o.h, o.y)); };
  let best = [1e9], all = [...boxes, ...fixed];
  for (let left = loose.length; left >= 0; left--) for (let go = 0; go < (left ? 4 : 14) && best[0] > 60; go++) {
    if (!go) { if (best[0] < 200) break; best = [1e9]; all = [...boxes, ...fixed, ...loose.slice(0, left).flat()]; }
    const lean = [1, 1.5, 2.2, .7][go % 4], j = go < 4 ? 0 : disc * 1.3;
    for (const o of boxes) { o.x = o.hx + (R() - .5) * j; o.y = o.hy + (R() - .5) * j; }
    for (let n = 0; n < 320; n++) {
      if (n < 200) for (const o of boxes) { o.x += (o.hx - o.x) * .03; o.y += (o.hy - o.y) * .03; }
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < all.length; j++) {
        const u = all[i], v = all[j], dx = u.x + u.w / 2 - v.x - v.w / 2, dy = u.y + u.h / 2 - v.y - v.h / 2, ex = (u.w + v.w) / 2 + 3 - abs(dx), ey = (u.h + v.h) / 2 + room - abs(dy); if (ex <= 0 || ey <= 0) continue;
        const mx = ex < ey * lean, f = v.fixed ? 1 : .5, q = (mx ? ex * (dx < 0 ? -1 : 1) : ey * (dy < 0 ? -1 : 1)) * f, ax = mx ? 'x' : 'y'; u[ax] += q; if (!v.fixed) v[ax] -= q;
      }
      boxes.forEach(lim);
    }
    let bad = 0; for (const u of boxes) { bad += hypot(u.x - u.hx, u.y - u.hy) ** 1.5 / 40; for (const v of all) if (v !== u) { if (v.p) for (const [k, q] of [[0, 'x'], [1, 'y']]) { const f = u.p[k] - v.p[k], g = u[q] - v[q]; if (abs(f) > 14 && f * g < 0) bad += 12 + abs(g) / 2; } if (min(u.x + u.w, v.x + v.w) - max(u.x, v.x) > 1 && min(u.y + u.h, v.y + v.h) - max(u.y, v.y) > 1) bad += 200; } }
    if (bad < best[0]) best = [bad, boxes.map((o) => [o.x, o.y])];
  }
  boxes.forEach((o, i) => { [o.x, o.y] = best[1][i]; o.b.style.transform = `translate(${f1(o.x)}px,${f1(o.y)}px)`; o.c = [o.x + o.ax, o.y + o.ay]; o.far = hypot(o.c[0] - o.p[0], o.c[1] - o.p[1]) > disc * .42; });
  return boxes.filter((o) => o.far).map((o) => `<path d="${line([o.p, o.c])}" stroke="#2a1c22" stroke-opacity=".55" stroke-width="2.5"/><circle cx="${f1(o.p[0])}" cy="${f1(o.p[1])}" r="3.5" fill="#fff6e6" stroke="#2a1c22" stroke-width="2"/>`).join('');
}

export function createMap(el, opts) {
  let S = { unlocked: [], visited: [], areas: null, current: null, ...opts };
  const dests = S.dests.filter((d) => AT[d.id] && ZONE[d.area]), zones = [...new Set(dests.map((d) => d.area))], copy = S.copy || {}, T = copy.TIER || {}, U = copy.UI || {};
  const still = matchMedia('(prefers-reduced-motion: reduce)'), put = (t, v) => String(t || '').replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
  const name = (id) => (id === 'bridge' ? copy.STAGE?.bridge?.en : copy.DEST?.[id]?.name) || id, tierName = (t) => T[t]?.name || t, zoneName = (z) => copy.AREA?.[z]?.name || z;
  const byId = (id) => dests.find((d) => d.id === id), zoneOf = (id) => byId(id)?.area || null, inZone = (z) => dests.filter((d) => d.area === z);
  const stat = (z) => { const q = inZone(z), reached = q.filter((d) => S.visited.includes(d.id)).length, a = S.areas?.find((k) => k.id === z); return { open: a ? a.open : q.some((d) => S.unlocked.includes(d.id)), reached, total: q.length, done: reached === q.length }; };
  const root = document.createElement('div'); root.className = 'pmap';
  root.innerHTML = `<div class="pm-in"><svg class="pm-art" aria-hidden="true"></svg><div class="pm-pins" role="group"></div><p class="pm-key" aria-hidden="true">${TIERS.map((t, i) => `<span class="pm-${t}">${chillies(i + 1)}${esc(tierName(t))}</span>`).join('')}</p><p class="pm-say" role="status"></p><p class="pm-sr" role="status"></p></div>`;
  el.append(root);
  const $ = (q) => root.querySelector(q), box = root.firstChild, svg = $('.pm-art'), pins = $('.pm-pins'), say = $('.pm-say'), B = {}, Z = {};
  zones.forEach((z, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.area = z; b.className = 'pm-area';
    b.innerHTML = `<span class="pm-disc"><svg class="pm-ico" viewBox="0 0 24 24">${I[ZONE[z].icon]}</svg><i class="pm-num">${i + 1}</i><i class="pm-lock">${LOCK}</i><i class="pm-flag">${FLAG}</i><i class="pm-car">${HERE}</i></span><span class="pm-at"><b>${esc(zoneName(z))}</b><em></em><u><i></i></u></span>`;
    pins.append(b); Z[z] = b;
  });
  for (const d of dests) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.id = d.id; b.className = `pm-pin pm-${d.tier}`;
    b.innerHTML = `<span class="pm-disc"><svg class="pm-ico" viewBox="0 0 24 24">${I[d.id] || I._}</svg>${chillies(TIERS.indexOf(d.tier) + 1)}<i class="pm-lock">${LOCK}</i><i class="pm-flag">${FLAG}</i><i class="pm-car">${HERE}</i></span><span class="pm-name">${esc((!ZONE[d.area].town && copy.SHORT?.[d.id]) || name(d.id))}</span>`;
    pins.append(b); B[d.id] = b;
  }
  let view = zoneOf(S.current) || 'isle', V = null, raf = 0, active = null, finish = null, sayT = 0; const timers = new Set();

  function paint(fresh = []) {
    const from = byId(S.current)?.from || null, isle = view === 'isle', here = inZone(view), hold = pins.contains(document.activeElement) && !document.activeElement.hidden;
    const first = isle ? zoneOf(S.current) || zones[0] : (here.find((d) => d.id === S.current) || here.find((d) => S.unlocked.includes(d.id)) || here[0])?.id;
    for (const d of dests) {
      const b = B[d.id], open = S.unlocked.includes(d.id), been = S.visited.includes(d.id), on = S.current === d.id, car = from === d.id; b.hidden = d.area !== view;
      b.classList.toggle('lock', !open); b.classList.toggle('been', been); b.classList.toggle('on', on); b.classList.toggle('here', car);
      b.setAttribute('aria-disabled', String(!open)); b.setAttribute('aria-pressed', String(on)); if (!hold) b.tabIndex = d.id === first ? 0 : -1;
      b.setAttribute('aria-label', [name(d.id), `${U.level || 'Level'} ${d.level}`, tierName(d.tier), open ? '' : U.mapLocked, been ? U.mapReached : '', car ? U.mapHere : ''].filter(Boolean).join(', '));
      if (fresh.includes(d.id)) { b.classList.add('new'); const t = setTimeout(() => { b.classList.remove('new'); timers.delete(t); }, 2400); timers.add(t); }
    }
    for (const z of zones) {
      const b = Z[z], a = stat(z), on = zoneOf(S.current) === z, car = !!from && zoneOf(from) === z; b.hidden = !isle; if (!hold) b.tabIndex = z === first ? 0 : -1;
      b.classList.toggle('lock', !a.open); b.classList.toggle('been', a.done); b.classList.toggle('on', on); b.classList.toggle('here', car); b.setAttribute('aria-disabled', String(!a.open));
      b.querySelector('em').textContent = `${a.reached}/${a.total}`; b.querySelector('u i').style.width = `${a.reached / a.total * 100}%`;
      b.setAttribute('aria-label', [zoneName(z), a.open ? put(U.placesReached, { n: a.reached, all: a.total }) : U.mapLocked, a.done ? U.mapAreaDone : '', car ? U.mapHere : ''].filter(Boolean).join(', '));
    }
    root.dataset.view = isle ? 'isle' : 'area'; pins.setAttribute('aria-label', isle ? U.mapPickArea : zoneName(view));
    S.onView?.(isle ? null : { id: view, name: zoneName(view), ...stat(view) });
  }

  function layout() {
    const full = root.clientWidth, H0 = root.clientHeight, css = getComputedStyle(root), W = full - (parseFloat(css.paddingRight) || 0); if (W < 1 || !H0) { V = null; return; } // pins use W. The scenery is painted to the full width, on behind the card
    const top = parseFloat(css.getPropertyValue('--pm-top')) || 0, nook = parseFloat(css.getPropertyValue('--pm-left')) || 0; // room the screen's own header needs
    const isle = view === 'isle', town = !!ZONE[view]?.town, H = max(H0, W > 420 ? 300 : town ? (nook ? 460 : 405) : 330), big = min(W, H - top); box.style.height = `${H}px`;
    const disc = big > 620 ? 54 : big > 480 ? 48 : isle ? 32 : 42, fs = big > 620 ? 14 : big > 480 ? 13 : 12;
    root.style.setProperty('--disc', `${disc}px`); root.style.setProperty('--fs', `${fs}px`); root.style.setProperty('--lw', `${fs * (big > 480 ? 8.3 : town ? 6.6 : 7.4)}px`);
    const room = { x: 4, y: top + 8, w: W - 8, h: 0 }; room.h = H - room.y - (isle ? 6 : 30); 
    // projection: true shape (1 degree of longitude is 0.9956 of latitude here)
    let P, k;
    if (isle) { const L = [1640, W > H ? 3850 : 3990, 2400, 4900]; k = min(W / ((L[1] - L[0]) * .9956), (H - top) / (L[3] - L[2])); const ox = (W - (L[1] - L[0]) * .9956 * k) / 2, oy = top + (H - top - (L[3] - L[2]) * k) / 2; P = ([x, y]) => [ox + (x - L[0]) * .9956 * k, oy + (L[3] - y) * k]; }
    else if (town) { let kx = W / 208, ky = min(room.h / 128, kx * 1.5); if (ky < kx * .72) kx = ky / .72; k = kx; const cx = W / 2, cy = room.y + room.h / 2; P = ([x, y]) => [cx + (x - 3374) * kx, cy - (y - 4172) * ky]; } // may stretch a little in height so 12 places fit
    else {
      const q = [...inZone(view).map((d) => AT[d.id].i), ...(ZONE[view].see || [])], xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), x0 = min(...xs), x1 = max(...xs), y0 = min(...ys), y1 = max(...ys), mx = fs * 4 + 6, mt = disc / 2 + 4, mb = disc / 2 + fs * 2.4;
      k = min((room.w - mx * 2) / ((x1 - x0) * .9956), (room.h - mt - mb) / (y1 - y0)); const cx = W / 2, cy = room.y + mt + (room.h - mt - mb) / 2; P = ([x, y]) => [cx + (x - (x0 + x1) / 2) * .9956 * k, cy - (y - (y0 + y1) / 2) * k];
    }
    V = { W, full, H, h0: H0, P, room, nook, start: null };
    const see = (p, e = 60) => p[0] > -e && p[0] < full + e && p[1] > -e && p[1] < H + e, m = isle ? k * 100 : big > 620 ? 24 : 17, R = seeded(7), sh = isle ? max(3, m * .9) : 7, s = [];
    s.push(`<defs><linearGradient id="pmSea" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#7fd0c8"/><stop offset="1" stop-color="#3a9ea4"/></linearGradient><radialGradient id="pmHill" cx=".36" cy=".2" r=".85"><stop stop-color="#a5d37b"/><stop offset=".55" stop-color="#5fa85f"/><stop offset="1" stop-color="#3b8052"/></radialGradient><linearGradient id="pmLand" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#cfe3a0"/><stop offset="1" stop-color="#b5d487"/></linearGradient><filter id="pmBlur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${f1(sh)}"/></filter></defs><rect width="${full}" height="${H}" fill="url(#pmSea)"/>`);
    let wv = ''; for (let i = 0; i < full * H / 9000; i++) { const x = R() * full, y = R() * H; wv += `M${f1(x)} ${f1(y)}q4-4 8 0t8 0`; } s.push(`<path d="${wv}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".28"/>`);
    // land as layered card: shallow water, shadow, thick edge, beach, grass
    const isleQ = ISLAND.map(P), mainQ = MAINLAND.map(P), townQ = TOWN.map((p) => P(isl(p))), lands = town ? [townQ] : [mainQ, isleQ], onLand = (p) => lands.some((q) => inside(p, q));
    const shoal = (d) => [5.5, 2.8].map((n) => `<path d="${d}" fill="none" stroke="#c8f3e0" stroke-width="${f1(sh * n)}" opacity=".4"/>`).join('');
    const land = (d) => `${isle ? `<path d="${d}" transform="translate(${f1(sh * .7)} ${f1(sh * 1.9)})" fill="#1c0f22" opacity=".28" filter="url(#pmBlur)"/>` : ''}<path d="${d}" transform="translate(0 ${f1(sh)})" fill="#b98d5d" stroke="#b98d5d" stroke-width="2"/><path d="${d}" fill="${town ? '#efe2bd' : 'url(#pmLand)'}" stroke="#f6e3b4" stroke-width="${f1(max(2.5, sh * .8))}"/>`;
    const D = lands.map((q) => soft(q, true)); s.push(...D.map(shoal), ...D.map(land));
    if (!town) for (const q of [JEREJAK, AMAN]) { const d = soft(q.map(P), true); s.push(`<path d="${d}" transform="translate(0 ${f1(sh * .6)})" fill="#b98d5d"/><path d="${d}" fill="#7fbb6c" stroke="#f6e3b4" stroke-width="1.5"/>`); }
    // paddy strips of Balik Pulau, on the flat west side
    const strip = isle ? 85 : 30; if (!town) for (let y = 3380 + (isle ? 180 : 0); y < 4060; y += strip) { const a = P([1950, y]), b = P([isle ? 2190 : 2085, y + 25]); s.push(`<path d="${line([a, b])}" stroke="${Math.round(y / strip) % 2 ? '#e6e08c' : '#a4cf72'}" stroke-width="${f1(isle ? m * .55 : strip * k * .8)}"/>`); }
    // hills, back to front. In an area they stay behind the roads
    const mound = ([x, y, r]) => { const [px, py] = P([x, y]), w = r * k * (isle ? 2.5 : 2.1), h = w * (isle ? .85 : .7); return [py, `<ellipse cx="${f1(px + w * .2)}" cy="${f1(py)}" rx="${f1(w * 1.05)}" ry="${f1(w * .28)}" fill="#1c0f22" opacity=".14"/><path d="M${f1(px - w)} ${f1(py)}C${f1(px - w * .75)} ${f1(py - h * .5)} ${f1(px - w * .45)} ${f1(py - h)} ${f1(px)} ${f1(py - h)}S${f1(px + w * .75)} ${f1(py - h * .5)} ${f1(px + w)} ${f1(py)}Q${f1(px)} ${f1(py + w * .32)} ${f1(px - w)} ${f1(py)}Z" fill="url(#pmHill)"/>`]; };
    const items = town ? [] : HILLS.filter((q) => isle || see(P(q), q[2] * k * 2.5)).map(mound).sort((a, b) => a[0] - b[0]); if (!isle) s.push(...items.splice(0).map((i) => i[1]));
    // roads
    const road = (q, w, c = '#fff6e2') => `<path d="${soft(q, false)}" fill="none" stroke="#8a6a4a" stroke-opacity=".35" stroke-width="${f1(w + 2)}" transform="translate(0 1.2)"/><path d="${soft(q, false)}" fill="none" stroke="${c}" stroke-width="${f1(w)}"/>`, rw = isle ? max(2, m * .3) : big > 620 ? 9 : 7;
    const lanes = (town ? [[[3320, 4035], [3355, 4105], isl(N.w7)], [isl(N.l5), [3330, 4215], [3225, 4270]], [isl(N.p5), [3180, 4112]], [isl(N.p5), [3210, 4240]]] : ROADS).map((q) => q.map(P));
    if (!town) s.push(`<path d="${soft(BRIDGE2.map(P), false)}" fill="none" stroke="#fff6e2" stroke-width="${f1(rw)}" stroke-dasharray="${f1(rw * 2.5)} ${f1(rw * 1.8)}" opacity=".5" class="pm-cut"/>`);
    const segs = town ? Object.entries(STREETS).map(([n, q]) => [n, q.split(' ').map((i) => P(isl(N[i])))]) : [], step = max(17, min(W, 700) / 24), hz = town ? step * .33 : big > 620 ? 9 : 6.5;
    if (!isle) for (const q of lanes) s.push(road(q, rw));
    if (!isle && !town) s.push(`<path d="${line(RAIL.map(P))}" stroke="#5b5058" stroke-width="5" stroke-dasharray="2 4" class="pm-cut"/>`);
    const pad = P(isl([4230, 2140])); // green of the Esplanade (Padang)
    if (town) {
      s.push(`<ellipse cx="${f1(pad[0])}" cy="${f1(pad[1])}" rx="${f1(W * .05)}" ry="${f1(room.h * .035)}" fill="#a5cf77"/>`);
      for (const [x, y, l] of [[4060, 1235, 170], [4180, 1300, 120], [3930, 1110, 130]]) { const p = P(isl([x, y])), q = P(isl([x + l, y - l * .75])); s.push(`<path d="${line([p, q])}" stroke="#7a5534" stroke-width="7"/><path d="${line([p, q])}" stroke="#c99a63" stroke-width="4" stroke-dasharray="3 1.5" class="pm-cut"/>`); } // jetties on stilts, beside Weld Quay
      for (const [n, q] of segs) s.push(road(q, n[0] === '_' ? 3 : max(6, min(W, 700) / 62), n[0] === '_' ? '#fbf3df' : '#fffaf0'));
    }
    s.push('<g id="pmHomes"></g>');
    if (isle) { // houses, trees and hills share one depth order. Then the long road from area to area
      const hs = max(2.6, m * .52), spots = [[3180, 4020, 3420, 4230, 26], [3000, 4120, 3260, 4330, 14], [2870, 3120, 2990, 3420, 9], [3700, 3650, 3950, 4150, 16], [3850, 4300, 3990, 4600, 7], [2230, 3420, 2330, 3620, 5], [2450, 2850, 2800, 2960, 5], [2950, 4320, 3090, 4560, 6]];
      for (const [a, b, c, d, n] of spots) for (let i = 0; i < n; i++) { const p = P([a + R() * (c - a), b + R() * (d - b)]); if (onLand(p)) items.push([p[1], house(p[0], p[1], hs * (.85 + R() * .35), ['#d9503a', '#e2683f', '#c9402f'][i % 3])]); }
      for (let i = 0; i < 260 * full / W; i++) { const p = [R() * full, R() * H]; if (onLand(p)) items.push([p[1], tree(p[0], p[1], hs * (.35 + R() * .3))]); }
      s.push(items.sort((a, b) => a[0] - b[0]).map((i) => i[1]).join(''));
    }
    // the bridge: deck, shadow, two towers with cables
    const bq = BRIDGE.map(P), bw = isle ? max(4, m * .62) : rw * 1.5;
    if (!town) s.push(`<path d="${soft(bq, false)}" fill="none" stroke="#1c0f22" stroke-width="${f1(bw)}" opacity=".22" transform="translate(2 ${f1(bw * 1.1)})"/><path d="${soft(bq, false)}" fill="none" stroke="#b9a68e" stroke-width="${f1(bw)}" transform="translate(0 2.5)"/><path d="${soft(bq, false)}" fill="none" stroke="#fff6e6" stroke-width="${f1(bw)}"/><path d="${soft(bq, false)}" fill="none" stroke="#e0a94a" stroke-width="1" stroke-dasharray="4 4"/>`);
    if (!town) for (const x of [3415, 3485]) { const [a, b] = P([x, 3531]), h = m * 2, w = m * 1.4; s.push(`<path d="M${f1(a - w)} ${f1(b)}L${f1(a)} ${f1(b - h)}L${f1(a + w)} ${f1(b)}M${f1(a - w * .5)} ${f1(b)}L${f1(a)} ${f1(b - h)}L${f1(a + w * .5)} ${f1(b)}" fill="none" stroke="#fff6e6" stroke-width="1.2"/><path d="M${f1(a)} ${f1(b + 3)}V${f1(b - h - 1)}" stroke="#e8392b" stroke-width="${f1(max(2.5, m * .3))}"/>`); }
    if (isle) { // finished areas and the open one: gold. The rest still waits
      const hop = zones.map((z, i) => ({ open: stat(z).open, d: soft(way(i ? ZONE[zones[i - 1]].hub : START, ZONE[z].hub).map(P), false) })), w = big > 480 ? 7 : 5.5;
      for (const h of [...hop].sort((a, b) => a.open - b.open)) s.push(`<path d="${h.d}" fill="none" stroke="#6b3a1c" stroke-width="${w + 3}"/><path d="${h.d}" fill="none" stroke="${h.open ? '#ffc93c' : '#e9dcc4'}" stroke-width="${w}"/>${h.open ? `<path d="${h.d}" fill="none" stroke="#fff6e6" stroke-width="1.5" stroke-dasharray="5 6"/>` : `<path d="${h.d}" fill="none" stroke="#a39a9c" stroke-width="2" stroke-dasharray="1 8"/>`}`);
    }
    // ferry, boats and the plane at the airport
    const boat = (x, y, z, c, cls) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${z})"><g class="${cls}"><ellipse cx="0" cy="5" rx="13" ry="3" fill="#1c0f22" opacity=".18"/><path d="M-12 0h24l-3.5 5h-17z" fill="${c}"/><path d="M-7-5H6v5H-7z" fill="#fff6e6"/><path d="M-5-3.5h2v2h-2zM-1-3.5h2v2h-2zM3-3.5h2v2H3z" fill="#4b7f95"/></g></g>`;
    const sail = (x, y, z) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${z})"><g class="pm-bob"><path d="M-7 0H7L4.5 4h-9z" fill="#c9783f"/><path d="M0-1v-12L7-1z" fill="#fff6e6"/><path d="M-1-1v-9L-6-1z" fill="#ffc93c"/></g></g>`;
    const z = isle ? max(.6, m / 13) : big > 620 ? 1.6 : 1.2, fq = FERRY.map(P), ls = fs - .5, sea = 'fill="#0f5963" text-anchor="middle"', soil = 'fill="#3e5a2c" text-anchor="middle" class="pm-halo"';
    if (isle) s.push(`<path d="${line(fq)}" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="2 5" opacity=".8"/>`, boat(...fq[1], z, '#e0a11c', 'pm-ferry'), sail(...P([1720, 4060]), z), boat(...P([3330, 2920]), z * .8, '#2b6fb0', 'pm-bob'), W > H ? sail(...P([3480, 4720]), z) : '');
    else if (town) s.push(boat(...P(isl([4620, 1420])), max(1, W / 420), '#e0a11c', 'pm-bob'));
    else s.push(...[[3180, 3010, 1], [3190, 4560, 0], [2990, 4760, 1], [2330, 4760, 0], [2070, 4680, 1], [1770, 3250, 0], [1790, 3700, 1]].map(([x, y, b]) => P([x, y])).filter((p) => see(p, -30)).map((p, i) => (i % 2 ? boat(...p, z * .8, '#2b6fb0', 'pm-bob') : sail(...p, z))));
    if (!town) { const [ax, ay] = P([2769, 2971]); s.push(`<g transform="translate(${f1(ax)} ${f1(ay)}) rotate(-50) scale(${f1(isle ? z : k * 100 / 15)})"><rect x="-15" y="-3" width="30" height="6" rx="2" fill="#a8a29a"/>${isle ? '<path d="M-8 0H8M0-6V6M-7-2.5v5" stroke="#fff" stroke-width="2.2"/>' : '<path d="M-13 0H13" stroke="#fff" stroke-width=".5" stroke-dasharray="2 1.5"/>'}</g>`); }
    const fixed = [], bridgeAt = P([3490, 3385]); let start = null;
    if (!town && bridgeAt[0] < W - 40 && (!isle || big > 480)) s.push(text(...bridgeAt, name('bridge'), ls + .5, `${sea} font-weight="900"`));
    if (isle) {
      const [sx, sy] = P(START), [bx, by] = P([3790, 4060]); if (copy.ROAD) s.push(text(min(bx, W - ls * 3.4), by, copy.ROAD.butterworth, ls, soil)); start = [min(sx, W - 32), sy]; // start flag at the Perai end of the bridge
      s.push(`<g transform="translate(${f1(start[0])} ${f1(start[1])})"><path d="M0 2v-26" stroke="#6b4a2c" stroke-width="3"/><rect x="-27" y="-40" width="54" height="20" rx="10" fill="#e8392b"/><circle r="5" cy="1" fill="#e8392b" stroke="#fff6e6" stroke-width="2.5"/>${text(0, -25.8, U.startPin || 'START', 12, 'fill="#fff" text-anchor="middle" font-weight="900"')}</g>`); fixed.push({ fixed: 1, x: start[0] - 32, y: start[1] - 42, w: 64, h: 54 }); if (big > 480) fixed.push({ fixed: 1, x: bridgeAt[0] - ls * 4, y: bridgeAt[1] - ls, w: ls * 8, h: ls * 1.5 });
    }
    s.push('<g id="pmNames"></g><g id="pmR"></g><g id="pmSticks"></g><g id="pmHere"></g>'); svg.setAttribute('viewBox', `0 0 ${full} ${H}`); svg.style.width = `${full}px`; svg.innerHTML = s.join('');

    let boxes, loose = [];
    if (isle) {
      boxes = zones.map((id) => { const b = Z[id], p = P(ZONE[id].hub), w = b.offsetWidth, h = b.offsetHeight, [a, c] = ZONE[id].side; return { b, p, w, h, x: 0, y: 0, ax: w / 2, ay: h / 2, hx: p[0] + a * w * .75 - w / 2, hy: p[1] + c * h * .9 - h / 2 }; });
      for (const b of boxes) fixed.push({ fixed: 1, x: b.p[0] - 6, y: b.p[1] - 6, w: 12, h: 12 }); // the stops on the road stay in sight
    } else {
      boxes = inZone(view).map((d) => { const b = B[d.id], p = P(AT[d.id].i), w = b.offsetWidth, h = b.offsetHeight, s0 = town && big <= 480 && H > W * .9 && PHONE[d.id], q = s0 ? [room.x + s0[0] / 100 * room.w, room.y + s0[1] / 100 * room.h] : p; return { b, p, w, h, x: 0, y: 0, ax: w / 2, ay: disc / 2, hx: q[0] - w / 2, hy: q[1] - disc / 2 }; });
      // keep a stretch of these streets clear so their names can be read
      if (town) loose = [[3930, 1400, 3600, 1600], [3360, 2230, 3230, 1960], [4300, 1810, 4080, 1560], [3860, 1680, 4060, 1570]].map(([a, b, c, d]) => [0, .25, .5, .75, 1].map((t) => { const [x, y] = P(isl([a + (c - a) * t, b + (d - b) * t])), e = fs * 1.1; return { fixed: 1, x: x - e / 2, y: y - e / 2, w: e, h: e }; }));
      // the first place of an area starts somewhere else: keep room for the car where its road comes in
      const one = inZone(view)[0], e = entry(one); if (e) {
        const [x, y] = e[0], w = String(U.mapHere).length * fs * .56 + 16, h = fs + 11, at = [[x + 18, y - h / 2], [x - 18 - w, y - h / 2], [x - w / 2, y - 16 - h], [x - w / 2, y + 16]].flatMap(([a, b], i) => (i < 2 ? [[a, b]] : [[max(6, min(W - w - 6, a)), b]])).filter(([a, b]) => a > 4 && a + w < W - 4 && b > room.y && b + h < room.y + room.h && !(a < nook && b < 64)).map((q) => [q, boxes.filter((o) => q[0] < o.p[0] + disc * .7 && q[0] + w > o.p[0] - disc * .7 && q[1] < o.p[1] + disc && q[1] + h > o.p[1] - disc * .6).length]).sort((a, b) => a[1] - b[1])[0]?.[0] || [max(4, min(W - w - 4, x - w / 2)), y - 16 - h];
        V.start = { id: one.id, p: [x, y], tag: [...at, w, h] }; fixed.push({ fixed: 1, x: x - 16, y: y - 15, w: 32, h: 28 }, { fixed: 1, x: at[0], y: at[1], w, h });
      }
    }
    if (nook) { fixed.push({ fixed: 1, x: 0, y: 0, w: nook, h: 64 }); for (const o of boxes) if (o.hx < nook) o.hy = max(o.hy, 72); } // under the header, never behind it
    V.boxes = boxes; const solid = [...boxes, ...fixed]; svg.querySelector('#pmSticks').innerHTML = solve(boxes, fixed, room, disc, big > 480 ? 8 : 4, R, loose);
    if (!isle) {
      // little houses and trees fill whatever is left
      const busy = [...segs.map((q) => q[1]), ...lanes], free = (q, e) => !solid.some((o) => q[0] > o.x - e && q[0] < o.x + o.w + e && q[1] > o.y - e && q[1] < o.y + o.h + e) && !busy.some((t) => t.some((v, i) => t[i + 1] && near(q, [v, t[i + 1]]) < e + 5)), homes = [];
      if (town) for (let y = 8; y < H + 8; y += step * .92) for (let x = R() * step; x < full; x += step * (R() < .2 ? 2 : 1.05)) {
        const p = [x + (R() - .5) * step * .3, y + (R() - .5) * step * .4], q = [p[0], p[1] - hz * .6]; if (!inside(p, townQ) || !inside([p[0] + 12, p[1] + 9], townQ) || !inside([p[0] + 3, p[1] - 14], townQ) || hypot(q[0] - pad[0], q[1] - pad[1]) < W * .06 || !free(q, hz)) continue;
        homes.push([p[1], R() < .14 ? tree(p[0], p[1] - hz * .5, hz * .6) : house(p[0], p[1], hz * (.8 + R() * .35), ['#e2937c', '#dd8068', '#e6a48c'][R() * 3 | 0], '#fbf1da')]);
      } else {
        const built = [[2740, 2830, 3150, 3560], [2960, 3560, 3420, 4660], [2700, 3960, 3000, 4060], [2225, 3440, 2400, 3600], [2095, 4540, 2200, 4600]].map(([a, b, c, d]) => [...P([a, d]), ...P([c, b])]);
        for (let i = 0; i < min(900, full * H / 420); i++) { const p = [R() * full, R() * H], q = [p[0], p[1] - hz * .6], city = built.some((b) => p[0] > b[0] && p[0] < b[2] && p[1] > b[1] && p[1] < b[3]) && R() < .6; if (!onLand([p[0], p[1] + 6]) || !onLand([p[0] + 9, p[1]]) || !onLand([p[0] - 9, p[1] - 8]) || !free(q, city ? hz * 1.5 : hz * .8) || homes.some((h) => city && hypot(h[2] - p[0], h[0] - p[1]) < hz * 2.2)) continue; homes.push([p[1], city ? house(p[0], p[1], hz * (.8 + R() * .35), ['#d9503a', '#e2683f', '#2a9d8f', '#e6a48c'][R() * 4 | 0]) : tree(p[0], p[1], hz * (.5 + R() * .35)), p[0]]); }
      }
      svg.querySelector('#pmHomes').innerHTML = homes.sort((a, b) => a[0] - b[0]).map((h) => h[1]).join('');
    }
    if (town) { // street names go where the pins leave room
      const ts = fs - .5, dots = boxes.filter((o) => o.far).map((o) => o.p); let names = '';
      for (const [n, q] of [...segs].reverse()) {
        const label = copy.ROAD?.[n]; if (!label) continue; const w = label.length * ts * .5 + 6; let best = [1e9]; // centre, then slide along the street
        for (let i = 0; i < q.length - 1; i++) for (let t = 0; t <= 1; t += .125) for (const off of [0, 1, -1, 1.7, -1.7].map((v) => v * ts)) {
          const [a0, a1] = [q[i], q[i + 1]]; let an = Math.atan2(a1[1] - a0[1], a1[0] - a0[0]); if (an > 1.6) an -= Math.PI; if (an < -1.6) an += Math.PI;
          const x = a0[0] + (a1[0] - a0[0]) * t - sin(an) * off, y = a0[1] + (a1[1] - a0[1]) * t + cos(an) * off; let bad = abs(off) * .08;
          for (let e = -1; e <= 1.01; e += .2) { const X = x + cos(an) * w / 2 * e, Y = y + sin(an) * w / 2 * e; if (X < 8 || X > W - 8 || Y < room.y || Y > room.y + room.h) bad += 9; for (const o of solid) if (X > o.x - 3 && X < o.x + o.w + 3 && Y > o.y - ts * .5 && Y < o.y + o.h + ts * .5) bad += 1; for (const o of dots) if (hypot(X - o[0], Y - o[1]) < ts * 1.1) bad += 1; }
          if (bad < best[0]) best = [bad, x, y, an, w];
        }
        if (best[0] >= 2) continue; const [, x, y, an, bw2] = best; for (let e = -1; e <= 1.01; e += .2) dots.push([x + cos(an) * bw2 / 2 * e, y + sin(an) * bw2 / 2 * e]);
        names += `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(an * 57.296)})" data-hit="${f1(best[0])}">${text(0, ts * .36, label, ts, 'text-anchor="middle" class="pm-st"')}</g>`;
      }
      svg.querySelector('#pmNames').innerHTML = names;
    }
    if (isle && byId(S.current)?.from === 'bridge') svg.querySelector('#pmHere').innerHTML = `<g transform="translate(${f1(start[0])} ${f1(start[1] - 2)}) scale(-1.5 1.5)">${CAR}</g>`;
    if (active) drawRoute(active, true);
  }

  // the way to a place as far as this view shows it: from its own start, or from where the road comes into the picture
  function entry(d) {
    const { P, W, room, nook } = V, ok = ([x, y]) => !(x < nook + 16 && y < 78) && x > 20 && x < W - 20 && y > room.y + 14 && y < room.y + room.h - 12, q = trip(d.from || 'bridge', d.id).map(P); if (ok(q[0])) return q;
    for (let i = 1; i < q.length; i++) for (let t = 0; t <= 1; t += .02) { const p = [q[i - 1][0] + (q[i][0] - q[i - 1][0]) * t, q[i - 1][1] + (q[i][1] - q[i - 1][1]) * t]; if (ok(p)) return [p, ...q.slice(i)]; }
    return null;
  }
  function drawRoute(id, now) {
    cancelAnimationFrame(raf); finish?.(); finish = null; root.classList.remove('going'); const g = svg.querySelector('#pmR'), h = svg.querySelector('#pmHere'), d = byId(id); if (!g || !V || view === 'isle') return Promise.resolve();
    g.innerHTML = h.innerHTML = ''; if (!d || d.area !== view) return Promise.resolve(); const q = entry(d); if (!q) return Promise.resolve();
    if (V.start?.id === id) { const { p, tag: [x, y, w, t] } = V.start; h.innerHTML = `<g class="pm-me" transform="translate(${f1(p[0])} ${f1(p[1])}) scale(${q[1] && q[1][0] < p[0] ? -1.5 : 1.5} 1.5)">${CAR}</g><rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${t}" rx="${t / 2}" fill="#2a1c22"/>${text(x + w / 2, y + t / 2 + t * .2, U.mapHere, t - 11, 'fill="#fff" text-anchor="middle" font-weight="900"')}`; }
    const p = soft(q, false); g.innerHTML = `<mask id="pmM" maskUnits="userSpaceOnUse" x="0" y="0" width="${V.W}" height="${V.H}"><path d="${p}" fill="none" stroke="#fff" stroke-width="12" pathLength="1" stroke-dasharray="1 1.1" stroke-dashoffset="1.05"/></mask><g mask="url(#pmM)"><path d="${p}" fill="none" stroke="#fff6e6" stroke-width="10"/><path d="${p}" fill="none" stroke="#e8392b" stroke-width="5" stroke-dasharray="7 7"/></g><g class="pm-go" visibility="hidden">${CAR}</g>`;
    const path = g.querySelector('mask path'), car = g.querySelector('.pm-go'), n = path.getTotalLength();
    const set = (t) => { const a = path.getPointAtLength(n * t), b = path.getPointAtLength(max(0, n * t - 3)); path.setAttribute('stroke-dashoffset', 1 - t); const go = t > 0 && t < 1; car.setAttribute('visibility', go ? 'visible' : 'hidden'); root.classList.toggle('going', go); car.setAttribute('transform', `translate(${f1(a.x)} ${f1(a.y - 4)}) scale(${a.x < b.x ? -1.3 : 1.3} 1.3)`); };
    if (now || still.matches) { set(1); return Promise.resolve(); }
    return new Promise((ok) => {
      finish = ok; let t0 = 0; const dur = max(700, min(1600, n * 4));
      const tick = (t) => { t0 ||= t; const u = min(1, (t - t0) / dur); set(u * u * (3 - 2 * u)); if (u >= 1) { finish = null; ok(); return; } raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick);
    });
  }

  // a low map scrolls: start where the chosen place is
  const see = () => { const o = V?.boxes.find((k) => k.b === (view === 'isle' ? Z[zoneOf(S.current)] : B[S.current])); root.scrollTop = o ? max(0, o.c[1] - V.h0 * .55) : 0; };
  function show(next, at, keys) { // at = the button we came from: the picture grows out of it (or shrinks back into it)
    const out = next === 'isle', was = view; view = next; paint(); layout(); if (!out) { const a = stat(next); $('.pm-sr').textContent = `${zoneName(next)}, ${put(U.placesReached, { n: a.reached, all: a.total })}`; } else $('.pm-sr').textContent = U.mapPickArea;
    const c = out ? V?.boxes.find((o) => o.b === Z[was])?.c : at; if (c && !still.matches) { box.style.transformOrigin = `${c[0]}px ${c[1]}px`; box.animate([{ transform: `scale(${out ? 2.4 : .45})`, opacity: .1 }, { opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], { duration: 340, easing: 'cubic-bezier(.2,.8,.3,1)' }); }
    see(); if (keys) (out ? Z[was] : B[S.current] && !B[S.current].hidden ? B[S.current] : pins.querySelector('.pm-pin:not([hidden])'))?.focus();
  }
  function tell(s) { say.textContent = s; say.style.top = `${root.scrollTop + root.clientHeight / 2}px`; say.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => say.classList.remove('on'), 2200); }
  const no = (b) => { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); };
  function pick(id) {
    if (!S.unlocked.includes(id)) {
      const near = inZone(zoneOf(id)), i = near.findIndex((d) => d.id === id), before = near.find((d, j) => j < i && S.unlocked.includes(d.id) && !S.visited.includes(d.id)) || near[max(0, i - 1)];
      no(B[id]); tell(put(U.lockedPlace, { place: name(before.id) })); return;
    }
    S.current = id; paint(); S.onPick?.(id);
  }
  function enter(z, keys) { // into an area: its next place is chosen for you
    if (!stat(z).open) { no(Z[z]); tell(put(U.mapAreaLocked, { area: zoneName(zones[max(0, zones.indexOf(z) - 1)]) })); return; }
    const q = inZone(z), next = zoneOf(S.current) === z ? S.current : (q.find((d) => S.unlocked.includes(d.id) && !S.visited.includes(d.id)) || q.find((d) => S.unlocked.includes(d.id)))?.id, same = next === S.current; if (!same) { S.current = next; active = null; }
    show(z, V?.boxes.find((o) => o.b === Z[z])?.c, keys); if (same) { if (active) drawRoute(active); } else if (next) S.onPick?.(next);
  }
  const click = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.id) pick(b.dataset.id); else enter(b.dataset.area, !e.detail); };
  const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const press = (e) => {
    if (e.key === 'Escape' && view !== 'isle') { e.stopPropagation(); e.preventDefault(); show('isle', null, true); return; } // Escape again leaves the map
    if (e.key === 'Enter' || e.key === ' ') { if (e.target.closest?.('button')) e.stopPropagation(); return; } // the button itself makes the click
    const b = e.target.closest?.('.pm-pin,.pm-area'), v = DIR[e.key]; if (!b || !V || !v) return; e.preventDefault(); e.stopPropagation();
    const me = V.boxes.find((o) => o.b === b); if (!me) return; let best = null, cost = 1e9;
    for (const o of V.boxes) { const dx = o.c[0] - me.c[0], dy = o.c[1] - me.c[1], f = dx * v[0] + dy * v[1], s = abs(dx * v[1]) + abs(dy * v[0]); if (o !== me && f > 6 && f + s * 2.2 < cost) { cost = f + s * 2.2; best = o; } }
    if (best) { for (const o of V.boxes) o.b.tabIndex = -1; best.b.tabIndex = 0; best.b.focus(); }
  };
  root.addEventListener('click', click); root.addEventListener('keydown', press);
  paint(); layout();
  const ro = new ResizeObserver(() => { if (!V || V.full !== root.clientWidth || V.h0 !== root.clientHeight) layout(); }); ro.observe(root);
  if (document.fonts?.status === 'loading') document.fonts.ready.then(() => { if (root.isConnected) layout(); });

  return {
    get view() { return view; },
    back(keys) { if (view === 'isle') return false; show('isle', null, keys); return true; }, // out to the whole island. false = already there
    // home: true = the map was just opened, so go to the area of the chosen place. A newly chosen place always shows its own area
    update({ home, ...state } = {}) {
      const old = S.unlocked, was = S.current; S = { ...S, ...state }; if (S.current !== active) { active = null; drawRoute(null); }
      const z = zoneOf(S.current), fresh = state.unlocked ? S.unlocked.filter((id) => !old.includes(id)) : [];
      if (z && z !== view && (home || S.current !== was)) { view = z; paint(fresh); layout(); see(); } else { paint(fresh); if (view === 'isle' && (state.areas || S.current !== was)) layout(); }
    },
    route(id) { active = id; return drawRoute(id); },
    destroy() { cancelAnimationFrame(raf); finish?.(); clearTimeout(sayT); timers.forEach(clearTimeout); ro.disconnect(); root.remove(); },
  };
}
