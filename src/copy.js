// Every in-game word. Penang Hokkien + Manglish + northern Malay + Chinese, mixed the way locals do.
// Meanings, sources and unverified items: docs/penang-lang.md
export const HABIT = {
  straddle: {
    name: 'Two Lane Tauke', zh: '一车两道',
    tell: 'He sits on the line and eats two lanes. Go to the third lane.',
    calls: ["Lu ai one lane or two lanes?!", "Celaka! Two lanes also he want!", "Your grandfather road ah?!", "Wa pay road tax for two lanes!", "What line? Where got line!", "一个人霸两条路!"],
    dead: ['He took both lanes. You took his bumper.', 'One car, two lanes, boh space for lu.', 'Two lanes his. Boh pien.'],
  },
  decor: {
    name: 'Forever Blinker', zh: '灯归灯',
    tell: 'Blinker on, nose straight = he never turns. Ignore the blinker.',
    calls: ['Ting tong! Signal boh off!', 'On since Butterworth liao!', 'Lu khi ta lok?! Turn or not?!', 'Wa m cai! It blinks by itself!', 'Tick tock tick tock tick tock', '灯是灯,车是车'],
    dead: ['You waited for him to turn. Still waiting.', 'Blinker for decoration. Like pasar malam lights.', 'You believed the blinker. Aiyo.'],
  },
  wrong: {
    name: 'Signal Tipu', zh: '打左去右',
    tell: 'Signals one way, goes the other. Trust the nose, not the blinker.',
    calls: ['Signal left, khi right. Siao ah?', 'Tengah gi! Other side la!', 'Bak ciu tak stamp ah?!', 'Left, right, same same ma', 'My left or your left?', '打左去右,天才!'],
    dead: ['Bak ciu tak stamp! Look at his nose.', 'Signal cakap lain, kereta buat lain.', 'His left is your right. Now you know.'],
  },
  door: {
    name: 'Door Surprise', zh: '开门杀',
    tell: 'Double-parked with hazards = a door will fly open. Keep a lane away.',
    calls: ['One minute only! Buy kopi peng!', 'Celaka! Mm thang open door!', 'Bak ciu tak stamp ah?!', 'Wait ah, my tapau!', 'Hazard on, my parking liao', '开门也不看!'],
    dead: ['You met the door. The door won.', 'He buy kopi. You buy new bumper.', 'One minute only, he said.'],
  },
  follow: {
    name: 'Buy 1 Free 1', zh: '买一送一',
    tell: 'One cuts in, his friend is right behind. Stay clear until both pass.',
    calls: ['Follow me, follow me!', 'Wait! Wa also ai come in!', 'Celaka! One more somemore!', 'He go, wa go!', 'Same family, one gap, ngam!', '跟紧一点!'],
    dead: ['You dodged one. He got a friend.', 'Buy 1 free 1. You paid.', 'Always count the second car.'],
  },
  highbeam: {
    name: 'Disco Light Boss', zh: '后面闪灯',
    tell: 'Flashing behind you = he wants your lane. Move aside, let him go.',
    calls: ['Tepi! Tepi! Tepi!', 'Kancheong hamik?! Khi la!', 'Wa late for Hokkien mee!', 'Pek chek! My eyes!', 'Coay si lor ah, boss?!', '闪什么闪!'],
    dead: ['He flash, you stay. He win.', 'Boh pien. Next time tepi.', 'He hurry to the next red light.'],
  },
  nosig: {
    name: 'Surprise Masuk', zh: '突然切入',
    tell: 'No signal. His nose turns first. Take the lane he just left.',
    calls: ["Bak ciu tak stamp ah?!", "Celaka! Boh signal one!", "Lu co hamik?!", "Awat hang bawa macam ni?!", "Signal? Kiam siap, save bulb", "Mata letak mana?!", "我要进,你自己看"],
    dead: ["Bak ciu tak stamp! His nose told you.", "No signal, no sorry, no bumper.", "He came in. Boh pien liao."],
  },
  gostan: {
    name: 'Gostan Champion', zh: '倒车王',
    tell: 'Hazards on = he is reversing at you! Get out of his lane early.',
    calls: ["Gostan! Gostan! Gostan!", "Coay si lor! Main road gostan!", "Ciak m tiok iok ah?!", "Miss the junction liao!", "Hazard on, e sai la!", "Waze balu say turn!", "走过头了啦!"],
    dead: ["Kena gostan. He ciak m tiok iok.", "He missed the junction, not you.", "He went backwards. So did your day."],
  },
  fake: {
    name: 'Fake You Ah', zh: '假动作',
    tell: 'Starts coming in, then stops at the line = fake. Real ones keep coming.',
    calls: ["Fake you ah! Kancheong hamik?", "Fake 9 you ah!", "I want to fake you!", "Sam pat! In or out?!", "Tiok chnae kia, boh?", "Coming... aiya, mai la", "Tipu saja!", "吓你一下而已"],
    dead: ['Fake you ah! You so kancheong.', 'Fake 9 you ah!', 'He want to fake you. You let him.', 'He stopped at the line. You didn\'t.', '他做戏,你当真。'],
  },
  hog: {
    name: 'Kapcai Committee', zh: '三车开会',
    tell: 'Bikes block all 3 lanes. Get close, then horn (up): yours moves aside.',
    calls: ["Ciak pa boh sai pang ah?!", "Ting! Ting! Ting! Roti man lai!", "Boh kalilo! 20 km/h only ah?!", "Papa, mama, two kids, one moto", "Gas tank at the back. Slowly ah", "Raincoat wear backwards, correct", "So last night ciak hamik?", "Your laksa getting cold, bang!", "Horn first la, then we tepi", "三个人开会啊?"],
    dead: ['You have a horn. It is free.', 'Three bikes, one kopi talk, one you.', 'Meeting adjourned. By you.'],
  },
  snake: {
    name: 'Longkang to Longkang', zh: '左飞右',
    tell: 'Bikes cut from one side right across to the other. Stay in the middle.',
    calls: ["Coay si lor ah?!", "Celaka! Moto from ta lok?!", "Far left to far right, one shot!", "Food order late liao! Tepi!", "Gas tank coming! Mm thang horn!", "Raincoat flying like Superman", "Four people on one moto also fast", "Tumpang lalu, bang!", "My junction is on the right!", "借过借过!"],
    dead: ['Middle lane was free, you know.', 'Moto crosses the whole road. You also kena.', 'Small bike, big shortcut, sorry car.'],
  },
  maybe: {
    name: 'Uncle Maybe', zh: '左右为难',
    tell: "Can't decide. Avoid both his lanes, or horn (up) to make him choose.",
    calls: ["Hokkien mee or laksa ah?", "Uncle! Lu khi ta lok?!", "Wa pek chek liao! Choose!", "Left ah? Right ah?", "Tengah gi! Pick one la!", "Cincai la, anywhere also can", "去哪里好呢?"],
    dead: ['He still has not decided.', 'Maybe left, maybe right, maybe you.', 'He thinking of laksa. You think of repair.'],
  },
  gas: {
    name: 'Full Speed Hero', zh: '就是不让',
    tell: 'Steer at him once: he shoots past. Then steer again, go in behind.',
    calls: ["W plate? Lagi cannot!", "You want to come in? I speed up!", "Kiam siap! One gap also mai give", "You signal, wa speed. Fair", "Mana boleh! Wa first!", "Just now sleeping, now racing!", "你要进?我加油!"],
    dead: ["Bait him first, then go behind.", "W plate wants to come in? Dream on.", "He won the race. Nobody else was racing."],
  },
  insta: {
    name: 'Signal Sama Cut', zh: '灯到车到',
    tell: 'Brake lights flash, then he jumps. Take the lane he just left.',
    calls: ["Wa signal liao, what!", "Tengah gi! Kek si lang!", "Pek chek! Signal, cut, same time!", "One blink enough la", "Kurang sabar punya driver!", "有打灯啊!"],
    dead: ['He did signal. For 0.1 second.', 'Brake light first, regret later.', '灯亮的时候,他已经到了。'],
  },
  block: {
    name: 'Boh Kalilo Driver', zh: '慢慢走',
    tell: 'Just slow, no drama. Change to the empty lane.',
    calls: ["Boh kalilo! Move la!", "One minute only, buy kopi peng", "Wa pek chek! Khi la!", "Finding parking, tan!", "Kancheong hamik?", "Phone number on dashboard, call la", "赶什么?"],
    dead: ['Bak ciu tak stamp! So big also hit.', 'Slowest car in Penang, and you found it.', 'He finding parking. Found you.'],
  },
  proper: {
    name: 'Rare Species', zh: '稀有动物',
    tell: 'He signals and really turns. Wah! Take the lane he is leaving.',
    calls: ["Tiok chnae kia! He signal!", "Wah! Got signal! Real one!", "Kam siah lu ce ce!", "Quick, take photo!", "Buy 4D! His number plate!", "有人打灯!真的!"],
    dead: ['He did everything right. You ah...', 'The only good driver, and you hit him.', '好人难做。'],
  },
  double: {
    name: '5 Minutes Only', zh: '双重泊车',
    tell: 'Parked in your lane, hazards on. He is not moving. Change lane early.',
    calls: ['5 minutes only, boss!', 'Hazard on, means legal liao!', 'Havent tapau gok! Wait ah!', 'Queue so long, blame the laksa!', 'I can see my car from here, ok?', 'Number on dashboard, call la!', '五分钟而已啦!'],
    dead: ['5 minutes only. Since 9 this morning.', 'He parked. You also parked. Inside him.', 'Hazard on, so his fault is zero. Aiyo.'],
  },
  cross: {
    name: 'Magic Hand', zh: '举手就过',
    tell: 'Palm up, never looks. Brake (swipe down) or go round behind them.',
    calls: ['Tan ah! Wa walk first!', 'Hand up already, you stop la!', 'My hand is the traffic light!', 'Zebra crossing? Too far la!', 'Slowly, slowly, laksa in hand!', 'Brek! Brek! Good boy.', '手举了,你要停!'],
    dead: ['The hand said stop. You said no.', 'Go behind them, never in front.', 'Swipe down is brek. Free of charge.'],
  },
  stroll: { // not in the licence book: they are not drivers
    name: 'Holiday Walkers', zh: '游客走马路',
    tell: 'Yellow flag ahead: a tour group is walking on the road. Change lane.',
    calls: [],
    dead: ['See the flag, change the lane.', 'They came for laksa, not for you.', 'Whole road is a photo spot to them.'],
  },
};

// you hit someone crossing: they sit up scolding, unhurt, and the police arrive. {name} works here too.
export const POLICE = {
  title: 'WASTED!',
  lines: ['The hand was up, {name}. The hand!', 'Trip cancelled. Now you walk also.', 'Not one scratch on them. Your ego, total loss.', 'Polis reach faster than you ever did.', 'Next time brek. It is the other pedal.', '人没事,你有事!'],
  officer: ['Tepi, tepi. Engine off.', 'Lesen mana? IC mana?', 'You never see the hand ah?', 'Brek got, why never use?', 'Havent reach gok? Now sure late.'],
  walker: ['Excuse me! We are walking here!', 'My holiday! My new hat!', 'Is this the way to the mural?', 'Guide said follow the flag!', 'One star review for you!'],
  walkerLines: ['Tourists also got feelings, {name}.', 'The flag was very yellow.', 'Three lanes, and you choose that one.', 'Not one scratch on them. Holiday continues.'],
  person: ['Oi! My hand was up!', 'My laksa! All on the road!', 'Wa ok! My selipar not ok!', 'Bak ciu tak stamp ah?!', 'Sit down first. Kek si lang!'],
};

export const UNCLE = {
  start: ["Oi! Lu khi ta lok?!", "Lu co hamik?! My kopi-o!", "W plate! Tan cit peng!", "Boh tua boh seh!", "Bak ciu tak stamp ah?!", "My char koay teow fell down!", "Celaka! My tau sar pneah!", "别跑!"],
  bump: ["Lu siao ah?!", "Bak ciu tak stamp!", "Ciak m tiok iok!", "Coay si lor!", "Wa be tahan liao!", "Pek chek! Tan cit peng!", "What the PIN PIN PIN!", "Lu PONNNN! Wait for me!", "One more time, selipar fly!", "My moto balu wash one!"],
  caught: ["PIAK! Selipar 1, W plate 0.", "Wa ciak yam ceh goay lu ciak bee!", "Boh tua boh seh! Sit down.", "My kopi spill! You pay! Siu lui!", "Cit ciam cni ai khi Komtar!", "Now you belanja Hokkien mee.", "Thirty years, never miss.", "拖鞋不长眼。"],
};

export const LINES = {
  read: ['Wah, you read his mind!', 'Penang lang already!', 'Shiok! He also shocked!', 'E sai! E sai!', '看透他了!', 'Boleh tahan!', 'You know before he knows!', 'Fortune teller ah you?', 'Tear your KL licence!', 'Sap sap seoi!', 'Penang wan better!'],
  rough: ['Aiyo, this road!', 'Who dig here and never cover?!', 'Slow slow, my backside!', 'Bonggol again!', 'My kopi spill already!'],
  kopi: ['Kopi-o kau! 读心术 ON!', 'Kopi-o kosong peng, kau!', 'Kopi power! Hear their hearts!', 'Kopi peng! Brain awake liao!', '一杯咖啡乌,看穿全世界'],
  // energy under 30
  low: ['I havent eaten gok, how to drive?', 'Havent eat gok! Hand shaking liao!', 'Tummy empty, petrol also empty!', 'Stomach louder than the engine', 'Tolong... laksa... tolong...', 'Engine cough. Driver also.', 'Cannot tahan liao! Find food!', 'Aiyo, so hungry, see double road!'],
  // just ate at a famous stall
  food: ['Sedap! Gia!', 'Shiok! Full tank liao!', 'Penang wan better!', 'Full liao! Now can fight!', 'One more plate? No! Drive!', 'Thank you, boss! Extra chilli!', 'Tapau one more for home!', 'Burp. Excuse me. Gia!', 'Now eaten liao, no more excuse'],
  // drove past a famous stall
  skipfood: ['You pass that stall?! Siao ah?!', 'Aiyo! Famous one, you know!', 'Havent eat gok, still act strong', 'My stomach saw it. You didnt.', 'Gostan la! Food behind!', 'Diet ah? In Penang?!'],
  gostan: ['Double signal on! GOSTAN!', 'Paiseh! Paiseh! Gostan!', 'Nothing happened. Gostan!', 'Brek! Brek! Gostan!', 'Never see, never see...'],
  idle: ['I havent eaten gok. Drive faster la.', 'Havent wake up gok, already jam.', "Lu ciak pa boey?", "W plate spotted. Jam already your fault.", "Cit ciam cni ai khi Komtar? Drive first.", "Toll only to come in. Going out free. Think.", "Ferry takes no cars. Moto only. Boh pien.", "Ting! Ting! Ting! Roti man, tan ah!", "Penang Hill caught fire! (You cut your hair.)", "20 minutes drive? So far! Pack lunch.", "KL lang, our Hokkien mee is soup, ah.", "Bridge jam. Pek chek.", "Pay parking? Goh lui pni guchia lien khah tua.", "One hour queue for laksa? Tourist nia.", "Double park, leave phone number. Manners.", "Durian season: windows down, please.", "Penang wan better. Better than what? Everything.", "先喝咖啡,再开车。", "Real life please signal. Tolong."],
  stage: ['New road, same siao lang', 'Sit tight, ah!', 'Next street also boh parking', '换条街,继续癫', 'Gia! Sambung!'],
  siao: ['SIAO LIAO!!!', 'Brek? Hamik brek?', 'Coay si lor! Go go go!', 'Gila laju!', '癫了癫了!', 'Lu siao, wa siao, all siao!', 'Sort-sort liao!', 'Thau hong! Wind in the head!'],
  // survived a big traffic set piece
  set: ["Settle! All clear!", "Whole street siao, you still alive!", "E sai! Penang lang liao!", "Not one scratch! Shiok!", "Wah, kam siah lu ce ce!", "过关! Belanja kopi peng!"],
  // every 10 clean dodges in a row
  streak: ["Penang wan better!", "Coay si lor, but shiok!", "Ngam ngam! Ten in a row!", "Back lane sifu ah you?", "Boh scratch! Kopi-o kau power!", "稳! Eyes wide open!"],
  // a motorbike squeezes past you
  moto: ['Tepi sikit, boss!', 'Your side mirror ok, cincai la', 'Wah, 2 cm! Still got space!', 'Moto everywhere, like rain', 'Food rider! Laksa coming through', 'He waved. Paiseh is enough', 'Ngam ngam fit!', '借过,谢谢!'],
  traffic: {
    bicycle: ['Ting! Ting! Ting! Roti man lai!', 'Ring ring! Car boh ears ah?', 'No petrol, no road tax, shiok', 'Mural photo first, road later', 'Uphill, mm thang horn!', 'Rent one hour, lost two hours'],
    trishaw: ['Smile! Uncle, slowly, take photo!', 'Three wheels, zero hurry', 'Tourist in front, uncle at back', 'Wa pedal since you were baby', 'Hot la! Uncle need cham peng', 'You horn, wa sing louder'],
    bus: ['Bus lai liao! Tepi!', 'Move inside! Inside still empty!', 'Next bus? Maybe. Someday.', 'Big one goes first. Simple.', 'Bus stop is where I stop'],
    lorry: ['Durian lorry! Windows up!', 'Durian fall down, you kena', 'Lorry brek slow, you think ah', 'Lu smell it before you see it', 'Lagi horn, lagi slow!'],
    van: ['One minute only, bang!', 'Double park, hazard on, settle', 'Back door open? Aiya, cincai', 'Ban san delivery! Fish inside!', 'Buy kopi peng, balu come back'],
    moto: ['Four on one moto, all smiling', 'Gas tank delivery! Mm thang bang!', 'Raincoat backwards, front dry', 'Your food is on this road, sorry', 'Uncle doing 20. Enjoy the wind', 'Pok pok pok pok pok!'],
  },
  // you used your blinker
  signal: ['Havent turn gok, already signal?!', 'Tiok chnae kia! Somebody signal!', 'Wah! Signal! Which country?', 'Eh, your light spoil ah? Blinking!', 'Quick, video! He signal!', 'Signal for what? Birthday ah?', 'Outstation! Sure outstation!', 'Wa be tahan... so polite!', 'Awat hang bagi signal?!', '有人打灯!拍下来!', 'Your driving teacher so proud'],
  // you signalled, nobody else does
  nosignalback: ['You signal, they speed up. Aiyo.', 'Signal alone. Lonely or not?', 'Thank you for signal. We never.', 'He saw it. He mai give.', 'One man signal, Penang never change'],
  // extras: free to use anywhere
  close: ['Wah! Paint also can kiss!', 'Tiok chnae kia!', 'Ngam ngam!', 'Fuh! One rice grain away'],
  scold: ['Siao ah?!', 'Sort ah?!', 'Celaka!', 'Tak nampak ka?!', 'Ting tong!', 'Bodoh punya driver!', 'What the PONNNN!', 'Mata letak mana?!', 'Ciak m tiok iok ah?!', 'Wa pek chek liao!'],
  rain: ['Rain liao! All forget how to drive', 'Moto all hide under the bridge', 'Laundry! My laundry outside!'],
  jam: ["Bridge jam. Boh pien.", "Pek chek! Boh kalilo!", "W plate in front. Explains everything", "Kek si lang, this jam!"],
  kl: ["W plate! Mm thang give way!", "Jam? Sure W plate one", "KL lang, Hokkien mee is soup!", "Follow GPS, sure enter longkang"],
};

export const UI = {
  title: 'Penang Drift', sub: 'Drive until u siao!',
  play: 'Gia!', again: 'Try again la', next: 'Next trip', menu: 'Go home', paused: 'Kopi break', resume: 'Sambung',
  nameTitle: 'Lu eh name?', namePick: 'Pick one', nameType: 'Or type your own', nameOk: 'This one la', nameChange: 'Change name',
  chooseWho: 'Who is driving?', customise: 'Customise', skin: 'Skin', hair: 'Hair', top: 'Top', color: 'Colour', bottom: 'Bottom', extra: 'Extra',
  map: 'Penang map', level: 'Level', surprise: 'Surprise me', skip: 'Skip', lockedPlace: 'Reach {place} first', opened: 'New place open:', newThing: 'New today:', signalLeft: 'Signal left', signalRight: 'Signal right',
  places: 'Places', placeNew: 'New place!', placeLocked: 'Havent reach gok', tripTo: 'Trip to', from: 'From Penang Bridge', toGo: 'to go', arrived: 'Reached liao!', failed: 'Havent arrive gok!',
  energy: 'Energy', lowEnergy: 'Havent eat gok!', extraHealth: 'Extra health', foodAhead: '{food} in {m} m. Keep left!', eaten: 'Eaten', tasted: 'Food tasted', tastedNone: 'Havent taste gok', eating: 'Tan ah, tapau...', boosters: 'Boosters', time: 'Time', hits: 'Hits', best: 'Best time', newBest: 'Fastest so far!', trips: 'Trips', wins: 'Arrived', reached: 'You got this far',
  habits: 'Driver types', garage: 'Cars', newHabit: 'New siao driver!', distance: 'Distance', metres: 'metres', reads: 'minds read', signals: 'signals given',
  uncle: 'Uncle chasing!', crash: 'Kena liao!', kopi: '读心术', shield: 'Shield',
  locked: 'Havent gok', unlock: 'Arrivals needed: {n}', unlocked: 'New car:', use: 'Drive this', using: 'Driving', done: 'Settle!',
  sound: 'Sound', mute: 'Quiet', stage: 'Now at', back: 'Back', practise: 'Practise', notMet: 'Havent meet this one gok. Lucky you.',
  helpTouch: 'Swipe left / right: change lane. Swipe up or tap: HORN! Swipe down: brek.',
  helpKeys: 'Left / right: change lane. Up or Space: HORN! Down: brek.',
  swipe: 'Swipe left / right to change lane', horn: 'Swipe up: HORN!', brake: 'Swipe down: brek',
  loading: 'Finding parking...', rotate: 'Turn your phone upright la',
};

export const STAGE = {
  armenian: { name: 'Lebuh Armenian', en: 'Armenian Street', zh: '本头公巷', line: 'Mural photo queue. In the middle of the road.' },
  pantai: { name: 'Lebuh Pantai', en: 'Beach Street', zh: '土库街', line: 'Beach Street. Boh beach. Only bank.' },
  weld: { name: 'Pengkalan Weld', en: 'Weld Quay', zh: '海墘', line: 'Ferry takes no cars. Drive la, boh pien.' },
  bridge: { name: 'Jambatan Pulau Pinang', en: 'Penang Bridge', zh: '槟威大桥', line: 'Toll to come in. Free to go out. Hmm.' },
  penang: { name: 'Jalan Penang', en: 'Penang Road', zh: '槟榔律', line: 'Tourist queue for cendol. Car queue for parking.' },
  chulia: { name: 'Lebuh Chulia', en: 'Chulia Street', zh: '牛干冬', line: 'Backpackers walk like the road is theirs.' },
  gurney: { name: 'Persiaran Gurney', en: 'Gurney Drive', zh: '新关仔角', line: 'Sea on one side. Double park on the other.' },
  airitam: { name: 'Jalan Air Itam', en: 'Air Itam Road', zh: '亚依淡', line: 'Hill in front, bus behind, market in between.' },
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
  C('ahkao', 'Ah Kao', '阿九', 'chinese', 66, 'Knows every back lane. Will not tell you one.', { base: 'slim', skin: 'honey', hair: 'greyshort', top: 'singlet', color: 'white', bottom: 'shorts', extra: 'towel' }),
  C('ahhock', 'Ah Hock', '阿福', 'chinese', 48, 'Three phones, zero signals.', { base: 'round', skin: 'honey', hair: 'short', top: 'polo', color: 'tomato', bottom: 'shorts', extra: 'glasses' }),
  C('alim', 'Alim', '', 'malay', 27, 'One song on repeat, from the bridge until parking.', { base: 'slim', skin: 'tan', hair: 'cap', top: 'tee', color: 'sky', bottom: 'jeans', extra: 'none' }),
  C('geok', 'Auntie Geok', '玉姨', 'peranakan', 63, 'Kebaya for wedding, elbow out for parking.', { base: 'petite', skin: 'light', hair: 'bun', top: 'kebaya', color: 'pink', bottom: 'sarong', extra: 'flower' }),
  C('jiahui', 'Jia Hui', '嘉慧', 'chinese', 19, 'P plate. Drives better than all her uncles.', { base: 'petite', skin: 'light', hair: 'ponytail', top: 'hoodie', color: 'yellow', bottom: 'shorts', extra: 'teh' }),
  C('azlan', 'Azlan', '', 'malay', 39, 'Match at 9. Leaves house at 8.59.', { base: 'sturdy', skin: 'brown', hair: 'short', top: 'jersey', color: 'blue', bottom: 'jeans', extra: 'none' }),
  C('kakyah', 'Kak Yah', '', 'malay', 54, 'One look from her, and the lorry gives way.', { base: 'round', skin: 'tan', hair: 'tudung', top: 'bajukurung', color: 'purple', bottom: 'skirt', extra: 'pasar' }),
  C('nurul', 'Nurul', '', 'malay', 24, 'Sings louder than the horn behind her.', { base: 'petite', skin: 'tan', hair: 'tudung', top: 'hoodie', color: 'teal', bottom: 'jeans', extra: 'glasses' }),
  C('muthu', 'Muthu', '', 'tamil', 57, 'Driving 35 years. Horn changed 6 times.', { base: 'sturdy', skin: 'deep', hair: 'short', top: 'office', color: 'white', bottom: 'slacks', extra: 'moustache' }),
  C('devi', 'Devi', '', 'tamil', 33, 'Parks in one try. Films it for the family group.', { base: 'slim', skin: 'deep', hair: 'braid', top: 'kurta', color: 'orange', bottom: 'slacks', extra: 'flower' }),
  C('shaik', 'Shaik', '', 'jawi-peranakan', 42, 'Knows a shortcut. It is always longer.', { base: 'round', skin: 'brown', hair: 'short', top: 'batik', color: 'green', bottom: 'slacks', extra: 'glasses' }),
  C('sandra', 'Sandra', '', 'eurasian', 46, 'Polite to everyone. Until someone cuts in.', { base: 'slim', skin: 'honey', hair: 'perm', top: 'office', color: 'maroon', bottom: 'skirt', extra: 'lanyard' }),
];
export const NAMES = CAST.map((c) => c.name);

// Difficulty words on the map.
export const TIER = {
  easy: { name: 'Easy', sub: 'Sap sap seoi. Sunday morning road.' },
  mid: { name: 'Medium', sub: 'Kopi first. Then we talk.' },
  hard: { name: 'Hard', sub: 'Pek chek guaranteed.' },
  siao: { name: 'Very hard', sub: 'Siao liao. Coay si lor.' },
};

// Where the trip ends (ids and order live in levels.js). sign = big board at the place, why = why go now.
export const DEST = {
  chewjetty: {
    name: 'Chew Jetty', zh: '姓周桥', sign: 'CHEW JETTY',
    why: 'A friend\'s Ah Ma cooked dinner. Food is hot. Do not let her wait.',
    arrive: ['Ah Ma: Lu ciak pa boey?!', 'Ah Ma: So late! Traffic ah? Sit!', 'Sea breeze! Shiok! No more signal!'],
  },
  clocktower: {
    name: 'Jubilee Clock Tower', zh: '大钟楼', sign: 'CLOCK TOWER',
    why: 'You said "reach in 5 minutes" one hour ago. The clock can prove it.',
    arrive: ['Big clock says late. Penang says on time.', 'Friend: "I also just reach." Fake 9 you ah!', 'Clock still standing. You also!'],
  },
  cornwallis: {
    name: 'Fort Cornwallis', zh: '康华丽堡', sign: 'FORT CORNWALLIS',
    why: 'Niece has school project due tomorrow. Tells you now. Kancheong!',
    arrive: ['One photo of the cannon. Homework settle!', 'Old fort, new scratch on the car.', 'Walls survived 200 years. You, one trip.'],
  },
  peranakan: {
    name: 'Peranakan Mansion', zh: '侨生博物馆', sign: 'PINANG PERANAKAN',
    why: 'Cousin wedding photo at 4. You hold the flowers. Mm thang late!',
    arrive: ['Flowers ok, bride ok, driver pengsan.', 'Cin sui! Stand here, mm thang blink!', 'So many antiques. Park far far.'],
  },
  mural: {
    name: 'Armenian Street Murals', zh: '姐弟共骑', sign: 'BICYCLE MURAL',
    why: 'Cousin from KL wants one photo only. One photo = one hour.',
    arrive: ['Cousin: Wait, my eyes closed. Again!', 'Two kids on a bicycle drive better.', 'Cin sui! OK, now go and eat.'],
  },
  khookongsi: {
    name: 'Khoo Kongsi', zh: '邱公司', sign: 'KHOO KONGSI',
    why: 'Friend\'s family reunion. 40 cousins, 3 parking spots. Go!',
    arrive: ['Reach! 40 cousins, all double park.', 'Uncle: You park where? Butterworth?', 'Lane so small, mirror fold in first.'],
  },
  kapitan: {
    name: 'Kapitan Keling Mosque', zh: '甲必丹吉宁清真寺', sign: 'KAPITAN KELING',
    why: 'Fetching a friend\'s Pak Long. Wait outside. Outside got no parking.',
    arrive: ['Pak Long: Awat lambat? Jem ka?', 'Parking found! Take photo, rare one.', 'Pak Long in the car. Seat belt, tolong.'],
  },
  chowrasta: {
    name: 'Chowrasta Market', zh: '巴刹', sign: 'CHOWRASTA',
    why: 'Whole family wants jeruk pala. Forget it? Mm thang come home.',
    arrive: ['Jeruk pala settled! All happy liao.', 'Kui lui? Thai kui! E kiam boh?', 'Auntie: Try first! Cincai try!'],
  },
  chendul: {
    name: 'Penang Road Cendol', zh: '煎蕊', sign: 'CENDOL',
    why: 'Hot until the steering wheel also sweat. Cendol, now, tolong!',
    arrive: ['Ice still ice! Faster drink!', 'Tourist queue there. Local know where.', 'One bowl, brain freeze, shiok!'],
  },
  komtar: {
    name: 'KOMTAR', zh: '光大', sign: 'KOMTAR',
    why: 'IC renewal, counter closing soon. You can see Komtar. Reach? Hmm.',
    arrive: ['Counter open! Number 3088. Now 12.', 'Saw it since the bridge. Finally reach.', 'Lift so slow. Should have double park.'],
  },
  bluemansion: {
    name: 'Cheong Fatt Tze Mansion', zh: '张弼士故居', sign: 'BLUE MANSION',
    why: 'Tour starts on the dot. Penang lang never start on the dot. Run!',
    arrive: ['So blue! Your face also, just now.', 'Tour balu start! Ngam ngam!', 'Cin sui! My house also want this blue.'],
  },
  ckt: {
    name: 'Lebuh Chulia Night Stalls', zh: '牛干冬小贩', sign: 'CHAR KOAY TEOW',
    why: 'Uncle closes when the cockles finish. Left one plate. Faster!',
    arrive: ['Uncle: Last plate. Lucky lu!', 'Wok fire so big! Ho ciak!', 'Penang wan better! Eat first!'],
  },
  gurney: {
    name: 'Gurney Drive', zh: '新关仔角', sign: 'GURNEY DRIVE',
    why: 'Everybody "just go makan", at the same time, in the same lane.',
    arrive: ['Park liao! Now find a table. Level 2.', 'Pasembur, laksa, cendol. No regret!', 'Sea view, food, no signal. Shiok!'],
  },
  keklok: {
    name: 'Kek Lok Si', zh: '极乐寺', sign: 'KEK LOK SI',
    why: 'Neighbour Ah Ma needs a lift up. The bus also want this corner.',
    arrive: ['Ah Ma: Park nearer! My knee!', 'Air Itam road finish. Asam laksa next!', 'Reach the top! Clutch smells like satay.'],
  },
  hill: {
    name: 'Penang Hill', zh: '升旗山', sign: 'PENANG HILL',
    why: 'Last train up soon. Up there is cold! Penang cold: 23 degrees.',
    arrive: ['Seng Ki Snua tiok sio! (Nice haircut.)', 'Train going up. You, sit down first.', 'Jacket on! 23 degrees! Winter!'],
  },
  ferringhi: {
    name: 'Batu Ferringhi', zh: '峇都丁宜', sign: 'BATU FERRINGHI',
    why: '30 minutes drive. That one not a trip, that one migration.',
    arrive: ['So far! Any more is Ipoh liao!', 'Sea! Sand! Boh signal! Boh pien!', 'You did it! Now drive back. Siao.'],
  },
};

// {name} {place} everywhere. {left} = metres to go (fail, almost). {energy} = energy left (hit).
export const TRIP = {
  start: ['Havent eat gok, {name}? {place} first.', '{name}, {place} only. Easy la. Maybe.', '{name}! Lu khi ta lok? {place}? Good luck ah.', 'Ciak pa boey, {name}? {place} first, then eat.', '{place}, 15 minutes. So far! Pack lunch, {name}.', 'GPS says {place} is near. GPS never drive here.', 'Seat belt on, {name}. Others: signal off.', 'Bridge first, then {place}. Boh pien, {name}.'],
  leg: ['Havent reach gok. Now the siao ones come out.', 'New street. Same siao, more siao.', 'Just now easy one. Now real Penang.', 'One-way again! Pusing, pusing...', 'Road smaller, drivers bigger.', 'Signal? This street never heard of it.', 'Wah, all come out to block you, {name}.', '{place} that way. Of course jam that way.', 'Hands on the horn, {name}. Lai liao!'],
  almost: ['Havent arrive gok! Eyes on the road, {name}!', '{name}! {place} in front! Mm thang crash now!', '{left} m more! Everybody siao liao!', 'Can smell {place} already!', 'So near! Sure somebody gostan now.', 'Tahan, {name}! Tahan! {place}!', 'Kancheong for what? OK, a bit kancheong.'],
  win: ['{name} reach {place}! Huat ah!', 'E sai! {name} is Penang lang liao!', 'Reach {place}! Now where to park?', 'Wah, {name}! Car still got four wheels!', '{place}! Settle! Switch off engine!', 'Never siao, still reach. Respect, {name}!', '到了! {name} boleh!'],
  fail: ['{name}, you havent arrive gok! {left} m more!', '{left} m more to {place}! Kek si lang!', 'Aiyo {name}! {left} m only! Again!', '{place} still waiting. {left} m. Go again!', 'Boh pien? Boh such thing. {left} m more!', '{left} m short. Walking also can reach.', 'Tow truck uncle: "{left} m more only ah?"', 'Pek chek! {left} m! One more time, {name}!'],
  hit: ['Kena! Energy left: {energy}', 'Aiyo! Double signal! Gostan first!', 'Bak ciu tak stamp ah, {name}?!', 'Bumper drop, face also drop. Paiseh!', 'Energy {energy}. Laksa can fix this.', 'Still can drive! Cincai la, go!', 'Ciak m tiok iok, that driver!', 'Uncle say "scratch only". Energy {energy}, ah.'],
  next: ['Reach already, now go where? {place}, gia!', '{name}, since you are out... {place}?', 'Rest? Where got time! {place} next.', 'Balu park, now drive to {place}. Siao.', 'Next one harder. {place}. Dare or not?'],
};

export const CARS = {
  player: { name: 'KL Tourist Hatch', line: 'GPS on. Confidence off.' },
  tiny: { name: 'Tiny But Berani', line: 'Fits everywhere. Even where be sai.' },
  sedan: { name: "Ah Pek's Sedan", line: 'Tissue box at the back since 1998.' },
  mpv: { name: 'Balik Kampung MPV', line: '7 seats, 11 cousins, 30 boxes of tau sar pneah.' },
  taxi: { name: 'Teksi No Meter', line: 'Meter spoil since 1987. Aircond also.' },
  vintage: { name: 'Grandpa Classic', line: 'No aircond. No airbag. Got style.' },
};
