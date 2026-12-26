// Famous Penang food and where it really is. Pure data: no DOM, no Three. Sources and dates: docs/food.md
const f = (name, zh, boost, energy, line) => ({ name, zh, boost, energy, line });
const slug = (v) => v.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
// where = the real street, shown to the player. fact = one thing worth knowing, in our own words
const s = (food, place, sign, where, source, fact = '') => ({ id: `${food}-${slug(place)}`, food, place, sign, where, source, fact });

export const BOOST = {
  turbo: { name: 'Turbo', line: 'Go go go!' },
  shield: { name: 'Shield', line: 'Next hit is free!' },
  calm: { name: 'Calm', line: 'Everybody slow down la.' },
  minds: { name: '读心术', line: 'Now you know who will cut in!' },
  horn: { name: 'Super horn', line: 'PONNN! Everybody tepi!' },
};

export const FOODS = {
  cendol: f('Cendol', '煎蕊', 'calm', 40, 'So cold! Shiok!'),
  laksa: f('Asam laksa', '亚参叻沙', 'turbo', 45, 'Wah, so sour! Shiok!'),
  ckt: f('Char koay teow', '炒粿条', 'turbo', 50, 'Got wok hei! Gia!'),
  hokkienmee: f('Hokkien mee', '福建面', 'shield', 50, 'The soup so good!'),
  nasikandar: f('Nasi kandar', '扁担饭', 'horn', 50, 'Kuah banjir! Best!'),
  wantanmee: f('Wantan mee', '云吞面', 'minds', 40, 'Nice, very springy!'),
  currymee: f('Curry mee', '咖喱面', 'turbo', 45, 'Wah, spicy!'),
  ohchien: f('Oh chien', '蚝煎', 'shield', 40, 'So crispy!'),
  pasembur: f('Pasembur', '青鱼', 'horn', 40, 'Extra sauce please!'),
  apom: f('Apom', '', 'calm', 35, 'So soft! One more!'),
  kopi: f('Kopi-o kau', '咖啡乌', 'minds', 35, 'Kau! Awake liao!'),
  kttng: f("Koay teow th'ng", '粿条汤', 'calm', 40, 'Hot soup, so nice!'),
  lorbak: f('Lor bak', '卤肉', 'shield', 40, 'Dip the sauce first!'),
  tausarpneah: f('Tau sar pneah', '豆沙饼', 'shield', 35, 'Buy one box go home.'),
  nasilemuni: f('Nasi lemuni', '', 'calm', 45, 'Smell so good!'),
  koaychap: f('Koay chap', '粿汁', 'shield', 55, 'The duck so good!'),
  koaykak: f('Char koay kak', '炒粿角', 'turbo', 40, 'Fry until so nice!'),
  duckrice: f('Duck rice', '鸭饭', 'shield', 45, 'Extra duck, boss!'),
  chickenrice: f('Chicken rice', '海南鸡饭', 'calm', 45, 'So smooth!'),
  dimsum: f('Dim sum', '点心', 'minds', 40, 'One more basket!'),
  boatnoodle: f('Boat noodles', '船面', 'turbo', 40, 'One bowl not enough!'),
  tomyam: f('Tom yam noodles', '冬炎面', 'turbo', 40, 'Wah, so hot!'),
  nasilemak: f('Nasi lemak', '椰浆饭', 'calm', 45, 'Extra sambal!'),
  biryani: f('Biryani', '', 'horn', 50, 'Wah, so fragrant!'),
  samosa: f('Samosa', '', 'minds', 35, 'Still hot! Careful!'),
  nyonyakuih: f('Nyonya kuih', '娘惹糕', 'calm', 35, 'Peel one layer first!'),
  serabai: f('Serabai', '', 'calm', 35, 'So soft!'),
  durianice: f('Durian ice cream', '榴莲冰淇淋', 'horn', 35, 'Wah, the smell!'),
  icekacang: f('Ice kacang', '红豆冰', 'calm', 40, 'Brain freeze liao!'),
  satay: f('Satay', '沙爹', 'turbo', 40, 'Ten sticks not enough!'),
  roticanai: f('Roti canai', '印度煎饼', 'shield', 45, 'Kuah more, boss!'),
  meerebus: f('Mee rebus', '', 'horn', 45, 'The kuah so thick!'),
  nutmeg: f('Nutmeg juice', '豆蔻水', 'minds', 35, 'Wah, so fresh!'),
};

// Dishes that usually have pork or lard, or come from kitchens that use it. Muslim characters get another dish.
export const NOPORK = ['lorbak', 'hokkienmee', 'wantanmee', 'kttng', 'ckt', 'currymee', 'ohchien', 'tausarpneah', 'koaychap', 'koaykak', 'duckrice', 'chickenrice', 'dimsum', 'boatnoodle', 'tomyam'];

const TSL = 'https://thesmartlocal.my/chulia-street-night-hawker/';
const TRAIL = 'https://ivanteh-runningman.blogspot.com/2026/03/penang-food-trail-2026.html';
const GURNEY = 'https://simplyenak.com/stories/food-guide-gurney-drive';
const WELD = 'https://chiefeater.com/best-eats-in-pengkalan-weld/';
const BEST = 'https://guide.michelin.com/my/en/best-of/best-street-food-in-penang';
const GTC = 'https://georgetowncity.my/penang-michelin-guide/';
const VP = 'https://www.visitpenang.com/food/michelin-guide';
const TRIP = 'https://mytrip.my/top-20-michelin-approved-street-food-spots-in-george-town-penang/';
const CJ = 'https://cj.my/160685/nasi-kandar-enters-michelin-guide-penang-for-first-time';
const ATLAS = 'https://laoujin.github.io/Atlas/research/2026-06-10-a-first-visit-guide-to-penang/eat-penang/views/catalog.html';
const LAKSA10 = 'https://penangfoodie.com/top-10-best-laksa-in-penang-2024-guide';
const NK10 = 'https://newswav.com/article/top-10-nasi-kandar-in-penang-2026-A2606_04m1cJ';
const BEEGHAH = 'https://penangfoodie.com/bee-ghah-kopi-butter-teluk-kumbar-penang';
const NANGUANG = 'https://johorkaki.blogspot.com/2019/05/kim-laksa-in-nan-guang-coffee-shop-in.html';
const LILY = 'https://chiefeater.com/chiefeaters/pep-up-at-lily-penang-hill-ice-kacang';
const LONGBEACH = 'https://wanderlog.com/place/details/1983504';
const CE = (page) => 'https://chiefeater.com/chiefeaters/' + page + '/';
const KIM = s('koaychap', 'Kimberley Street Duck Koay Chap', 'KOAY CHAP', '135 Lebuh Kimberley', TRAIL, 'Flat rice sheets, braised duck, dark duck soup.');

export const STOPS = {
  penang: [
    KIM,
    s('cendol', 'Penang Road Famous Teochew Chendul', 'TEOCHEW CHENDUL', 'Lebuh Keng Kwee', ATLAS, 'Selling chendul since 1936.'),
    s('laksa', 'Penang Road Famous Laksa', 'FAMOUS LAKSA', '5 Lebuh Keng Kwee', BEST, 'Since 1970. Third generation cooking now.'),
    s('ckt', 'Penang Road Famous Jin Kor Char Kuey Teow', 'CHAR KOAY TEOW', '475 Jalan Penang', BEST, 'Boss frying since 1984.'),
    s('ckt', 'Siam Road Char Koay Teow', 'SIAM ROAD CKT', '82 Jalan Siam', VP, 'Charcoal fire. They only sell this.'),
    s('nasikandar', 'Hameediyah', 'NASI KANDAR', '164A Lebuh Campbell', CJ, 'Since 1907. Malaysia Book of Records: the oldest nasi kandar shop.'),
    s('nasikandar', 'Deens Maju', 'NASI KANDAR', 'Jalan Gurdwara', CJ, 'Third-generation family shop, new in the 2027 guide.'),
    s('kopi', 'Toh Soon Cafe', 'KOPI & TOAST', 'off Lebuh Campbell', 'https://www.thestar.com.my/news/nation/2025/08/30/75-year-old-penang-kopitiam-draws-tourist-queues', 'Kopitiam in the alley, about 75 years already.'),
    s('koaykak', "Sister Yao's Char Koay Kak", 'CHAR KOAY KAK', '96 Lorong Macalister', GTC, 'Breakfast only. Close by noon.'),
    s('currymee', 'Hot Bowl White Curry Mee', 'WHITE CURRY MEE', '58C Jalan Rangoon', VP, 'White soup. Add the chilli yourself.'),
    s('laksa', 'Laksalicious', 'LAKSA', '117A Jalan Hutton', GTC, 'Two kinds of laksa: sour asam and creamy lemak.'),
    s('kttng', 'Fook Cheow Cafe', "KOAY TEOW TH'NG", '122I Jalan Hutton', 'https://guide.michelin.com/my/en/pulau-pinang/my-george-town/restaurant/fook-cheow-cafe', 'A corner shop, about 30 years old. Mornings only.'),
    s('wantanmee', 'Tok Tok Mee Bamboo Noodle', 'TOK TOK MEE', '37 Lebuh Campbell', 'https://foodle.pro/restaurants/george-town/tok-tok-mee-bamboo-noodle', 'Known for its bamboo noodles with wantan.'),
    s('ckt', 'Bee Hwa Cafe', 'CHAR KOAY TEOW', '10 Lebuh Dickens', VP, 'Began as a street stall in 1992. Garlic, no lard.'),
  ],
  chulia: [ // the night stalls moved round the corner from Lebuh Chulia
    KIM,
    s('kttng', 'Super Star Koay Teow Soup', "KOAY TEOW TH'NG", '78 Lebuh Kimberley', GTC, 'Opposite the famous koay chap.'),
    s('wantanmee', 'Mother & Son Wantan Mee', 'WANTAN MEE', 'Lebuh Carnarvon', TSL, 'A family stall, around 50 years old.'),
    s('currymee', 'Chulia Street Curry Mee', 'CURRY MEE', 'Lebuh Carnarvon', TSL, 'About 80 years already.'),
    s('ckt', 'Chulia Street night hawkers', 'CHAR KOAY TEOW', 'Lebuh Carnarvon', TSL, 'Second generation. Night only.'),
    s('apom', 'Chulia Street night hawkers', 'APOM', 'Lebuh Carnarvon', TSL, 'Sweet apom. Night only.'),
    s('nyonyakuih', 'Moh Teng Pheow Nyonya Koay', 'NYONYA KUIH', 'Jalan Masjid, off Lebuh Chulia', VP, 'Family making kuih since 1933.'),
    s('chickenrice', 'Goh Thew Chik Hainan Chicken Rice', 'CHICKEN RICE', '338A Lebuh Chulia', TRIP, 'Hainanese chicken rice.'),
    s('duckrice', 'Jit Seng Hong Kong Roasted Duck Rice', 'ROAST DUCK RICE', '246 Lebuh Carnarvon', TRIP, 'Roast duck and char siew.'),
    s('boatnoodle', 'WhatSaeb Boat Noodles', 'BOAT NOODLES', '173 Lebuh Carnarvon', 'https://guide.michelin.com/en/pulau-pinang/my-george-town/restaurant/whatsaeb-boat-noodles', 'Thai boat noodles.'),
    s('dimsum', 'Bao Teck Tea House', 'DIM SUM', '25 Lebuh Melayu', 'https://thesmartlocal.com/malaysia/bao-teck-tea-house-penang', 'Dim sum in an old house with a moss garden.'),
  ],
  pantai: [
    s('tausarpneah', 'Ghee Hiang', 'TAU SAR PNEAH', '95 Lebuh Pantai', 'https://buletinmutiara.com/ghee-hiang-revisits-glory-days-with-new-look', 'Baking since 1856.'),
    s('hokkienmee', 'Hock Kian Prawn Mee, Sri Weld Food Court', 'HOKKIEN MEE', '19 Lebuh Pantai', TRAIL, 'In Penang, Hokkien mee means prawn soup.'),
    s('kttng', 'Sri Weld Food Court', "KOAY TEOW TH'NG", '19 Lebuh Pantai', TRAIL, 'A food court on the old bank street.'),
    s('nasilemak', 'Ali Nasi Lemak Daun Pisang', 'NASI LEMAK', 'Sri Weld Food Court, 19 Lebuh Pantai', BEST, 'Wrapped in banana leaf since 2000.'),
    s('samosa', 'Penang Famous Samosa', 'SAMOSA', '45 Lebuh Queen', TRIP, 'Hot samosa in Little India.'),
    s('biryani', 'Bite N Eat Dindigul Biriyani', 'BIRYANI', '43 Lebuh Penang', 'https://www.tripadvisor.com/Restaurant_Review-g298303-d6438457-Reviews-Bite_N_Eat_Dindigul_Biriyani-George_Town_Penang_Island_Penang.html', 'South Indian biryani, Dindigul style.'),
    s('tomyam', 'Ghee Lian', 'TOM YAM', 'Medan Renong, Padang Kota Lama', TRIP, 'Tom yam noodles beside the sea.'),
  ],
  weld: [
    s('lorbak', 'Tan Jetty Prawn Fritters & Loh Bak', 'LOR BAK', '90-A Pengkalan Weld', TRAIL, 'Tapau only. 8am to 6pm.'),
    s('durianice', 'Chew Jetty stalls', 'DURIAN ICE CREAM', 'Pengkalan Weld', ATLAS, 'Durian ice cream at the jetty.'),
    s('kttng', "Ko Cha Bi Koay Teow Th'ng", "KOAY TEOW TH'NG", 'Pengkalan Weld', WELD, 'Clear soup near the clan jetties.'),
    s('hokkienmee', 'Bridge Street Prawn Noodle', 'PRAWN MEE', '533 Lebuh Pantai', GTC, 'Prawn soup, end of Beach Street.'),
    s('kttng', "Lum Lai Duck Meat Koay Teow Th'ng", "DUCK KOAY TEOW TH'NG", 'Cecil Street Market, Lebuh Cecil', GTC, 'Koay teow soup with duck, inside the market.'),
  ],
  armenian: [
    s('nasilemuni', 'Jawi House', 'NASI LEMUNI', '85 Lebuh Armenian', 'https://rollinggrace.com/2026/06/23/jawi-house-cafe-gallery/', 'Family in Penang for six generations.'),
    s('kttng', 'Pitt Street Koay Teow Soup', "KOAY TEOW TH'NG", '183 Lebuh Carnarvon', TRIP, 'Fish ball soup, over 60 years already.'),
    s('hokkienmee', '888 Hokkien Mee', 'HOKKIEN MEE', '67-A Lebuh Presgrave', TRIP, 'About 30 years already. Opens 3pm.'),
    s('laksa', 'My Own Café', 'NYONYA LAKSA', '2 Lebuh Cannon', GTC, 'Got asam laksa and Nyonya laksa.'),
  ],
  gurney: [
    s('pasembur', 'Gani Famous Pasembur, Gurney Drive Hawker Centre', 'PASEMBUR', 'Persiaran Gurney', TRAIL, 'Point what you want, they cut for you.'),
    s('ohchien', 'Gurney Drive Hawker Centre', 'OH CHIEN', 'Persiaran Gurney', GURNEY, 'Oysters and egg by the sea.'),
    s('wantanmee', '85 Wan Than Mee, Gurney Drive Hawker Centre', 'WANTAN MEE', 'Persiaran Gurney', TRAIL, 'Wantan mee at the seaside hawker centre.'),
    s('hokkienmee', 'Gurney Drive Hawker Centre', 'HOKKIEN MEE', 'Persiaran Gurney', GURNEY, 'Prawn soup by the sea.'),
    s('cendol', 'Gurney Drive Hawker Centre', 'CENDOL', 'Persiaran Gurney', GURNEY, 'Cold cendol by the sea.'),
    s('laksa', 'Wan Dao Tou Assam Laksa', 'ASSAM LAKSA', '1 Jalan Gottlieb', GTC, 'Inside Taman Emas Coffee Shop.'),
    s('currymee', 'Duck Blood Curry Mee', 'CURRY MEE', '223B Jalan Burma', GTC, 'White coconut curry, with duck blood.'),
    s('hokkienmee', 'Green House Prawn Mee & Loh Mee', 'PRAWN MEE', '223 Jalan Burma', GTC, 'Got prawn mee and loh mee.'),
    s('apom', "Ravi's Famous Apom Manis", 'APOM MANIS', 'Swee Kong Coffee Shop, Jalan Burma', BEST, 'Family making apom since 1920.'),
    s('ckt', 'Awesome Char Koay Teow', 'CHAR KOAY TEOW', '99 Jalan Lembah Permai', VP, 'Third-generation family stall in Tanjung Bungah.'),
    s('chickenrice', 'Fatty Loh Chicken Rice', 'CHICKEN RICE', '21 Jalan Fettes', TRIP, 'More than 30 years in Tanjung Bungah.'),
  ],
  airitam: [
    s('laksa', 'Penang Air Itam Laksa', 'AIR ITAM LAKSA', 'Jalan Pasar, Air Itam', TRAIL, 'The laksa below Kek Lok Si.'),
    s('currymee', 'Air Itam Sister Curry Mee', 'SISTER CURRY MEE', '612-T Jalan Air Itam', BEST, 'Two sisters started it in 1946.'),
    s('ohchien', 'Air Itam Market Annex Food Court', 'OH CHIEN', 'Jalan Pasar, Air Itam', TRAIL, 'Oyster omelette beside the market.'),
    s('cendol', 'Air Itam Market Annex Food Court', 'CENDOL', 'Jalan Pasar, Air Itam', TRAIL, 'Eat after Kek Lok Si.'),
    s('duckrice', 'Air Itam Duck Rice', 'DUCK RICE', 'Air Itam Market, Jalan Pasar', TRIP, 'Braised duck beside the wet market.'),
    s('serabai', 'Serabai Istimewa', 'SERABAI', 'Astaka Taman Tun Sardon, Gelugor', 'https://cj.my/161312/penang-serabai-stall-from-1975-earns-a-michelin-bib-gourmand', 'Since 1975. By 10am often sold out.'),
  ],
  bayan: [
    s('nasikandar', 'Nasi Kandar Beratur 786', 'NASI KANDAR', 'Jalan Sungai Tiram 8, Bayan Lepas', NK10, 'The Bayan Lepas branch. People come for the telur sotong.'),
    s('kopi', 'Bee Ghah Kopitiam', 'KOPI BUTTER', '34 MK9, Jalan Teluk Kumbar', BEEGHAH, 'They put butter inside the kopi. About 80 years already.'),
    s('nasikandar', 'Bee Ghah Kopitiam', 'NASI KANDAR', '34 MK9, Jalan Teluk Kumbar', BEEGHAH, 'Old nasi kandar stall inside an old kopitiam.'),
    s('laksa', '新港大树下 Laksa', 'LAKSA', 'Jalan Dato Ismail Hashim', LAKSA10, 'The name means under the big tree. Closed on Monday.'),
    s('meerebus', 'Restoran Mee Sidek', 'MEE REBUS', 'Jalan Gertak Sanggul, Teluk Kumbar', CE('restoran-mee-sidek-teluk-kumbar-2'), 'Opens 4pm. Got mee goreng sotong also.'),
    s('wantanmee', 'Kedai Kopi Sin Kek Seng', 'WANTAN MEE', 'Lebuh Nipah, Sungai Nibong', CE('kedai-kopi-sin-kek-seng-wantan-mee'), 'Morning only. Finish by noon.'),
  ],
  balik: [
    s('laksa', 'Kim Laksa', 'KIM LAKSA', 'Nan Guang Kopitiam, 67 Main Road', NANGUANG, 'About 80 years already. Got asam and Siam laksa.'),
    s('nutmeg', 'Nan Guang Kopitiam', 'NUTMEG JUICE', '67 Main Road, Balik Pulau', NANGUANG, 'Balik Pulau grows nutmeg. Drink it with laksa.'),
    s('laksa', 'Laksa Janggus Kak Timah', 'LAKSA JANGGUS', 'Kampung Perlis, Balik Pulau', LAKSA10, 'Janggus means cashew. Opens 3.30pm, not on Wednesday.'),
    s('laksa', 'Laksa Ikan Sekoq', 'LAKSA IKAN SEKOQ', '26 Jalan Komplek Pasar Awam', LAKSA10, 'Very spicy one. Closed on Tuesday.'),
    s('cendol', 'Best Cendol Balik Pulau', 'BEST CENDOL', 'Balik Pulau town car park', CE('best-cendol-balik-pulau-is-recommended'), 'Mobile stall. 2pm to 6.30pm. Got rojak also.'),
    s('nasilemak', "Sukri's Cafe", 'NASI LEMAK', 'Jalan Sungai Rusa, Balik Pulau', CE('sukris-cafe-nasi-lemak'), 'Wrapped like a pyramid. Opens 3pm.'),
  ],
  hill: [
    s('icekacang', 'Lily Penang Hill Ice Kacang', 'ICE KACANG', 'Bukit Bendera, up the hill', LILY, 'Aunty Lily started it in 1986.'),
    s('cendol', 'Lily Penang Hill Ice Kacang', 'CENDOL', 'Bukit Bendera, up the hill', LILY, 'Cendol at the top of Penang Hill.'),
    s('nasikandar', 'Nasi Kandar Sulaiman', 'NASI KANDAR', '739 Jalan Air Itam', NK10, 'One family, four generations. Over 60 years.'),
    s('nasikandar', 'Nasi Kandar Kampung Melayu', 'NASI KANDAR', 'A-29 Jalan Kampung Melayu, Air Itam', NK10, 'Since 1970. Opens at 6.30am.'),
    s('laksa', 'Farlim Shell Station Laksa Cafe', 'LAKSA', 'Medan Angsana 4, Air Itam', LAKSA10, 'They use kembong fish. Most stalls use sardine.'),
    s('satay', '118 Cafe', 'SATAY', 'Jalan Stesen Bukit Bendera', 'https://penang-traveltips.com/118-cafe.htm', 'Hawker centre below Penang Hill. Last time called Asia Cafe.'),
  ],
  ferringhi: [
    s('satay', 'Long Beach Food Court', 'SATAY', 'Jalan Batu Ferringhi', LONGBEACH, 'Night time only, from 6pm.'),
    s('ohchien', 'Long Beach Food Court', 'OH CHIEN', 'Jalan Batu Ferringhi', LONGBEACH, 'Oyster omelette near the beach hotels.'),
    s('cendol', 'Cendol Asli Pak Haji', 'CENDOL', 'Pantai Miami, Batu Ferringhi', 'https://adriancheah.com/lemaklicious/378-all-things-cendol-and-more', 'Cendol in a cup, beside Miami Beach.'),
    s('roticanai', 'Restoran Khaleel', 'ROTI CANAI', 'Lorong Sungai Emas, Batu Ferringhi', 'https://penang-traveltips.com/restoran-khaleel.htm', 'Nasi kandar chain, with many shops in Penang.'),
    s('ckt', 'Golden River', 'CHAR KOAY TEOW', 'Jalan Sungai Emas, Batu Ferringhi', CE('golden-river-char-koay-teow'), 'Can ask for duck egg. Closed on Monday.'),
  ],
};
// Every famous stop once, for the food guide.
export const PLACES = [...new Map(Object.values(STOPS).flat().map((q) => [q.id, q])).values()];

// All 79 Penang places in the Michelin Guide 2027. Names and awards: the official list as printed by AsiaOne and SAYS.
// [name, what, where]. An empty street means we could not confirm it, so the game does not guess.
export const GUIDE_YEAR = 2027;
export const AWARD = { star: 'One Michelin Star', bib: 'Bib Gourmand', sel: 'Michelin Selected' };
const MM = {
  star: [['Au Jardin', 'European', 'Hin Bus Depot, 125 Jalan Timah'], ["Auntie Gaik Lean's Old School Eatery", 'Nyonya', '1 Lebuh Bishop']],
  bib: [
    ['Awesome Char Koay Teow'], ['Bee Hwa Cafe'], ["Bibik's Kitchen", 'Nyonya', '73 Jalan Sri Bahari'], ['BM Cathay Pancake', 'Apam balik', '8 Jalan Aston, Bukit Mertajam'], ['BM Yam Rice', 'Teochew yam rice', '7 Jalan Murthy, Bukit Mertajam'],
    ['Bridge Street Prawn Noodle'], ['Communal Table by Gēn', 'Malaysian', '68 Lebuh Presgrave'], ['Duck Blood Curry Mee'], ['Ghee Lian'], ['Green House Prawn Mee & Loh Mee'], ['Hot Bowl White Curry Mee'],
    ["Ivy's Nyonya Cuisine", 'Nyonya', '100-104 Jalan Kedah'], ['Laksalicious'], ['Lemon Koay Teow Soup', "Koay teow th'ng", 'Butterworth'], ["Lum Lai Duck Meat Koay Teow Th'ng"], ['Ming Qin Charcoal Duck Egg Char Koay Teow', 'Char koay teow', '29 Jalan Betek, Bukit Mertajam'],
    ['Moh Teng Pheow Nyonya Koay'], ['My Own Café'], ['Neighbourwood', 'European', '3427 Jalan Kulim, Bukit Mertajam'], ['Penang Road Famous Jin Kor Char Kuey Teow'], ['Penang Road Famous Laksa'], ['Rasa Rasa', 'Nyonya', '59 Gat Lebuh Chulia'],
    ["Ravi's Famous Apom Manis"], ['Sardaarji', 'North Indian', '6 Lebuh China'], ['Serabai Istimewa'], ['Siam Road Char Koay Teow'], ['Sifu', 'Nyonya', '154 Jalan Pintal Tali'], ["Sister Yao's Char Koay Kak"], ['Super Star Koay Teow Soup'],
    ['Taman Bukit Curry Mee', 'Curry mee', 'Jalan Bukit Kecil, Bukit Mertajam'], ['Teksen', 'Chinese', '18 Lebuh Carnarvon'], ['Thara', 'Thai', '5 Lorong Prangin'], ['Wan Dao Tou Assam Laksa'], ["Winn's Cafe", 'Nyonya', '38 Jalan Cantonment'],
  ],
  sel: [
    ['888 Hokkien Mee'], ['Air Itam Duck Rice'], ['Air Itam Sister Curry Mee'], ['Ali Nasi Lemak Daun Pisang'], ['Bali Hai Seafood Market', 'Seafood', '90 Persiaran Gurney'], ['Bao Teck Tea House'], ['Bee See Heong', 'Chinese', '4166 Jalan Kampung Benggali, Butterworth'],
    ['Bite N Eat Dindigul Biriyani'], ['Blacklinen', 'Restaurant', 'The Millen, 55 Jalan Sultan Ahmad Shah'], ['Blanc', 'Restaurant', 'Macalister Mansion, 228 Jalan Macalister'], ['Ceki', 'Nyonya', '11-A Jalan Sri Bahari'], ["Christoph's", 'Austrian and German', '55 Lorong Stewart'],
    ['Curios-City', 'Restaurant', '164A-B Lebuh Victoria'], ['Deens Maju'], ['Du-An', 'Malaysian', 'Lebuh Pantai'], ['Fatty Loh Chicken Rice'], ['Feringgi Grill', 'Grill', 'Rasa Sayang Resort, Batu Ferringhi'], ['Firewood', 'Steak', '15 Jalan Masjid Kapitan Keling'],
    ['Flower Mulan', 'Nyonya', '266 Jalan Burma'], ['Fook Cheow Cafe'], ['Gēn', 'Modern Malaysian', '8 Gat Lebuh Gereja'], ['Goh Thew Chik Hainan Chicken Rice'], ['Hameediyah'], ['Jaloux', 'French', '24 Lebuh King'], ['Jawi House'], ['Jit Seng Hong Kong Roasted Duck Rice'],
    ['Kebaya Dining Room', 'Nyonya', '14A Lorong Stewart'], ['Khaosan', 'Modern Thai', '56 Lebuh Campbell'], ['La Vie', 'Restaurant', '139 Jalan Pintal Tali'], ['Lucky Hole', 'Restaurant', '23N Lebuh Pantai'], ['Mémoire', 'Tasting menu', '316 Lebuh Pantai'],
    ['Nyonya Willow', 'Nyonya', 'Arena Curve, Jalan Mahsuri, Bayan Lepas'], ['Penang Famous Samosa'], ['Peninsula House', 'Restaurant', 'India House, 25B Lebuh Pantai'], ['Pitt Street Koay Teow Soup'], ['Root House by Gēn', 'Chinese', '1926 Heritage Hotel'],
    ['RR Nyonya House', 'Nyonya', ''], ['Sambal', 'Malaysian', '300 Lebuh Pantai'], ['See Kong Ooi', 'Chinese', '27 Lebuh Noordin'], ['Sood by Chef Ton', 'Thai', '33 Lebuh Farquhar'], ['The Pinn', 'Restaurant', '58 Pengkalan Weld'], ['Tok Tok Mee Bamboo Noodle'], ['WhatSaeb Boat Noodles'],
  ],
};
// A place that is also a stop on the road takes its dish and street from there.
export const MICHELIN = Object.entries(MM).flatMap(([award, list]) => list.map(([name, what, where]) => { const q = PLACES.find((k) => k.place === name); if (q) q.award = award; return { name, award, what: what ?? FOODS[q.food].name, where: where ?? q.where, stop: q?.id || null, food: q?.food || null }; }));
