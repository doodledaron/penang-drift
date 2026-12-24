// Famous Penang food and where it really is. Pure data: no DOM, no Three. Sources and dates: docs/food.md
const f = (name, zh, boost, energy, line) => ({ name, zh, boost, energy, line });
const s = (food, place, sign, where, source) => ({ food, place, sign, where, source });
const M = 'https://guide.michelin.com/my/en/article/michelin-guide-ceremony/full-list-michelin-guide-my-2026';

export const BOOST = {
  turbo: { name: 'Turbo', line: 'Go go go! Nothing can touch you!' },
  shield: { name: 'Shield', line: 'Next hit is free. Belanja!' },
  calm: { name: 'Calm', line: 'Everybody cool down. Even them.' },
  minds: { name: '读心术', line: 'You can hear what they think!' },
  horn: { name: 'Super horn', line: 'PONNN! Everybody tepi!' },
};

export const FOODS = {
  cendol: f('Cendol', '煎蕊', 'calm', 40, 'Brain freeze. Whole road also freeze.'),
  laksa: f('Asam laksa', '亚参叻沙', 'turbo', 45, 'So sour, your foot press the oil!'),
  ckt: f('Char koay teow', '炒粿条', 'turbo', 50, 'Wok fire inside you now. Go go go!'),
  hokkienmee: f('Hokkien mee', '福建面', 'shield', 50, 'Prawn soup power. Soup, ah, not black!'),
  nasikandar: f('Nasi kandar', '扁担饭', 'horn', 50, 'Kuah banjir! Horn also banjir!'),
  wantanmee: f('Wantan mee', '云吞面', 'minds', 40, 'Springy noodle, springy brain.'),
  currymee: f('Curry mee', '咖喱面', 'turbo', 45, 'White soup, red chilli, green light!'),
  ohchien: f('Oh chien', '蚝煎', 'shield', 40, 'Crispy outside. You also, now.'),
  pasembur: f('Pasembur', '青鱼', 'horn', 40, 'Sauce so thick, bumper also stick.'),
  apom: f('Apom', '', 'calm', 35, 'Soft, sweet, slowly eat.'),
  kopi: f('Kopi-o kau', '咖啡乌', 'minds', 35, 'One sip, you hear their thinking.'),
  kttng: f("Koay teow th'ng", '粿条汤', 'calm', 40, 'Hot soup. Heart also settle.'),
  lorbak: f('Lor bak', '卤肉', 'shield', 40, 'Dip first. Then nobody can dent you.'),
  tausarpneah: f('Tau sar pneah', '豆沙饼', 'shield', 35, 'One box in the front seat. Airbag.'),
  nasilemuni: f('Nasi lemuni', '', 'calm', 45, 'Fragrant until even you drive nicely.'),
  durianice: f('Durian ice cream', '榴莲冰淇淋', 'horn', 35, 'One smell, everybody tepi.'),
};

const TSL = 'https://thesmartlocal.my/chulia-street-night-hawker/';
const TRAIL = 'https://ivanteh-runningman.blogspot.com/2026/03/penang-food-trail-2026.html';
const GURNEY = 'https://simplyenak.com/stories/food-guide-gurney-drive';
const WELD = 'https://chiefeater.com/best-eats-in-pengkalan-weld/';
const BEST = 'https://guide.michelin.com/my/en/best-of/best-street-food-in-penang';

export const STOPS = {
  penang: [
    s('cendol', 'Penang Road Famous Teochew Chendul', 'TEOCHEW CHENDUL', 'Lebuh Keng Kwee', 'https://laoujin.github.io/Atlas/research/2026-06-10-a-first-visit-guide-to-penang/eat-penang/views/catalog.html'),
    s('laksa', 'Penang Road Famous Laksa', 'FAMOUS LAKSA', '5 Lebuh Keng Kwee', BEST),
    s('ckt', 'Penang Road Famous Jin Kor Char Kuey Teow', 'CHAR KOAY TEOW', 'Jalan Penang', M),
    s('nasikandar', 'Hameediyah', 'NASI KANDAR', '164 Lebuh Campbell', 'https://laoujin.github.io/Atlas/research/2026-06-10-a-first-visit-guide-to-penang/eat-penang/views/catalog.html'),
    s('kopi', 'Toh Soon Cafe', 'KOPI & TOAST', 'off Lebuh Campbell', 'https://www.thestar.com.my/news/nation/2025/08/30/75-year-old-penang-kopitiam-draws-tourist-queues'),
  ],
  chulia: [ // the night stalls moved round the corner from Lebuh Chulia
    s('wantanmee', 'Mother & Son Wantan Mee', 'WANTAN MEE', 'Lebuh Carnarvon', TSL),
    s('currymee', 'Chulia Street Curry Mee', 'CURRY MEE', 'Lebuh Carnarvon', TSL),
    s('ckt', 'Chulia Street night hawkers', 'CHAR KOAY TEOW', 'Lebuh Carnarvon', TSL),
    s('apom', 'Chulia Street night hawkers', 'APOM', 'Lebuh Carnarvon', TSL),
  ],
  pantai: [
    s('tausarpneah', 'Ghee Hiang', 'TAU SAR PNEAH', '95 Lebuh Pantai', 'https://buletinmutiara.com/ghee-hiang-revisits-glory-days-with-new-look'),
    s('hokkienmee', 'Hock Kian Prawn Mee, Sri Weld Food Court', 'HOKKIEN MEE', '19 Lebuh Pantai', TRAIL),
    s('kttng', 'Sri Weld Food Court', "KOAY TEOW TH'NG", '19 Lebuh Pantai', TRAIL),
  ],
  weld: [
    s('lorbak', 'Tan Jetty Prawn Fritters & Loh Bak', 'LOR BAK', '90-A Pengkalan Weld', TRAIL),
    s('durianice', 'Chew Jetty stalls', 'DURIAN ICE CREAM', 'Pengkalan Weld', 'https://laoujin.github.io/Atlas/research/2026-06-10-a-first-visit-guide-to-penang/eat-penang/'),
    s('kttng', "Ko Cha Bi Koay Teow Th'ng", "KOAY TEOW TH'NG", 'Pengkalan Weld', WELD),
  ],
  armenian: [
    s('nasilemuni', 'Jawi House', 'NASI LEMUNI', '85 Lebuh Armenian', 'https://rollinggrace.com/2026/06/23/jawi-house-cafe-gallery/'),
    s('kttng', 'Pitt Street Koay Teow Soup', "KOAY TEOW TH'NG", '183 Lebuh Carnarvon', M),
    s('hokkienmee', '888 Hokkien Mee', 'HOKKIEN MEE', '67-A Lebuh Presgrave', M),
  ],
  gurney: [
    s('pasembur', 'Gani Famous Pasembur, Gurney Drive Hawker Centre', 'PASEMBUR', 'Persiaran Gurney', TRAIL),
    s('ohchien', 'Gurney Drive Hawker Centre', 'OH CHIEN', 'Persiaran Gurney', GURNEY),
    s('wantanmee', '85 Wan Than Mee, Gurney Drive Hawker Centre', 'WANTAN MEE', 'Persiaran Gurney', TRAIL),
    s('hokkienmee', 'Gurney Drive Hawker Centre', 'HOKKIEN MEE', 'Persiaran Gurney', GURNEY),
    s('cendol', 'Gurney Drive Hawker Centre', 'CENDOL', 'Persiaran Gurney', GURNEY),
  ],
  airitam: [
    s('laksa', 'Penang Air Itam Laksa', 'AIR ITAM LAKSA', 'Jalan Pasar, Air Itam', TRAIL),
    s('currymee', 'Air Itam Sister Curry Mee', 'SISTER CURRY MEE', 'Jalan Air Itam', BEST),
    s('ohchien', 'Air Itam Market Annex Food Court', 'OH CHIEN', 'Jalan Pasar, Air Itam', TRAIL),
    s('cendol', 'Air Itam Market Annex Food Court', 'CENDOL', 'Jalan Pasar, Air Itam', TRAIL),
  ],
};
