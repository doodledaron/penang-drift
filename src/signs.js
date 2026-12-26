import * as THREE from 'three';
import { bendy, canvasTex } from './lib.js';
import * as COPY from './copy.js';
// Every road sign, pole and traffic light samples ONE atlas (one material). Every painted road marking samples a second one.
// Colours follow Malaysian practice: blue = ordinary roads, green = tolled expressway, maroon = tourist place, yellow diamond = warning.
const BLUE = '#1257a8', GREEN = '#0b7a4b', MAROON = '#7a2233', YEL = '#ffcb1f', RED = '#d8232a', WHITE = '#ffffff', BLACK = '#17151c';
const FONT = '"Barlow Semi Condensed","Arial Narrow",Arial,"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif';
export function text(g, t, x, y, max, size, col = WHITE, align = 'center', weight = 800) {
  g.fillStyle = col; g.textAlign = align; g.textBaseline = 'middle';
  do g.font = `${weight} ${size}px ${FONT}`; while (g.measureText(t).width > max && --size > 10);
  g.fillText(t, x, y);
}
const rr = (g, x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); };
const plate = (g, w, h, bg, edge = WHITE, r = 22) => { rr(g, 0, 0, w, h, r, edge); rr(g, 8, 8, w - 16, h - 16, r - 6, bg); };
const poly = (g, p, fill) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = fill; g.fill(); };
const disc = (g, x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); };
const arrow = (g, x, y, s, a, col = WHITE) => { g.save(); g.translate(x, y); g.rotate(a); poly(g, [[0, -s], [s * 0.72, -s * 0.18], [s * 0.26, -s * 0.18], [s * 0.26, s], [-s * 0.26, s], [-s * 0.26, -s * 0.18], [-s * 0.72, -s * 0.18]], col); g.restore(); };
const UP = 0, LEFT = -Math.PI / 2, RIGHT = Math.PI / 2;

// Corners bitten out in quarter circles, thin black rim, white line, green face: the plate every Penangite knows
const notched = (g, x, y, w, h, r, fill) => { g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arc(x + w, y, r, Math.PI, Math.PI / 2, true); g.lineTo(x + w, y + h - r); g.arc(x + w, y + h, r, -Math.PI / 2, Math.PI, true); g.lineTo(x + r, y + h); g.arc(x, y + h, r, 0, -Math.PI / 2, true); g.lineTo(x, y + r); g.arc(x, y, r, Math.PI / 2, 0, true); g.closePath(); g.fillStyle = fill; g.fill(); };
const street = (g, w, h, name, sub, code) => {
  notched(g, 0, 0, w, h, 24, '#10231c'); notched(g, 5, 5, w - 10, h - 10, 22, WHITE); notched(g, 12, 12, w - 24, h - 24, 20, '#0b8457');
  text(g, name.toUpperCase(), w / 2, h * 0.4, w - 64, 84, WHITE, 'center', 900); if (sub) text(g, sub, 40, h * 0.76, w * 0.44, 38, WHITE, 'left', 700); text(g, `${code} P. PINANG`, w - 40, h * 0.77, w * 0.42, 31, WHITE, 'right', 700);
};
const gantry = (bg, rows, patch) => (g, w, h) => { // rows: [arrow angle, big, small, green patch]
  plate(g, w, h, bg, WHITE, 26); const n = rows.length, cw = w / n;
  rows.forEach(([a, big, small, green], i) => {
    const x = i * cw; if (i) { g.fillStyle = WHITE; g.fillRect(x - 3, 26, 6, h - 52); }
    if (green) rr(g, x + 18, 22, cw - 36, h - 44, 14, GREEN);
    arrow(g, x + 78, h / 2, 62, a); const tx = x + 142, tw = cw - 172;
    text(g, big, tx, small ? h * 0.37 : h / 2, tw, 92, WHITE, 'left'); if (small) text(g, small, tx, h * 0.72, tw, 54, YEL, 'left', 700);
  });
  if (patch) { rr(g, w - 150, 20, 126, 62, 10, YEL); text(g, patch, w - 87, 53, 110, 50, BLACK); }
};
const speed = (n) => (g, w) => { const c = w / 2; disc(g, c, c, c, WHITE); disc(g, c, c, c - 5, RED); disc(g, c, c, c - 38, WHITE); text(g, String(n), c, c + 6, 158, 142, BLACK, 'center', 900); };
const diamond = (draw) => (g, w, h) => { const c = w / 2; poly(g, [[c, 0], [w, c], [c, w], [0, c]], BLACK); poly(g, [[c, 14], [w - 14, c], [c, w - 14], [14, c]], YEL); draw(g, c, w, h); };
const board = (bg, a, b, col = WHITE, sub = WHITE, edge = WHITE) => (g, w, h) => { plate(g, w, h, bg, edge); text(g, a, w / 2, b ? h * 0.35 : h / 2, w - 50, 104, col); if (b) text(g, b, w / 2, h * 0.72, w - 50, 80, sub); };
const pawn = (g, x, y, s, col) => { disc(g, x, y - s * 0.72, s * 0.24, col); rr(g, x - s * 0.2, y - s * 0.45, s * 0.4, s * 0.62, s * 0.14, col); g.strokeStyle = col; g.lineWidth = s * 0.17; g.lineCap = 'round'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(x, y + s * 0.1); g.lineTo(x + k * s * 0.3, y + s * 0.62); g.stroke(); g.beginPath(); g.moveTo(x + k * s * 0.12, y - s * 0.32); g.lineTo(x + k * s * 0.44, y + s * 0.06); g.stroke(); } };
const slipper = (g, x, y, s, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, s * 0.42, s, 0, 0, 7); g.fillStyle = BLACK; g.fill(); g.strokeStyle = YEL; g.lineWidth = s * 0.16; g.beginPath(); g.moveTo(-s * 0.32, s * 0.2); g.lineTo(0, -s * 0.5); g.lineTo(s * 0.32, s * 0.2); g.stroke(); g.restore(); };

// destinations: names come from copy.js when it has them, so the sign and the captions agree
export const PLACE = Object.fromEntries(Object.entries({ chewjetty: ['Jeti Chew', '姓周桥', MAROON], clocktower: ['Menara Jam', '钟楼', MAROON], mural: ['Lebuh Armenian', '壁画街', MAROON], chowrasta: ['Pasar Chowrasta', '巴刹', BLUE], komtar: ['KOMTAR', '光大', BLUE], ckt: ['Char Koay Teow', '炒粿条', MAROON],
  cornwallis: ['Fort Cornwallis', '康华丽堡', MAROON], peranakan: ['Peranakan Mansion', '侨生博物馆', MAROON], khookongsi: ['Khoo Kongsi', '邱公司', MAROON], kapitan: ['Masjid Kapitan Keling', '', MAROON], chendul: ['Lebuh Keng Kwee', '煎蕊', MAROON], bluemansion: ['Cheong Fatt Tze Mansion', '张弼士故居', MAROON], gurney: ['Persiaran Gurney', '新关仔角', BLUE], keklok: ['Kek Lok Si', '极乐寺', MAROON], hill: ['Bukit Bendera', '升旗山', MAROON], ferringhi: ['Batu Ferringhi', '峇都丁宜', BLUE],
  queensbay: ['Queensbay', '皇后湾', BLUE], snaketemple: ['Tokong Ular', '蛇庙', MAROON], airport: ['Lapangan Terbang', '槟城国际机场', BLUE], sampoh: ['Tokong Sam Poh', '三宝宫', MAROON], warmuseum: ['Muzium Perang', '战争博物馆', MAROON], suffolk: ['Suffolk House', '瑟福屋', MAROON], botanic: ['Taman Botani', '槟城植物园', MAROON],
  watchaya: ['Wat Chaiyamangalaram', '卧佛寺', MAROON], burmese: ['Tokong Burma', '缅佛寺', MAROON], tikus: ['Pasar Pulau Tikus', '浮罗池滑巴刹', BLUE], floatmosque: ['Masjid Terapung', '', MAROON], spicegarden: ['Tropical Spice Garden', '热带香料园', MAROON], tbahang: ['Teluk Bahang', '直落巴巷', BLUE], entopia: ['Entopia', '蝴蝶公园', MAROON], natpark: ['Taman Negara', '槟城国家公园', MAROON],
  balikpulau: ['Balik Pulau', '浮罗山背', BLUE], paddy: ['Sawah Padi', '稻田', MAROON], durianfarm: ['Kebun Durian', '榴梿园', MAROON], pasirpanjang: ['Pantai Pasir Panjang', '', MAROON] })
  .map(([k, [name, zh, bg]]) => [k, { name: COPY.DEST?.[k]?.name || name, zh: COPY.DEST?.[k]?.zh || zh, bg }]));
// street plates and hotel boards
const nm = (z, a, b, c) => { const s = COPY.STAGE?.[z] || {}; return [s.name || a, s.en || b, s.zh || c]; };
export const ROAD = { ...Object.fromEntries(['armenian', 'pantai', 'weld', 'penang', 'chulia'].map((z) => [z, nm(z, z, z, '')])), gurney: nm('gurney', 'Persiaran Gurney', 'Gurney Drive', '新关仔角'), airitam: nm('airitam', 'Jalan Air Itam', 'Air Itam Road', '亚依淡'),
  ferringhi: ['Jalan Batu Ferringhi', 'Batu Ferringhi Road', '峇都丁宜'], hill: ['Jalan Stesen Bukit Bendera', 'Hill Railway Road', '升旗山'], bayan: nm('bayan', 'Jalan Sultan Azlan Shah', 'Bayan Lepas', '峇六拜'), balik: nm('balik', 'Jalan Balik Pulau', 'Balik Pulau', '浮罗山背') };
// George Town street plates: [name, second line, postcode]. The second line is English on the older plates and Chinese, Jawi or Tamil on the newer ones (Jawi and Tamil left out: not checked by a reader).
// Side streets are ones that really meet or run beside the road you are on. Wording follows photos of the real plates.
export const PLATE = { armenian: ['Lebuh Armenian', '本頭公巷', '10200'], pantai: ['Lebuh Pantai', 'Beach St', '10300'], weld: ['Pengkalan Weld', 'Weld Quay', '10300'], penang: ['Jalan Penang', 'Penang Rd', '10000'], chulia: ['Lebuh Chulia', 'Chulia St', '10200'],
  gurney: ['Persiaran Gurney', 'Gurney Drive', '10250'], airitam: ['Jalan Air Itam', 'Air Itam Rd', '11500'], ferringhi: ['Jalan Batu Ferringhi', '', '11100'], hill: ['Jalan Stesen Bukit Bendera', '', '11500'],
  acheh: ['Lebuh Acheh', 'Acheen St', '10200'], greenhall: ['Jalan Green Hall', '大咯巷', '10200'], lpenang: ['Lebuh Penang', '唐人街', '10200'], victoria: ['Lebuh Victoria', 'Victoria St', '10300'], kimberley: ['Lebuh Kimberley', 'Kimberley St', '10100'],
  campbell: ['Lebuh Campbell', 'Campbell St', '10100'], macalister: ['Jalan Macalister', 'GEORGE TOWN', '10450'], pheechoon: ['Jalan Phee Choon', 'GEORGE TOWN', '10050'], lovelane: ['Love Lane', '', '10200'], pintaltali: ['Jalan Pintal Tali', '義福街', '10100'], burma: ['Lorong Burma', '', '10250'],
  bayan: ['Jalan Sultan Azlan Shah', '', '11900'], balik: ['Jalan Balik Pulau', '', '11000'], aziz: ['Jalan Aziz Ibrahim', '', '11900'], awang: ['Jalan Tun Dr Awang', '', '11900'], mahsuri: ['Jalan Mahsuri', '', '11900'], kgjawa: ['Jalan Kampung Jawa', '', '11900'], maung: ['Jalan Batu Maung', '', '11900'],
  tsardon: ['Jalan Tun Sardon', '', '11000'], spinang: ['Jalan Sungai Pinang', '', '11000'], pbetong: ['Jalan Pulau Betong', '', '11000'], genting: ['Jalan Genting', '', '11000'], semas: ['Jalan Sungai Emas', '', '11100'] };
export const SIDE = { armenian: ['acheh', 'lpenang'], pantai: ['greenhall', 'lpenang'], weld: ['victoria', 'armenian'], penang: ['kimberley', 'campbell', 'macalister', 'pheechoon'], chulia: ['lovelane', 'pintaltali', 'lpenang'], gurney: ['burma'], bayan: ['aziz', 'mahsuri', 'kgjawa', 'awang', 'maung'], balik: ['spinang', 'tsardon', 'genting', 'pbetong'], ferringhi: ['semas'], airitam: ['hill'], hill: ['airitam'] };
// all invented
export const HOTEL = { gurney: ['PLAZA SENJA', 'HOTEL ANGIN LAUT', 'VISTA OMBAK', 'KONDO CAMAR', 'MENARA RIA'], ferringhi: ['HOTEL OMBAK BIRU', 'TELUK NYIUR', 'RUMAH KETAM', 'NYIUR INN', 'HOTEL SIPUT'], bayan: ['PANGSAPURI KAPAS', 'HOTEL SAYAP', 'PANGSAPURI KEMBOJA', 'KONDO LAMPU SULUH', 'HOTEL KOPER'] };
export const KILANG = ['KILANG CIP & WAYAR', 'KILANG SKRU KECIL', 'KILANG KIPAS'];
export const AWAY = [1000, 500, 300, 100];
// name -> [px w, px h, draw]
const ART = {
  gPantai: [1020, 280, gantry(BLUE, [[RIGHT, 'Pengkalan Weld', 'Jeti · Feri'], [UP, 'Lebuh Light', 'Padang Kota']])],
  gWeld: [1020, 280, gantry(BLUE, [[UP, 'Jambatan P. Pinang', 'Butterworth', true], [RIGHT, 'KOMTAR', 'Jalan Penang']])],
  gRamp: [1020, 280, gantry(GREEN, [[UP, 'Jambatan P. Pinang', 'Penang Bridge']], 'E36')],
  gIsland: [1020, 280, gantry(GREEN, [[UP, 'George Town', 'KOMTAR'], [LEFT, 'Lap. Terbang', 'Bayan Lepas']])],
  gPenang: [1020, 280, gantry(BLUE, [[UP, 'KOMTAR', 'Terminal Bas'], [LEFT, 'Lebuh Chulia', 'Love Lane']])],
  sp50: [256, 256, speed(50)], sp70: [256, 256, speed(70)], sp80: [256, 256, speed(80)],
  stop: [256, 256, (g, w) => { const o = (r, f) => poly(g, [...Array(8)].map((_, i) => { const a = (i + 0.5) * Math.PI / 4; return [w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r]; }), f); o(136, WHITE); o(125, RED); text(g, 'BERHENTI', w / 2, w / 2 + 3, 214, 74, WHITE); }],
  yield: [256, 256, (g, w) => { poly(g, [[0, 14], [w, 14], [w / 2, 240]], RED); poly(g, [[50, 44], [w - 50, 44], [w / 2, 180]], WHITE); text(g, 'BERI', w / 2, 72, 130, 42, BLACK); text(g, 'LALUAN', w / 2, 108, 86, 34, BLACK); }],
  noentry: [256, 256, (g, w) => { const c = w / 2; disc(g, c, c, c, WHITE); disc(g, c, c, c - 7, RED); g.fillStyle = WHITE; g.fillRect(44, c - 24, w - 88, 48); }],
  nopark: [256, 256, (g, w) => { const c = w / 2; disc(g, c, c, c, WHITE); disc(g, c, c, c - 5, RED); disc(g, c, c, c - 34, BLUE); g.save(); g.translate(c, c); g.rotate(Math.PI / 4); g.fillStyle = RED; g.fillRect(-c + 20, -15, w - 40, 30); g.restore(); }],
  sehala: [512, 220, (g, w, h) => { plate(g, w, h, BLUE); poly(g, [[42, 76], [386, 76], [386, 28], [478, 110], [386, 192], [386, 144], [42, 144]], WHITE); text(g, 'SEHALA', w / 2 - 34, h / 2 + 3, 300, 66, BLUE); }],
  awas: [256, 256, diamond((g, c) => { rr(g, c - 15, 54, 30, 96, 14, BLACK); disc(g, c, 184, 18, BLACK); })],
  cross: [256, 256, diamond((g, c) => pawn(g, c, c + 6, 92, BLACK))],
  awasP: [512, 150, board(YEL, 'AWAS', '', BLACK, BLACK, BLACK)],
  laju: [512, 256, board(YEL, 'KURANGKAN', 'LAJU', BLACK, BLACK, BLACK)],
  bas: [256, 330, (g, w, h) => { plate(g, w, h, BLUE); rr(g, 46, 40, 164, 176, 24, WHITE); rr(g, 62, 76, 132, 66, 8, BLUE); rr(g, 92, 52, 72, 14, 5, BLUE); for (const x of [78, 178]) { disc(g, x, 176, 13, YEL); rr(g, x - 16, 206, 32, 30, 6, WHITE); } text(g, 'BAS', w / 2, 284, 210, 84, WHITE); }],
  basLane: [512, 220, board(BLUE, 'LORONG BAS', 'Bas sahaja', WHITE, YEL)],
  moto: [256, 256, (g, w) => { const c = w / 2; disc(g, c, c, c, WHITE); disc(g, c, c, c - 7, BLUE); g.strokeStyle = WHITE; g.lineWidth = 14; for (const x of [78, 178]) { g.beginPath(); g.arc(x, 162, 27, 0, 7); g.stroke(); } g.lineWidth = 20; g.lineCap = 'round'; g.beginPath(); g.moveTo(80, 156); g.lineTo(118, 126); g.lineTo(160, 128); g.lineTo(178, 160); g.moveTo(160, 128); g.lineTo(152, 92); g.stroke(); disc(g, 116, 62, 20, WHITE); g.beginPath(); g.moveTo(112, 92); g.lineTo(108, 122); g.moveTo(114, 94); g.lineTo(150, 100); g.stroke(); }],
  park: [256, 256, (g, w, h) => { plate(g, w, h, BLUE); text(g, 'P', w / 2, h / 2 + 8, 200, 220, WHITE, 'center', 900); }],
  seni: [512, 220, board(MAROON, 'SENI JALANAN', 'Street Art 壁画')], jeti: [512, 220, board(MAROON, 'JETI KLAN', 'Clan Jetties 姓氏桥')], jam: [512, 220, board(MAROON, 'MENARA JAM', 'Clock Tower 钟楼')],
  // jokes, in the same official style
  jSignal: [512, 256, board(YEL, 'SIGNAL ITU', 'PERCUMA', BLACK, RED, BLACK)],
  jSlip: [256, 256, diamond((g, c) => { slipper(g, c - 34, c + 4, 54, -0.2); slipper(g, c + 34, c - 4, 54, 0.25); })],
  jSlipP: [512, 190, board(YEL, 'SELIPAR', 'DI HADAPAN', BLACK, BLACK, BLACK)],
  jUncle: [256, 256, diamond((g, c) => { g.strokeStyle = BLACK; g.lineWidth = 11; for (const x of [c - 44, c + 44]) { g.beginPath(); g.arc(x, c + 48, 26, 0, 7); g.stroke(); } g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.moveTo(c - 44, c + 48); g.lineTo(c - 8, c + 8); g.lineTo(c + 44, c + 48); g.moveTo(c - 8, c + 8); g.lineTo(c - 6, c - 30); g.lineTo(c + 34, c - 58); g.stroke(); disc(g, c - 6, c - 56, 19, BLACK); slipper(g, c + 42, c - 74, 22, 0.7); })],
  jUncleP: [512, 190, board(YEL, 'UNCLE', 'MELINTAS', BLACK, RED, BLACK)],
  jHorn: [512, 256, board(BLUE, 'HON SEKALI = HAI', 'HON 2 KALI = SIAO', WHITE, YEL)],
  jKopi: [512, 256, board(MAROON, 'KOPI O', '200 m · tahan dulu', WHITE, YEL)],
  jWind: [512, 256, board(BLUE, 'ANGIN KUAT', 'Pegang topi anda', WHITE, YEL)],
  jSelfie: [512, 256, board(YEL, 'JANGAN SELFIE', 'DI JAMBATAN', BLACK, RED, BLACK)],
  head: [128, 340, (g, w, h) => { rr(g, 0, 0, w, h, 20, WHITE); rr(g, 7, 7, w - 14, h - 14, 15, '#1b1b22'); disc(g, 64, 66, 41, '#5a1a1c'); disc(g, 64, 170, 41, '#5c4412'); disc(g, 64, 274, 44, '#19e07a'); disc(g, 64, 274, 24, '#c9ffe0'); }],
  // hawker lightboxes: [name, Chinese, background]
  ...Object.fromEntries(Object.entries({ ckt: ['CHAR KOAY TEOW', '炒粿条', '#d1362c'], laksa: ['ASAM LAKSA', '亚参叻沙', '#1f7f74'], cendol: ['CHENDOL', '煎蕊', '#2f8f4a'], curry: ['CURRY MEE', '咖喱面', '#d1572f'], hokkien: ['HOKKIEN MEE', '福建面', '#b3262e'], wantan: ['WANTAN MEE', '云吞面', '#c43d3d'], kandar: ['NASI KANDAR', 'BANJIR! 扁担饭', '#2b6d3f'], apom: ['APOM MANIS', '', '#8a5a1f'], lok: ['LOK LOK', '', '#c2247a'], durian: ['DURIAN', '榴莲 · makan sini', '#2d6b2a'], koaykak: ['KOAY KAK', '炒粿角', '#a8431f'], rojak: ['PASEMBUR', 'ROJAK', '#7b3f8f'], getai: ['KO-TAI 歌台', '中元节', '#c4202c'], roti: ['ROTI! ROTI!', 'Ting ting ting', '#b5521f'], tst: ['TAU SAR PNEAH', '豆沙饼', '#b3262e'] })
    .map(([k, [a, b, bg]]) => ['b_' + k, [512, 180, (g, w, h) => { rr(g, 0, 0, w, h, 16, '#fff6d8'); rr(g, 10, 10, w - 20, h - 20, 10, bg); text(g, a, w / 2, h * (b ? 0.36 : 0.52), w - 44, b ? 84 : 110, '#fff6d8', 'center', 900); if (b) text(g, b, w / 2, h * 0.75, w - 44, 58, '#ffe25c'); }]])),
  ...Object.fromEntries(Object.entries(PLACE).map(([k, d]) => ['d_' + k, [570, 180, (g, W0, H0) => { const w = 760, h = 240; g.scale(W0 / w, H0 / h); plate(g, w, h, d.bg, WHITE, 26); text(g, d.name.toUpperCase(), w / 2, h * 0.38, w - 56, 116, WHITE, 'center', 900); text(g, d.zh, w / 2, h * 0.77, w - 60, 78, YEL); }]])),
  ...Object.fromEntries(AWAY.map((m) => ['m' + m, [410, 240, (g, w, h) => { plate(g, w, h, BLUE, WHITE, 26); text(g, m > 999 ? '1 km' : m + ' m', w / 2, h / 2 + 4, w - 50, 150, WHITE, 'center', 900); }]])),
  gWelcome: [1020, 280, (g, w, h) => { plate(g, w, h, MAROON, YEL, 26); text(g, 'SELAMAT DATANG KE', w / 2, h * 0.2, w - 80, 52, YEL); text(g, 'PULAU PINANG', w / 2, h * 0.52, w - 80, 118, WHITE, 'center', 900); text(g, 'Welcome to Penang 欢迎光临槟城', w / 2, h * 0.85, w - 80, 46, WHITE); }],
  gGurney: [1020, 280, gantry(BLUE, [[UP, 'Tanjung Tokong', 'Batu Ferringhi'], [LEFT, 'Anjung Gurney', 'Penjaja']])],
  gFerringhi: [1020, 280, gantry(BLUE, [[UP, 'Teluk Bahang', 'Taman Negara'], [LEFT, 'Pantai', 'Batu Ferringhi']])],
  gAiritam: [1020, 280, gantry(BLUE, [[RIGHT, 'Bukit Bendera', 'Penang Hill'], [UP, 'Kek Lok Si', 'Paya Terubong']])],
  gHill: [1020, 280, gantry(BLUE, [[UP, 'Bukit Bendera', 'Stesen Keretapi'], [LEFT, 'Air Itam', 'Kek Lok Si']])],
  // out of town. Which way each place lies is checked on the map, which board shows it is ours
  gBayan: [1020, 280, gantry(BLUE, [[UP, 'Lap. Terbang', 'Bayan Lepas'], [LEFT, 'Batu Maung', 'Teluk Tempoyak']])],
  gMaung: [1020, 280, gantry(BLUE, [[UP, 'Batu Maung', 'Teluk Tempoyak'], [RIGHT, 'Teluk Kumbar', 'Balik Pulau']])],
  gUtara: [1020, 280, gantry(BLUE, [[UP, 'George Town', 'Pengkalan Weld'], [RIGHT, 'Jambatan P. Pinang', 'Butterworth', true]])],
  gJeti: [1020, 280, gantry(BLUE, [[UP, 'Jeti Klan', 'Pengkalan Weld'], [LEFT, 'KOMTAR', 'Jalan Penang']])],
  gBalik: [1020, 280, gantry(BLUE, [[UP, 'Balik Pulau', 'Pekan'], [RIGHT, 'Sungai Pinang', 'Pantai Acheh']])],
  gBetong: [1020, 280, gantry(BLUE, [[UP, 'Pulau Betong', 'Pantai Pasir Panjang'], [RIGHT, 'Sungai Burung', 'Sawah Padi']])],
  gBahang: [1020, 280, gantry(BLUE, [[UP, 'Teluk Bahang', 'Taman Negara'], [LEFT, 'Balik Pulau', 'Entopia']])],
  gBotani: [1020, 280, gantry(BLUE, [[UP, 'Taman Botani', 'Botanic Gardens'], [LEFT, 'George Town', 'KOMTAR']])],
  gTurun: [1020, 280, gantry(BLUE, [[UP, 'Persiaran Gurney', 'Pulau Tikus'], [RIGHT, 'George Town', 'KOMTAR']])],
  jDurian: [512, 256, board(YEL, 'DURIAN JATUH', 'JAGA KEPALA', BLACK, RED, BLACK)], jAyam: [512, 256, board(YEL, 'AYAM MELINTAS', 'Ayam dulu', BLACK, RED, BLACK)], jMonyet: [512, 256, board(YEL, 'JANGAN BAGI', 'MONYET MAKAN', BLACK, RED, BLACK)],
  sFood: [512, 220, board(MAROON, 'ANJUNG GURNEY', 'Hawker Centre 小贩')], sNight: [512, 220, board(MAROON, 'PASAR MALAM', 'Night Market 夜市')], sKek: [512, 220, board(MAROON, 'KEK LOK SI', '极乐寺')], sHill: [512, 220, board(MAROON, 'BUKIT BENDERA', 'Penang Hill 升旗山')], sBeach: [512, 220, board(MAROON, 'PANTAI', 'Beach 海滩')],
  ...Object.fromEntries(Object.entries(PLATE).map(([k, q]) => ['n_' + k, [520, 164, (g, w, h) => street(g, w, h, ...q)]])),
  ...Object.fromEntries([...Object.values(HOTEL).flat(), ...KILANG].map((a) => ['h_' + a, [560, 110, (g, w, h) => { rr(g, 0, 0, w, h, 12, '#2a3350'); text(g, a, w / 2, h / 2 + 4, w - 40, 84, '#fff3dc', 'center', 900); }]])),
  toll: [1020, 130, (g, w, h) => { plate(g, w, h, GREEN, WHITE, 18); text(g, 'PLAZA TOL JAMBATAN P. PINANG', w / 2, h / 2 + 3, w - 60, 76, WHITE); }],
  tTag: [250, 120, (g, w, h) => { plate(g, w, h, '#1b1b22', WHITE, 16); text(g, '↓ TAG', w / 2, h / 2 + 3, w - 30, 74, '#39e58a'); }], tKad: [250, 120, (g, w, h) => { plate(g, w, h, '#1b1b22', WHITE, 16); text(g, '↓ KAD', w / 2, h / 2 + 3, w - 30, 74, '#39e58a'); }],
  pasar: [1020, 170, (g, w, h) => { rr(g, 0, 0, w, h, 14, '#f7efd9'); text(g, 'PASAR CHOWRASTA', w / 2, h / 2 + 4, w - 50, 122, '#a3342b', 'center', 900); }],
  swatch: [256, 64, (g) => ['#8f979f', '#c8ced3', '#ffcb1f', '#24262e'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 64, 0, 64, 64); })],
};
const GREY = 0, STEEL = 1, DARK = 3, RECT = {};
let AW = 2112, AH = 0; // the sheet widens by itself until every sign fits, so adding signs can never stop the game loading
for (; ; AW += 512) { // shelf packer, tallest first
  let x = 0, y = 0, row = 0;
  for (const [k, [w, h]] of Object.entries(ART).sort((a, b) => b[1][1] - a[1][1])) { if (x + w > AW) { x = 0; y += row + 6; row = 0; } RECT[k] = [x, y, w, h]; x += w + 6; row = Math.max(row, h); }
  AH = y + row; if (AH <= Math.max(4096, AW)) break;
}
const Q = Math.min(0.75, 2560 / AW, 4096 / AH); // texture size stays inside what phones handle
export let signMat = null, litMat = null;
export function buildSigns() {
  if (signMat) return signMat;
  const map = canvasTex(AW * Q, AH * Q, (g) => { g.scale(Q, Q); for (const [k, [w, h, draw]] of Object.entries(ART)) { g.save(); g.translate(RECT[k][0], RECT[k][1]); draw(g, w, h); g.restore(); } });
  signMat = bendy(new THREE.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.3, alphaTest: 0.5 }));
  litMat = bendy(new THREE.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.8, alphaTest: 0.5 })); return signMat; // retro-reflective, so it stays readable at night
}
export class SignGeo {
  constructor() { this.p = []; this.u = []; }
  quad(a, b, c, d, [x, y, w, h], W = AW, H = AH) { this.p.push(...a, ...b, ...c, ...a, ...c, ...d); const l = x / W, r = (x + w) / W, t = 1 - y / H, o = 1 - (y + h) / H; this.u.push(l, o, r, o, r, t, l, o, r, t, l, t); return this; }
  panel(name, x, y, z, w) { const r = RECT[name], h = (w * r[3]) / r[2]; return this.quad([x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z], r); }
  bar(w, h, l, x, y, z, sw = GREY) { // box without a back: it never faces the camera
    const s = RECT.swatch, r = [s[0] + sw * 64 + 20, 20 + s[1], 24, 24], X = w / 2, Y = h / 2, Z = l / 2, v = (a, b, c) => [x + a * X, y + b * Y, z + c * Z];
    return this.quad(v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1), r).quad(v(1, -1, 1), v(1, -1, -1), v(1, 1, -1), v(1, 1, 1), r).quad(v(-1, -1, -1), v(-1, -1, 1), v(-1, 1, 1), v(-1, 1, -1), r).quad(v(-1, 1, 1), v(1, 1, 1), v(1, 1, -1), v(-1, 1, -1), r).quad(v(-1, -1, -1), v(1, -1, -1), v(1, -1, 1), v(-1, -1, 1), r);
  }
  gantry(name, z = 0, w = 8.6) { // the whole frame clears y = 6.7 over the road
    for (const x of [-5.75, 5.75]) this.bar(0.28, 9.4, 0.28, x, 4.7, z, STEEL);
    for (const y of [7.1, 9.0]) this.bar(11.6, 0.18, 0.18, 0, y, z, STEEL); for (let i = -4; i <= 4; i++) this.bar(0.09, 1.9, 0.09, i * 1.25, 8.05, z, STEEL);
    return this.panel(name, 0, 8.1, z + 0.24, w);
  }
  street(name) { // on its black pole with the little spear on top
    const w = 3.3, y = 3.05, h = (w * 164) / 520, top = y + h / 2; this.bar(0.13, top + 0.12, 0.13, 0, (top + 0.12) / 2, -0.09, DARK).bar(0.26, 0.09, 0.26, 0, top + 0.14, -0.09, DARK).bar(0.19, 0.17, 0.19, 0, top + 0.27, -0.09, DARK).bar(0.09, 0.14, 0.09, 0, top + 0.42, -0.09, DARK);
    return this.panel('n_' + name, 0, y, 0, w);
  }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.computeVertexNormals(); return g; }
}
// kerbside signs: [panel, width, centre height] stacked on one pole. The top stays under the five-foot-way awnings.
const POST = {
  sp50: [['sp50', 1.25, 2.4]], sp70: [['sp70', 1.25, 2.4]], stop: [['stop', 1.3, 2.35]], yield: [['yield', 1.3, 2.35]], noentry: [['noentry', 1.2, 2.4]], nopark: [['nopark', 1.1, 2.4]],
  sehala: [['sehala', 1.7, 2.5]], awas: [['awas', 1.3, 2.45], ['awasP', 1.2, 1.55]], cross: [['cross', 1.35, 2.35]], laju: [['laju', 1.7, 2.3]], bas: [['bas', 1.05, 2.3]], basLane: [['basLane', 1.7, 2.5]], moto: [['moto', 1.2, 2.4]], park: [['park', 1.05, 2.4]],
  seni: [['seni', 1.75, 2.45]], jeti: [['jeti', 1.75, 2.45]], jam: [['jam', 1.75, 2.45]], sFood: [['sFood', 1.75, 2.45]], sNight: [['sNight', 1.75, 2.45]], sKek: [['sKek', 1.75, 2.45]], sHill: [['sHill', 1.75, 2.45]], sBeach: [['sBeach', 1.75, 2.45]],
  jSignal: [['jSignal', 1.75, 2.3]], jSlip: [['jSlip', 1.25, 2.5], ['jSlipP', 1.45, 1.55]], jUncle: [['jUncle', 1.25, 2.5], ['jUncleP', 1.45, 1.55]], jHorn: [['jHorn', 1.75, 2.3]], jKopi: [['jKopi', 1.75, 2.3]], jWind: [['jWind', 1.9, 2.35]], jSelfie: [['jSelfie', 1.9, 2.35]],
  jDurian: [['jDurian', 1.75, 2.3]], jAyam: [['jAyam', 1.75, 2.3]], jMonyet: [['jMonyet', 1.75, 2.3]],
};
export function signGeo(key, s) {
  const k = new SignGeo();
  if (key[0] === 'g') return k.gantry(key).build();
  if (key === 'lights') { // cantilever mast, heads high over the lanes, repeater on the pole
    const x = s * 5.7; k.bar(0.22, 9.5, 0.22, x, 4.75, 0); k.bar(4.6, 0.16, 0.16, x - s * 2.3, 9.25, 0); for (const l of [4.4, 1.6]) k.panel('head', s * l, 8.3, 0.16, 0.66);
    k.bar(0.5, 1.4, 0.2, x, 2.75, 0.08, DARK).panel('head', x, 2.75, 0.24, 0.6); return k.build();
  }
  const list = POST[key] || [[key, 1.9, 2.45]], top = Math.max(...list.map((q) => q[2])); k.bar(0.09, top, 0.09, 0, top / 2, 0, STEEL); for (const [n, w, y] of list) k.panel(n, 0, y, 0.09, w); return k.build();
}

// ---- paint on the road
const MW = 1024, MH = 1024, MARK = { box: [0, 0, 512, 512], slow: [512, 0, 512, 256], bas: [512, 256, 256, 256], zebra: [0, 512, 512, 256], up: [768, 256, 128, 256], upl: [896, 256, 128, 256], stop: [512, 512, 512, 64], upr: [512, 576, 128, 256] };
export let markMat = null;
export function buildMarks() {
  if (markMat) return markMat;
  const P = '#fbf6e6', Y = '#ffc51f';
  const map = canvasTex(MW, MH, (g) => {
    const at = (k, f) => { const [x, y, w, h] = MARK[k]; g.save(); g.beginPath(); g.rect(x + 2, y + 2, w - 4, h - 4); g.clip(); g.translate(x, y); f(w, h); g.restore(); };
    at('box', (w, h) => { g.strokeStyle = Y; g.lineWidth = 16; g.strokeRect(12, 12, w - 24, h - 24); g.lineWidth = 9; g.beginPath(); g.rect(12, 12, w - 24, h - 24); g.clip(); for (let i = -6; i <= 6; i++) for (const d of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + i * 84 - h / 2, h / 2 - d * h / 2); g.lineTo(w / 2 + i * 84 + h / 2, h / 2 + d * h / 2); g.stroke(); } });
    at('slow', (w, h) => { g.scale(1, 2.1); text(g, 'PERLAHAN', w / 2, h / 4.2, w - 20, 118, P, 'center', 900); });
    at('bas', (w, h) => { g.scale(1, 2); text(g, 'BAS', w / 2, h / 4, w - 30, 128, Y, 'center', 900); });
    at('zebra', (w, h) => { g.fillStyle = P; for (let i = 0; i < 8; i++) g.fillRect(12 + i * 64, 10, 38, h - 20); });
    at('stop', (w, h) => { g.fillStyle = P; g.fillRect(6, 12, w - 12, h - 24); });
    const stem = (x) => { g.fillStyle = P; g.fillRect(x - 9, 70, 18, 176); };
    at('up', () => { stem(64); poly(g, [[64, 8], [104, 96], [24, 96]], P); });
    for (const [k, d] of [['upl', -1], ['upr', 1]]) at(k, () => { g.fillStyle = P; g.fillRect(55, 118, 18, 128); g.fillRect(d < 0 ? 40 : 55, 118, 33, 34); poly(g, [[64 + d * 58, 135], [64 + d * 14, 72], [64 + d * 14, 198]], P); });
  });
  markMat = bendy(new THREE.MeshLambertMaterial({ map, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); return markMat;
}
class MarkGeo extends SignGeo {
  decal(name, x, z, w, l) { // cut into short pieces so it follows the curved road
    const [u, v, pw, ph] = MARK[name], n = Math.max(1, Math.ceil(l / 2)), y = 0.03;
    for (let i = 0; i < n; i++) { const a = z - l / 2 + (l * i) / n, b = a + l / n; this.quad([x - w / 2, y, b], [x + w / 2, y, b], [x + w / 2, y, a], [x - w / 2, y, a], [u, v + (ph * i) / n, pw, ph / n], MW, MH); }
    return this;
  }
}
const LANE = 3.2;
export function markGeo(key) {
  const k = new MarkGeo();
  if (key === 'box') return k.decal('stop', 0, 9.2, 9.2, 0.5).decal('zebra', 0, 6.8, 9.2, 2.8).decal('box', 0, -0.8, 9.3, 10.6).build();
  if (key === 'zebra') return k.decal('stop', 0, 3.2, 9.2, 0.5).decal('zebra', 0, 0, 9.2, 3.6).build();
  if (key === 'slow') return k.decal('slow', 0, 0, 5.4, 4.6).build();
  if (key === 'bas') return k.decal('bas', -LANE, 0, 2.3, 4.6).build();
  if (key === 'arrows') return k.decal('upl', -LANE, 0, 1.5, 4.6).decal('up', 0, 0, 1.5, 4.6).decal('upr', LANE, 0, 1.5, 4.6).build();
  return k.decal('up', -LANE, 0, 1.5, 4.6).decal('up', 0, 0, 1.5, 4.6).decal('up', LANE, 0, 1.5, 4.6).build();
}
