import * as THREE from 'three';
import { bendy, canvasTex } from './lib.js';
import { SHOPS } from './copy.js';
// Real names, plain lettering: 'NAME|blade text|shop front' (k = kopitiam, o = open shop, d = glass door, r = shutter).
// Sources and what is checked: docs/geography.md. No blade text = the name itself, turned sideways. ~ in front = invented, generic.
const L = (t) => t.trim().split('\n').map((l) => { const [name, zh = '', kind = 'o'] = l.trim().split('|'); return { name: name.replace('~', ''), zh, kind }; });
export const REAL = {
  armenian: L(`BAN LEONG EAN|茶室|k
    EDELWEISS CAFE||d
    ARMENIAN HOUSE CAFE||k
    CHAI TIAM MA|纪念品|o
    SUN YAT SEN MUSEUM|孙中山|d
    GUAN SEANG TRADING|茶室|k
    BON TON THE SHOP||o
    KENG FATT|商行|r
    LAO JIE FANG|纪念品|o
    NYONYA BEADED SHOES|珠鞋|o
    JAWI HOUSE||d
    RED PINANG|纪念品|o
    CHINA JOES||o
    FUAN WONG GALLERY||d
    SUMMER LANE VENTURE||r
    BATIK PAINTING MUSEUM||d
    WILLEMINA JEWELLERY||d
    STRAITS COLLECTION||d`),
  pantai: L(`INDIA HOUSE||d
    KIM HING HARDWARE|五金|r
    GHEE HIANG|饼家|o
    WHITEAWAYS ARCADE||d
    BLACK KETTLE||k
    S.M. BADJENID & SON||o
    LOGAN HERITAGE||d
    WENG SENG HENG|药行|o
    HIAP SENG WHATT|贸易|r
    STANDARD CHARTERED|银行|d
    BIAN TEIK LEE|商行|r
    GU BAK KOAY TEOW|牛肉粿条|k
    SHAIK DAWOOD FEROZ||o
    TEOW HIN CHAN|商行|r
    OCBC BANK|银行|d
    CHIAT CHEONG|商行|r
    SOUQ AL-ARABIA||o
    SIN CHIAT HONG|商行|r
    NAVROSE TRADING||o
    R. KALANDER||o
    GEORGE TOWN DISPENSARY|药房|d`),
  weld: L(`ISLAND AIR-COND|冷气|o
    BEHN MEYER||d
    FENG YI DUMPLINGS|饺子|k
    PATERSON SIMONS||d
    CF HAWKER CENTRE|小贩中心|k
    WISMA YEAP CHOR EE||d
    BOUSTEAD||d
    THE RICE MILLER||d
    WISMA OH KONGSI||d
    SCHMIDT KUSTERMANN||r
    BEHR BUILDING||r
    TANJUNG CITY MARINA||d
    ~TALI & JALA|绳网|r
    ~IKAN MASIN|咸鱼|o
    ~BESI & PAKU|五金|o
    ~STOR BERAS|米粮|r`),
  penang: L(`JOO HOOI CAFE|愉園茶室|k
    PEKING ARTS & CRAFTS|工艺|o
    ORIENTAL HOTEL|旅店|d
    PENANG ROAD RATTAN|藤器|o
    HONG GIAP HANG|古董|o
    LINE CLEAR||k
    SUP HAMEED||k
    HONG CHIN PEWTER|锡器|o
    KEDAI KOPI HO PING|茶室|k
    STYLE PHOTO|照相|d
    CHOP ENG MUN SENG|商行|r
    HOTEL CENTRAL|旅店|d
    KEK SENG|茶室|k
    HONG JOO|商行|o
    MEGA STAR PHOTO|照相|d
    C.H. FOUNDRY||r
    KAFE KHENG PIN|茶室|k
    PAK HUP TONG|药行|o
    CAKE GARDEN|饼屋|o
    SIN SENG LEE|商行|r
    MERLIN COLOR FOTO|照相|d
    CITITEL|酒店|d
    MIDO & CO|商行|o
    ROCK SHOP||o`),
  chulia: L(`KEDAI KOPI PAK HOCK|茶室|k
    CHINA HANDICRAFT CO.|工艺|o
    YENG KENG HOTEL|旅店|d
    LEE SOO KEE RATTAN|藤器|o
    SIN KUAN HWA|茶室|k
    WING HUP FRAME|镜框|r
    GUAN HUAT LOCKS & KEYS|锁匙|o
    HOTEL HONG PING|旅店|d
    WAI KEI CAFE|茶室|k
    BOMBAY TEXTILES|布庄|o
    CHUNG HIN PAWN SHOP|当铺|d
    THEAN GUAN HARDWARE|五金|r
    THEW CHIK CAFE|茶室|k
    CHOP CHENG HAI|商行|r
    POK OY THONG|药材店|o
    BANANA GUESTHOUSE||d
    RESTORAN KAPITAN||k
    ORIENTAL ARTS|古董|o
    EU YAN SANG|药行|d
    LEAN GIAP TRADING|古董|o
    CRYSTAL GUESTHOUSE||d
    PEARL FRAME MAKER|镜框|r
    KASSIM MUSTAFA||k
    ONG CHENG HOCK|五金|r
    CHING YAU|布庄|o
    SIOK HOSTEL||d
    MEDINA STORE||o
    KEOW SEONG & CO.|商行|r`),
  airitam: L(`SISTER CURRY MEE|咖喱面|k
    PEK HOCK TONG|药材店|o
    ENG LEE HIN CROCKERY|碗碟|o
    KOPI TEOH GUAN HUP|茶室|k
    HOE TATT MOTOR|摩托|r
    NYIN OI TONG|药行|o
    GOLDEN SALON|婚纱|d
    SIN NAM HUAT|茶室|k
    ENG CHAI TONG|药材店|o
    GOOD LUCK INN|旅店|d
    LYE LYE CAFE|茶室|k
    SOON JOO TRADING|商行|r
    POH CHEONG TONG|药行|o
    TOP POWER BIKERS||r
    PIN PIN CAFE|茶室|k
    KENG GIN HOE|药行|o
    THE HOUSE OF RED GINCU||d
    RESTORAN TONG HAI AUN|酒家|k
    KEDAI KOPI SHALOM|茶室|k
    YONG LEE HUNG|药材店|o
    HAI-O|药行|d
    KEE SAN SEAFOOD|海鲜|k`),
  gurney: L(`SONG RIVER CAFE|茶室|k
    ORIENTAL SEAFOOD|海鲜|k
    GOH TEO KEE||k
    BALI HAI SEAFOOD|海鲜|k
    PUBLIC CAFE||k
    CAFE PLATFORM 1||k
    KE REN LAI|餐馆|k
    MR POT CAFE||k
    RESTORAN KHALEEL||k`),
  ferringhi: L(`BOATMAN RESTAURANT||k
    ROOMIES SUITES||d
    ~BATIK||o
    ~KEDAI PELAMPUNG||o
    ~SEAFOOD|海鲜|k
    ~SEWA MOTOSIKAL||r
    ~KELAPA MUDA||o
    ~KEDAI KOPI|茶室|k
    ~KRAF & CENDERAMATA||o`),
  hill: L(`118 CAFE||k
    THONG THAI CAFE||k
    ~KEDAI KOPI|茶室|k
    ~KEDAI RUNCIT|杂货|o
    ~JUS PALA|豆蔻水|o
    ~TOPI & PAYUNG||o
    ~BUNGA|花店|o`),
  bayan: L(`KAFE SRI NIBONG||k
    CARGAS CAFE||k
    GALERI PERABOT ENG WAH|家私|d
    JOO SENG BEE CAFE|茶室|k
    FARMASI BAYAN||d
    NAM KOO COFFEE SHOP|茶室|k
    KEDAI RUNCIT BEAN HENG CHAN|杂货|o
    RESTORAN MINAH||k
    EYE-SPEC OPTICAL|眼镜|d
    TONG KAYU CAFE|茶室|k
    LENG LEE MOTOR|摩托|r
    KEDAI JAM SEONG HENG|钟表|d
    RESTORAN HANIFFA||k
    LIM BICYCLE SHOP|脚车|r
    SIN HWA LAM SEAFOOD|海鲜|k`),
  balik: L(`KIM SENG KOPITIAM|茶室|k
    KEDAI RUNCIT CHOP OON HUAT|杂货|o
    KEDAI BASIKAL AIK SENG|脚车|r
    KEDAI KOPI AIK HOE|茶室|k
    THEAN HOE TONG MEDICAL HALL|药材店|o
    KEDAI KOPI GREEN GARDEN|茶室|k
    GHEE HENG GOLDSMITHS|金铺|d
    LIAN CHOON MOTOR|摩托|r
    HIN BEE FOOD CAFE|茶室|k
    KEDAI RUNCIT GHEE FOH SIN|杂货|o
    ISLAND CAKE HOUSE|饼屋|o
    RESTORAN KALIK||k
    KEDAI DAWOOD||o
    HTY COLOUR PHOTO|照相|d
    KAFE CHUAN HEONG|茶室|k`),
};
// where the painted shop fronts come from, and a light wash over them
const FROM = { airitam: ['penang', '#e9f0d8'], gurney: ['pantai', '#ffeee6'], ferringhi: ['weld', '#fff4d8'], hill: ['weld', '#e2f0dc'], bayan: ['pantai', '#e8f2f6'], balik: ['penang', '#f6ecd2'] };
const F = [24, 336, 336, 56], GROUND = [0, 400, 384, 208], CJK = '"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif';
const COL = [['#c4303a', '#ffe08a'], ['#1f8060', '#fff6e2'], ['#f2bb35', '#a3241b'], ['#2f62a8', '#fff6e2']];
const CW = 416, CH = 512, TW = CW * 4, KIND = { kopi: 'k', open: 'o', door: 'd', roll: 'r' };
// One texture per street: eight shop fronts with blank boards, then every sign and blade. So all houses of a street are one draw call.
export function streetAtlas(view, mats) {
  const [src, wash] = FROM[view] || [view], list = REAL[view], from = mats[src], cells = [], names = [], per = Math.floor(TW / 74), y0 = CH * 2 + 8, y1 = y0 + Math.ceil(list.length / per) * 268, TH = y1 + Math.ceil(list.length / 7) * 42 + 4;
  const kinds = from.map((_, i) => KIND[SHOPS[src]?.[i % SHOPS[src].length]?.kind] || 'o'), extra = ['k', 'o'].map((k) => Math.max(0, kinds.indexOf(k)));
  const face = (g, em) => { for (let c = 0; c < 8; c++) {
    const i = c < 6 ? c % from.length : extra[c - 6], x = (c % 4) * CW, y = (c >> 2) * CH, cv = from[i].map.image, m = em ? from[i].emissiveMap.image : cv; g.drawImage(m, 0, 0, m.width, m.height, x, y, CW, CH); if (!em) cells[c] = { uv: [x / TW, y / TH, CW / TW, CH / TH], kind: c === 7 ? 'h' : kinds[i] };
    const qx = CW / 512, qy = CH / 640, px = cv.getContext('2d', { willReadFrequently: true }).getImageData(8, 372, 1, 1).data; g.fillStyle = em ? '#000' : `rgb(${px[0]},${px[1]},${px[2]})`; g.fillRect(x + F[0] * qx, y + F[1] * qy, F[2] * qx, F[3] * qy);
    if (c === 7) { const gx = x + (GROUND[0] + 14) * qx, gy = y + GROUND[1] * qy, gw = (GROUND[2] - 28) * qx, gh = GROUND[3] * qy * 0.52; g.fillStyle = em ? '#000' : '#9fb0b8'; g.fillRect(gx, gy, gw, gh); if (!em) { for (let i = 0; i < 11; i++) { g.fillStyle = 'rgba(60,70,90,.28)'; g.fillRect(gx, gy + (i * gh) / 11, gw, 2); } g.fillStyle = '#5f6f7a'; g.fillRect(gx, gy + gh - 5, gw, 7); } } // roller shutter, half way up
    if (!em && (wash || c > 5)) { g.globalCompositeOperation = 'multiply'; g.fillStyle = c > 5 ? ['#dcecff', '#ffe3d6'][c - 6] : wash; g.fillRect(x, y, CW, CH); g.globalCompositeOperation = 'source-over'; }
  } };
  const put = (g, t, x, y, max, size, font = 'Nunito') => { do g.font = `900 ${size}px ${font}, ${CJK}`; while (g.measureText(t).width > max && --size > 8); g.fillText(t, x, y); };
  const signs = (g) => list.forEach(({ name, zh, kind }, i) => {
    const [bg, ink] = COL[(i + Math.floor(i / 4)) % 4], bx = (i % per) * 74, by = y0 + Math.floor(i / per) * 268, fx = (i % 7) * 236, fy = y1 + Math.floor(i / 7) * 42; names[i] = { kind, blade: [bx / TW, by / TH, 72 / TW, 264 / TH], board: [fx / TW, fy / TH, 232 / TW, 38 / TH] };
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [x, y, w, h] of [[bx, by, 72, 264], [fx, fy, 232, 38]]) { g.fillStyle = '#e4e2dc'; g.fillRect(x, y, w, h); g.fillStyle = bg; g.fillRect(x + 3, y + 3, w - 6, h - 6); }
    g.fillStyle = ink; put(g, name, fx + 116, fy + 20, 216, 27);
    if (zh) { const n = zh.length, st = Math.min(78, 248 / n), s = Math.min(56, st * 0.9); [...zh].forEach((c, j) => put(g, c, bx + 36, by + 133 + (j - (n - 1) / 2) * st, 62, s, CJK)); }
    else { g.save(); g.translate(bx + 36, by + 132); g.rotate(Math.PI / 2); put(g, name, 0, 2, 246, 42); g.restore(); }
  });
  const map = canvasTex(TW, TH, (g) => { face(g, false); signs(g); }), em = canvasTex(TW / 2, TH / 2, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, TW, TH); g.scale(0.5, 0.5); face(g, true); signs(g); });
  const mat = bendy(new THREE.MeshLambertMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true }));
  const byKind = {}; for (const k of 'kodrh') { byKind[k] = cells.map((c, i) => (c.kind === k ? i : -1)).filter((i) => i >= 0); if (!byKind[k].length) byKind[k] = [0, 1, 2, 3]; }
  return { mat, cells, names, byKind, dispose() { map.dispose(); em.dispose(); map.image.width = em.image.width = 0; mat.dispose(); } };
}
