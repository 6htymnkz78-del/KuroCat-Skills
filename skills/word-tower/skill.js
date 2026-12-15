(function () {
  'use strict';

  // ==================== 词库 ====================
  var PACKS = {
    basic: {
      emo: '🔤', price: 0, free: true,
      zh: '字母基础', en: 'Letters', sample: 'a–z',
      words: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z']
    },
    numbers: {
      emo: '🔢', price: 0, free: true,
      zh: '英文数字', en: 'Numbers', sample: 'one · two · three',
      words: ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'zero',
        'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty',
        'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety', 'hundred', 'thousand', 'million',
        'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth',
        'half', 'double', 'dozen', 'pair', 'single', 'total', 'count', 'order', 'next', 'last']
    },
    custom: {
      emo: '📖', price: 0, free: true,
      zh: '我的单词本', en: 'My Wordlist', sample: '自己粘贴的词',
      words: []
    },
    colors: {
      emo: '🎨', price: 0, free: true,
      zh: '颜色', en: 'Colors', sample: 'red · blue · green',
      words: ['red', 'blue', 'green', 'yellow', 'orange', 'purple', 'pink', 'brown', 'black', 'white', 'gray', 'gold', 'silver', 'teal', 'navy', 'olive', 'lime', 'cyan', 'magenta', 'beige', 'coral', 'indigo', 'violet', 'maroon', 'turquoise', 'lavender', 'crimson', 'ivory', 'amber', 'jade', 'ruby', 'pearl', 'slate', 'mint', 'peach', 'plum', 'rose', 'tangerine', 'apricot', 'emerald', 'sapphire', 'topaz', 'copper', 'bronze', 'cobalt', 'ochre', 'scarlet', 'azure', 'tan', 'khaki', 'charcoal', 'cherry', 'lemon', 'mango', 'melon', 'sky', 'sea', 'sand', 'cocoa', 'rust']
    },
    animals: {
      emo: '🐾', price: 3,
      zh: '动物', en: 'Animals', sample: 'cat · tiger · rabbit',
      words: ['cat', 'dog', 'bird', 'fish', 'frog', 'duck', 'lamb', 'bear', 'wolf', 'fox', 'deer', 'mole', 'crab', 'goat', 'lion', 'tiger', 'panda', 'koala', 'zebra', 'horse', 'sheep', 'camel', 'whale', 'shark', 'snake', 'snail', 'mouse', 'otter', 'beaver', 'rabbit', 'monkey', 'donkey', 'parrot', 'turtle', 'spider', 'beetle', 'cricket', 'ant', 'bee', 'moth', 'wasp', 'ladybug', 'dragon', 'penguin', 'dolphin', 'octopus', 'seal', 'hamster', 'ferret', 'gecko', 'iguana', 'turkey', 'goose', 'pigeon', 'sparrow', 'robin', 'llama', 'moose', 'ox', 'eagle']
    },
    food: {
      emo: '🍎', price: 3,
      zh: '食物', en: 'Food', sample: 'apple · bread · milk',
      words: ['apple', 'bread', 'milk', 'rice', 'cake', 'fish', 'egg', 'jam', 'honey', 'salad', 'soup', 'pasta', 'pizza', 'noodle', 'sugar', 'salt', 'cocoa', 'juice', 'water', 'melon', 'grape', 'lemon', 'mango', 'peach', 'banana', 'orange', 'berry', 'carrot', 'potato', 'tomato', 'onion', 'garlic', 'pepper', 'butter', 'cheese', 'yogurt', 'cream', 'candy', 'cookie', 'toast', 'bacon', 'bean', 'corn', 'wheat', 'flour', 'olive', 'pear', 'plum', 'cherry', 'fig', 'date', 'tea', 'coffee', 'soda', 'sushi', 'taco', 'pie', 'bun', 'stew', 'nut']
    },
    vehicles: {
      emo: '🚗', price: 3,
      zh: '汽车与交通', en: 'Vehicles', sample: 'car · bus · plane',
      words: ['car', 'bus', 'train', 'plane', 'bike', 'boat', 'ship', 'truck', 'taxi', 'van', 'jeep', 'wagon', 'ferry', 'rocket', 'canoe', 'sled', 'tram', 'metro', 'subway', 'jet', 'scooter', 'moped', 'tractor', 'crane', 'raft', 'kayak', 'glider', 'balloon', 'tank', 'lorry', 'barge', 'yacht', 'cart', 'cycle', 'motor', 'drone', 'trailer', 'launch', 'skiff', 'dinghy', 'pram', 'cab', 'trolley', 'airbus', 'limo', 'buggy', 'wheel', 'rail', 'road', 'route', 'stop', 'ticket', 'driver', 'engine', 'pilot', 'sail', 'dock', 'tire', 'brake', 'horn']
    },
    body: {
      emo: '✋', price: 3,
      zh: '身体', en: 'Body', sample: 'hand · head · eye',
      words: ['hand', 'head', 'eye', 'nose', 'ear', 'mouth', 'arm', 'leg', 'foot', 'toe', 'knee', 'hair', 'face', 'neck', 'back', 'chest', 'finger', 'thumb', 'elbow', 'shoulder', 'tooth', 'tongue', 'lip', 'cheek', 'chin', 'brow', 'lashes', 'wrist', 'ankle', 'heel', 'palm', 'nail', 'bone', 'skin', 'heart', 'brain', 'lung', 'blood', 'smile', 'tear', 'sweat', 'breath', 'voice', 'laugh', 'sneeze', 'cough', 'blink', 'yawn', 'stretch', 'hop', 'jump', 'run', 'walk', 'stand', 'sit', 'clap', 'wave', 'point', 'hold', 'touch']
    },
    school: {
      emo: '🎒', price: 3,
      zh: '学校文具', en: 'School', sample: 'book · pen · desk',
      words: ['book', 'pen', 'pencil', 'ruler', 'desk', 'chair', 'bag', 'case', 'paper', 'note', 'crayon', 'brush', 'glue', 'tape', 'scissor', 'erase', 'chalk', 'board', 'class', 'teacher', 'pupil', 'lesson', 'music', 'art', 'math', 'read', 'write', 'spell', 'word', 'story', 'page', 'line', 'circle', 'square', 'color', 'paint', 'draw', 'count', 'number', 'answer', 'question', 'homework', 'recess', 'lunch', 'bell', 'clock', 'lamp', 'map', 'globe', 'chart', 'folder', 'clip', 'pin', 'stamp', 'label', 'card', 'sheet', 'box', 'tray', 'cup']
    },
    weather: {
      emo: '🌤', price: 3,
      zh: '天气与自然', en: 'Weather', sample: 'rain · snow · cloud',
      words: ['rain', 'snow', 'cloud', 'wind', 'river', 'lake', 'sea', 'ocean', 'hill', 'mountain', 'forest', 'tree', 'leaf', 'grass', 'flower', 'seed', 'root', 'sky', 'sun', 'moon', 'star', 'storm', 'thunder', 'light', 'shadow', 'frost', 'ice', 'mist', 'fog', 'dew', 'warm', 'cold', 'hot', 'cool', 'breeze', 'wave', 'tide', 'beach', 'sand', 'rock', 'stone', 'cave', 'field', 'meadow', 'garden', 'pond', 'creek', 'cliff', 'valley', 'island', 'desert', 'jungle', 'spring', 'summer', 'autumn', 'winter', 'season', 'sunny', 'cloudy', 'rainy']
    },
    home: {
      emo: '🏠', price: 3,
      zh: '家与日用品', en: 'Home', sample: 'bed · cup · lamp',
      words: ['bed', 'cup', 'lamp', 'sofa', 'table', 'shelf', 'clock', 'plate', 'spoon', 'fork', 'knife', 'bowl', 'pot', 'pan', 'towel', 'soap', 'brush', 'comb', 'mirror', 'pillow', 'blanket', 'carpet', 'curtain', 'basket', 'bucket', 'broom', 'mop', 'stool', 'drawer', 'door', 'window', 'key', 'mat', 'oven', 'stove', 'sink', 'fridge', 'fan', 'heater', 'radio', 'phone', 'candle', 'box', 'jar', 'vase', 'tray', 'hook', 'nail', 'rope', 'bottle', 'glass', 'mug', 'dish', 'cloth', 'sock', 'shoe', 'hat', 'coat', 'scarf', 'glove']
    }
  };

  var PACK_ORDER = ['basic', 'numbers', 'custom', 'colors', 'animals', 'food', 'vehicles', 'body', 'school', 'weather', 'home'];

  // 默认白送 4 类，且每局至少勾 3 类
  var FREE_PACKS = ['basic', 'numbers', 'colors', 'animals'];
  var MIN_PACKS = 3;

  // ==================== 文案 ====================
  var TEXT = {
    zh: {
      title: '猫猫守家',
      sub: '打字就是拍爪子 · 自动锁定最近的敌人',
      start: '开始一局',
      again: '再来一局',
      endless: '继续无尽',
      diff: '难度',
      diffEasy: '轻松',
      diffNormal: '普通',
      diffHard: '挑战',
      diffEasyNote: '心 5 颗 · 敌人慢 · 掉光心也不会结束',
      diffNormalNote: '心 3 颗 · 标准速度',
      diffHardNote: '心 2 颗 · 敌人更快更硬',
      diffDemo: '看猫打',
      diffDemoNote: '全自动演示 · 猫自己打给你看',
      wave: '第{w}波',
      waveOf: '/ 共 {n}',
      endlessTag: '无尽',
      hearts: '心',
      shopClaw: '爪力',
      shopRhythm: '节奏',
      shopDen: '猫窝',
      shopMint: '猫薄荷',
      clawEff: '每字 +{n}',
      rhythmEff: '伤害 +{n}%',
      denEff: '上限 +1',
      mintEff: '场上清空',
      maxed: '满级',
      hunt: '局内',
      noMint: '暂无',
      levelup: '第{w}波守住',
      levelupSub: '挑一张带回家 · 按 1 / 2 / 3',
      nextCard: '下一张卡片在 第{n}波 后',
      clawTitle: '爪力 +1',
      clawDesc: '每个打对的字母造成更多伤害，长单词也能打一半就拍倒。',
      rhythmTitle: '节奏 +1',
      rhythmDesc: '连击更稳，所有伤害按比例提升。',
      denTitle: '猫窝加固',
      denDesc: '立刻补满一颗心，本局心上限 +1。',
      perfect: '局内只有这一张能回血',
      rareCommon: '常见',
      rareRare: '少见',
      rareLegend: '传说',
      win: '通关了',
      lose: '这局到这',
      waveResult: '{n} 波',
      yarnGet: '获得毛球',
      fishGet: '这局鱼干',
      bestWave: '最高纪录',
      newBest: '新纪录',
      shopTitle: '词库',
      shopSub: '毛球永久解锁词库；点亮即使用，多选会混着出词',
      balance: '毛球余额',
      owned: '已解锁',
      unlockedNow: '解锁 {n} 🧶',
      refund: '退还 {n} 🧶',
      mix: '混合模式',
      mixDesc: '已解锁的词库按比例混进场，每波不重样',
      mixPrice: '解锁 5 🧶',
      picking: '点亮想练的分类，最少 3 个；词数会合并进这一局',
      inUse: '使用中',
      notUse: '未使用',
      refundTag: '退',
      myWords: '我的单词本',
      myWordsHint: '把孩子课本上的词粘进来，逗号或换行分隔，最多 200 个；存好会自动点亮',
      myWordsSave: '保存单词本',
      myWordsSaved: '单词本已保存',
      myWordsEmpty: '还没填词，先去粘几句',
      notEnough: '毛球不够，再打几局',
      startGame: '玩一局',
      packNeed: '还差 {n} 🧶',
      tip: '读单词 · 打字母 · 猫会替你拍',
      catnip: '猫薄荷！场上清空',
      fishDrop: '鱼干 +{n}',
      combo: '连击',
      revive: '猫打了个哈欠，本波重来',
      best: '最高',
      saveFail: '存档失败',
      bubbleWin: '守住了 {n} 波',
      bubbleLose: '第 {n} 波被突破了',
      dockIdle: '待开局',
      sfxOn: '🔊',
      sfxOff: '🔇',
      pause: '暂停',
      resume: '继续',
      quit: '结束这局',
      rules: '四面爬来的虫子身上写着单词，打字就是拍它们。打错按退格，不扣分。',
      diffLocked: '通关一次后解锁',
      progress: '{a} / {b}',
      help: '❓ 玩法',
      tutTitle: '猫猫守家',
      tutSub: '帮猫猫把偷粮的家伙赶走',
      tut1: '敌人头顶写着一个单词，按顺序把它敲出来。',
      tut2: '每敲对一个字母，猫就抬起爪子拍一下。',
      tut3: '整个单词敲完，敌人就被赶走，还有机会掉鱼干 🐟。',
      tut4: '敲得太慢，它会走到猫身边咬一口，猫心 💛 就少一颗。',
      tut5: '每守住 3 波，可以从三张卡里挑一张升级。',
      tutTip: '不用点鼠标：系统会自动锁定离猫最近的那只，随便敲就行。打错了按退格。',
      tutGo: '开始第一局',
      tutBack: '回去看看'
    },
    en: {
      title: 'Paw Tower',
      sub: 'Typing is the swipe · auto-locks the nearest enemy',
      start: 'Start a run',
      again: 'Play again',
      endless: 'Keep going',
      diff: 'Difficulty',
      diffEasy: 'Relaxed',
      diffNormal: 'Normal',
      diffHard: 'Hard',
      diffEasyNote: '5 hearts · slow enemies · losing them all will not end the run',
      diffNormalNote: '3 hearts · standard pace',
      diffHardNote: '2 hearts · faster and tougher',
      diffDemo: 'Watch',
      diffDemoNote: 'Auto demo - the cat plays by itself',
      wave: 'Wave {w}',
      waveOf: '/ {n}',
      endlessTag: 'Endless',
      hearts: 'Hearts',
      shopClaw: 'Claw',
      shopRhythm: 'Rhythm',
      shopDen: 'Nest',
      shopMint: 'Catnip',
      clawEff: '+{n} per letter',
      rhythmEff: '+{n}% damage',
      denEff: '+1 max heart',
      mintEff: 'clear the field',
      maxed: 'MAX',
      hunt: 'in run',
      noMint: 'none',
      levelup: 'Wave {w} held',
      levelupSub: 'Pick one to take home · press 1 / 2 / 3',
      nextCard: 'Next card after wave {n}',
      clawTitle: 'Claw +1',
      clawDesc: 'Every correct letter hits harder; long words can drop halfway.',
      rhythmTitle: 'Rhythm +1',
      rhythmDesc: 'Steadier combos, and all damage scales up.',
      denTitle: 'Nest Reinforced',
      denDesc: 'Refill one heart and raise this run\'s heart cap by 1.',
      perfect: 'The only healing card in a run',
      rareCommon: 'Common',
      rareRare: 'Uncommon',
      rareLegend: 'Legendary',
      win: 'Cleared',
      lose: 'That is the run',
      waveResult: '{n} waves',
      yarnGet: 'Yarn earned',
      fishGet: 'Fish this run',
      bestWave: 'Best',
      newBest: 'New record',
      shopTitle: 'Word Packs',
      shopSub: 'Yarn unlocks word packs for good',
      balance: 'Yarn',
      owned: 'Unlocked',
      unlockedNow: 'Unlock {n} 🧶',
      refund: 'Refund {n} 🧶',
      mix: 'Mixed Mode',
      mixDesc: 'Pulls words from every unlocked pack, never the same shape twice',
      mixPrice: 'Unlock 5 🧶',
      picking: 'Light up the packs you want - at least 3, words merge',
      inUse: 'In use',
      notUse: 'Off',
      refundTag: 'Refund',
      myWords: 'My Wordlist',
      myWordsHint: 'Paste words from the textbook, comma or newline separated, max 200',
      myWordsSave: 'Save wordlist',
      myWordsSaved: 'Wordlist saved',
      myWordsEmpty: 'Nothing here yet - paste some words',
      notEnough: 'Not enough yarn, play a few more runs',
      startGame: 'Play a run',
      packNeed: '{n} 🧶 to go',
      tip: 'Read it · type it · the cat swats',
      catnip: 'Catnip! Field cleared',
      fishDrop: 'Fish +{n}',
      combo: 'combo',
      revive: 'The cat yawns, this wave restarts',
      best: 'Best',
      saveFail: 'Save failed',
      bubbleWin: 'Held {n} waves',
      bubbleLose: 'Wave {n} broke through',
      dockIdle: 'not started',
      sfxOn: '🔊',
      sfxOff: '🔇',
      pause: 'Paused',
      resume: 'Resume',
      quit: 'End run',
      rules: 'Bugs climb in wearing words — typing is the swat. A wrong key just means backspace.',
      diffLocked: 'Unlocked after one clear',
      progress: '{a} / {b}',
      help: '❓ How to play',
      tutTitle: 'Paw Tower',
      tutSub: 'Help the cat shoo the snack thieves away',
      tut1: 'Each enemy wears a word. Type it in order.',
      tut2: 'Every correct letter makes the cat raise a paw and swat.',
      tut3: 'Finish the word and the enemy runs off — it may drop a fish 🐟.',
      tut4: 'Type too slowly and it reaches the cat for a bite, losing one heart 💛.',
      tut5: 'Every 3 waves held, pick 1 of 3 upgrade cards.',
      tutTip: 'No mouse needed: the nearest enemy is auto-locked. Backspace to fix a typo.',
      tutGo: 'Start the first run',
      tutBack: 'Back'
    }
  };

  // ==================== 参数 ====================
  var CFG = {
    maxR: 232,
    arrivalR: 62,
    gateWave: 12,
    spawnGap: 2.2,
    firstSpawn: 1.6,
    maxField: 10,
    kbHit: 0.22,
    kbRound: 0.9,
    dropFishChance: 0.18,
    dropMintChance: 0.05,
    dropTtl: 8,
    speed: { bug: 16, small: 9.5, big: 6.5 },
    len: { bug: [1, 1], small: [3, 4], big: [5, 6] },
    fish: { bug: 1, small: 2, big: 4 },
    claw: { base: 8, mul: 1.55, max: 6 },
    rhythm: { base: 15, mul: 1.7, max: 4 },
    den: { base: 25, mul: 2.0, max: 2 },
    diff: {
      easy: { speed: 0.7, hearts: 5, hp: 0.85, revive: 2 },
      normal: { speed: 1.0, hearts: 3, hp: 1.0, revive: 0 },
      hard: { speed: 1.15, hearts: 2, hp: 1.1, revive: 0 },
      demo: { speed: 0.8, hearts: 5, hp: 0.9, revive: 3 }
    }
  };

  // ==================== 敌人形象 ====================
  var MOB = {
    bug:
      '<svg viewBox="0 0 40 40" aria-hidden="true">' +
      '<path d="M14 9 L10 3.5 M26 9 L30 3.5" fill="none" stroke="#6E9A5F" stroke-width="2.6" stroke-linecap="round" />' +
      '<circle cx="10" cy="3.2" r="2.4" fill="#8FBF7F" /><circle cx="30" cy="3.2" r="2.4" fill="#8FBF7F" />' +
      '<path d="M8 17 H2.6 M8 23 H2.2 M8 29 H3.2 M32 17 H37.4 M32 23 H37.8 M32 29 H36.8" fill="none" stroke="#6E9A5F" stroke-width="2.6" stroke-linecap="round" />' +
      '<ellipse cx="20" cy="22" rx="12" ry="13" fill="#8FC77A" />' +
      '<ellipse cx="20" cy="23" rx="7.6" ry="9" fill="#B5DE9F" />' +
      '<circle cx="16" cy="15" r="4.4" fill="#FFFFFF" /><circle cx="24" cy="15" r="4.4" fill="#FFFFFF" />' +
      '<circle cx="16.4" cy="15.6" r="2.2" fill="#3B3532" /><circle cx="23.6" cy="15.6" r="2.2" fill="#3B3532" />' +
      '<circle cx="17.3" cy="14.7" r="0.85" fill="#FFFFFF" /><circle cx="24.5" cy="14.7" r="0.85" fill="#FFFFFF" />' +
      '<path d="M16.5 30 q3.5 2.8 7 0" fill="none" stroke="#5F8A50" stroke-width="2" stroke-linecap="round" />' +
      '</svg>',
    small:
      '<svg viewBox="0 0 48 48" aria-hidden="true">' +
      '<path d="M40 34 q7 -2 4 -10" fill="none" stroke="#B9A78E" stroke-width="3.2" stroke-linecap="round" />' +
      '<circle cx="12" cy="15" r="7.5" fill="#C9B79E" /><circle cx="36" cy="15" r="7.5" fill="#C9B79E" />' +
      '<circle cx="12" cy="15" r="4" fill="#EFD8D9" /><circle cx="36" cy="15" r="4" fill="#EFD8D9" />' +
      '<ellipse cx="24" cy="28" rx="16" ry="14" fill="#CFBFA6" />' +
      '<circle cx="18" cy="25" r="2.8" fill="#2F2A27" /><circle cx="30" cy="25" r="2.8" fill="#2F2A27" />' +
      '<circle cx="18.9" cy="23.9" r="1" fill="#FFFFFF" /><circle cx="30.9" cy="23.9" r="1" fill="#FFFFFF" />' +
      '<ellipse cx="24" cy="32" rx="3.4" ry="2.5" fill="#DD8282" />' +
      '<path d="M24 34.6 v2.4 M24 37 q-4 2 -6.4 0.2 M24 37 q4 2 6.4 0.2" fill="none" stroke="#B29F86" stroke-width="1.5" stroke-linecap="round" />' +
      '<path d="M8 26 H2.5 M8 30 H3 M40 26 H45.5 M40 30 H45" fill="none" stroke="#BBA98F" stroke-width="1.6" stroke-linecap="round" />' +
      '</svg>',
    big:
      '<svg viewBox="0 0 56 56" aria-hidden="true">' +
      '<path d="M46 40 q9 -2 5 -12" fill="none" stroke="#8E7C64" stroke-width="4" stroke-linecap="round" />' +
      '<circle cx="13" cy="16" r="9" fill="#A3907A" /><circle cx="43" cy="16" r="9" fill="#A3907A" />' +
      '<circle cx="13" cy="16" r="4.8" fill="#E7D2D3" /><circle cx="43" cy="16" r="4.8" fill="#E7D2D3" />' +
      '<ellipse cx="28" cy="32" rx="19" ry="16.5" fill="#AD9C85" />' +
      '<circle cx="21" cy="28" r="3.2" fill="#2F2A27" /><circle cx="35" cy="28" r="3.2" fill="#2F2A27" />' +
      '<circle cx="22.1" cy="26.9" r="1.1" fill="#FFFFFF" /><circle cx="36.1" cy="26.9" r="1.1" fill="#FFFFFF" />' +
      '<ellipse cx="28" cy="36.5" rx="3.8" ry="2.7" fill="#D16F6F" />' +
      '<path d="M25 40 h6 v5 h-6 z" fill="#FFFDF7" stroke="#9A8A72" stroke-width="1" />' +
      '<path d="M28 40 v5" stroke="#9A8A72" stroke-width="1" />' +
      '<path d="M9 30 H2.5 M9 35 H3 M47 30 H53.5 M47 35 H53" fill="none" stroke="#9A8A72" stroke-width="1.8" stroke-linecap="round" />' +
      '</svg>'
  };

  // ==================== 状态 ====================
  var state = {
    lang: 'zh',
    sfx: true,
    diff: 'easy',
    yarn: 0,
    unlocked: { basic: true, numbers: true, colors: true, animals: true },
    best: { easy: 0, normal: 0, hard: 0 },
    plays: 0,
    lastDaily: '',
    tutorialSeen: false,
    selected: ['basic', 'numbers', 'colors', 'animals'],
    customWords: [],
    theme: 'day',

    phase: 'menu',
    wave: 0,
    hearts: 3,
    maxHearts: 3,
    revive: 0,
    fish: 0,
    claw: 0,
    rhythm: 0,
    den: 0,
    mint: 0,
    combo: 0,
    maxCombo: 0,
    totalKill: 0,
    endless: false,
    waveFish: 0,

    queue: [],
    enemies: [],
    drops: [],
    target: null,
    seq: 0,
    raf: 0,
    lastTs: 0,
    spawnTimer: 0,
    waveDelay: 0,
    paused: false,
    newBest: false
  };

  function d() {
    return TEXT[state.lang] || TEXT.zh;
  }

  function fmt(s, map) {
    return String(s).replace(/\{(\w+)\}/g, function (m, k) {
      return map && map[k] !== undefined ? map[k] : m;
    });
  }

  function $(id) {
    return document.getElementById(id);
  }

  function rnd(n) {
    return Math.random() * n;
  }

  function ri(n) {
    return Math.floor(Math.random() * n);
  }

  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }

  // ==================== 宿主桥 ====================
  var fx = { count: 0, windowAt: 0, last: {} };

  function react(action, ms) {
    try {
      var api = window.KuroSkill;
      if (!api || !api.pet || typeof api.pet.react !== 'function') return;
      var now = Date.now();
      if (now - fx.windowAt > 60000) {
        fx.windowAt = now;
        fx.count = 0;
      }
      if (fx.count >= 8) return;
      if (fx.last[action] && now - fx.last[action] < 1200) return;
      fx.last[action] = now;
      fx.count += 1;
      Promise.resolve(api.pet.react(action, { durationMs: ms || 1600 })).catch(function () {});
    } catch (e) {}
  }

  function sfx(name) {
    if (!state.sfx) return;
    try {
      var api = window.KuroSkill;
      if (!api || !api.pet || typeof api.pet.playSfx !== 'function') return;
      Promise.resolve(api.pet.playSfx(name)).catch(function () {});
    } catch (e) {}
  }

  // ==================== 键盘音阶 ====================
  var actx = null;
  var SCALE = [0, 2, 4, 5, 7, 9, 11];

  function tone(freq, dur, vol, type) {
    if (!state.sfx) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!actx) actx = new AC();
      if (actx.state === 'suspended' && actx.resume) actx.resume();
      var t0 = actx.currentTime;
      var o = actx.createOscillator();
      var g = actx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.07, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (dur || 0.18));
      o.connect(g);
      g.connect(actx.destination);
      o.start(t0);
      o.stop(t0 + (dur || 0.2) + 0.02);
    } catch (e) {}
  }

  function letterFreq(ch, combo) {
    var i = 0;
    if (/[a-z]/.test(ch)) i = ch.charCodeAt(0) - 97;
    else if (/[0-9]/.test(ch)) i = 26 + parseInt(ch, 10);
    var oct = Math.floor(i / 7);
    var lift = Math.min(2, Math.floor((combo || 0) / 7));
    var semi = SCALE[i % 7] + 12 * (oct + lift);
    return 261.63 * Math.pow(2, semi / 12);
  }

  function keySound(ch) {
    tone(letterFreq(ch, state.combo), 0.17, 0.055);
  }

  function errSound() {
    tone(148, 0.13, 0.05, 'square');
  }

  function bubble(payload) {
    try {
      var api = window.KuroSkill;
      if (!api || !api.bubble || typeof api.bubble.show !== 'function') return;
      Promise.resolve(api.bubble.show(payload)).catch(function () {});
    } catch (e) {}
  }

  function dock(payload) {
    try {
      var api = window.KuroSkill;
      if (!api || !api.dock) return;
      if (payload === null) {
        if (typeof api.dock.clear === 'function') api.dock.clear();
        return;
      }
      if (typeof api.dock.set === 'function') api.dock.set(payload);
    } catch (e) {}
  }

  // ==================== 系统猫咪形象 ====================
  var catShot = { idle: '', happy: '' };

  function applyCatPhoto() {
    var idleEl = $('cat-photo');
    var happyEl = $('cat-photo-happy');
    var art = $('cat-art');
    if (!idleEl || !happyEl) return;
    if (catShot.idle) {
      if (idleEl.getAttribute('src') !== catShot.idle) idleEl.src = catShot.idle;
      idleEl.hidden = false;
      if (art) art.style.display = 'none';
    } else {
      idleEl.hidden = true;
      if (art) art.style.display = '';
    }
    if (catShot.happy) {
      if (happyEl.getAttribute('src') !== catShot.happy) happyEl.src = catShot.happy;
      happyEl.hidden = false;
    }
  }

  function grabCatPhoto() {
    var api = window.KuroSkill;
    if (!api || !api.pet || typeof api.pet.captureSnapshot !== 'function') return;
    var poses = ['current', 'happy'];
    for (var i = 0; i < poses.length; i++) {
      (function (pose) {
        var p;
        try {
          p = api.pet.captureSnapshot({ pose: pose, width: 512, height: 512 });
        } catch (e) {
          return;
        }
        Promise.resolve(p)
          .then(function (r) {
            if (!r || !r.dataUrl) return;
            if (pose === 'happy') catShot.happy = r.dataUrl;
            else catShot.idle = r.dataUrl;
            applyCatPhoto();
          })
          .catch(function () {});
      })(poses[i]);
    }
  }

  // ==================== 存档 ====================
  function cleanSave(raw) {
    var out = {
      yarn: 0,
      unlocked: { basic: true, numbers: true, colors: true, animals: true },
      best: { easy: 0, normal: 0, hard: 0 },
      diff: 'easy',
      sfx: true,
      plays: 0,
      lastDaily: '',
      tutorialSeen: false,
      selected: ['basic', 'numbers', 'colors', 'animals'],
      customWords: [],
      theme: 'day'
    };
    if (!raw || typeof raw !== 'object') return out;
    if (typeof raw.yarn === 'number' && raw.yarn >= 0) out.yarn = Math.floor(raw.yarn);
    if (raw.unlocked && typeof raw.unlocked === 'object') {
      for (var k in PACKS) {
        if (raw.unlocked[k] === true) out.unlocked[k] = true;
      }
    }
    if (raw.best && typeof raw.best === 'object') {
      for (var k2 in out.best) {
        if (typeof raw.best[k2] === 'number' && raw.best[k2] >= 0) out.best[k2] = Math.floor(raw.best[k2]);
      }
    }
    if (raw.diff === 'easy' || raw.diff === 'normal' || raw.diff === 'hard') out.diff = raw.diff;
    if (typeof raw.sfx === 'boolean') out.sfx = raw.sfx;
    if (typeof raw.plays === 'number') out.plays = Math.floor(raw.plays);
    if (typeof raw.lastDaily === 'string') out.lastDaily = raw.lastDaily;
    if (raw.tutorialSeen === true) out.tutorialSeen = true;
    if (Array.isArray(raw.selected)) {
      var sel = [];
      for (var s = 0; s < raw.selected.length; s++) {
        var sid = raw.selected[s];
        if (typeof sid === 'string' && PACKS[sid] && sel.indexOf(sid) < 0) sel.push(sid);
      }
      if (sel.length) out.selected = sel;
    }
    if (Array.isArray(raw.customWords)) {
      var cw = [];
      for (var c = 0; c < raw.customWords.length && cw.length < 200; c++) {
        var w = raw.customWords[c];
        if (typeof w === 'string' && /^[a-zA-Z]{1,12}$/.test(w)) cw.push(w.toLowerCase());
      }
      out.customWords = cw;
    }
    if (raw.theme === 'night' || raw.theme === 'day') out.theme = raw.theme;
    // 四个基础词库永远白送
    for (var f = 0; f < FREE_PACKS.length; f++) out.unlocked[FREE_PACKS[f]] = true;
    // 至少要勾 3 类，老存档不足就补齐
    if (out.selected.length < MIN_PACKS) {
      var merged = out.selected.slice();
      for (var g = 0; g < FREE_PACKS.length && merged.length < MIN_PACKS; g++) {
        if (merged.indexOf(FREE_PACKS[g]) < 0) merged.push(FREE_PACKS[g]);
      }
      if (merged.length < MIN_PACKS) merged = FREE_PACKS.slice();
      out.selected = merged;
    }
    return out;
  }

  function snapshot() {
    return {
      yarn: state.yarn,
      unlocked: state.unlocked,
      best: state.best,
      diff: state.diff,
      sfx: state.sfx,
      plays: state.plays,
      lastDaily: state.lastDaily,
      tutorialSeen: state.tutorialSeen,
      selected: state.selected,
      customWords: state.customWords,
      theme: state.theme
    };
  }

  function save() {
    try {
      var api = window.KuroSkill;
      if (!api || !api.storage || typeof api.storage.set !== 'function') return;
      Promise.resolve(api.storage.set('word-tower', snapshot())).catch(function () {});
    } catch (e) {}
  }

  // ==================== 词库工具 ====================
  function todayIso() {
    var t = new Date();
    var m = t.getMonth() + 1;
    var dd = t.getDate();
    return t.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (dd < 10 ? '0' + dd : dd);
  }

  function applyCustomWords() {
    var list = [];
    for (var i = 0; i < state.customWords.length; i++) {
      var w = state.customWords[i];
      if (w && list.indexOf(w) < 0) list.push(w);
    }
    PACKS.custom.words = list;
  }

  function applyTheme() {
    try {
      document.body.setAttribute('data-theme', state.theme === 'night' ? 'night' : 'day');
    } catch (e) {}
    var b = $('btn-theme');
    if (b) b.textContent = state.theme === 'night' ? '🌙' : '☀️';
  }

  function activePacks() {
    var out = [];
    for (var i = 0; i < PACK_ORDER.length; i++) {
      var id = PACK_ORDER[i];
      if (state.selected.indexOf(id) < 0) continue;
      if (id !== 'custom' && !state.unlocked[id]) continue;
      if (!PACKS[id] || !PACKS[id].words.length) continue;
      out.push(id);
    }
    return out.length ? out : ['basic'];
  }

  function pickWord(lenMin, lenMax) {
    var pools = activePacks();
    var tries = 0;
    while (tries < 60) {
      tries++;
      var pid = pools[ri(pools.length)];
      var list = PACKS[pid].words;
      var w = list[ri(list.length)];
      if (!w || w.indexOf('?') >= 0) continue;
      if (w.length >= lenMin && w.length <= lenMax) return w;
    }
    var fallback = ['cat', 'red', 'sun', 'bug', 'hat', 'dog', 'cup', 'map'];
    return fallback[ri(fallback.length)];
  }

  // ==================== 数值 ====================
  function diffCfg() {
    return CFG.diff[state.diff] || CFG.diff.easy;
  }

  function dmgPerChar() {
    return Math.max(1, Math.round((1 + state.claw) * (1 + 0.12 * state.rhythm)));
  }

  function clawPrice() {
    return Math.round(CFG.claw.base * Math.pow(CFG.claw.mul, state.claw));
  }

  function rhythmPrice() {
    return Math.round(CFG.rhythm.base * Math.pow(CFG.rhythm.mul, state.rhythm));
  }

  function denPrice() {
    return Math.round(CFG.den.base * Math.pow(CFG.den.mul, state.den));
  }

  function hpOf(len, wave) {
    if (wave <= 3) return len;
    var k = 1 + 0.16 * (Math.max(1, wave) - 1);
    return Math.max(1, Math.ceil(len * k * diffCfg().hp));
  }

  // 击退：按「秒数路程」算，快慢敌人节奏一致
  function knockMul() {
    return state.diff === 'easy' ? 1.3 : 1;
  }

  function knock(t) {
    if (!t || t.isDrop) return;
    t.dist = Math.min(CFG.maxR, t.dist + t.speed * CFG.kbHit * knockMul());
  }

  function bump(t) {
    if (!t || !t.el) return;
    t.el.classList.remove('kb');
    void t.el.offsetWidth;
    t.el.classList.add('kb');
    setTimeout(function () {
      if (t.el) t.el.classList.remove('kb');
    }, 240);
  }

  // 打完一整词还没死：换一个新词接着打
  function refillWord(t) {
    var len = t.word.length;
    var w = t.word;
    for (var i = 0; i < 40; i++) {
      var cand = pickWord(len, len);
      if (cand && cand !== t.word) {
        w = cand;
        break;
      }
    }
    t.word = w;
    t.typed = 0;
    t.t0 = 0;
    t.err = 0;
    t.dist = Math.min(CFG.maxR, t.dist + t.speed * CFG.kbRound * knockMul());
    renderEnemyWord(t);
    bump(t);
    sfx('click');
    refreshKeyTarget();
  }

  function speedMul(wave) {
    return Math.min(2.2, 1 + 0.05 * (Math.max(1, wave) - 1)) * diffCfg().speed;
  }

  // ==================== 场地渲染 ====================
  function place(el, dist, angle) {
    var r = dist / CFG.maxR;
    var sin = Math.sin(angle);
    el.style.left = 50 + Math.cos(angle) * r * 46 + '%';
    el.style.top = 50 + sin * r * 46 + '%';
    var south = sin > 0.35;
    if (south !== el.__south) {
      el.__south = south;
      el.classList.toggle('south', south);
    }
  }

  function makeEl(cls) {
    var n = document.createElement('div');
    n.className = cls;
    return n;
  }

  function renderEnemyWord(e) {
    var html = '';
    for (var i = 0; i < e.word.length; i++) {
      var cls = 'ch';
      if (i < e.typed) cls += ' done';
      html += '<span class="' + cls + '">' + e.word.charAt(i) + '</span>';
    }
    e.wordEl.innerHTML = html;
  }

  // ==================== 局内 ====================
  function startRun() {
    var dc = diffCfg();
    state.phase = 'playing';
    state.wave = 0;
    state.maxHearts = dc.hearts;
    state.hearts = dc.hearts;
    state.revive = dc.revive || 0;
    state.fish = 0;
    state.claw = 0;
    state.rhythm = 0;
    state.den = 0;
    state.mint = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.totalKill = 0;
    state.endless = false;
    state.newBest = false;
    state.enemies = [];
    state.drops = [];
    state.target = null;
    state.queue = [];
    state.paused = false;
    state.nearCat = false;
    hidePauseMask();
    var arenaNode = $('arena');
    if (arenaNode) arenaNode.classList.remove('danger');
    state.waveFish = 0;
    state.denUsed = false;
    state.plays += 1;

    $('layer-enemies').innerHTML = '';
    $('layer-drops').innerHTML = '';
    $('layer-fx').innerHTML = '';

    renderHearts();
    renderHUD();
    renderShopBar();
    syncInput();

    react('stretch', 1600);
    sfx('chime');

    nextWave();
    state.lastTs = performance.now();
  }

  // ==================== 波次横幅 ====================
  var bannerTimer = 0;
  function showBanner(wave) {
    var b = $('wave-banner');
    if (!b) return;
    var zh = state.lang === 'zh';
    var sub = '';
    if (wave === 1) sub = zh ? '先练一个键' : 'one key to start';
    else if (wave === 4) sub = zh ? '它们开始扛揍了' : 'they take more hits now';
    else if (!state.endless && wave === CFG.gateWave) sub = zh ? '最后一波！' : 'final wave!';
    b.innerHTML = '<i>' + (zh ? '第 ' + wave + ' 波' : 'Wave ' + wave) + '</i>' + (sub ? '<span>' + sub + '</span>' : '');
    b.hidden = false;
    b.classList.remove('show');
    void b.offsetWidth;
    b.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () {
      b.hidden = true;
      b.classList.remove('show');
    }, 1600);
  }

  // ==================== 暂停 ====================
  function setPaused(on) {
    var want = !!on && state.phase === 'playing';
    state.paused = want;
    var m = $('pause-mask');
    if (m) m.hidden = !want;
    if (want) {
      var t = d();
      var ti = $('pause-title');
      var sb = $('pause-sub');
      var rb = $('btn-resume');
      if (ti) ti.textContent = t.pause || '暂停';
      if (sb) sb.textContent = state.lang === 'zh' ? '按 Esc 或空格继续' : 'Esc or Space to resume';
      if (rb) rb.textContent = t.resume || '继续';
    } else {
      state.lastTs = performance.now();
    }
  }

  function nextWave() {
    state.wave += 1;
    state.queue = buildWave(state.wave);
    state.spawnTimer = CFG.firstSpawn;
    state.waveDelay = 0;
    renderHUD();
    showBanner(state.wave);
    if (state.wave > 1) react('curious', 1200);
  }

  function buildWave(wave) {
    var n = Math.min(14, 3 + wave);
    var out = [];
    var baseAngle = rnd(Math.PI * 2);
    var picked = [];
    for (var i = 0; i < n; i++) {
      var roll = Math.random();
      var type;
      if (wave === 1) {
        type = 'bug';
      } else if (wave === 2) {
        type = roll < 0.75 ? 'bug' : 'small';
      } else if (wave <= 5) {
        type = roll < 0.5 ? 'bug' : roll < 0.9 ? 'small' : 'big';
      } else {
        type = roll < 0.3 ? 'bug' : roll < 0.78 ? 'small' : 'big';
      }
      var range = CFG.len[type];
      var len = range[0] + ri(range[1] - range[0] + 1);
      var word = pickWord(Math.max(1, len - 1), len + 1);
      var guard = 0;
      while (prefixClash(word, picked) && guard++ < 40) {
        word = pickWord(Math.max(1, len - 1), len + 1);
      }
      picked.push(word);
      out.push({
        type: type,
        word: word,
        angle: baseAngle + (i / n) * Math.PI * 2 + rnd(0.5),
        delay: i * CFG.spawnGap
      });
    }
    return out;
  }

  // 同一个波次里，任何两个词都不能互为前缀。
  // 否则会出现 "o" 和 "one" 并排：按 o 到底打谁，孩子会分不清。
  function prefixClash(word, list) {
    for (var i = 0; i < list.length; i++) {
      var w = list[i];
      if (w === word) return true;
      if (w.indexOf(word) === 0) return true;
      if (word.indexOf(w) === 0) return true;
    }
    return false;
  }

  function spawnEnemy(spec) {
    var type = spec.type;
    var len = spec.word.length;
    var e = {
      id: ++state.seq,
      type: type,
      word: spec.word,
      typed: 0,
      hp: hpOf(len, state.wave),
      maxHp: hpOf(len, state.wave),
      dist: CFG.maxR,
      speed: CFG.speed[type] * speedMul(state.wave),
      angle: spec.angle,
      err: 0,
      t0: 0
    };
    e.hp = Math.max(1, e.hp);
    e.maxHp = e.hp;
    e.need = Math.min(e.word.length, Math.ceil(e.hp / dmgPerChar()));

    var el = makeEl('enemy t-' + type);
    var mob = makeEl('mob');
    mob.innerHTML = MOB[type] || MOB.bug;
    var word = makeEl('word');
    var bar = makeEl('bar');
    var fill = document.createElement('b');
    bar.appendChild(fill);
    var hpnum = makeEl('hpnum');
    el.appendChild(mob);
    el.appendChild(word);
    el.appendChild(bar);
    el.appendChild(hpnum);
    e.el = el;
    e.wordEl = word;
    e.barEl = fill;
    e.hpNumEl = hpnum;
    place(el, e.dist, e.angle);
    $('layer-enemies').appendChild(el);
    renderEnemyWord(e);
    fill.style.width = '100%';
    renderHpNum(e);
    state.enemies.push(e);
  }

  // 血条上挂个小数字：只有"一遍打不完"的敌人才显示，前 3 波保持干净
  function renderHpNum(e) {
    if (!e.hpNumEl) return;
    var show = e.maxHp > e.word.length;
    e.hpNumEl.textContent = show ? Math.max(0, e.hp) + '/' + e.maxHp : '';
    e.hpNumEl.hidden = !show;
  }

  function nearestEnemy() {
    var best = null;
    for (var i = 0; i < state.enemies.length; i++) {
      var e = state.enemies[i];
      if (!best || e.dist < best.dist) best = e;
    }
    return best;
  }

  function nearestDrop() {
    var best = null;
    for (var i = 0; i < state.drops.length; i++) {
      var e = state.drops[i];
      if (!best || (e.expire - Date.now()) < (best.expire - Date.now())) best = e;
    }
    return best;
  }

  function validTarget(t) {
    return t && t.alive !== false && !t.dead;
  }

  // ==================== 输入 ====================
  function lockedTarget() {
    if (!validTarget(state.target)) {
      state.target = null;
      return null;
    }
    return state.target;
  }

  function pickTargetFor(ch) {
    var cur = lockedTarget();
    if (cur && cur.word.charAt(cur.typed) === ch) return cur;

    var candidates = [];
    for (var i = 0; i < state.enemies.length; i++) {
      var e = state.enemies[i];
      if (e.word.charAt(e.typed) === ch) {
        candidates.push({ t: e, score: e.dist });
      }
    }
    for (var j = 0; j < state.drops.length; j++) {
      var dr = state.drops[j];
      if (dr.word.charAt(dr.typed) === ch) {
        candidates.push({ t: dr, score: dr.dist - 60 });
      }
    }
    if (!candidates.length) return null;
    candidates.sort(function (a, b) {
      return a.score - b.score;
    });
    return candidates[0].t;
  }

  function typeChar(ch) {
    var t = pickTargetFor(ch);
    if (!t) {
      miss();
      return false;
    }
    state.target = t;
    t.typed += 1;
    if (!t.t0) t.t0 = Date.now();
    state.combo += 1;
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    if (COMBO_MILE.indexOf(state.combo) >= 0) celebrate(state.combo);

    if (t.isDrop) {
      renderDropWord(t);
      if (t.typed >= t.word.length) collectDrop(t);
    } else {
      var dmg = dmgPerChar();
      t.hp -= dmg;
      renderEnemyWord(t);
      t.barEl.style.width = clamp((t.hp / t.maxHp) * 100, 0, 100) + '%';
      renderHpNum(t);
      paw();
      // 血量归零只是"不行了"，必须把这一个词打完才真正倒下
      var doomed = t.hp <= 0;
      if (doomed !== t.doomed) {
        t.doomed = doomed;
        t.el.classList.toggle('doomed', doomed);
      }
      if (t.typed >= t.word.length) {
        if (doomed) killEnemy(t);
        else refillWord(t);
      } else {
        knock(t);
        if (state.combo % 10 === 0) sfx('click');
      }
    }
    syncInput();
    renderHUD();
    refreshKeyTarget();
    keySound(ch);
    return true;
  }

  function miss() {
    state.combo = 0;
    errSound();
    var t = lockedTarget();
    if (t) t.err = (t.err || 0) + 1;
    if (t || state.enemies.length || state.drops.length) {
      floatGrade('miss', 108, -Math.PI / 2);
    }
    var ib = $('inputbar');
    if (ib) {
      ib.classList.add('err');
      setTimeout(function () {
        if (ib) ib.classList.remove('err');
      }, 220);
    }
    syncInput();
    renderHUD();
  }

  var lastPaw = 0;
  function paw() {
    var now = Date.now();
    if (now - lastPaw < 90) return;
    lastPaw = now;
    var cat = $('cat');
    if (!cat) return;
    cat.classList.add('paw');
    if (catShot.happy) {
      cat.classList.add('happy');
      setTimeout(function () {
        cat.classList.remove('happy');
      }, 150);
    }
    setTimeout(function () {
      cat.classList.remove('paw');
    }, 110);
  }

  function killEnemy(e) {
    e.dead = true;
    if (state.target === e) state.target = null;

    var dt = e.t0 ? Date.now() - e.t0 : 99999;
    var grade = e.err > 0 ? 'good' : dt <= 1500 ? 'perfect' : dt <= 3600 ? 'good' : '';
    if (grade) floatGrade(grade, e.dist, e.angle);
    if (grade === 'perfect') {
      state.combo += 1;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;
      sfx('chime');
    }

    e.el.classList.add('dying');
    clawFx(e.dist, e.angle);
    var node = e.el;
    setTimeout(function () {
      if (node && node.parentNode) node.parentNode.removeChild(node);
    }, 280);
    state.enemies = state.enemies.filter(function (x) {
      return x !== e;
    });
    state.totalKill += 1;

    var gain = CFG.fish[e.type] * (state.combo >= 10 ? 1.5 : 1);
    gain = Math.round(gain);
    state.fish += gain;
    state.waveFish += gain;
    floatText('+' + gain + '🐟', e.dist, e.angle, '#DDA23C');

    if (Math.random() < CFG.dropMintChance) {
      spawnDrop('mint');
    } else if (Math.random() < CFG.dropFishChance) {
      spawnDrop('fish');
    }
    renderHUD();
    renderShopBar();
  }

  var COMBO_MILE = [10, 25, 50, 100, 150, 200, 300];

  // 连击里程碑：猫欢呼 + 金色光圈 + 琶音
  function celebrate(n) {
    var cat = $('cat');
    if (cat) {
      cat.classList.add('cheer');
      setTimeout(function () {
        cat.classList.remove('cheer');
      }, 760);
    }
    react('cheer', 900);
    var layer = $('layer-fx');
    if (layer) {
      var f = makeEl('combo-flash');
      f.textContent = n + (state.lang === 'zh' ? ' 连击!' : ' COMBO!');
      layer.appendChild(f);
      setTimeout(function () {
        if (f.parentNode) f.parentNode.removeChild(f);
      }, 1250);
    }
    [523.25, 659.25, 783.99, 1046.5].forEach(function (hz, i) {
      setTimeout(function () {
        tone(hz, 0.16, 0.1, 'triangle');
      }, i * 70);
    });
  }

  // 拍中时飞散的小爪印
  function clawFx(dist, angle) {
    var layer = $('layer-fx');
    if (!layer) return;
    var glyph = ['✧', '🐾', '✦', '✧'];
    for (var i = 0; i < 4; i++) {
      var s = makeEl('claw-fx');
      s.textContent = glyph[i];
      place(s, dist, angle);
      s.style.setProperty('--dx', (ri(46) - 23) + 'px');
      s.style.setProperty('--dy', (-14 - ri(26)) + 'px');
      s.style.animationDelay = i * 28 + 'ms';
      layer.appendChild(s);
      (function (n) {
        setTimeout(function () {
          if (n.parentNode) n.parentNode.removeChild(n);
        }, 760);
      })(s);
    }
  }

  function floatGrade(kind, dist, angle) {
    var layer = $('layer-fx');
    if (!layer) return;
    var label = kind === 'perfect' ? 'PERFECT!' : kind === 'good' ? 'GOOD' : 'MISS';
    var f = makeEl('grade g-' + kind);
    var s = document.createElement('span');
    s.textContent = label;
    f.appendChild(s);
    place(f, Math.min(dist, CFG.maxR * 0.55), angle);
    layer.appendChild(f);
    setTimeout(function () {
      if (f.parentNode) f.parentNode.removeChild(f);
    }, 950);
  }

  function floatText(txt, dist, angle, color) {
    var f = makeEl('fx-item');
    f.textContent = txt;
    f.style.color = color || '#F2A65A';
    place(f, dist, angle);
    $('layer-fx').appendChild(f);
    setTimeout(function () {
      if (f.parentNode) f.parentNode.removeChild(f);
    }, 720);
  }

  // ---- 掉落物 ----
  function spawnDrop(kind) {
    var drop = {
      isDrop: true,
      kind: kind,
      word: kind === 'mint' ? 'catnip' : 'fish',
      typed: 0,
      dist: 70 + rnd(70),
      angle: rnd(Math.PI * 2),
      expire: Date.now() + CFG.dropTtl * 1000
    };
    var el = makeEl('drop' + (kind === 'mint' ? ' mint' : ''));
    var word = makeEl('word');
    var tick = makeEl('tick');
    var fill = document.createElement('b');
    tick.appendChild(fill);
    el.appendChild(word);
    el.appendChild(tick);
    drop.el = el;
    drop.wordEl = word;
    drop.tickEl = fill;
    place(el, drop.dist, drop.angle);
    $('layer-drops').appendChild(el);
    renderDropWord(drop);
    state.drops.push(drop);
  }

  function renderDropWord(drop) {
    var html = '';
    for (var i = 0; i < drop.word.length; i++) {
      var cls = 'ch';
      if (i < drop.typed) cls += ' done';
      html += '<span class="' + cls + '">' + drop.word.charAt(i) + '</span>';
    }
    drop.wordEl.innerHTML = html;
  }

  function collectDrop(drop) {
    drop.dead = true;
    if (state.target === drop) state.target = null;
    state.drops = state.drops.filter(function (x) {
      return x !== drop;
    });
    if (drop.el && drop.el.parentNode) drop.el.parentNode.removeChild(drop.el);

    if (drop.kind === 'mint') {
      state.mint += 1;
      useMint();
    } else {
      var gain = 4;
      state.fish += gain;
      state.waveFish += gain;
      floatText('+' + gain + '🐟', drop.dist, drop.angle, '#DDA23C');
      sfx('chime');
    }
    renderHUD();
    renderShopBar();
  }

  function useMint() {
    if (state.mint <= 0) return;
    state.mint -= 1;
    var list = state.enemies.slice();
    list.forEach(function (e) {
      e.hp = 0;
      killEnemy(e);
    });
    sfx('meow');
    react('happy', 1500);
    toast(d().catnip);
    renderHUD();
    renderShopBar();
  }

  // ---- 猫受伤 ----
  function biteCat(e) {
    var idx = state.enemies.indexOf(e);
    if (idx >= 0) {
      e.dead = true;
      if (e.el && e.el.parentNode) e.el.parentNode.removeChild(e.el);
      state.enemies.splice(idx, 1);
      if (state.target === e) state.target = null;
    }
    state.hearts -= 1;
    state.combo = 0;
    var cat = $('cat');
    if (cat) {
      cat.classList.add('hurt');
      setTimeout(function () {
        cat.classList.remove('hurt');
      }, 340);
    }
    var arena = $('arena');
    if (arena) {
      arena.classList.add('shake');
      setTimeout(function () {
        arena.classList.remove('shake');
      }, 240);
    }
    sfx('alert');
    react('slow_blink', 1200);
    renderHearts();
    renderHUD();

    if (state.hearts <= 0) {
      if (state.revive > 0) {
        state.revive -= 1;
        state.hearts = state.maxHearts;
        clearField();
        state.queue = buildWave(state.wave);
        state.spawnTimer = 1.4;
        toast(d().revive);
        renderHearts();
      } else {
        endRun(false);
      }
    }
  }

  function clearField() {
    state.enemies.forEach(function (e) {
      if (e.el && e.el.parentNode) e.el.parentNode.removeChild(e.el);
    });
    state.enemies = [];
    state.target = null;
  }

  // ---- 波次推进 ----
  function waveDone() {
    var last = state.wave;
    if (!state.endless && last >= CFG.gateWave) {
      endRun(true);
      return;
    }
    if (last % 3 === 0 && !state.endless) {
      showLevelUp(last);
      return;
    }
    state.waveDelay = 1.3;
  }

  function endRun(win) {
    state.phase = 'result';
    hidePauseMask();
    state.nearCat = false;
    var arenaNode = $('arena');
    if (arenaNode) arenaNode.classList.remove('danger');
    var waves = state.wave;
    var key = state.diff;
    if (waves > (state.best[key] || 0)) {
      state.best[key] = waves;
      state.newBest = true;
    }
    var yarn = 1 + Math.floor(waves / 4);
    if (win) yarn += 3;
    var daily = todayIso();
    if (state.lastDaily !== daily) {
      yarn += 1;
      state.lastDaily = daily;
    }
    state.yarn += yarn;
    state.earnYarn = yarn;
    save();

    if (win) {
      react('cheer', 2200);
      sfx('chime');
      bubble({
        title: fmt(d().bubbleWin, { n: waves }),
        sub: '+' + yarn + ' 🧶 · ' + d().yarnGet,
        icon: '🏆',
        accent: 'violet',
        ttlMs: 9000
      });
    } else {
      react('doze', 2000);
      sfx('notice');
      bubble({
        title: fmt(d().bubbleLose, { n: waves }),
        sub: '+' + yarn + ' 🧶 · ' + d().yarnGet,
        icon: '🐾',
        accent: 'amber',
        ttlMs: 9000
      });
    }
    updateDock();
    showResult(win);
  }

  function updateDock() {
    var best = state.best[state.diff] || 0;
    if (state.phase === 'playing') {
      dock({
        value: String(state.wave),
        unit: state.lang === 'zh' ? '波' : 'w',
        badge: state.endless ? d().endlessTag : '❤' + state.hearts,
        tooltip: fmt(d().wave, { w: state.wave }),
        accent: 'amber'
      });
    } else if (best > 0) {
      dock({
        value: String(best),
        unit: state.lang === 'zh' ? '波' : 'w',
        badge: d().best,
        tooltip: d().title,
        accent: 'violet'
      });
    } else {
      dock({
        value: d().dockIdle,
        badge: '',
        tooltip: d().title,
        accent: 'lime'
      });
    }
  }

  // ==================== 主循环 ====================
  function loop(ts) {
    state.raf = requestAnimationFrame(loop);
    if (state.phase !== 'playing' || state.paused) {
      state.lastTs = ts;
      return;
    }
    var dt = Math.min(0.06, (ts - state.lastTs) / 1000 || 0);
    state.lastTs = ts;
    if (dt <= 0) return;

    // 虚拟键盘目标键跟随（节流）
    state.kbTick = (state.kbTick || 0) + 1;
    if (state.kbTick % 8 === 1) refreshKeyTarget();

    // 看猫打：全自动演示
    if (state.diff === 'demo') {
      state.autoT = (state.autoT || 0) - dt;
      if (state.autoT <= 0) {
        var auto = lockedTarget() || nearestEnemy();
        if (auto) {
          var ach = auto.word.charAt(auto.typed);
          if (ach) {
            var aok = typeChar(ach);
            flashKey(ach, aok);
          }
          state.autoT = 0.3 + Math.random() * 0.18;
        } else {
          state.autoT = 0.25;
        }
      }
    }

    // 生成队列
    if (state.queue.length) {
      state.spawnTimer -= dt;
      var guard = 0;
      while (state.queue.length && state.spawnTimer <= 0 && state.enemies.length < CFG.maxField && guard < 4) {
        guard++;
        var spec = state.queue.shift();
        spawnEnemy(spec);
        state.spawnTimer += CFG.spawnGap;
      }
    }

    // 敌人前进
    var arrived = [];
    var nearCat = false;
    for (var i = 0; i < state.enemies.length; i++) {
      var e = state.enemies[i];
      e.dist -= e.speed * dt;
      place(e.el, e.dist, e.angle);
      var hot = e.dist < CFG.arrivalR + 46;
      if (hot !== e.hot) {
        e.hot = hot;
        e.el.classList.toggle('hot', hot);
      }
      if (e.dist < CFG.arrivalR + 30) nearCat = true;
      if (e.dist <= CFG.arrivalR) arrived.push(e);
    }
    // 有人贴到猫身边：场地边缘泛红
    if (nearCat !== state.nearCat) {
      state.nearCat = nearCat;
      var arenaEl = $('arena');
      if (arenaEl) arenaEl.classList.toggle('danger', nearCat);
    }
    if (arrived.length) {
      for (var a = 0; a < arrived.length; a++) {
        if (state.phase !== 'playing') break;
        biteCat(arrived[a]);
      }
    }

    // 掉落物倒计时
    if (state.drops.length) {
      var now = Date.now();
      var gone = [];
      for (var j = 0; j < state.drops.length; j++) {
        var dr = state.drops[j];
        var left = (dr.expire - now) / (CFG.dropTtl * 1000);
        if (left <= 0) gone.push(dr);
        else if (dr.tickEl) dr.tickEl.style.width = clamp(left * 100, 0, 100) + '%';
      }
      gone.forEach(function (g) {
        g.dead = true;
        if (state.target === g) state.target = null;
        if (g.el && g.el.parentNode) g.el.parentNode.removeChild(g.el);
        state.drops = state.drops.filter(function (x) {
          return x !== g;
        });
      });
    }

    // 锁定高亮
    var tgt = lockedTarget();
    for (var k = 0; k < state.enemies.length; k++) {
      var en = state.enemies[k];
      var should = en === tgt;
      if (should !== en.locked) {
        en.locked = should;
        en.el.classList.toggle('locked', should);
      }
    }

    // 播完一波
    if (!state.queue.length && !state.enemies.length && state.phase === 'playing') {
      if (state.waveDelay > 0) {
        state.waveDelay -= dt;
        if (state.waveDelay <= 0) nextWave();
      } else {
        waveDone();
      }
    }
  }

  // ==================== 渲染 UI ====================
  function renderHUD() {
    var wn = $('wave-n');
    if (wn) wn.textContent = state.wave;
    var cap = $('lbl-wave-cap');
    if (cap) {
      cap.textContent = state.endless ? d().endlessTag : fmt(d().waveOf, { n: CFG.gateWave });
    }
    var f = $('r-fish');
    if (f) f.textContent = state.fish;
    var y = $('r-yarn');
    if (y) y.textContent = state.yarn;
    var m = $('r-mint');
    if (m) m.textContent = state.mint;
    var c = $('r-combo');
    if (c) c.textContent = state.combo;
    var chip = $('combo-chip');
    if (chip) chip.classList.toggle('hot', state.combo >= 10);
  }

  function renderHearts() {
    var box = $('hearts');
    if (!box) return;
    box.innerHTML = '';
    for (var i = 0; i < state.maxHearts; i++) {
      var h = makeEl('hp-heart');
      if (i >= state.hearts) h.classList.add('off');
      h.textContent = i < state.hearts ? '❤️' : '🤍';
      box.appendChild(h);
    }
  }

  function syncInput() {
    var ok = $('typed-ok');
    var rest = $('typed-rest');
    var hint = $('input-hint');
    var t = lockedTarget();
    if (!ok || !rest) return;
    if (!t) {
      ok.textContent = '';
      rest.textContent = '';
      if (hint) hint.textContent = state.phase === 'playing' ? d().tip : '';
      return;
    }
    ok.textContent = t.word.slice(0, t.typed);
    rest.textContent = t.word.slice(t.typed);
    if (hint) hint.textContent = t.isDrop ? '🎁' : '';
  }

  function renderShopBar() {
    var bar = $('shopbar');
    if (!bar) return;
    var t = d();
    if (!bar.children.length) {
      ['claw', 'rhythm', 'den', 'mint'].forEach(function (k) {
        var n = document.createElement('div');
        n.className = 'mini';
        n.setAttribute('data-key', k);
        n.innerHTML = '<b></b><span class="eff"></span><span class="price"></span>';
        n.addEventListener('click', function () {
          buy(k);
        });
        bar.appendChild(n);
      });
    }
    var clawsMax = state.claw >= CFG.claw.max;
    var denMax = state.den >= CFG.den.max;
    var items = [
      {
        key: 'claw',
        label: fmt('{a} Lv{b}', { a: t.shopClaw, b: state.claw }),
        eff: fmt(t.clawEff, { n: dmgPerChar() }),
        price: clawsMax ? t.maxed : clawPrice() + ' 🐟',
        cls: clawsMax ? 'maxed' : ''
      },
      {
        key: 'rhythm',
        label: fmt('{a} Lv{b}', { a: t.shopRhythm, b: state.rhythm }),
        eff: fmt(t.rhythmEff, { n: Math.round(state.rhythm * 12) }),
        price: state.rhythm >= CFG.rhythm.max ? t.maxed : rhythmPrice() + ' 🐟',
        cls: state.rhythm >= CFG.rhythm.max ? 'maxed' : ''
      },
      {
        key: 'den',
        label: fmt('{a} Lv{b}', { a: t.shopDen, b: state.den }),
        eff: t.denEff,
        price: denMax ? t.maxed : denPrice() + ' 🐟',
        cls: denMax ? 'maxed' : ''
      },
      {
        key: 'mint',
        label: '🍃 ' + t.shopMint,
        eff: t.mintEff,
        price: state.mint > 0 ? '×' + state.mint : t.noMint,
        cls: state.mint > 0 ? '' : 'disabled'
      }
    ];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var node = bar.children[i];
      if (!node) continue;
      node.className = 'mini ' + it.cls;
      var b = node.querySelector('b');
      var eff = node.querySelector('.eff');
      var price = node.querySelector('.price');
      if (b && b.textContent !== it.label) b.textContent = it.label;
      if (eff && eff.textContent !== it.eff) eff.textContent = it.eff;
      if (price && price.textContent !== it.price) price.textContent = it.price;
    }
  }

  function buy(key) {
    if (state.phase !== 'playing') return;
    if (key === 'mint') {
      if (state.mint > 0) useMint();
      return;
    }
    if (key === 'claw') {
      if (state.claw >= CFG.claw.max) return;
      var p = clawPrice();
      if (state.fish < p) return lack();
      state.fish -= p;
      state.claw += 1;
    } else if (key === 'rhythm') {
      if (state.rhythm >= CFG.rhythm.max) return;
      var p2 = rhythmPrice();
      if (state.fish < p2) return lack();
      state.fish -= p2;
      state.rhythm += 1;
    } else if (key === 'den') {
      if (state.den >= CFG.den.max) return;
      var p3 = denPrice();
      if (state.fish < p3) return lack();
      state.fish -= p3;
      state.den += 1;
      state.maxHearts += 1;
      state.hearts = state.maxHearts;
      renderHearts();
    }
    sfx('click');
    react('knead', 1200);
    renderHUD();
    renderShopBar();
  }

  function lack() {
    sfx('notice');
    toast(state.lang === 'zh' ? '鱼干不够' : 'Not enough fish');
  }

  // ==================== 覆盖层 ====================
  function openSheet(html) {
    var ov = $('overlay');
    var sh = $('sheet');
    if (!ov || !sh) return;
    hidePauseMask();
    sh.innerHTML = html;
    ov.hidden = false;
  }

  function hidePauseMask() {
    state.paused = false;
    var m = $('pause-mask');
    if (m) m.hidden = true;
  }

  function closeSheet() {
    var ov = $('overlay');
    if (ov) ov.hidden = true;
  }

  function tutorialBody(first) {
    var t = d();
    var steps = [t.tut1, t.tut2, t.tut3, t.tut4, t.tut5].map(function (s, i) {
      return '<li><b>' + (i + 1) + '</b><span>' + s + '</span></li>';
    }).join('');
    var foot = first
      ? '<div class="sheet-body"><button class="btn" data-act="tut-ok">' + t.tutGo + '</button></div>'
      : '<div class="sheet-body"><button class="btn soft" data-act="tut-back">' + t.tutBack + '</button></div>';
    return (
      '<h2>' + t.tutTitle + '</h2>' +
      '<p class="sheet-sub">' + t.tutSub + '</p>' +
      '<div class="sheet-body"><ol class="tut">' + steps + '</ol></div>' +
      '<div class="sheet-body"><p class="tut-tip">' + t.tutTip + '</p></div>' +
      foot
    );
  }

  function showTutorial(first) {
    state.phase = 'menu';
    openSheet(tutorialBody(first));
    var ok = $('sheet').querySelector('[data-act="tut-ok"]');
    if (ok) {
      ok.addEventListener('click', function () {
        state.tutorialSeen = true;
        save();
        sfx('click');
        showMenu();
      });
    }
    var back = $('sheet').querySelector('[data-act="tut-back"]');
    if (back) {
      back.addEventListener('click', function () {
        sfx('click');
        showMenu();
      });
    }
  }

  function showMenu() {
    state.phase = 'menu';
    var t = d();
    var dBtn = $('btn-diff');
    if (dBtn) {
      dBtn.textContent = state.diff === 'easy' ? t.diffEasy : state.diff === 'normal' ? t.diffNormal : state.diff === 'hard' ? t.diffHard : t.diffDemo;
    }
    var diffs = ['easy', 'normal', 'hard', 'demo'].map(function (k) {
      var on = state.diff === k;
      var name = k === 'easy' ? t.diffEasy : k === 'normal' ? t.diffNormal : k === 'hard' ? t.diffHard : t.diffDemo;
      var note = k === 'easy' ? t.diffEasyNote : k === 'normal' ? t.diffNormalNote : k === 'hard' ? t.diffHardNote : t.diffDemoNote;
      var emo = k === 'easy' ? '🌤' : k === 'normal' ? '⛅' : k === 'hard' ? '🌩' : '👀';
      return (
        '<button class="diff' + (on ? ' on' : '') + '" data-diff="' + k + '">' +
        '<span class="d-emo">' + emo + '</span>' +
        '<span class="d-body"><b>' + name + '</b><p>' + note + '</p></span>' +
        '<span class="d-check">' + (on ? '✓' : '') + '</span>' +
        '</button>'
      );
    }).join('');

    var best = state.best[state.diff] || 0;
    var html =
      '<h2>' + t.title + '</h2>' +
      '<p class="sheet-sub">' + t.sub + '</p>' +
      '<div class="sheet-body">' +
      '<div class="diffs">' + diffs + '</div>' +
      '</div>' +
      '<div class="sheet-body">' +
      '<button class="btn" data-act="start">' + t.start + '</button>' +
      '<div class="btn-row" style="margin-top:9px">' +
      '<button class="btn soft" data-act="shop">🧶 ' + t.shopTitle + '</button>' +
      '<button class="btn soft" data-act="help">' + t.help + '</button>' +
      '<button class="btn soft" data-act="sfx">' + (state.sfx ? t.sfxOn : t.sfxOff) + '</button>' +
      '</div>' +
      '<p class="sheet-sub" style="margin-top:14px">' + fmt(t.progress, { a: t.bestWave, b: best + ' ' + (state.lang === 'zh' ? '波' : 'w') }) + ' · ' + t.rules + '</p>' +
      '</div>';
    openSheet(html);

    $('sheet').querySelectorAll('[data-diff]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.diff = b.getAttribute('data-diff');
        save();
        showMenu();
      });
    });
    var sBtn = $('sheet').querySelector('[data-act="start"]');
    if (sBtn) {
      sBtn.addEventListener('click', function () {
        closeSheet();
        startRun();
      });
    }
    var shopBtn = $('sheet').querySelector('[data-act="shop"]');
    if (shopBtn) shopBtn.addEventListener('click', showShop);
    var helpBtn = $('sheet').querySelector('[data-act="help"]');
    if (helpBtn) {
      helpBtn.addEventListener('click', function () {
        showTutorial(false);
      });
    }
    var sfxBtn = $('sheet').querySelector('[data-act="sfx"]');
    if (sfxBtn) {
      sfxBtn.addEventListener('click', function () {
        state.sfx = !state.sfx;
        save();
        showMenu();
      });
    }
  }

  function showShop() {
    var t = d();
    var cards = PACK_ORDER.map(function (id) {
      var p = PACKS[id];
      var owned = id === 'custom' ? true : !!state.unlocked[id];
      var hasWords = p.words.length > 0;
      var on = owned && hasWords && state.selected.indexOf(id) >= 0;
      var name = state.lang === 'zh' ? p.zh : p.en;
      var cls = 'pack' + (on ? ' on' : '') + (owned ? ' owned' : '');
      if (!owned && state.yarn < p.price) cls += ' lock';
      var bottom;
      if (!owned) bottom = p.price === 0 ? (state.lang === 'zh' ? '免费领取' : 'Free') : fmt(t.unlockedNow, { n: p.price });
      else if (!hasWords) bottom = state.lang === 'zh' ? '还没填词' : 'Empty';
      else bottom = on ? t.inUse : t.notUse;
      var refund = owned && !p.free ? '<span class="refund" data-refund="' + id + '">' + t.refundTag + '</span>' : '';
      return (
        '<div class="' + cls + '" data-pack="' + id + '">' +
        '<span class="emo">' + p.emo + '</span>' +
        '<b>' + name + '</b>' +
        '<p>' + p.sample + ' · ' + p.words.length + (state.lang === 'zh' ? ' 词' : '') + '</p>' +
        '<span class="p">' + bottom + '</span>' + refund +
        '</div>'
      );
    }).join('');

    var mixOn = !!state.unlocked.mix;
    var mixCls = 'pack mix' + (mixOn ? ' on' : '') + (mixOn ? ' owned' : state.yarn < 5 ? ' lock' : '');
    var mixCard =
      '<div class="' + mixCls + '" data-pack="mix">' +
      '<span class="emo">🎲</span>' +
      '<b>' + t.mix + '</b>' +
      '<p>' + t.mixDesc + '</p>' +
      '<span class="p">' + (mixOn ? (state.lang === 'zh' ? '全选' : 'Select all') : t.mixPrice) + '</span>' +
      '</div>';

    var customTxt = state.customWords.join(', ');
    var html =
      '<h2>' + t.shopTitle + '</h2>' +
      '<p class="sheet-sub">' + t.picking + '</p>' +
      '<div class="sheet-body">' +
      '<div class="balance"><span>' + t.balance + '</span><span><b>' + state.yarn + '</b> 🧶</span></div>' +
      '<div class="mywords">' +
      '<b>📖 ' + t.myWords + '</b>' +
      '<p class="mywords-hint">' + t.myWordsHint + '</p>' +
      '<textarea id="mywords-input" rows="3" placeholder="apple, banana, tiger">' + customTxt + '</textarea>' +
      '<button class="btn soft" data-act="save-words" type="button">' + t.myWordsSave + '</button>' +
      '</div>' +
      '<div class="pack-grid">' + cards + mixCard + '</div>' +
      '</div>' +
      '<div class="sheet-body">' +
      '<button class="btn soft" data-act="back">← ' + t.startGame + '</button>' +
      '</div>';
    openSheet(html);

    $('sheet').querySelectorAll('[data-refund]').forEach(function (b) {
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        refundPack(b.getAttribute('data-refund'));
      });
    });
    $('sheet').querySelectorAll('[data-pack]').forEach(function (b) {
      b.addEventListener('click', function () {
        togglePack(b.getAttribute('data-pack'));
      });
    });
    var saveWords = $('sheet').querySelector('[data-act="save-words"]');
    if (saveWords) {
      saveWords.addEventListener('click', function () {
        var box = $('mywords-input');
        var raw = box ? box.value : '';
        var parts = raw.split(/[,\s;，、\n]+/);
        var out = [];
        for (var i = 0; i < parts.length && out.length < 200; i++) {
          var w = parts[i].replace(/[^a-zA-Z]/g, '').toLowerCase();
          if (w.length >= 1 && w.length <= 12 && out.indexOf(w) < 0) out.push(w);
        }
        state.customWords = out;
        applyCustomWords();
        if (out.length) {
          if (state.selected.indexOf('custom') < 0) state.selected.push('custom');
        } else {
          var ci = state.selected.indexOf('custom');
          if (ci >= 0) state.selected.splice(ci, 1);
        }
        save();
        sfx('chime');
        toast(out.length ? t.myWordsSaved + ' · ' + out.length : t.myWordsEmpty);
        showShop();
      });
    }
    var back = $('sheet').querySelector('[data-act="back"]');
    if (back) back.addEventListener('click', showMenu);
  }

  function refundPack(id) {
    var t = d();
    var p = PACKS[id];
    if (!p || !state.unlocked[id] || p.free) return;
    state.unlocked[id] = false;
    var si = state.selected.indexOf(id);
    if (si >= 0) state.selected.splice(si, 1);
    if (state.selected.length < MIN_PACKS) state.selected = FREE_PACKS.slice();
    state.yarn += p.price;
    save();
    showShop();
  }

  function togglePack(id) {
    var t = d();
    if (id === 'mix') {
      if (!state.unlocked.mix) {
        if (state.yarn < 5) {
          toast(t.notEnough);
          sfx('notice');
          return;
        }
        state.yarn -= 5;
        state.unlocked.mix = true;
        sfx('chime');
        react('happy', 1500);
        save();
        showShop();
        return;
      }
      var all = [];
      PACK_ORDER.forEach(function (k) {
        if ((k === 'custom' || state.unlocked[k]) && PACKS[k] && PACKS[k].words.length) all.push(k);
      });
      state.selected = all.length ? all : ['basic'];
      sfx('click');
      save();
      showShop();
      return;
    }
    var p = PACKS[id];
    if (!p) return;
    if (id === 'custom' && !p.words.length) {
      toast(t.myWordsEmpty);
      sfx('notice');
      return;
    }
    if (id !== 'custom' && !state.unlocked[id]) {
      if (state.yarn < p.price) {
        toast(fmt(t.packNeed, { n: p.price - state.yarn }));
        sfx('notice');
        return;
      }
      state.yarn -= p.price;
      state.unlocked[id] = true;
      if (state.selected.indexOf(id) < 0) state.selected.push(id);
      sfx('chime');
      react('happy', 1500);
      save();
      showShop();
      return;
    }
    // 已拥有：切换这一局用不用
    var idx = state.selected.indexOf(id);
    if (idx >= 0) {
      var rest = state.selected.filter(function (k) {
        return k !== id;
      });
      var keep = rest.filter(function (k) {
        return (k === 'custom' || state.unlocked[k]) && PACKS[k] && PACKS[k].words.length;
      });
      if (keep.length < MIN_PACKS) {
        toast(state.lang === 'zh' ? '至少要留 3 个分类' : 'Keep at least 3 packs');
        sfx('notice');
        return;
      }
      state.selected = rest;
    } else {
      state.selected.push(id);
    }
    sfx('click');
    save();
    showShop();
  }

  function showLevelUp(wave) {
    state.phase = 'levelup';
    var t = d();
    var picks = buildPicks();
    var cards = picks.map(function (p, i) {
      return (
        '<button class="pcard ' + p.cls + '" data-pick="' + i + '">' +
        '<span class="picon">' + p.emo + '</span>' +
        '<span class="pbody">' +
        '<span class="row1"><b>' + p.title + '</b><span class="rar ' + p.rarCls + '">' + p.rar + '</span></span>' +
        '<p>' + p.desc + '</p>' +
        '<span class="meta">' + p.meta + '</span>' +
        '</span>' +
        '<span class="key">' + (i + 1) + '</span>' +
        '</button>'
      );
    }).join('');

    var nextW = wave + 3;
    var html =
      '<h2>' + fmt(t.levelup, { w: wave }) + '</h2>' +
      '<p class="sheet-sub">' + t.levelupSub + '</p>' +
      '<div class="sheet-body"><div class="pcards">' + cards + '</div></div>' +
      '<div class="sheet-body"><p class="sheet-sub" style="margin-top:0">' + fmt(t.nextCard, { n: nextW }) + '</p></div>';
    openSheet(html);
    react('groom', 1500);
    sfx('chime');

    $('sheet').querySelectorAll('[data-pick]').forEach(function (b) {
      b.addEventListener('click', function () {
        takePick(picks[parseInt(b.getAttribute('data-pick'), 10)]);
      });
    });
    state.picks = picks;
  }

  function buildPicks() {
    var t = d();
    var out = [];
    var clawMax = state.claw >= CFG.claw.max;

    if (!clawMax) {
      out.push({
        kind: 'claw',
        emo: '🐾',
        title: t.clawTitle,
        desc: t.clawDesc,
        rar: t.rareRare,
        rarCls: 'r',
        cls: 'rare',
        meta:
          fmt('{a} Lv{b}', { a: t.shopClaw, b: state.claw }) +
          ' → Lv' + (state.claw + 1) +
          ' ・ ' + fmt(t.clawEff, { n: dmgPerChar() }) +
          ' → ' + Math.round((1 + state.claw + 1) * (1 + 0.12 * state.rhythm))
      });
    }
    if (state.rhythm < CFG.rhythm.max) {
      out.push({
        kind: 'rhythm',
        emo: '🎵',
        title: t.rhythmTitle,
        desc: t.rhythmDesc,
        rar: t.rareCommon,
        rarCls: '',
        cls: '',
        meta:
          fmt('{a} Lv{b}', { a: t.shopRhythm, b: state.rhythm }) +
          ' → Lv' + (state.rhythm + 1) +
          ' ・ ' + fmt(t.rhythmEff, { n: Math.round(state.rhythm * 12) }) +
          ' → ' + Math.round((state.rhythm + 1) * 12) + '%'
      });
    }
    if (state.den < CFG.den.max && !state.denUsed) {
      out.push({
        kind: 'den',
        emo: '🏮',
        title: t.denTitle,
        desc: t.denDesc + ' ' + t.perfect,
        rar: t.rareLegend,
        rarCls: 'l',
        cls: 'legend',
        meta: (state.lang === 'zh' ? '心 ' : 'hearts ') + state.maxHearts + ' → ' + (state.maxHearts + 1)
      });
    }

    // 补齐到三张
    while (out.length < 3) {
      out.push({
        kind: 'fish',
        emo: '🐟',
        title: state.lang === 'zh' ? '鱼干补给' : 'Fish Supply',
        desc: state.lang === 'zh' ? '立刻拿到一笔鱼干，够买一次升级。' : 'A quick bundle of fish, enough for one upgrade.',
        rar: t.rareCommon,
        rarCls: '',
        cls: '',
        meta: '+' + 14 + ' 🐟'
      });
    }
    // 洗一下顺序但保持三张
    return out.slice(0, 3);
  }

  function takePick(pick) {
    if (!pick) return;
    if (state.phase !== 'levelup') return;
    if (pick.kind === 'claw' && state.claw >= CFG.claw.max) return;
    if (pick.kind === 'rhythm' && state.rhythm >= CFG.rhythm.max) return;
    if (pick.kind === 'den' && state.den >= CFG.den.max) return;
    if (pick.kind === 'claw') state.claw += 1;
    else if (pick.kind === 'rhythm') state.rhythm += 1;
    else if (pick.kind === 'den') {
      state.den += 1;
      state.denUsed = true;
      state.maxHearts += 1;
      state.hearts = state.maxHearts;
      renderHearts();
    } else if (pick.kind === 'fish') state.fish += 14;

    closeSheet();
    state.phase = 'playing';
    state.lastTs = performance.now();
    renderHUD();
    renderShopBar();
    nextWave();
  }

  function gradeOf(win) {
    if (win) return 'S';
    if (state.wave >= 9) return 'A';
    if (state.wave >= 6) return 'B';
    return 'C';
  }

  var STAR_N = { S: 3, A: 3, B: 2, C: 1 };

  function showResult(win) {
    var t = d();
    var g = gradeOf(win);
    var stars = '';
    for (var si = 0; si < 3; si++) {
      stars += '<i' + (si < STAR_N[g] ? '' : ' class="off"') + ' style="animation-delay:' + (120 + si * 110) + 'ms">★</i>';
    }
    var gradeNote = state.lang === 'zh'
      ? { S: '猫猫崇拜你', A: '守得很稳', B: '还能更稳', C: '先热热身' }[g]
      : { S: 'The cat adores you', A: 'Solid hold', B: 'Getting there', C: 'One more run' }[g];
    var html =
      '<h2>' + (win ? t.win : t.lose) + '</h2>' +
      '<div class="grade-badge g-' + g + '"><b>' + g + '</b><span>' + gradeNote + '</span><div class="stars">' + stars + '</div></div>' +
      '<div class="result-big"><div class="num">' + state.wave + '</div><div class="unit">' + (state.lang === 'zh' ? '波' : 'waves') + '</div></div>' +
      '<div class="result-rows">' +
      '<div class="result-row"><span>' + t.fishGet + '</span><b>' + state.fish + ' 🐟</b></div>' +
      '<div class="result-row"><span>' + t.yarnGet + '</span><b>+' + (state.earnYarn || 0) + ' 🧶</b></div>' +
      '<div class="result-row"><span>' + (state.lang === 'zh' ? '最高连击' : 'Best combo') + '</span><b>' + state.maxCombo + ' ⚡</b></div>' +
      '<div class="result-row"><span>' + t.bestWave + '</span><b>' + (state.best[state.diff] || 0) + (state.newBest ? ' · ' + t.newBest : '') + '</b></div>' +
      '</div>' +
      '<div class="sheet-body">' +
      (win && !state.endless
        ? '<button class="btn" data-act="endless">' + t.endless + '</button>'
        : '<button class="btn" data-act="again">' + t.again + '</button>') +
      '<button class="btn soft" data-act="menu" style="margin-top:9px">' + t.shopTitle + '</button>' +
      '</div>';
    openSheet(html);

    var eBtn = $('sheet').querySelector('[data-act="endless"]');
    if (eBtn) {
      eBtn.addEventListener('click', function () {
        closeSheet();
        state.phase = 'playing';
        state.endless = true;
        state.hearts = state.maxHearts;
        renderHearts();
        nextWave();
      });
    }
    var aBtn = $('sheet').querySelector('[data-act="again"]');
    if (aBtn) {
      aBtn.addEventListener('click', function () {
        closeSheet();
        startRun();
      });
    }
    var mBtn = $('sheet').querySelector('[data-act="menu"]');
    if (mBtn) mBtn.addEventListener('click', showShop);
  }

  var toastTimer = 0;
  function toast(msg) {
    var n = $('toast');
    if (!n) return;
    n.textContent = msg;
    n.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      n.hidden = true;
    }, 2200);
  }

  // ==================== 虚拟键盘 ====================
  var KB_ROWS = [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm']
  ];

  function buildKeyboard() {
    var box = $('keyboard');
    if (!box || box.childElementCount) return;
    KB_ROWS.forEach(function (row, ri) {
      var r = makeEl('kb-row');
      if (ri === 1) r.classList.add('kb-row-2');
      row.forEach(function (ch) {
        var k = makeEl('kb-key');
        k.textContent = ch.toUpperCase();
        k.setAttribute('data-key', ch);
        if (/[0-9]/.test(ch)) k.classList.add('kb-num');
        r.appendChild(k);
      });
      box.appendChild(r);
    });
  }

  function kbKeyFor(ch) {
    var box = $('keyboard');
    if (!box || !ch) return null;
    return box.querySelector('.kb-key[data-key="' + ch.toLowerCase() + '"]');
  }

  function flashKey(ch, ok) {
    var k = kbKeyFor(ch);
    if (!k) return;
    k.classList.add(ok ? 'hit' : 'bad');
    setTimeout(function () {
      k.classList.remove('hit', 'bad');
    }, 140);
  }

  function refreshKeyTarget() {
    var box = $('keyboard');
    if (!box) return;
    var old = box.querySelectorAll('.kb-key.aim, .kb-key.aim2');
    for (var i = 0; i < old.length; i++) {
      old[i].classList.remove('aim');
      old[i].classList.remove('aim2');
    }
    if (state.phase !== 'playing') return;
    var cur = lockedTarget() || nearestEnemy();
    var curCh = cur ? cur.word.charAt(cur.typed) : '';

    // 其他可打的字：淡橙描边，告诉玩家「这几个也能按」
    var others = {};
    for (var j = 0; j < state.enemies.length; j++) {
      var e = state.enemies[j];
      if (e === cur || !validTarget(e)) continue;
      var ch = e.word.charAt(e.typed);
      if (ch) others[ch] = true;
    }
    for (var k = 0; k < state.drops.length; k++) {
      var dr = state.drops[k];
      if (dr === cur || !validTarget(dr)) continue;
      var dch = dr.word.charAt(dr.typed);
      if (dch) others[dch] = true;
    }
    for (var oc in others) {
      if (oc === curCh) continue;
      var ko = kbKeyFor(oc);
      if (ko) ko.classList.add('aim2');
    }
    if (curCh) {
      var kc = kbKeyFor(curCh);
      if (kc) kc.classList.add('aim');
    }
  }

  function nearestEnemy() {
    var best = null;
    for (var i = 0; i < state.enemies.length; i++) {
      var e = state.enemies[i];
      if (!validTarget(e)) continue;
      if (!best || e.dist < best.dist) best = e;
    }
    return best;
  }

  // ==================== 键盘 ====================
  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    // 暂停：Esc 开关，暂停时按空格/回车继续
    if (e.key === 'Escape') {
      e.preventDefault();
      if (state.phase === 'playing') setPaused(!state.paused);
      return;
    }
    if (state.paused) {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setPaused(false);
      }
      return;
    }

    if (state.phase === 'levelup') {
      if (e.key === '1' || e.key === '2' || e.key === '3') {
        var idx = parseInt(e.key, 10) - 1;
        if (state.picks && state.picks[idx]) {
          e.preventDefault();
          takePick(state.picks[idx]);
        }
      }
      return;
    }

    if (state.phase !== 'playing') return;

    var code = e.code;
    var ch = null;
    if (/^Key[A-Z]$/.test(code)) ch = code.charAt(3).toLowerCase();
    else if (/^Digit[0-9]$/.test(code)) ch = code.charAt(5);
    else if (/^Numpad[0-9]$/.test(code)) ch = code.charAt(6);
    else if (/^Space$/.test(code)) {
      e.preventDefault();
      return;
    }
    if (!ch) return;
    if (state.diff === 'demo') return;
    e.preventDefault();
    var ok = typeChar(ch);
    flashKey(ch, ok);
    if (!ok) {
      setTimeout(function () {
        refreshKeyTarget();
      }, 150);
    }
  }

  // ==================== 启动 ====================
  function bindUI() {
    document.addEventListener('keydown', onKey);
    var sfxBtn = $('btn-sfx');
    if (sfxBtn) {
      sfxBtn.addEventListener('click', function () {
        state.sfx = !state.sfx;
        sfxBtn.textContent = state.sfx ? d().sfxOn : d().sfxOff;
        save();
      });
    }
    var shopBtn = $('btn-shop');
    if (shopBtn) shopBtn.addEventListener('click', showShop);

    // 暂停入口
    var pauseBtn = $('btn-pause');
    if (pauseBtn) {
      pauseBtn.addEventListener('click', function () {
        setPaused(!state.paused);
      });
    }
    var resumeBtn = $('btn-resume');
    if (resumeBtn) {
      resumeBtn.addEventListener('click', function () {
        setPaused(false);
      });
    }
    // 桌宠窗口被切走时自动暂停，免得回头发现猫已经被咬了
    // 只有窗口真正获得过焦点才启用，否则开局就被误判成"失焦"
    var hadFocus = false;
    window.addEventListener('focus', function () {
      hadFocus = true;
    });
    window.addEventListener('blur', function () {
      if (!hadFocus) return;
      if (state.phase === 'playing' && !state.paused) setPaused(true);
    });
    var themeBtn = $('btn-theme');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        state.theme = state.theme === 'night' ? 'day' : 'night';
        applyTheme();
        save();
        sfx('click');
      });
    }
    var diffBtn = $('btn-diff');
    if (diffBtn) {
      diffBtn.addEventListener('click', function () {
        var order = ['easy', 'normal', 'hard', 'demo'];
        var i = order.indexOf(state.diff);
        state.diff = order[(i + 1) % order.length];
        diffBtn.textContent = state.diff === 'easy' ? d().diffEasy : state.diff === 'normal' ? d().diffNormal : state.diff === 'hard' ? d().diffHard : d().diffDemo;
        save();
        if (state.phase === 'menu') showMenu();
      });
    }
  }

  async function init() {
    state.lang = 'zh';
    buildKeyboard();
    bindUI();

    var api = window.KuroSkill;
    if (api) {
      try {
        if (typeof api.ready === 'function') {
          var info = await api.ready();
          if (info && typeof info.locale === 'string') {
            state.lang = info.locale.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
          }
        }
      } catch (e) {}
      try {
        if (api.storage && typeof api.storage.get === 'function') {
          var saved = await api.storage.get('word-tower');
          var clean = cleanSave(saved);
          state.yarn = clean.yarn;
          state.unlocked = clean.unlocked;
          state.best = clean.best;
          state.diff = clean.diff;
          state.sfx = clean.sfx;
          state.plays = clean.plays;
          state.lastDaily = clean.lastDaily;
          state.selected = clean.selected;
          state.customWords = clean.customWords;
          state.theme = clean.theme;
          applyCustomWords();
        }
      } catch (e) {}
    }

    var sfxBtn = $('btn-sfx');
    if (sfxBtn) sfxBtn.textContent = state.sfx ? '🔊' : '🔇';
    var diffBtn = $('btn-diff');
    if (diffBtn) {
      diffBtn.textContent = state.diff === 'easy' ? d().diffEasy : state.diff === 'normal' ? d().diffNormal : d().diffHard;
    }
    var footNote = $('foot-note');
    if (footNote) footNote.textContent = d().tip;
    applyTheme();

    state.tutorialSeen = !!(clean && clean.tutorialSeen);
    if (api) {
      try {
        if (typeof api.on === 'function') {
          api.on('pet-changed', function () {
            grabCatPhoto();
          });
        }
      } catch (e) {}
      grabCatPhoto();
    }
    renderHearts();
    renderHUD();
    renderShopBar();
    syncInput();
    updateDock();
    if (state.tutorialSeen) showMenu();
    else showTutorial(true);
    state.lastTs = performance.now();
    loop(state.lastTs);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();