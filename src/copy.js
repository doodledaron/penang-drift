// Every in-game word. Penang Hokkien + Manglish + northern Malay + Chinese, mixed the way locals do.
// Meanings, sources and unverified items: docs/penang-lang.md
export const HABIT = {
  straddle: {
    name: 'Two Lane Tauke', zh: '一车两道',
    tell: "Sitting on the line. Go third lane.",
    calls: ["Lu ai one lane or two lanes?!", "Celaka! Two lanes also he want!", "Your grandfather road ah?!", "Wa pay road tax for two lanes!", "What line? Where got line!", "一个人霸两条路!"],
    dead: ["He take two lanes la.", "Third lane was empty ah.", "Aiyo, never see him meh?"],
  },
  decor: {
    name: 'Forever Blinker', zh: '灯归灯',
    tell: "Signal on, but he not turning. Ignore it.",
    calls: ['Ting tong! Signal boh off!', 'On since Butterworth liao!', 'Lu khi ta lok?! Turn or not?!', 'Wa m cai! It blinks by itself!', 'Tick tock tick tock tick tock', '灯是灯,车是车'],
    dead: ["Dont wait for him la.", "He forgot the signal on.", "That signal one cannot trust."],
  },
  wrong: {
    name: 'Signal Tipu', zh: '打左去右',
    tell: "Signal one side, go the other. Look at his nose.",
    calls: ['Signal left, khi right. Siao ah?', 'Tengah gi! Other side la!', 'Eh where your eyes ah?', 'Left, right, same same ma', 'My left or your left?', '打左去右,天才!'],
    dead: ["Look at the car, not the signal.", "He signal wrong side la.", "Eh where your eyes ah?"],
  },
  door: {
    name: 'Door Surprise', zh: '开门杀',
    tell: "Hazard on, door sure open. Go one lane away.",
    calls: ['One minute only! Buy kopi peng!', 'Celaka! Mm thang open door!', 'Eh where your eyes ah?', 'Wait ah, my tapau!', 'Hazard on, my parking liao', '开门也不看!'],
    dead: ["Kena door. Aiyo.", "He never look before open.", "Dont go so near la."],
  },
  follow: {
    name: 'Buy 1 Free 1', zh: '买一送一',
    tell: "One cut in, his friend also coming. Wait for both.",
    calls: ['Follow me, follow me!', 'Wait! Wa also ai come in!', 'Celaka! One more somemore!', 'He go, wa go!', 'Same family, one gap, ngam!', '跟紧一点!'],
    dead: ["Got one more behind him.", "Two cars la, not one.", "Aiyo, his friend also come."],
  },
  highbeam: {
    name: 'Disco Light Boss', zh: '后面闪灯',
    tell: "He flash you. Just let him go.",
    calls: ['Tepi! Tepi! Tepi!', 'Kancheong hamik?! Khi la!', 'Wa late for Hokkien mee!', 'Pek chek! My eyes!', 'Coay si lor ah, boss?!', '闪什么闪!'],
    dead: ["Let him go first la.", "He very rush one.", "Next time just tepi."],
  },
  nosig: {
    name: 'Surprise Masuk', zh: '突然切入',
    tell: "No signal. See his nose turn, then go behind him.",
    calls: ["Eh where your eyes ah?", "Celaka! Boh signal one!", "Lu co hamik?!", "Awat hang bawa macam ni?!", "Signal? Kiam siap, save bulb", "Mata letak mana?!", "我要进,你自己看"],
    dead: ["He just come in like that!", "No signal also he go.", "Watch his nose la."],
  },
  gostan: {
    name: 'Gostan Champion', zh: '倒车王',
    tell: "Hazard on, he reversing. Quick, change lane.",
    calls: ["Gostan! Gostan! Gostan!", "Coay si lor! Main road gostan!", "Ciak m tiok iok ah?!", "Miss the junction liao!", "Hazard on, eh sai la!", "Waze balu say turn!", "走过头了啦!"],
    dead: ["Kena gostan.", "He miss his junction la.", "Who reverse on main road?!"],
  },
  fake: {
    name: 'Fake You Ah', zh: '假动作',
    tell: "He come in a bit then stop. Fake one. Dont panic.",
    calls: ["Fake you ah! Kancheong hamik?", "Fake 9 you ah!", "I want to fake you!", "Sam pat! In or out?!", "Tiok chnae kia, boh?", "Coming... aiya, mai la", "Tipu saja!", "吓你一下而已"],
    dead: ["Fake you ah!", "Fake 9 you ah!", "He just want to fake you.", "You kancheong for what?", "吓你一下而已啦。"],
  },
  hog: {
    name: 'Kapcai Committee', zh: '两车开会',
    tell: "Two bikes chit chat. Go the empty lane, or horn (up).",
    calls: ["Ciak pa boh sai pang ah?!", "Ting! Ting! Ting! Roti man lai!", "Boh kalilo! 20 km/h only ah?!", "Papa, mama, two kids, one moto", "Gas tank at the back. Slowly ah", "Raincoat wear backwards, correct", "So last night ciak hamik?", "Your laksa getting cold, bang!", "Horn first la, then we tepi", "两个人开会啊?"],
    dead: ["Horn them la.", "The other lane empty what.", "They still talking ah."],
  },
  snake: {
    name: 'Longkang to Longkang', zh: '左飞右',
    tell: "Bikes cutting across. Stay in the middle.",
    calls: ["Coay si lor ah?!", "Celaka! Moto from ta lok?!", "Far left to far right, one shot!", "Food order late liao! Tepi!", "Gas tank coming! Mm thang horn!", "Raincoat flying like Superman", "Four people on one moto also fast", "Tumpang lalu, bang!", "My junction is on the right!", "借过借过!"],
    dead: ["Stay middle la.", "Moto come from nowhere!", "Aiyo, that moto fast."],
  },
  maybe: {
    name: 'Uncle Maybe', zh: '左右为难',
    tell: "He dont know where to go. Stay far, or horn (up).",
    calls: ["Hokkien mee or laksa ah?", "Uncle! Lu khi ta lok?!", "Wa pek chek liao! Choose!", "Left ah? Right ah?", "Tengah gi! Pick one la!", "Cincai la, anywhere also can", "去哪里好呢?"],
    dead: ["He also dont know where to go.", "Horn him la next time.", "Left or right also dont know."],
  },
  gas: {
    name: 'Full Speed Hero', zh: '就是不让',
    tell: "He wont let you in. Move once, he speed up. Then go behind.",
    calls: ["W plate? Lagi cannot!", "You want to come in? I speed up!", "Kiam siap! One gap also mai give", "You signal, wa speed. Fair", "Mana boleh! Wa first!", "Just now sleeping, now racing!", "你要进?我加油!"],
    dead: ["He wont let you in one.", "Go behind him la.", "See you signal, he speed up."],
  },
  insta: {
    name: 'Signal Sama Cut', zh: '灯到车到',
    tell: "Signal and cut same time. Go the lane he left.",
    calls: ["Wa signal liao, what!", "Tengah gi! Kek si lang!", "Pek chek! Signal, cut, same time!", "One blink enough la", "Kurang sabar punya driver!", "有打灯啊!"],
    dead: ["Signal and cut same time!", "So fast, how to see?", "灯一亮他就进来了。"],
  },
  block: {
    name: 'Boh Kalilo Driver', zh: '慢慢走',
    tell: "Slow driver. Just change lane.",
    calls: ["Boh kalilo! Move la!", "One minute only, buy kopi peng", "Wa pek chek! Khi la!", "Finding parking, tan!", "Kancheong hamik?", "Phone number on dashboard, call la", "赶什么?"],
    dead: ["So big also you hit.", "Change lane la.", "He slow only what."],
  },
  proper: {
    name: 'Rare Species', zh: '稀有动物',
    tell: "Wah, he really signal and turn. Go the lane he left.",
    calls: ["Tiok chnae kia! He signal!", "Wah! Got signal! Real one!", "Kam siah lu ce ce!", "Quick, take photo!", "Buy 4D! His number plate!", "有人打灯!真的!"],
    dead: ["He signal properly already!", "Good driver also you hit.", "Aiyo, poor thing."],
  },
  double: {
    name: '5 Minutes Only', zh: '双重泊车',
    tell: "Double park. He not moving. Change lane.",
    calls: ['5 minutes only, boss!', 'Hazard on, means legal liao!', 'Havent tapau gok! Wait ah!', 'Queue so long, blame the laksa!', 'I can see my car from here, ok?', 'Number on dashboard, call la!', '五分钟而已啦!'],
    dead: ["He park there la.", "Hazard on, never see ah?", "5 minutes only, he say."],
  },
  cross: {
    name: 'Magic Hand', zh: '举手就过',
    tell: "Hand up, sure cross. Brake (swipe down) or go behind.",
    calls: ['Tan ah! Wa walk first!', 'Hand up already, you stop la!', 'My hand is the traffic light!', 'Zebra crossing? Too far la!', 'Slowly, slowly, laksa in hand!', 'Brek! Brek! Good boy.', '手举了,你要停!'],
    dead: ["Stop for people la!", "Brake! Swipe down!", "Go behind them, not in front."],
  },
  stroll: { // not in the licence book: they are not drivers
    name: 'Holiday Walkers', zh: '游客走马路',
    tell: "Tour group on the road. Change lane.",
    calls: [],
    dead: ["Got people walking la!", "See the yellow flag?", "Tourist also you langgar!"],
  },
  fly: { // a rider lying flat, cutting across all the lanes
    name: 'Flying Moto', zh: '飞车',
    tell: "Hear the engine, he coming across. Go the empty lane.",
    calls: [],
    dead: ["That moto fly one!", "Hear the engine, then look la.", "Aiyo, he come from the side."],
  },
};

// you hit someone crossing: they sit up scolding, unhurt, and the police arrive. {name} works here too.
export const POLICE = {
  title: 'WASTED!',
  lines: ["Never see the hand ah, {name}?", "Trip finish liao.", "Now you walk la.", "They ok. You not ok.", "Next time brake la."],
  officer: ["Stop there. Engine off.", "Lesen mana? IC mana?", "Never see the hand ah?", "Don't know how to use brake?", "You bought your license isit?"],
  walker: ["Hey! We are walking here!", "Oh my god, my hat!", "Where is the mural?", "Is this normal here?!", "Watch out!"],
  walkerLines: ["Tourist also you langgar, {name}?", "Never see the flag ah?", "They ok. You not ok.", "Next time change lane la."],
  person: ["Oi! My hand up already!", "KNN where are your eyes?!", "Eh where your eyes ah?", "Lu siao ah?!"],
  fly: ["Oi! Never see me ah?!", "My motor! Aiyo!", "Eh where your eyes ah?", "I so fast also you langgar!", "My new exhaust!"],
  flyLines: ["Moto also you langgar, {name}?", "Never hear the engine ah?", "He ok. You not ok.", "Next time let him go first la."],
};

export const UNCLE = {
  start: ["Oi! Lu ki ta lok?!", "W plate one! Confirm beh sai eh!", "Guai lan ah you! Don't run!", "Ci la ka! Don't run ah you!"],
  bump: ["Lu siao ah?!", "Bak ciu kena sai??", "KNN! See properly leh", "Gai lahh", "Wa beh tahan liao!", "Lu zo ha mik???", "See properly leh open your eyes big big!", "One more time confirm si liao!"],
  caught: ["Gai liao la lu!", "Boh dua boh she!", "My kopi all spill! You pay!", "Beh zao liao la lu!", "Sorry also dont know how to say?", "Finally catch you!", "Still run ah?"],
};

export const LINES = {
  // at a junction, at most once per kind per trip
  turn: { round: ["Roundabout! Pusing pusing!"], turn: ["Turn here ah!"], hairpin: ["Wah, big corner!"] },
  // you never turned and drove straight into the barrier
  wall: ["Aiyo, the wall!", "Alamak, never turn!"], wallEnd: ["Road turn, you never turn, {name}?", "So big arrow also never see?", "Wall also you langgar!"],
  read: ["Wah, steady!", "Certified Penang Lang!", "Shiok!", "Eh sai! Eh sai!", "Walao eh KNN!", "Still Eh Sai gok!", "Pannai lah you", "Gai lah Penang Lang…", "Sap Sap Sui!", "Zhun Zhun nia walao!"],
  rough: ["Aiyo, this road!", "Beh tahan!", "Slow slow la!", "KNN the road beh sai eh", "My kopi spill liao!"],
  kopi: ["Kopi-o kau! Awake liao!", "Wah, this kopi strong!", "Kopi power!", "Kopi peng! Shiok!", "一杯咖啡乌,醒了!"],
  // energy under 30
  low: ["Havent eat gok, bo lat la!", "So hungry!", "Hand shaking liao!", "Tolong la, jiak peng seng…", "Cannot tahan liao! Eat first!", "Find food la!", "Stomach making noise liao lohh..."],
  // just ate at a famous stall
  food: ["Ho Jiak! Gia!", "Shiok!", "Penang wan better!", "Jiak Pa Liao! Gia!", "So nice!", "Thank you, boss!", "Next time come again!", "OK, go go go!"],
  // drove past a famous stall
  skipfood: ["Aiyo, the food!", "Eh, never stop ah?", "Food behind liao!", "I hungry la!", "Havent eat gok!"],
  // must eat now or the energy finishes before the destination
  hungry: ["Must eat now!", "Stop and eat first!", "So hungry liao!", "Eat first, {name}!", "Keep left, go eat!"],
  // many coins in a row
  coins: ["Wah, so many coins!", "Shiok, coins!", "Take all, take all!", "Huat ah!"],
  // coins count double after eating
  rush: ["Coins x2! Faster!", "Double coins liao!", "Huat ah! Coins x2!"],
  bought: ["Wah, new car!", "Cin sui!", "Eh sai! Gia!", "Huat ah!"],
  broke: ["Aiyo, {n} more coins!", "{n} more coins only!", "Havent enough coins gok."],
  gostan: ["Gostan! Gostan!", "Paiseh! Paiseh!", "Aiyo, sorry sorry!", "Reverse first!", "Never see, never see..."],
  idle: ["I havent eat gok.", "Lu jiak ba buey?", "Go where today?", "Bridge sure jam.", "Eat laksa or not?", "Dont need signal la.", "Later double park only.", "Ting! Ting! Roti man lai!", "Raining or not?", "Faster la, I hungry.", "Hokkien mee also can.", "Lim kopi seng!", "In real life please signal ah."],
  stage: ["New road liao!", "Sit tight ah!", "Sure no parking here.", "换条路了!", "Gia! Sambung!"],
  siao: ["SIAO LIAO!!!", "No need brake!", "Go go go!", "Gila laju!", "癫了癫了!", "Lu siao ah!", "Thau hong!"],
  // survived a big traffic set piece
  set: ["Settle!", "Wah, so many also can!", "Eh sai! Penang lang liao!", "Not even one scratch!", "Phew! Kam sia!", "Ho cai everything's good!"],
  // every 10 clean dodges in a row
  streak: ["Penang wan better!", "Ten already! Shiok!", "Ngam ngam!", "Sifu ah you?", "Boh scratch!", "稳!"],
  // a motorbike squeezes past you
  moto: ["Tepi sikit, boss!", "Wah, so near!", "Eh, my side mirror!", "So many moto!", "Food rider coming!", "Paiseh ah, boss!", "Ngam ngam!", "借过,谢谢!"],
  traffic: {
    bicycle: ["Ting! Ting! Roti man lai!", "Slowly la, uncle cycling.", "Eh, bicycle!", "Tourist cycling again."],
    trishaw: ["Trishaw in front!", "Uncle, slowly slowly!", "Wah, got music!", "Tourist take photo."],
    bus: ["Bus lai liao! Tepi!", "Big bus!", "Let the bus go first.", "Bus stop again."],
    lorry: ["Durian lorry!", "Wah, the smell!", "Lorry very slow la.", "Careful, lorry!"],
    van: ["Van park here again!", "Hazard on again.", "Delivery van la.", "Eh, move la!"],
    moto: ["Wah, 4 people one moto!", "Gas tank uncle!", "Food rider!", "Eh, moto!", "Uncle so slow."],
  },
  // you used your blinker
  signal: ["Wah, you signal!", "Havent turn gok, already signal?!", "Signal for what?", "You outstation ah?", "Eh, your light spoil ah?", "So polite!", "Awat hang bagi signal?!", "有人打灯!"],
  // you signalled, nobody else does
  nosignalback: ["You signal, he speed up.", "Nobody signal here la.", "He see also he mai give.", "Only you signal."],
  // extras: free to use anywhere
  close: ["Wah, so near!", "Tiok chnae kia!", "Ngam ngam!", "Fuh! Nearly!"],
  scold: ['Siao ah?!', 'Sort ah?!', 'Celaka!', 'Tak nampak ka?!', 'Ting tong!', 'Bodoh punya driver!', 'What the PONNNN!', 'Mata letak mana?!', 'Ciak m tiok iok ah?!', 'Wa pek chek liao!'],
  rain: ["Rain liao!", "Sure jam now.", "Aiyo, my laundry!"],
  jam: ["Jam again. Boh pien.", "Pek chek! Boh kalilo!", "Move la!", "So long already!"],
  kl: ["W plate!", "KL lang ah?", "Follow GPS sure lost.", "Dont let him in!"],
  // a whole area reached, so the next one opens
  area: ["Wah, can go further liao!", "Next side, gia!", "Eh sai! New area!", "Huat ah! New road!"],
};

export const UI = {
  title: 'Penang Drift', sub: 'Drive until u siao!',
  play: 'Gia!', again: 'Try again la', next: 'Next trip', menu: 'Go home', paused: 'Kopi break', mapdata: 'Map data © OpenStreetMap contributors', resume: 'Sambung',
  nameTitle: 'Lu eh name?', namePick: 'Pick one', nameType: 'Or type your own', nameOk: 'OK can', nameChange: 'Change name',
  chooseWho: 'Who is driving?', customise: 'Customise', skin: 'Skin', hair: 'Hair', top: 'Top', color: 'Colour', bottom: 'Bottom', extra: 'Extra',
  map: 'Penang map', level: 'Level', surprise: 'Surprise me', skip: 'Skip', lockedPlace: 'Reach {place} first', opened: 'New place open:', signalLeft: 'Signal left', signalRight: 'Signal right',
  places: 'Places', placeNew: 'New place!', placeLocked: 'Havent reach gok', tripTo: 'Trip to', from: 'From Penang Bridge', toGo: 'to go', arrived: 'Reached liao!', failed: 'Havent arrive gok!',
  energy: 'Energy', lowEnergy: 'Havent eat gok!', extraHealth: 'Extra health', foodAhead: '{food} in {m} m. Keep left!', eaten: 'Eaten', tasted: 'Food tasted', tastedNone: 'Havent taste gok', eating: 'Tan ah, tapau...', boosters: 'Boosters', time: 'Time', hits: 'Hits', best: 'Best time', newBest: 'Fastest so far!', trips: 'Trips', wins: 'Arrived', reached: 'You got this far',
  habits: 'Driver types', garage: 'Cars', newHabit: 'New siao driver!', distance: 'Distance', metres: 'metres', reads: 'dodged', signals: 'signals',
  uncle: 'Uncle chasing!', crash: 'Kena liao!', kopi: '读心术', shield: 'Shield',
  locked: 'Havent gok', use: 'Drive this', using: 'Driving',
  coins: 'coins', purse: 'Your coins', buy: 'Buy', need: '{n} more', yours: 'Yours', newCar: 'New car!', prevCar: 'Previous car', nextCar: 'Next car', health: 'Health', tummy: 'Tummy', coinBar: 'Coins', tough: 'Tough',
  picked: 'Picked', bonus: 'Bonus', moreFor: '{n} more for {car}', canBuy: 'Can buy {car} liao!', allCars: 'All cars are yours liao!',
  eatNow: 'Eat now or cannot reach!', eatSoon: 'Go and eat first!', keepLeft: 'Keep left', energyLeft: 'Energy left: {n} s', hungry: 'Hungry!', full: 'Full', secs: '{n} s', noEnergy: 'No energy', noEnergyTell: 'Energy finish liao. See food, keep left and eat.',
  turnLeft: 'Turn left!', turnRight: 'Turn right!', turnOk: 'OK!', turnTouch: 'Swipe', turnKeys: 'Press', teachTurnTouch: 'See the arrow, swipe that way. Never turn, langgar wall!', teachTurnKeys: 'See the arrow, press that way. Never turn, langgar wall!',
  wallName: 'Never turn', wallZh: '忘了转弯', wallTell: 'Big arrow come out, swipe that way before the corner.',
  caughtName: 'Uncle caught you', caughtZh: '被抓到了', caughtTell: 'First hit, he chase. Hit again while he chasing, finish liao.', caughtStart: 'When you start he is right behind you. Hit one car, finish liao.', done: 'Settle!',
  sound: 'Sound', mute: 'Quiet', stage: 'Now at', back: 'Back', practise: 'Practise', notMet: 'Havent meet this one gok.',
  helpTouch: 'Swipe left / right: change lane. Swipe up or tap: HORN! Swipe down: brake.',
  helpKeys: 'Left / right: change lane. Up or Space: HORN! Down: brake.',
  swipe: 'Swipe left / right to change lane', horn: 'Swipe up: HORN!', brake: 'Swipe down: BRAKE!',
  loading: 'Finding parking...', rotate: 'Turn your phone upright la',
  // words that used to sit in the screen code
  tileDrivers: 'Drivers', tileFood: 'Food', character: 'Character', mapTitle: 'Where to?', go: 'Gia!', replay: 'Drive again', base: 'Base', startPin: 'START',
  placesWord: 'places', firstUp: 'First: {place}', nextUp: 'Next: {place}', allReached: 'All places reached!',
  morning: 'Morning', noon: 'Noon', evening: 'Evening', night: 'Night',
  exHealth: '+{n}% health', exCrash: 'Crash hurts {n} less', exHungry: 'Hungry {n} slower', exCoins: '{n} more coins', exRough: 'Bumpy road OK', exBoost: 'Boosters {n} longer',
  plusEnergy: '+{n} energy', noEnergyZh: 'Bo lat', practiseThis: 'Practise this one', practiceDone: 'Practice done!',
  helpSignalTouch: 'Food button: use your power. Arrow buttons: signal, up to you.', helpSignalKeys: 'Q: use your food power. Z / C: signal, up to you.',
  teachMoveTouch: 'Swipe left or right to change lane', teachMoveKeys: 'Left or right arrow to change lane', teachHornTouch: 'Tap the horn, or tap the road', teachHornKeys: 'Up arrow or Space to horn', hornName: 'Horn', powerTouch: 'Tap to use!', powerKeys: 'Press Q!', superTouch: 'Super horn! Tap it, everybody tepi!', superKeys: 'Super horn! Press Space, everybody tepi!', teachBrakeTouch: 'Swipe down to brek', teachBrakeKeys: 'Down arrow to brek',
  foodTitle: 'Penang food guide', foodCount: 'You ate at {n} of {all} famous stops. {m} of them are Michelin places.', foodOld: 'Old favourites', ateIt: 'Eaten', onRoad: 'On the road',
  foodNote: 'From the Michelin Guide {year} list for Penang. This game is not connected to Michelin. Check opening days before you go.',
  stuck: 'Aiyo, the game stuck. Reload the page. Your places are saved.', reload: 'Reload', noWebgl: 'This browser has no WebGL, so the 3D game cannot run. Try Chrome or Safari.',
  // areas on the map
  nextUpArea: 'Next: {place}, {area}', mapFrom: 'From {place}', mapIsland: 'Island', mapPickArea: 'Which area?', mapAreaLocked: 'Finish {area} first', mapHere: 'You are here', mapLocked: 'Locked', mapReached: 'Reached', mapAreaDone: 'All reached liao!', placesReached: '{n} of {all} places reached',
  newArea: 'New area open!', areaFinished: '{area} finish liao!',
};

// shorter place names for the bar at the top while driving
export const SHORT = { mural: 'Armenian Murals', kapitan: 'Kapitan Keling', chendul: 'Penang Rd Cendol', bluemansion: 'Blue Mansion', ckt: 'Chulia Stalls', peranakan: 'Peranakan', clocktower: 'Clock Tower', chowrasta: 'Chowrasta', queensbay: 'Queensbay', sampoh: 'Sam Poh Temple', warmuseum: 'War Museum', botanic: 'Botanic Gardens', watchaya: 'Wat Chaiya', burmese: 'Burmese Temple', tikus: 'Pulau Tikus', floatmosque: 'Floating Mosque', spicegarden: 'Spice Garden', tbahang: 'Teluk Bahang', entopia: 'Entopia', natpark: 'National Park', balikpulau: 'Balik Pulau', paddy: 'Paddy Fields', pasirpanjang: 'Pasir Panjang' };

// what you can wear (ids: characters.js LOOK)
export const OPTION = {
  slim: 'Slim', round: 'Round', petite: 'Petite', sturdy: 'Sturdy',
  short: 'Short', spiky: 'Spiky', wavy: 'Wavy', bob: 'Bob', long: 'Long', ponytail: 'Ponytail', braid: 'Braid', bun: 'Bun', perm: 'Perm', greyshort: 'Greyshort', greybun: 'Greybun', bald: 'Bald', greybald: 'Greybald', tudung: 'Tudung', songkok: 'Songkok', kopiah: 'Kopiah', turban: 'Turban', cap: 'Cap', strawhat: 'Strawhat',
  tee: 'Tee', singlet: 'Singlet', polo: 'Polo', stripe: 'Stripe', jersey: 'Jersey', batik: 'Batik', bajumelayu: 'Baju Melayu', bajukurung: 'Baju Kurung', kebaya: 'Kebaya', cheongsam: 'Cheongsam', saree: 'Saree', kurta: 'Kurta', office: 'Office', uniform: 'Uniform', hoodie: 'Hoodie', apron: 'Apron',
  shorts: 'Shorts', jeans: 'Jeans', slacks: 'Slacks', sarong: 'Sarong', skirt: 'Skirt', track: 'Track',
  none: 'None', glasses: 'Glasses', sunglasses: 'Sunglasses', moustache: 'Moustache', lanyard: 'Lanyard', backpack: 'Backpack', camera: 'Camera', towel: 'Towel', teh: 'Teh', pasar: 'Pasar', flower: 'Flower',
};

export const STAGE = {
  armenian: { name: 'Lebuh Armenian', en: 'Armenian Street', zh: '本头公巷', line: 'Everybody take photo here.' },
  pantai: { name: 'Lebuh Pantai', en: 'Beach Street', zh: '土库街', line: 'Beach Street, but no beach.' },
  weld: { name: 'Pengkalan Weld', en: 'Weld Quay', zh: '海墘', line: 'The ferry is just there.' },
  bridge: { name: 'Jambatan Pulau Pinang', en: 'Penang Bridge', zh: '槟威大桥', line: 'Welcome to Penang!' },
  penang: { name: 'Jalan Penang', en: 'Penang Road', zh: '槟榔律', line: 'Cendol queue so long.' },
  chulia: { name: 'Lebuh Chulia', en: 'Chulia Street', zh: '牛干冬', line: 'Backpacker everywhere.' },
  gurney: { name: 'Persiaran Gurney', en: 'Gurney Drive', zh: '新关仔角', line: 'Sure got double park.' },
  airitam: { name: 'Jalan Air Itam', en: 'Air Itam Road', zh: '亚依淡', line: 'Kek Lok Si this way.' },
  bayan: { name: 'Jalan Sultan Azlan Shah', en: 'Bayan Lepas', zh: '峇六拜', line: 'Factory bus everywhere.' },
  hill: { name: 'Jalan Stesen Bukit Bendera', en: 'Penang Hill', zh: '升旗山', line: 'Going up the hill side.' },
  ferringhi: { name: 'Jalan Batu Ferringhi', en: 'Batu Ferringhi', zh: '峇都丁宜', line: 'So many bends. Slowly.' },
  balik: { name: 'Jalan Balik Pulau', en: 'Balik Pulau', zh: '浮罗山背', line: 'Kampung road liao.' },
};

export const SHOPS = {
  armenian: [
    { sign: 'KOPITIAM', zh: '咖啡店', kind: 'kopi' }, { sign: 'KEDAI BASIKAL', zh: '脚车店', kind: 'open' },
    { sign: 'TAU SAR PNEAH', zh: '豆沙饼', kind: 'open' }, { sign: 'BATIK & KRAF', zh: '峇迪', kind: 'door' },
    { sign: 'KEDAI COLOK', zh: '神香店', kind: 'open' }, { sign: 'POSKAD', zh: '明信片', kind: 'roll' },
  ],
  pantai: [
    { sign: 'PEJABAT KAPAL', zh: '船务', kind: 'door' }, { sign: 'PERCETAKAN', zh: '印务馆', kind: 'roll' },
    { sign: 'UBAT CINA', zh: '药材店', kind: 'open' }, { sign: 'KEDAI JAM', zh: '钟表行', kind: 'door' },
    { sign: 'NASI KANDAR', zh: '扁担饭', kind: 'kopi' }, { sign: 'KEDAI COP', zh: '刻印', kind: 'roll' },
  ],
  weld: [
    { sign: 'IKAN MASIN', zh: '咸鱼', kind: 'open' }, { sign: 'TALI & JALA', zh: '绳网', kind: 'roll' },
    { sign: "KOAY TEOW TH'NG", zh: '粿条汤', kind: 'kopi' }, { sign: 'AIS BATU', zh: '冰块', kind: 'roll' },
    { sign: 'BESI & PAKU', zh: '五金', kind: 'open' }, { sign: 'STOR BERAS', zh: '米粮', kind: 'roll' },
  ],
  gurney: [
    { sign: 'PASEMBUR', zh: '青鱼', kind: 'open' }, { sign: 'KOPITIAM', zh: '咖啡店', kind: 'kopi' },
    { sign: 'IKAN BAKAR', zh: '烧鱼', kind: 'open' }, { sign: 'JUS BUAH', zh: '果汁', kind: 'open' },
    { sign: 'KLINIK GIGI', zh: '牙科', kind: 'door' }, { sign: 'LOR BAK', zh: '卤肉', kind: 'kopi' },
  ],
  airitam: [
    { sign: 'ASAM LAKSA', zh: '亚参叻沙', kind: 'kopi' }, { sign: 'BUAH-BUAHAN', zh: '水果', kind: 'open' },
    { sign: 'KEDAI RUNCIT', zh: '杂货', kind: 'open' }, { sign: 'BUNGA SEGAR', zh: '鲜花', kind: 'open' },
    { sign: 'TAYAR & BRAKE', zh: '轮胎', kind: 'roll' }, { sign: 'UBAT CINA', zh: '药材店', kind: 'door' },
  ],
  penang: [
    { sign: 'CHENDOL', zh: '煎蕊', kind: 'open' }, { sign: 'ASAM LAKSA', zh: '亚参叻沙', kind: 'kopi' },
    { sign: 'JERUK PALA', zh: '豆蔻', kind: 'open' }, { sign: 'KEDAI KASUT', zh: '鞋店', kind: 'open' },
    { sign: 'KEDAI EMAS', zh: '金铺', kind: 'door' }, { sign: 'KEDAI KAIN', zh: '布庄', kind: 'open' },
  ],
  chulia: [
    { sign: 'WANTAN MEE', zh: '云吞面', kind: 'kopi' }, { sign: 'BUKU LAMA', zh: '旧书店', kind: 'open' },
    { sign: 'BILIK MURAH', zh: '旅社', kind: 'door' }, { sign: 'SEWA MOTOSIKAL', zh: '租摩哆', kind: 'open' },
    { sign: 'CHAR KOAY TEOW', zh: '炒粿条', kind: 'kopi' }, { sign: 'KEDAI GUNTING', zh: '理发店', kind: 'roll' },
  ],
};

// 12 locals. look words: top tee polo singlet batik kurung melayu kebaya saree kurta jersey uniform office;
// hair short bald side perm bun long ponytail tudung songkok; bottom shorts trousers jeans sarong skirt;
// extra slippers glasses cap towel moustache bag none; skin 0 (light) to 4 (deep).
const C = (id, name, zh, community, age, line, look) => ({ id, name, ...(zh && { zh }), community, age, line, look });
export const CAST = [
  C('ahkao', 'Ah Kao', '阿九', 'chinese', 66, 'Knows all the back lanes.', { base: 'slim', skin: 'honey', hair: 'greyshort', top: 'singlet', color: 'white', bottom: 'shorts', extra: 'towel' }),
  C('ahhock', 'Ah Hock', '阿福', 'chinese', 48, 'Always on the phone.', { base: 'round', skin: 'honey', hair: 'short', top: 'polo', color: 'tomato', bottom: 'shorts', extra: 'glasses' }),
  C('alim', 'Alim', '', 'malay', 27, 'Sings the same song every day.', { base: 'slim', skin: 'tan', hair: 'cap', top: 'tee', color: 'sky', bottom: 'jeans', extra: 'none' }),
  C('geok', 'Auntie Geok', '玉姨', 'peranakan', 63, 'Going to a wedding. Late already.', { base: 'petite', skin: 'light', hair: 'bun', top: 'kebaya', color: 'pink', bottom: 'sarong', extra: 'flower' }),
  C('jiahui', 'Jia Hui', '嘉慧', 'chinese', 19, 'Just got her P.', { base: 'petite', skin: 'light', hair: 'ponytail', top: 'hoodie', color: 'yellow', bottom: 'shorts', extra: 'teh' }),
  C('azlan', 'Azlan', '', 'malay', 39, 'Rushing home for the match.', { base: 'sturdy', skin: 'brown', hair: 'short', top: 'jersey', color: 'blue', bottom: 'jeans', extra: 'none' }),
  C('kakyah', 'Kak Yah', '', 'malay', 54, 'Going market. Dont block her.', { base: 'round', skin: 'tan', hair: 'tudung', top: 'bajukurung', color: 'purple', bottom: 'skirt', extra: 'pasar' }),
  C('nurul', 'Nurul', '', 'malay', 24, 'Sings in the car, very loud.', { base: 'petite', skin: 'tan', hair: 'tudung', top: 'hoodie', color: 'teal', bottom: 'jeans', extra: 'glasses' }),
  C('muthu', 'Muthu', '', 'tamil', 57, 'Driving 35 years already.', { base: 'sturdy', skin: 'deep', hair: 'short', top: 'office', color: 'white', bottom: 'slacks', extra: 'moustache' }),
  C('devi', 'Devi', '', 'tamil', 33, 'Can park anywhere.', { base: 'slim', skin: 'deep', hair: 'braid', top: 'kurta', color: 'orange', bottom: 'slacks', extra: 'flower' }),
  C('shaik', 'Shaik', '', 'jawi-peranakan', 42, 'Always say got shortcut.', { base: 'round', skin: 'brown', hair: 'short', top: 'batik', color: 'green', bottom: 'slacks', extra: 'glasses' }),
  C('sandra', 'Sandra', '', 'eurasian', 46, 'Very nice, until you cut her.', { base: 'slim', skin: 'honey', hair: 'perm', top: 'office', color: 'maroon', bottom: 'skirt', extra: 'lanyard' }),
];
export const NAMES = CAST.map((c) => c.name);

// Difficulty words on the map.
export const TIER = {
  easy: { name: 'Easy', sub: 'Sap sap seoi.' },
  mid: { name: 'Medium', sub: 'Drink kopi first.' },
  hard: { name: 'Hard', sub: 'Sure pek chek.' },
  siao: { name: 'Very hard', sub: 'Siao liao.' },
};

// Where the trip ends (ids and order live in levels.js). sign = big board at the place, why = why go now.
export const DEST = {
  chewjetty: {
    name: 'Chew Jetty', zh: '姓周桥', sign: 'CHEW JETTY',
    why: "Ah Ma cook dinner already. Faster leh!",
    arrive: ["Ah Ma: Lu jiak ba buey?", "Ah Ma: So late ah! lai, lu zeh diao!", "Wah, sea breeze. Shiok!"],
  },
  clocktower: {
    name: 'Jubilee Clock Tower', zh: '大钟楼', sign: 'CLOCK TOWER',
    why: "You say 5 minutes one. Now one hour already!",
    arrive: ["Friend: I also just reach.", "Late a bit only la.", "Reach liao! Take photo!"],
  },
  cornwallis: {
    name: 'Fort Cornwallis', zh: '康华丽堡', sign: 'FORT CORNWALLIS',
    why: "Friend from KL want to see the fort.",
    arrive: ["Quick, take photo of the cannon!", "Wahh finally gao liao…", "So hot! Find shade first."],
  },
  peranakan: {
    name: 'Peranakan Mansion', zh: '侨生博物馆', sign: 'PINANG PERANAKAN',
    why: "Go see see how's Nyonya's house bah!",
    arrive: ["Wah SUI LAH", "Ngam ngam 4 o clock!", "Quick, everybody waiting!"],
  },
  mural: {
    name: 'Armenian Street Murals', zh: '姐弟共骑', sign: 'BICYCLE MURAL',
    why: "KL cousin want to take photo.",
    arrive: ["Wahh finally gao liao…", "Wahh finally gao liao…", "OK, now can jiak pui liao"],
  },
  khookongsi: {
    name: 'Khoo Kongsi', zh: '邱公司', sign: 'KHOO KONGSI',
    why: "Family gathering. All 40 cousins coming!",
    arrive: ["Wah, aneh zeh lang ehh..", "Uncle: You park where?", "Cousin: Finally you come!"],
  },
  kapitan: {
    name: 'Kapitan Keling Mosque', zh: '甲必丹吉宁清真寺', sign: 'KAPITAN KELING',
    why: "Pick up friend's Pak Long.",
    arrive: ["Pak Long: Awat lambat? Jem ka?", "Pak Long: OK, balik.", "Pak Long in the car liao."],
  },
  chowrasta: {
    name: 'Chowrasta Market', zh: '巴刹', sign: 'CHOWRASTA',
    why: "Family want jeruk pala.",
    arrive: ["Buy two packet la.", "Kui lui?", "Auntie: Try first, try first!"],
  },
  chendul: {
    name: 'Penang Road Cendol', zh: '煎蕊', sign: 'CENDOL',
    why: "So hot! Go drink cendol.",
    arrive: ["Faster drink, ice melting liao!", "Wah, the queue!", "Shiok! One more bowl!"],
  },
  komtar: {
    name: 'KOMTAR', zh: '光大', sign: 'KOMTAR',
    why: "Renew IC. Counter closing soon!",
    arrive: ["Take number first!", "Wah, so many people.", "Made it! Counter still open!"],
  },
  bluemansion: {
    name: 'Cheong Fatt Tze Mansion', zh: '张弼士故居', sign: 'BLUE MANSION',
    why: "The tour starting soon. Run!",
    arrive: ["Ngam ngam, tour just started!", "Wah, so blue!", "Sui lah!!!"],
  },
  ckt: {
    name: 'Lebuh Chulia Night Stalls', zh: '牛干冬小贩', sign: 'CHAR KOAY TEOW',
    why: "Char koay teow finishing soon!",
    arrive: ["Uncle: Last plate, lucky you!", "Ho Jiak!", "Uncle: Add egg or not?"],
  },
  gurney: {
    name: 'Gurney Drive', zh: '新关仔角', sign: 'GURNEY DRIVE',
    why: "Friends all there already.",
    arrive: ["Park liao! Find table first.", "Order pasembur, laksa, everything!", "Wah, so many people!"],
  },
  keklok: {
    name: 'Kek Lok Si', zh: '极乐寺', sign: 'KEK LOK SI',
    why: "Send neighbour Ah Ma up there.",
    arrive: ["Ah Ma: Kam sia ah!", "Reach the top liao!", "Later we jiak laksa!"],
  },
  hill: {
    name: 'Penang Hill', zh: '升旗山', sign: 'PENANG HILL',
    why: "Last train soon. Faster!",
    arrive: ["Catch the train liao!", "Wah, so cold up here!", "Cold leh bring jacket or not?"],
  },
  ferringhi: {
    name: 'Batu Ferringhi', zh: '峇都丁宜', sign: 'BATU FERRINGHI',
    why: "Go beach! Very far ah.",
    arrive: ["Finally! So far!", "Wah, the sea!", "Sien loh later need drive back again"],
  },
  queensbay: {
    name: "Queensbay Waterfront", zh: '皇后湾', sign: 'QUEENSBAY',
    why: "Friend waiting by the sea liao faster leh!",
    arrive: ["Friend: Finally! I wait so long.", "Wah, so windy!", "Can see the bridge from here!"],
  },
  snaketemple: {
    name: "Snake Temple", zh: '蛇庙', sign: 'SNAKE TEMPLE',
    why: "Ah Ma want to go and pray.",
    arrive: ["Wah, real snake!", "Ah Ma: Dont touch ah!", "I stand far far, can or not?"],
  },
  airport: {
    name: "Penang Airport", zh: '槟城国际机场', sign: 'PENANG AIRPORT',
    why: "Pick up cousin. Landed already!",
    arrive: ["Cousin: I wait one hour already!", "Aiyo, so many bags!", "Cousin: jiak first!"],
  },
  sampoh: {
    name: "Sam Poh Footprint Temple", zh: '三宝宫', sign: 'SAM POH TEMPLE',
    why: "Ah Kong want to see the big footprint.",
    arrive: ["Wah, the foot so big!", "Ah Kong: Come, pray first.", "The sea just there."],
  },
  warmuseum: {
    name: "Penang War Museum", zh: '战争博物馆', sign: 'WAR MUSEUM',
    why: "Nephew want to see the old fort.",
    arrive: ["Nephew: I not scared!", "So quiet here...", "Nephew: You go in first."],
  },
  suffolk: {
    name: "Suffolk House", zh: '瑟福屋', sign: 'SUFFOLK HOUSE',
    why: "Auntie birthday. The cake is in your car!",
    arrive: ["Auntie: Where is my cake?", "Wah, this house so big!", "Auntie: Come, sit, drink tea."],
  },
  botanic: {
    name: "Penang Botanic Gardens", zh: '槟城植物园', sign: 'BOTANIC GARDENS',
    why: "Papa want to walk. He there already.",
    arrive: ["Papa: Come, two rounds!", "Careful, got monkey!", "Wah, so green!"],
  },
  watchaya: {
    name: "Wat Chaiyamangalaram", zh: '卧佛寺', sign: 'WAT CHAIYAMANGALARAM',
    why: "Ah Ma want to see the big Buddha.",
    arrive: ["Wah, so big!", "Shoes off first.", "Ah Ma: Dont talk so loud."],
  },
  burmese: {
    name: "Dhammikarama Burmese Temple", zh: '缅佛寺', sign: 'BURMESE TEMPLE',
    why: "Ah Ma want to go this one also.",
    arrive: ["Shoes off again ah.", "Wah, the Buddha so tall!", "Ah Ma: Nice or not?"],
  },
  tikus: {
    name: "Pulau Tikus Market", zh: '浮罗池滑巴刹', sign: 'PULAU TIKUS',
    why: "Mama forgot to buy fish.",
    arrive: ["Auntie: Fish finish liao!", "Mama: Buy vegetable also.", "Aiyo, where to park?"],
  },
  floatmosque: {
    name: "Tanjung Bungah Floating Mosque", zh: '水上清真寺', sign: 'MASJID TERAPUNG',
    why: "Send Pak Cik for prayers.",
    arrive: ["Pak Cik: Sempat lagi. Thank you!", "Wah, right on the sea!", "Pak Cik: Drive slowly ah."],
  },
  spicegarden: {
    name: "Tropical Spice Garden", zh: '热带香料园', sign: 'SPICE GARDEN',
    why: "Mama want to see the nutmeg tree.",
    arrive: ["Wah, smell so nice!", "Mama: Dont pluck ah!", "Got mosquito or not?"],
  },
  tbahang: {
    name: "Teluk Bahang Village", zh: '直落巴巷', sign: 'TELUK BAHANG',
    why: "Uncle boat gao liao. Go buy fish!",
    arrive: ["Uncle: Fresh one! Just now catch.", "Wah, so many boats!", "Put the fish at the back la."],
  },
  entopia: {
    name: "Entopia Butterfly Farm", zh: '蝴蝶公园', sign: 'ENTOPIA',
    why: "Niece want to see butterfly.",
    arrive: ["Niece: One on my head!", "Shh, dont move!", "Wah, sui lah!"],
  },
  natpark: {
    name: "Penang National Park", zh: '槟城国家公园', sign: 'NATIONAL PARK',
    why: "Go hiking. Everybody at the gate liao.",
    arrive: ["Bring water or not?", "Friend: Walk or take boat?", "Beh tahan, my leg pain!"],
  },
  balikpulau: {
    name: "Balik Pulau Town", zh: '浮罗山背', sign: 'BALIK PULAU',
    why: "Go Balik Pulau jiak laksa.",
    arrive: ["Gao liao! Laksa first!", "So quiet here. Shiok!", "Uncle: You come from town ah?"],
  },
  paddy: {
    name: "Sungai Burung Paddy Fields", zh: '稻田', sign: 'SAWAH PADI',
    why: "KL cousin want photo again ah",
    arrive: ["Cousin: Wait, my hair!", "Sui lah! So green!", "Careful, dont fall in!"],
  },
  durianfarm: {
    name: "Durian Orchard", zh: '榴梿园', sign: 'DURIAN',
    why: "Durian dropping liao! Faster!",
    arrive: ["Uncle: This one bitter, you want?", "Wah, the smell! Shiok!", "Faster jiak here. Dont put in my car ah!"],
  },
  pasirpanjang: {
    name: "Pantai Pasir Panjang", zh: '', sign: 'PASIR PANJANG',
    why: "Last place liao! Go see the sea.",
    arrive: ["Finally gao liao!", "Wah, nobody here. Shiok!", "See only ah, dont swim."],
  },
};

// {name} {place} everywhere. {left} = metres to go (fail, almost). {energy} = energy left (hit).
export const TRIP = {
  start: ["OK {name}, go {place}!", "{name}, go {place} ah?", "{place}! Gia, {name}!", "Havent eat gok? {place} first.", "Lu ki ta lok, {name}? {place}?", "Seat belt on, {name}!", "Bridge first, then {place}."],
  leg: ["Havent reach gok. Careful ah!", "Wah, more cars here.", "OK, turn here.", "Pusing again...", "This road small, careful!", "Slowly la, {name}.", "{place} this way.", "Horn ready, {name}!"],
  almost: ["Nearly there, {name}!", "{place} in front liao!", "{left} m more!", "I can see {place}!", "Careful, ai gao liao!", "Tahan, {name}!"],
  win: ["Reach liao, {name}!", "Eh sai la, {name}!", "{place}! Finally!", "Wah, {name}, can drive ah!", "Settle! Go in go in!", "Steady la, {name}!"],
  fail: ["Aiyo, {left} m more!", "{left} m more only!", "Alamak, {name}!", "Not yet, {name}! {left} m more!", "Again, {name}! {left} m more!", "Pek chek! One more time!"],
  hit: ["Kena! Energy left {energy}", "Aiyo! Gostan first!", "Paiseh, paiseh!", "Still can drive, go!", "Scratch only la.", "Aiyo, my car!"],
  next: ["Now go {place}?", "{place} next, {name}?", "Next, {place}. Gia!", "{place} harder ah. Dare or not?"],
};

// ability = what the car really does. Numbers live in cars.js: change one, change the other.
export const CARS = {
  player: { name: 'KL Tourist Hatch', line: 'Follow GPS only.', ability: 'Normal car. Nothing special.' },
  tiny: { name: 'Tiny But Berani', line: 'Small, but can go anywhere.', ability: 'Small scratch hurts very little.' },
  sedan: { name: "Ah Pek's Sedan", line: 'Tissue box still at the back.', ability: 'You get hungry 10% slower.' },
  taxi: { name: 'Teksi No Meter', line: 'Meter spoil. Sorry ah.', ability: 'You get 50% more coins.' },
  mpv: { name: 'Balik Kampung MPV', line: 'Whole family inside.', ability: '30% more health.' },
  vintage: { name: 'Grandpa Classic', line: 'No aircond, but got style.', ability: 'Pulls coins from the next lane.' },
  ev: { name: 'Quiet EV', line: 'Charge at home only.', ability: 'Food boosters last 70% longer.' },
  defender: { name: 'Defender', line: 'Big and heavy. Very tahan.', ability: 'Extra health, and hard to break.' },
  racer: { name: 'Midnight Racer', line: 'Exhaust very loud. Paiseh ah.', ability: 'Pulls coins, and starts with Turbo.' },
};

// The six areas, in the order you drive them (levels.js AREAS). line = shown when you tap the area on the island.
export const AREA = {
  bayanlepas: { name: 'Bayan Lepas', zh: '峇六拜' },
  georgetown: { name: 'George Town', zh: '乔治市' },
  airitam: { name: 'Air Itam', zh: '亚依淡' },
  gurney: { name: 'Gurney', zh: '新关仔角' },
  ferringhi: { name: 'Batu Ferringhi', zh: '峇都丁宜' },
  balikpulau: { name: 'Balik Pulau', zh: '浮罗山背' },
};

// Names written on the map: George Town streets, and the town across the water.
export const ROAD = { weld: 'Weld Quay', beach: 'Beach St', light: 'Light St', penang: 'Penang Rd', chulia: 'Chulia St', armenian: 'Armenian St', butterworth: 'Butterworth' };
