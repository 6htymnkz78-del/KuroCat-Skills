/* ============================================================
 * 猫咪养鱼 · cat-aquarium
 * 纯本地离线技能：自带独立鱼缸，不读取客户端钓鱼数据。
 * 2D Canvas + 3D WebGL 双渲染；无外部依赖。
 * ============================================================ */
(function () {
  "use strict";

  var STORE_KEY = "cat-aquarium.v1";
  var MAX_FISH = 8;

  /* ---------------- 15 种鱼（1–5 星） ---------------- */
  var SPECIES = [
    { id: "goldfish", star: 1, price: 20, body: "round", fin: "fan", pattern: "solid",
      name: { zh: "小金鱼", en: "Goldfish" }, colors: ["#F6A23C", "#E05A2B", "#FFD9A0"],
      size: 1.0, speed: 1.0, desc: { zh: "橙红圆身的入门鱼，尾巴像小扇子。", en: "A round orange starter fish with a fan tail." } },
    { id: "guppy", star: 1, price: 30, body: "slender", fin: "forked", pattern: "gradient",
      name: { zh: "孔雀鱼", en: "Guppy" }, colors: ["#4FB6C8", "#B25BB8", "#E8F7F5"],
      size: 0.85, speed: 1.25, desc: { zh: "青蓝身子配洋红大尾，游得飞快。", en: "Teal body, magenta tail, a fast little swimmer." } },
    { id: "zebra-danio", star: 1, price: 25, body: "slender", fin: "forked", pattern: "stripes",
      name: { zh: "斑马鱼", en: "Zebra Danio" }, colors: ["#8FB9D8", "#FFFFFF", "#DDEBF5"],
      size: 0.8, speed: 1.3, desc: { zh: "蓝白横纹，像水里的小斑马。", en: "Blue-white stripes like a tiny zebra." } },
    { id: "clownfish", star: 2, price: 60, body: "slender", fin: "fan", pattern: "bands",
      name: { zh: "小丑鱼", en: "Clownfish" }, colors: ["#F08A3C", "#FFFFFF", "#FFD9A0"],
      size: 0.95, speed: 1.05, desc: { zh: "橘底白条纹，海葵的老朋友。", en: "Orange with white bands, a friend of anemones." } },
    { id: "betta", star: 2, price: 70, body: "round", fin: "veil", pattern: "gradient",
      name: { zh: "斗鱼", en: "Betta" }, colors: ["#6A5ACD", "#C06AD8", "#B9A8F0"],
      size: 1.0, speed: 0.8, desc: { zh: "靛蓝紫长鳍，慢慢巡游的贵族。", en: "Indigo veil fins, a slow elegant swimmer." } },
    { id: "blueberry-tetra", star: 2, price: 80, body: "slender", fin: "forked", pattern: "gradient",
      name: { zh: "蓝莓灯鱼", en: "Blueberry Tetra" }, colors: ["#3B4A8C", "#7E8FCB", "#FFF1D6"],
      size: 0.8, speed: 1.2, desc: { zh: "深蓝身子配奶油腹，像一颗游动的蓝莓。", en: "Deep blue with a cream belly, a swimming blueberry." } },
    { id: "koi", star: 3, price: 120, body: "long", fin: "fan", pattern: "patches",
      name: { zh: "锦鲤", en: "Koi" }, colors: ["#FFF7EA", "#E85A3C", "#2A2A2A"],
      size: 1.25, speed: 0.9, desc: { zh: "白底红纹，传说能带来好运。", en: "White with red patches, said to bring luck." } },
    { id: "puffer", star: 3, price: 130, body: "puffer", fin: "small", pattern: "solid",
      name: { zh: "河豚", en: "Puffer" }, colors: ["#A8D8C0", "#F3E7C8", "#FFFFFF"],
      size: 0.95, speed: 0.75, desc: { zh: "薄荷奶油色，吃多了会鼓成小球。", en: "Mint-cream and puffs up when it eats." } },
    { id: "angelfish", star: 3, price: 110, body: "tall", fin: "long", pattern: "bands",
      name: { zh: "神仙鱼", en: "Angelfish" }, colors: ["#D9E3EA", "#2F3B4A", "#FFFFFF"],
      size: 1.05, speed: 0.85, desc: { zh: "高身长鳍，银黑条纹像穿着礼服。", en: "Tall body, long fins, silver-black formal wear." } },
    { id: "arowana", star: 4, price: 220, body: "long", fin: "long", pattern: "solid",
      name: { zh: "龙鱼", en: "Arowana" }, colors: ["#E8B84B", "#B77A14", "#FFF1C9"],
      size: 1.35, speed: 1.0, desc: { zh: "金色鳞片与长须，鱼缸里的贵族。", en: "Golden scales and barbels, royalty of the tank." } },
    { id: "discus", star: 4, price: 240, body: "round", fin: "fan", pattern: "rainbow",
      name: { zh: "七彩神仙", en: "Discus" }, colors: ["#F08A7E", "#5B9BD5", "#F2B84B"],
      size: 1.1, speed: 0.8, desc: { zh: "圆盘身彩虹纹，颜色像打翻的调色盘。", en: "A round rainbow disc of colors." } },
    { id: "butterflyfish", star: 4, price: 200, body: "tall", fin: "fan", pattern: "patches",
      name: { zh: "蝴蝶鱼", en: "Butterflyfish" }, colors: ["#F2C94C", "#2F3B4A", "#FFFFFF"],
      size: 0.95, speed: 0.95, desc: { zh: "黄黑斑点配碟形身，像一只水下蝴蝶。", en: "Yellow-black spots and a disc body, a butterfly underwater." } },
    { id: "aurora-arowana", star: 5, price: 420, body: "long", fin: "long", pattern: "gradient",
      name: { zh: "极光龙鱼", en: "Aurora Arowana" }, colors: ["#2B4C7E", "#7BE0C0", "#B9A8F0"],
      size: 1.4, speed: 1.0, desc: { zh: "深蓝鳞片泛着极光，传说中的稀客。", en: "Deep blue scales with aurora light, a legendary guest." } },
    { id: "starry-ray", star: 5, price: 480, body: "flat", fin: "wing", pattern: "starry",
      name: { zh: "星空魟鱼", en: "Starry Ray" }, colors: ["#20305A", "#8B7BD8", "#FFE9A8"],
      size: 1.2, speed: 0.8, desc: { zh: "扁平身体拖着星空长尾，像一片会游的夜空。", en: "A flat body with a starry tail, a swimming night sky." } },
    { id: "blueberry-whale", star: 5, price: 500, body: "whale", fin: "fluke", pattern: "starry",
      name: { zh: "蓝莓小鲸", en: "Blueberry Whale" }, colors: ["#6E86C8", "#FFF1D6", "#3B4A8C"],
      size: 1.5, speed: 0.7, desc: { zh: "奶油蓝的小鲸，身上落着蓝莓星光。", en: "A cream-blue little whale dotted with blueberry starlight." } }
  ];

  /* ---------------- 8 套背景 ---------------- */
  var BACKGROUNDS = [
    { id: "cream-beach", price: 0, name: { zh: "奶油沙滩", en: "Cream Beach" }, sky: ["#FFF6E2", "#FFE6C2"], water: ["#BDEBE4", "#6FC3B8"], sand: "#E8D5B5", accent: "#F2B84B", particle: "bubble" },
    { id: "salt-coral", price: 70, name: { zh: "海盐珊瑚", en: "Salt Coral" }, sky: ["#FFF1EC", "#FFD9D2"], water: ["#A8E0D8", "#4FA9A1"], sand: "#F3C7B8", accent: "#F08A7E", particle: "bubble" },
    { id: "deep-glow", price: 90, name: { zh: "深海夜光", en: "Deep Glow" }, sky: ["#0F2233", "#123A4A"], water: ["#1F4E5A", "#0B2A34"], sand: "#3A4A50", accent: "#7BE0C0", particle: "firefly" },
    { id: "sakura", price: 80, name: { zh: "樱花水岸", en: "Sakura Shore" }, sky: ["#FFF0F4", "#FFD9E6"], water: ["#CBE9F2", "#7FB8D8"], sand: "#F3D9C8", accent: "#F3A6C2", particle: "petal" },
    { id: "bamboo", price: 80, name: { zh: "竹林清泉", en: "Bamboo Spring" }, sky: ["#F3F8E8", "#DDEBC2"], water: ["#BFE8D8", "#6FBF9F"], sand: "#D9CBA8", accent: "#6FA85A", particle: "leaf" },
    { id: "aurora", price: 120, name: { zh: "极光冰湖", en: "Aurora Lake" }, sky: ["#0E2338", "#1E4A5A"], water: ["#2F7E8C", "#133845"], sand: "#4A5A66", accent: "#7BE0C0", particle: "snow" },
    { id: "sunset", price: 110, name: { zh: "落日橘湾", en: "Sunset Bay" }, sky: ["#FFE1B8", "#FFB08A"], water: ["#F2B48C", "#B85A6A"], sand: "#E8B48A", accent: "#F08A7E", particle: "dust" },
    { id: "blueberry", price: 150, name: { zh: "蓝莓星海", en: "Blueberry Sea" }, sky: ["#1B2350", "#2B3A7E"], water: ["#3B4A8C", "#1B2350"], sand: "#5A5A8C", accent: "#FFE9A8", particle: "star" }
  ];

  /* ---------------- 12 件装饰 ---------------- */
  var DECORATIONS = [
    { id: "plants", price: 0, slot: "left", kind: "plants", name: { zh: "水草", en: "Plants" } },
    { id: "shell", price: 25, slot: "mid", kind: "shell", name: { zh: "贝壳", en: "Shell" } },
    { id: "pebbles", price: 0, slot: "mid", kind: "pebbles", name: { zh: "鹅卵石", en: "Pebbles" } },
    { id: "castle", price: 80, slot: "right", kind: "castle", name: { zh: "小城堡", en: "Castle" } },
    { id: "wreck", price: 90, slot: "back", kind: "wreck", name: { zh: "沉船", en: "Shipwreck" } },
    { id: "bubbler", price: 40, slot: "right", kind: "bubbler", name: { zh: "气泡石", en: "Bubble Stone" } },
    { id: "lights", price: 60, slot: "back", kind: "lights", name: { zh: "灯串", en: "String Lights" } },
    { id: "bridge", price: 70, slot: "mid", kind: "bridge", name: { zh: "小桥", en: "Bridge" } },
    { id: "coral", price: 45, slot: "left", kind: "coral", name: { zh: "珊瑚", en: "Coral" } },
    { id: "mushroom", price: 85, slot: "left", kind: "mushroom", name: { zh: "蘑菇屋", en: "Mushroom House" } },
    { id: "chest", price: 100, slot: "right", kind: "chest", name: { zh: "宝箱", en: "Treasure Chest" } },
    { id: "duck", price: 35, slot: "right", kind: "duck", name: { zh: "小黄鸭", en: "Rubber Duck" } }
  ];

  /* ---------------- 经济与任务 ---------------- */
  var ECON = {
    startCoins: 100,
    startFood: 10,
    foodPrice: 4,
    foodPackPrice: 15,
    hungerPerDay: 18,
    hungerPerPellet: 6,
    growthPerDay: 6,
    waterDecay: 20,
    activityPerFood: 2000,
    activityFoodCap: 3,
    streakReward: 30,
    streakRewardEvery: 7,
    waterDeathReset: 30
  };

  var TASKS = [
    { id: "fed", coins: 3, name: { zh: "投喂 1 次", en: "Feed once" } },
    { id: "noDeath", coins: 4, name: { zh: "今天没有鱼撑死", en: "No fish overeaten today" } },
    { id: "water", coins: 2, name: { zh: "换一次水", en: "Change water once" } },
    { id: "pet", coins: 2, name: { zh: "点一点鱼缸里的鱼", en: "Tap a fish" } },
    { id: "shop", coins: 2, name: { zh: "逛一次商店", en: "Visit the shop" } }
  ];

  /* ---------------- 成就 ---------------- */
  var ACHIEVEMENTS = [
    { id: "firstFish", icon: "🐟", reward: 10, name: { zh: "开缸大吉", en: "First Fish" }, desc: { zh: "鱼缸里有了第一条鱼", en: "Your first fish" }, test: function () { return state.fish.length >= 1; } },
    { id: "firstRescue", icon: "🫧", reward: 15, name: { zh: "妙手回春", en: "Life Saver" }, desc: { zh: "第一次抢救成功", en: "First successful rescue" }, test: function () { return state.rescued >= 1; } },
    { id: "firstSale", icon: "🪙", reward: 15, name: { zh: "第一笔卖鱼", en: "First Sale" }, desc: { zh: "卖出第一条成鱼", en: "Sell your first adult fish" }, test: function () { return state.soldCount >= 1; } },
    { id: "fiveSpecies", icon: "📖", reward: 20, name: { zh: "小小收藏家", en: "Collector" }, desc: { zh: "收集 5 种鱼", en: "Collect 5 species" }, test: function () { return Object.keys(state.collected).length >= 5; } },
    { id: "tenSpecies", icon: "🏅", reward: 25, name: { zh: "鱼类学家", en: "Ichthyologist" }, desc: { zh: "收集 10 种鱼", en: "Collect 10 species" }, test: function () { return Object.keys(state.collected).length >= 10; } },
    { id: "legendary", icon: "🌟", reward: 30, name: { zh: "传说之鱼", en: "Legendary" }, desc: { zh: "拥有一条 5 星鱼", en: "Own a 5-star fish" }, test: function () { return state.fish.some(function (f) { return speciesOf(f).star === 5; }); } },
    { id: "streak7", icon: "🔥", reward: 20, name: { zh: "七日陪伴", en: "7-Day Streak" }, desc: { zh: "连续照顾 7 天", en: "Care for 7 days in a row" }, test: function () { return state.streak >= 7; } },
    { id: "streak30", icon: "🏆", reward: 30, name: { zh: "月之铲屎官", en: "30-Day Caretaker" }, desc: { zh: "连续照顾 30 天", en: "Care for 30 days in a row" }, test: function () { return state.streak >= 30; } },
    { id: "fullTank", icon: "🐠", reward: 25, name: { zh: "满缸热闹", en: "Full House" }, desc: { zh: "鱼缸里同时有 8 条鱼", en: "8 fish at once" }, test: function () { return state.fish.length >= 8; } },
    { id: "waterMaster", icon: "💧", reward: 20, name: { zh: "换水达人", en: "Water Master" }, desc: { zh: "累计换水 10 次", en: "Change water 10 times" }, test: function () { return state.waterChanges >= 10; } },
    { id: "decorator", icon: "🪸", reward: 20, name: { zh: "造景师", en: "Aquascaper" }, desc: { zh: "拥有 6 件装饰", en: "Own 6 decorations" }, test: function () { return state.ownedDecor.length >= 6; } },
    { id: "wanderer", icon: "🌌", reward: 25, name: { zh: "环游水族馆", en: "Tank Traveler" }, desc: { zh: "拥有 4 套背景", en: "Own 4 backgrounds" }, test: function () { return state.ownedBackgrounds.length >= 4; } }
  ];

  /* ---------------- UI 文案 ---------------- */
  var TEXT = {
    zh: {
      title: "猫咪养鱼", sub: "Cat Aquarium",
      feed: "投喂 1 粒", fedToday: "今日已投", fishCount: "鱼缸成员",
      water: "水质", changeWater: "换水", waterWarn: "水质偏低，记得换水",
      tasks: "今日任务", shop: "商店", catalog: "图鉴", decor: "布景", share: "分享",
      settings: "设置", close: "关闭", shopFish: "鱼", shopFood: "鱼食", shopBg: "背景", shopDecor: "装饰",
      buy: "购买", owned: "已拥有", apply: "使用", equip: "布置", unequip: "收起",
      locked: "未解锁", tankFull: "鱼缸已满", notEnough: "鱼币不足", foodNotEnough: "鱼食不够了，去商店买一点吧",
      distress: "吃撑了！", rescue: "按住抢救", rescued: "抢救成功！", died: "一条鱼吃太撑了…",
      waterChanged: "换水完成，水质恢复 100%", waterDead: "水质太差，一条鱼离开了…",
      sell: "出售", sellConfirm: "再点一次确认出售", sold: "出售成功", matureOnly: "成鱼才能出售", notMature: "还没长大",
      checkin: "每日签到 +8 鱼币", streakWeek: "连续照顾 7 天，奖励 30 鱼币 +3 鱼食",
      taskDone: "任务完成 +", achievement: "成就解锁",
      reminder: "鱼缸饿了，去喂喂小鱼吧", bubbleTitle: "鱼缸饿了", bubbleSub: "今天还没喂鱼，别让小鱼饿肚子", bubbleAction: "去喂鱼", dockTip: "猫咪养鱼 · 今日投喂",
      demo: "示例预览", reset: "重置鱼缸", resetConfirm: "再点一次确认重置",
      waterToggle: "换水机制", waterToggleSub: "开启后水质每天下降，不换水会死鱼；关闭则自动循环",
      reminderToggle: "每日提醒", reminderToggleSub: "到点且今天还没喂鱼时提醒一次", remindTime: "提醒时间",
      catToggle: "显示猫咪", catToggleSub: "把当前 KuroCat 抓拍放到缸边",
      mode3d: "3D 模式", mode3dSub: "切换 2D 侧视 / 3D 水族箱",
      privacy: "纯本地离线运行：只保存鱼缸状态（≤64KB），不联网、不记录按键内容；猫咪快照仅本地展示/导出；不读取客户端钓鱼数据。",
      source: "查看开源源码", achievements: "成就", all: "全部", stars: "星", collected: "已收集",
      emptyTank: "鱼缸空了，领养一条小金鱼吧", adopt: "免费领养小金鱼",
      stage1: "鱼苗", stage2: "小鱼", stage3: "成鱼", hunger: "饥饿", fullness: "饱食", growth: "成长",
      sellPrice: "回收价", confirmSell: "确认出售", waterOff: "自动循环中", qualityTip: "低于 30% 会预警",
      catLines: ["今天也要好好吃饭", "这条鱼看起来很好吃…", "别喂太多啦", "鱼缸的水要清清的", "我帮你看着鱼"],
      feedOk: "投下一粒鱼食", noFish: "先领养一条鱼吧", noWater: "换水机制已关闭", freshWater: "水已经很干净了"
    },
    en: {
      title: "Cat Aquarium", sub: "猫咪养鱼",
      feed: "Feed 1", fedToday: "Fed today", fishCount: "Tank Members",
      water: "Water", changeWater: "Change", waterWarn: "Water quality low",
      tasks: "Daily Tasks", shop: "Shop", catalog: "Catalog", decor: "Decor", share: "Share",
      settings: "Settings", close: "Close", shopFish: "Fish", shopFood: "Food", shopBg: "Backgrounds", shopDecor: "Decor",
      buy: "Buy", owned: "Owned", apply: "Use", equip: "Place", unequip: "Hide",
      locked: "Locked", tankFull: "Tank is full", notEnough: "Not enough coins", foodNotEnough: "No food left, visit the shop",
      distress: "Overfed!", rescue: "Hold to rescue", rescued: "Rescued!", died: "A fish ate too much…",
      waterChanged: "Water changed to 100%", waterDead: "Dirty water took a fish…",
      sell: "Sell", sellConfirm: "Tap again to confirm", sold: "Sold", matureOnly: "Only adults can be sold", notMature: "Not grown up yet",
      checkin: "Daily check-in +8 coins", streakWeek: "7-day streak reward +30 coins +3 food",
      taskDone: "Task complete +", achievement: "Achievement unlocked",
      reminder: "The tank is hungry", bubbleTitle: "Tank is hungry", bubbleSub: "No feeding today yet", bubbleAction: "Feed fish", dockTip: "Cat Aquarium · today's feeding",
      demo: "Demo preview", reset: "Reset tank", resetConfirm: "Tap again to confirm reset",
      waterToggle: "Water changes", waterToggleSub: "Water decays daily; neglect kills fish. Turn off for auto-circulation.",
      reminderToggle: "Daily reminder", reminderToggleSub: "Remind once a day if the fish are not fed", remindTime: "Reminder time",
      catToggle: "Show cat", catToggleSub: "Place a snapshot of your current KuroCat by the tank",
      mode3d: "3D mode", mode3dSub: "Switch between 2D side view and 3D tank",
      privacy: "100% local & offline: stores only aquarium state (≤64KB), no network, no key contents; the cat snapshot is displayed/exported locally only; the client's fishing tank is never read.",
      source: "View source", achievements: "Achievements", all: "All", stars: "stars", collected: "Collected",
      emptyTank: "The tank is empty. Adopt a goldfish!", adopt: "Adopt a free goldfish",
      stage1: "Fry", stage2: "Juvenile", stage3: "Adult", hunger: "Hunger", fullness: "Fullness", growth: "Growth",
      sellPrice: "Sell for", confirmSell: "Confirm sale", waterOff: "Auto circulation", qualityTip: "Warns below 30%",
      catLines: ["Eat well today", "That fish looks tasty…", "Don't overfeed them", "Keep the water clean", "I'm watching the fish"],
      feedOk: "Food dropped", noFish: "Adopt a fish first", noWater: "Water changes are off", freshWater: "Water is already clean"
    }
  };

  /* ---------------- 工具 ---------------- */
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function pad2(n) { return n < 10 ? "0" + n : "" + n; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }
  function dayDiff(from, to) {
    var a = from ? new Date(from + "T00:00:00") : new Date();
    var b = to ? new Date(to + "T00:00:00") : new Date();
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }
  function speciesOf(fish) {
    for (var i = 0; i < SPECIES.length; i++) if (SPECIES[i].id === fish.species) return SPECIES[i];
    return SPECIES[0];
  }
  function backgroundOf(id) {
    for (var i = 0; i < BACKGROUNDS.length; i++) if (BACKGROUNDS[i].id === id) return BACKGROUNDS[i];
    return BACKGROUNDS[0];
  }
  function decorOf(id) {
    for (var i = 0; i < DECORATIONS.length; i++) if (DECORATIONS[i].id === id) return DECORATIONS[i];
    return DECORATIONS[0];
  }
  function stageOf(fish) {
    if (fish.growth >= 66) return 3;
    if (fish.growth >= 33) return 2;
    return 1;
  }
  function stageName(stage) {
    return stage >= 3 ? t("stage3") : stage >= 2 ? t("stage2") : t("stage1");
  }
  function stars(n) { return "★★★★★".slice(0, n); }
  function fmtNum(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function fishSize(fish) {
    var sp = speciesOf(fish);
    var st = stageOf(fish);
    return sp.size * (st === 3 ? 1.0 : st === 2 ? 0.88 : 0.76);
  }
  function fullnessGain(fish) {
    var st = stageOf(fish);
    return st >= 3 ? 15 : st >= 2 ? 12 : 10;
  }
  function sellPrice(fish) {
    var sp = speciesOf(fish);
    return Math.round(sp.price * 0.6) + 5 + Math.min(15, fish.perfectDays || 0);
  }
  function uid() { return "f" + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }

  var state = null;
  var lang = "zh";
  function t(key) {
    var pack = TEXT[lang] || TEXT.zh;
    return pack[key] != null ? pack[key] : TEXT.zh[key];
  }
  function loc(obj) { return obj && (obj[lang] || obj.zh || obj.en) || ""; }

  /* ---------------- 初始状态 ---------------- */
  function freshFish(speciesId) {
    return {
      uid: uid(),
      species: speciesId,
      growth: 0,
      hunger: rand(20, 40),
      fullness: 0,
      fedToday: 0,
      perfectDays: 0,
      bornDay: todayStr(),
      distressUntil: 0,
      x: rand(-1.1, 1.1), y: rand(-0.3, 0.5), z: rand(-0.5, 0.5),
      vx: rand(-0.2, 0.2), vy: rand(-0.05, 0.05), vz: rand(-0.2, 0.2),
      phase: rand(0, Math.PI * 2),
      deadAnim: 0
    };
  }

  function initialState() {
    var s = {
      version: 1,
      coins: ECON.startCoins,
      food: ECON.startFood,
      streak: 0,
      lastVisit: todayStr(),
      lastCheckin: "",
      fedToday: 0,
      noDeathToday: true,
      waterQuality: 100,
      waterChangeEnabled: true,
      waterChanges: 0,
      waterZeroDays: 0,
      fish: [],
      background: "cream-beach",
      ownedBackgrounds: ["cream-beach"],
      ownedDecor: ["plants", "pebbles"],
      decorOn: { plants: true, pebbles: true },
      tasks: {},
      achievements: {},
      collected: {},
      soldCount: 0,
      totalFed: 0,
      rescued: 0,
      deaths: 0,
      activityDay: "",
      activityFood: 0,
      lastRemindDay: "",
      lastBubbleDay: "",
      settings: { mode: "3d", reminder: true, remindTime: "19:00", showCat: true }
    };
    var a = freshFish("goldfish");
    var b = freshFish("guppy");
    s.fish.push(a, b);
    s.collected.goldfish = true;
    s.collected.guppy = true;
    return s;
  }

  /* ---------------- Host 桥接 ---------------- */
  var host = (typeof window !== "undefined" && window.KuroSkill) ? window.KuroSkill : null;

  function hostReady() {
    try {
      if (host && typeof host.ready === "function") return host.ready().catch(function () { return null; });
    } catch (e) { }
    return Promise.resolve(null);
  }
  function hostGet(key) {
    try {
      if (host && host.storage && typeof host.storage.get === "function") return host.storage.get(key);
    } catch (e) { }
    return Promise.resolve(null);
  }
  function hostSet(key, value) {
    try {
      if (host && host.storage && typeof host.storage.set === "function") return host.storage.set(key, value).catch(function () { });
    } catch (e) { }
    return Promise.resolve();
  }
  function hostSnapshot() {
    try {
      if (host && host.pet && typeof host.pet.captureSnapshot === "function") {
        return host.pet.captureSnapshot({ pose: "current", width: 720, height: 480 }).catch(function () { return null; });
      }
    } catch (e) { }
    return Promise.resolve(null);
  }
  function hostRemind(text) {
    try {
      if (host && host.pet && typeof host.pet.remind === "function") return host.pet.remind(text).catch(function () { });
    } catch (e) { }
    return Promise.resolve();
  }
  function hostBubble(opts) {
    try {
      if (host && host.bubble && typeof host.bubble.show === "function") return host.bubble.show(opts).catch(function () { });
      if (host && host.bubble && typeof host.bubble.show === "function") return host.bubble.show(opts);
    } catch (e) { }
    return Promise.resolve();
  }
  function hostBubbleDismiss() {
    try {
      if (host && host.bubble && typeof host.bubble.dismiss === "function") return host.bubble.dismiss().catch(function () { });
    } catch (e) { }
    return Promise.resolve();
  }
  function hostDock(opts) {
    try {
      if (host && host.dock && typeof host.dock.set === "function") return host.dock.set(opts).catch(function () { });
    } catch (e) { }
    return Promise.resolve();
  }
  function hostDockClear() {
    try {
      if (host && host.dock && typeof host.dock.clear === "function") return host.dock.clear().catch(function () { });
    } catch (e) { }
    return Promise.resolve();
  }
  function hostActivityToday() {
    try {
      if (host && host.activity && typeof host.activity.getDay === "function" && typeof host.activity.getDay === "function") {
        return host.activity.getDay(todayStr()).catch(function () { return null; });
      }
    } catch (e) { }
    return Promise.resolve(null);
  }
  function hostImageSave(dataUrl, name) {
    try {
      if (host && host.image && typeof host.image.savePng === "function") return host.image.savePng(dataUrl, name).catch(function () { return null; });
    } catch (e) { }
    return Promise.resolve(null);
  }
  function hostImageCopy(dataUrl) {
    try {
      if (host && host.image && typeof host.image.copyPng === "function") return host.image.copyPng(dataUrl).catch(function () { });
    } catch (e) { }
    return Promise.resolve();
  }
  function hostOn(event, cb) {
    try {
      if (host && typeof host.on === "function") host.on(event, cb);
    } catch (e) { }
  }

  /* ---------------- 存档 ---------------- */
  var saveTimer = null;
  var dirty = false;

  function snapshotOfState() {
    return {
      v: 1,
      coins: state.coins,
      food: state.food,
      streak: state.streak,
      lastVisit: state.lastVisit,
      lastCheckin: state.lastCheckin,
      fedToday: state.fedToday,
      noDeathToday: state.noDeathToday,
      waterQuality: state.waterQuality,
      waterChangeEnabled: state.waterChangeEnabled,
      waterChanges: state.waterChanges,
      background: state.background,
      ownedBackgrounds: state.ownedBackgrounds,
      ownedDecor: state.ownedDecor,
      decorOn: state.decorOn,
      tasks: state.tasks,
      achievements: state.achievements,
      collected: state.collected,
      soldCount: state.soldCount,
      totalFed: state.totalFed,
      rescued: state.rescued,
      deaths: state.deaths,
      activityDay: state.activityDay,
      activityFood: state.activityFood,
      lastRemindDay: state.lastRemindDay,
      lastBubbleDay: state.lastBubbleDay,
      settings: state.settings,
      fish: state.fish.map(function (f) {
        return {
          uid: f.uid, species: f.species, growth: f.growth, hunger: f.hunger,
          fullness: f.fullness, fedToday: f.fedToday, perfectDays: f.perfectDays,
          bornDay: f.bornDay, distressUntil: f.distressUntil || 0
        };
      })
    };
  }

  function saveState(now) {
    dirty = true;
    if (now) {
      dirty = false;
      if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
      return hostSet(STORE_KEY, snapshotOfState());
    }
    if (saveTimer) return;
    saveTimer = setTimeout(function () {
      saveTimer = null;
      if (!dirty) return;
      dirty = false;
      hostSet(STORE_KEY, snapshotOfState());
    }, 700);
  }

  function mergeLoaded(raw) {
    if (!raw || typeof raw !== "object") return null;
    var s = initialState();
    s.coins = Number(raw.coins);
    if (!isFinite(s.coins)) s.coins = ECON.startCoins;
    s.food = Math.max(0, Number(raw.food) || 0);
    s.streak = Math.max(0, Number(raw.streak) || 0);
    s.lastVisit = typeof raw.lastVisit === "string" ? raw.lastVisit : todayStr();
    s.lastCheckin = typeof raw.lastCheckin === "string" ? raw.lastCheckin : "";
    s.fedToday = Math.max(0, Number(raw.fedToday) || 0);
    s.noDeathToday = raw.noDeathToday !== false;
    s.waterQuality = clamp(Number(raw.waterQuality), 0, 100);
    if (!isFinite(s.waterQuality)) s.waterQuality = 100;
    s.waterChangeEnabled = raw.waterChangeEnabled !== false;
    s.waterChanges = Math.max(0, Number(raw.waterChanges) || 0);
    s.background = backgroundOf(raw.background).id;
    s.ownedBackgrounds = Array.isArray(raw.ownedBackgrounds) && raw.ownedBackgrounds.length ? raw.ownedBackgrounds.filter(function (id) { return !!BACKGROUNDS.filter(function (b) { return b.id === id; }).length; }) : ["cream-beach"];
    if (s.ownedBackgrounds.indexOf(s.background) < 0) s.ownedBackgrounds.push(s.background);
    s.ownedDecor = Array.isArray(raw.ownedDecor) ? raw.ownedDecor.filter(function (id) { return !!DECORATIONS.filter(function (d) { return d.id === id; }).length; }) : ["plants", "pebbles"];
    if (s.ownedDecor.indexOf("plants") < 0) s.ownedDecor.push("plants");
    s.decorOn = raw.decorOn && typeof raw.decorOn === "object" ? raw.decorOn : { plants: true, pebbles: true };
    s.tasks = raw.tasks && typeof raw.tasks === "object" ? raw.tasks : {};
    s.achievements = raw.achievements && typeof raw.achievements === "object" ? raw.achievements : {};
    s.collected = raw.collected && typeof raw.collected === "object" ? raw.collected : {};
    s.soldCount = Math.max(0, Number(raw.soldCount) || 0);
    s.totalFed = Math.max(0, Number(raw.totalFed) || 0);
    s.rescued = Math.max(0, Number(raw.rescued) || 0);
    s.deaths = Math.max(0, Number(raw.deaths) || 0);
    s.activityDay = typeof raw.activityDay === "string" ? raw.activityDay : "";
    s.activityFood = Math.max(0, Number(raw.activityFood) || 0);
    s.lastRemindDay = typeof raw.lastRemindDay === "string" ? raw.lastRemindDay : "";
    s.lastBubbleDay = typeof raw.lastBubbleDay === "string" ? raw.lastBubbleDay : "";
    s.settings = raw.settings && typeof raw.settings === "object" ? {
      mode: raw.settings.mode === "2d" ? "2d" : "3d",
      reminder: raw.settings.reminder !== false,
      remindTime: typeof raw.settings.remindTime === "string" ? raw.settings.remindTime : "19:00",
      showCat: raw.settings.showCat !== false
    } : s.settings;
    s.fish = [];
    if (Array.isArray(raw.fish)) {
      raw.fish.forEach(function (rf) {
        if (!rf || !SPECIES.filter(function (sp) { return sp.id === rf.species; }).length) return;
        var f = freshFish(rf.species);
        f.uid = typeof rf.uid === "string" ? rf.uid : f.uid;
        f.growth = clamp(Number(rf.growth) || 0, 0, 100);
        f.hunger = clamp(Number(rf.hunger) || 0, 0, 100);
        f.fullness = clamp(Number(rf.fullness) || 0, 0, 200);
        f.fedToday = Math.max(0, Number(rf.fedToday) || 0);
        f.perfectDays = Math.max(0, Number(rf.perfectDays) || 0);
        f.bornDay = typeof rf.bornDay === "string" ? rf.bornDay : todayStr();
        f.distressUntil = Math.max(0, Number(rf.distressUntil) || 0);
        s.fish.push(f);
        s.collected[f.species] = true;
      });
    }
    if (!s.fish.length) {
      var g = freshFish("goldfish");
      s.fish.push(g);
      s.collected.goldfish = true;
    }
    return s;
  }

  /* ---------------- 每日结算 ---------------- */
  function dailyRollover() {
    var today = todayStr();
    if (state.lastVisit === today) return;
    var days = dayDiff(state.lastVisit, today);
    if (!isFinite(days) || days < 1) days = 1;
    if (days > 60) days = 60;
    var stageBonus = 0;

    for (var i = 0; i < days; i++) {
      // 水质：开启时每天下降；到 0 的次日死一条
      if (state.waterChangeEnabled) {
        if (state.waterQuality <= 0) {
          killRandomFish("water");
          state.waterQuality = ECON.waterDeathReset;
        }
        state.waterQuality = Math.max(0, state.waterQuality - ECON.waterDecay);
      } else {
        state.waterQuality = 100;
      }

      // 只有第一天能根据昨天的 fedToday 结算成长与 streak
      if (i === 0) {
        state.fish.forEach(function (f) {
          if (f.fedToday > 0) {
            var oldStage = stageOf(f);
            f.growth = Math.min(100, f.growth + ECON.growthPerDay);
            var newStage = stageOf(f);
            if (newStage > oldStage) stageBonus += newStage === 2 ? 5 : 10;
            f.perfectDays = Math.min(30, f.perfectDays + (f.fullness <= 100 ? 1 : 0));
          }
        });
        if (state.fedToday > 0 && state.noDeathToday) {
          state.streak += 1;
          if (state.streak % ECON.streakRewardEvery === 0) {
            state.coins += ECON.streakReward;
            state.food += 3;
            toast(t("streakWeek"));
          }
        } else {
          state.streak = 0;
        }
      } else {
        state.streak = 0;
      }

      state.fish.forEach(function (f) {
        f.hunger = Math.min(100, f.hunger + ECON.hungerPerDay);
      });
      state.fish.forEach(function (f) { f.fullness = 0; f.fedToday = 0; });
      state.fedToday = 0;
      state.noDeathToday = true;
      state.tasks = {};
    }

    if (stageBonus > 0) {
      state.coins += stageBonus;
      toast("成长奖励 +" + stageBonus + " 🪙");
    }
    state.lastVisit = today;
    state.tasks = {};
    saveState();
  }

  function checkIn() {
    var today = todayStr();
    if (state.lastCheckin === today) return false;
    state.lastCheckin = today;
    state.coins += 8;
    // 按鱼数发放当日鱼食：2 + 鱼数，最多 8
    var foodGain = 2 + Math.min(6, state.fish.length);
    state.food += foodGain;
    toast(t("checkin") + " +" + foodGain + " 🍤");
    saveState();
    return true;
  }

  function grantActivityFood() {
    if (!host) return Promise.resolve();
    return hostActivityToday().then(function (day) {
      if (!day) return;
      var total = (Number(day.totalKeys) || 0) + (Number(day.totalClicks) || 0);
      var target = Math.min(ECON.activityFoodCap, Math.floor(total / ECON.activityPerFood));
      var today = todayStr();
      if (state.activityDay !== today) {
        state.activityDay = today;
        state.activityFood = 0;
      }
      var diff = Math.max(0, target - state.activityFood);
      if (diff > 0) {
        state.activityFood += diff;
        state.food += diff;
        toast(t("taskDone") + diff + " 🍤");
        saveState();
      }
    });
  }

  /* ---------------- 任务 / 成就 ---------------- */
  function activeTasks() {
    return TASKS.filter(function (task) {
      if (task.id === "water" && !state.waterChangeEnabled) return false;
      return true;
    });
  }

  function completeTask(id) {
    if (state.tasks[id]) return;
    var task = null;
    for (var i = 0; i < TASKS.length; i++) if (TASKS[i].id === id) task = TASKS[i];
    if (!task) return;
    if (id === "water" && !state.waterChangeEnabled) return;
    state.tasks[id] = true;
    state.coins += task.coins;
    toast(t("taskDone") + task.coins + " 🪙");
    saveState();
    updateUI();
  }

  function checkAchievements() {
    ACHIEVEMENTS.forEach(function (a) {
      if (state.achievements[a.id]) return;
      var ok = false;
      try { ok = !!a.test(); } catch (e) { }
      if (ok) {
        state.achievements[a.id] = true;
        state.coins += a.reward;
        toast("🏅 " + loc(a.name) + " +" + a.reward + " 🪙");
        saveState();
      }
    });
  }

  /* ---------------- 玩法动作 ---------------- */
  function addFish(speciesId) {
    if (state.fish.length >= MAX_FISH) { toast(t("tankFull")); return null; }
    var sp = null;
    for (var i = 0; i < SPECIES.length; i++) if (SPECIES[i].id === speciesId) sp = SPECIES[i];
    if (!sp) return null;
    var f = freshFish(speciesId);
    state.fish.push(f);
    state.collected[speciesId] = true;
    saveState();
    checkAchievements();
    updateUI();
    return f;
  }

  function killRandomFish(reason) {
    if (!state.fish.length) return;
    var idx = Math.floor(Math.random() * state.fish.length);
    var f = state.fish[idx];
    state.fish.splice(idx, 1);
    state.deaths += 1;
    state.noDeathToday = false;
    toast(reason === "water" ? t("waterDead") : t("died"));
    catSay(reason === "water" ? "水要换啦…" : "别喂太多呀…");
    if (chosenFish && chosenFish.uid === f.uid) chosenFish = null;
    saveState();
    updateUI();
  }

  function distressFish(f) {
    if (f.distressUntil && f.distressUntil > Date.now()) return;
    f.distressUntil = Date.now() + 6000;
    activeDistress = f;
    showRescue(f);
    catSay("这条鱼吃撑了！");
    saveState();
  }

  function rescueFish(f) {
    if (!f) return;
    f.distressUntil = 0;
    f.fullness = 80;
    state.rescued += 1;
    activeDistress = null;
    hideRescue();
    toast(t("rescued"));
    catSay("救回来啦，呼…");
    checkAchievements();
    saveState();
    updateUI();
  }

  function tickDistress(now) {
    if (!activeDistress) return;
    var f = activeDistress;
    if (!state.fish.some(function (x) { return x.uid === f.uid; })) {
      activeDistress = null;
      hideRescue();
      return;
    }
    if (f.distressUntil <= now) {
      activeDistress = null;
      hideRescue();
      var idx = state.fish.indexOf(f);
      if (idx >= 0) {
        state.fish.splice(idx, 1);
        state.deaths += 1;
        state.noDeathToday = false;
        toast(t("died"));
        catSay("唉…吃太撑了");
        if (chosenFish && chosenFish.uid === f.uid) chosenFish = null;
        saveState();
        updateUI();
      }
    } else {
      updateRescueCountdown(Math.ceil((f.distressUntil - now) / 1000));
    }
  }

  function feedPelletAt(nx) {
    if (!state.fish.length) { toast(t("noFish")); return; }
    if (state.food <= 0) { toast(t("foodNotEnough")); return; }
    state.food -= 1;
    state.fedToday += 1;
    state.totalFed += 1;
    completeTask("fed");
    addPellet(nx);
    hostBubbleDismiss();
    saveState();
    updateUI();
  }

  function pelletsList() { return pellets; }

  function collectFish(f) {
    state.collected[f.species] = true;
  }

  function sellFish(f) {
    if (!f) return false;
    if (stageOf(f) < 3) { toast(t("matureOnly")); return false; }
    var price = sellPrice(f);
    var idx = state.fish.indexOf(f);
    if (idx < 0) return false;
    state.fish.splice(idx, 1);
    state.coins += price;
    state.soldCount += 1;
    if (chosenFish && chosenFish.uid === f.uid) chosenFish = null;
    toast(t("sold") + " +" + price + " 🪙");
    checkAchievements();
    saveState();
    updateUI();
    return true;
  }

  function buyFish(sp) {
    if (state.fish.length >= MAX_FISH) { toast(t("tankFull")); return false; }
    if (state.coins < sp.price) { toast(t("notEnough")); return false; }
    if (!starUnlocked(sp)) { toast(t("locked")); return false; }
    state.coins -= sp.price;
    addFish(sp.id);
    toast("🐟 " + loc(sp.name) + " +1");
    saveState();
    updateUI();
    return true;
  }

  function starUnlocked(sp) {
    if (sp.star >= 5) {
      var hasFour = state.fish.some(function (f) { return speciesOf(f).star >= 4; }) ||
        Object.keys(state.collected).some(function (id) {
          var s = SPECIES.filter(function (x) { return x.id === id; })[0];
          return s && s.star === 4;
        });
      return state.streak >= 14 && hasFour;
    }
    if (sp.star >= 4) return state.streak >= 7;
    if (sp.star >= 3) return state.streak >= 3;
    return true;
  }

  function starLockText(sp) {
    if (sp.star >= 5) return "需连续照顾 14 天且拥有一条 4★鱼";
    if (sp.star >= 4) return "需连续照顾 7 天";
    if (sp.star >= 3) return "需连续照顾 3 天";
    return "";
  }

  function buyFood(pack) {
    var price = pack ? ECON.foodPackPrice : ECON.foodPrice;
    var amount = pack ? 5 : 1;
    if (state.coins < price) { toast(t("notEnough")); return false; }
    state.coins -= price;
    state.food += amount;
    toast("🍤 +" + amount);
    saveState();
    updateUI();
    return true;
  }

  function buyBackground(bg) {
    if (state.ownedBackgrounds.indexOf(bg.id) < 0) {
      if (state.coins < bg.price) { toast(t("notEnough")); return false; }
      state.coins -= bg.price;
      state.ownedBackgrounds.push(bg.id);
      toast("🌊 " + loc(bg.name));
    }
    state.background = bg.id;
    checkAchievements();
    saveState();
    updateUI();
    return true;
  }

  function buyDecoration(deco) {
    if (state.ownedDecor.indexOf(deco.id) < 0) {
      if (state.coins < deco.price) { toast(t("notEnough")); return false; }
      state.coins -= deco.price;
      state.ownedDecor.push(deco.id);
    }
    state.decorOn[deco.id] = true;
    toast("🪸 " + loc(deco.name));
    checkAchievements();
    saveState();
    updateUI();
    return true;
  }

  function toggleDecoration(id) {
    if (state.ownedDecor.indexOf(id) < 0) return;
    state.decorOn[id] = !state.decorOn[id];
    saveState();
    updateUI();
  }

  function changeWater() {
    if (!state.waterChangeEnabled) { toast(t("noWater")); return; }
    if (state.waterQuality >= 100) { toast(t("freshWater")); return; }
    state.waterQuality = 100;
    state.waterChanges += 1;
    state.waterZeroDays = 0;
    completeTask("water");
    toast(t("waterChanged"));
    catSay("水清清的，舒服～");
    checkAchievements();
    saveState();
    updateUI();
  }

  function setMode(mode) {
    state.settings.mode = mode === "2d" ? "2d" : "3d";
    document.body.classList.toggle("is-2d", state.settings.mode === "2d");
    document.body.classList.toggle("is-3d", state.settings.mode === "3d");
    var btn = $("btn-mode");
    if (btn) btn.textContent = state.settings.mode === "3d" ? "3D" : "2D";
    // 切换后 2D 画布从隐藏变为可见，需要重新量尺寸
    resize2D();
    saveState();
  }

  function updateDock() {
    if (!host) return;
    var fed = state.fedToday;
    var tip = t("dockTip");
    if (state.waterChangeEnabled && state.waterQuality < 30) tip += " · 水质偏低";
    hostDock({
      value: String(fed),
      unit: "粒",
      badge: state.fish.length,
      tooltip: tip,
      accent: state.waterQuality < 30 ? "amber" : "sky"
    });
  }

  function maybeBubble(kind) {
    var today = todayStr();
    if (state.lastBubbleDay === today && kind !== "rescue" && kind !== "death") return;
    state.lastBubbleDay = today;
    var title = t("bubbleTitle");
    var sub = t("bubbleSub");
    if (kind === "water") { title = "水质有点差"; sub = "记得给鱼缸换水"; }
    if (kind === "rescue") { title = "有鱼吃撑了"; sub = "快回来抢救它"; }
    if (kind === "death") { title = "鱼缸出了点事"; sub = "回去看看小鱼吧"; }
    hostBubble({
      title: title, sub: sub, icon: "🐟", actionLabel: t("bubbleAction"),
      accent: kind === "water" ? "amber" : kind === "rescue" || kind === "death" ? "rose" : "sky",
      ttlMs: 8000
    });
    saveState();
  }

  function maybeRemind() {
    if (!state.settings.reminder) return;
    var now = new Date();
    var hhmm = pad2(now.getHours()) + ":" + pad2(now.getMinutes());
    if (hhmm < state.settings.remindTime) return;
    var today = todayStr();
    if (state.lastRemindDay === today) return;
    if (state.fedToday > 0) return;
    state.lastRemindDay = today;
    hostRemind(t("reminder"));
    maybeBubble("feed");
    saveState();
  }

  function catSay(text) {
    var el = $("cat-bubble");
    if (!el) return;
    el.textContent = text;
    el.classList.remove("hidden");
    if (catBubbleTimer) clearTimeout(catBubbleTimer);
    catBubbleTimer = setTimeout(function () { el.classList.add("hidden"); }, 4200);
  }

  /* ---------------- 状态变量（渲染用） ---------------- */
  var pellets = [];
  var ripples = [];
  var activeDistress = null;
  var chosenFish = null;
  var catBubbleTimer = null;
  var catUrl = "";
  var petMeta = null;
  var lastFrame = 0;
  var running = false;
  var lastSaveAt = 0;
  var toastTimer = null;
  var rescueTimer = null;

  /* ---------------- 运行期：鱼的游动与投喂 ---------------- */
  var BOUNDS = { x: 1.35, yMin: -0.58, yMax: 0.72, z: 0.64 };

  function ensureFishMotion() {
    state.fish.forEach(function (f) {
      if (typeof f.x !== "number") f.x = rand(-1.1, 1.1);
      if (typeof f.y !== "number") f.y = rand(-0.3, 0.5);
      if (typeof f.z !== "number") f.z = rand(-0.5, 0.5);
      if (typeof f.vx !== "number") f.vx = rand(-0.2, 0.2);
      if (typeof f.vy !== "number") f.vy = rand(-0.05, 0.05);
      if (typeof f.vz !== "number") f.vz = rand(-0.2, 0.2);
      if (typeof f.phase !== "number") f.phase = rand(0, Math.PI * 2);
      if (typeof f.angle !== "number") f.angle = 0;
      if (typeof f.yaw !== "number") f.yaw = 0;
      if (typeof f.puff !== "number") f.puff = 1;
      if (typeof f.tx !== "number") f.tx = rand(-1, 1);
      if (typeof f.ty !== "number") f.ty = rand(-0.3, 0.5);
      if (typeof f.tz !== "number") f.tz = rand(-0.4, 0.4);
      if (typeof f.nextWander !== "number") f.nextWander = Date.now() + rand(800, 3000);
    });
  }

  function addPellet(nx) {
    var wx = (clamp(nx, 0, 1) - 0.5) * BOUNDS.x * 2;
    pellets.push({ x: wx, y: 0.98, z: rand(-0.25, 0.25), vy: -0.5, age: 0, eaten: false });
    ripples.push({ x: wx, z: 0.1, age: 0 });
    if (ripples.length > 8) ripples.shift();
  }

  function nearestPellet(f) {
    var best = null;
    var bestD = 1e9;
    for (var i = 0; i < pellets.length; i++) {
      var p = pellets[i];
      if (p.eaten || p.y > 0.86) continue;
      var dx = p.x - f.x, dy = p.y - f.y, dz = p.z - f.z;
      var d = dx * dx + dy * dy + dz * dz;
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  function eatPellet(f, p) {
    p.eaten = true;
    f.fullness = Math.min(200, f.fullness + fullnessGain(f));
    f.hunger = Math.max(0, f.hunger - ECON.hungerPerPellet);
    f.fedToday += 1;
    collectFish(f);
    var sp = speciesOf(f);
    f.scatter = { until: Date.now() + 500, x: rand(-1, 1), y: rand(-0.2, 0.4), z: rand(-0.6, 0.6) };
    if (f.fullness > 100) distressFish(f);
    else if (f.fullness > 78) catSay("慢点吃，别撑着…");
    checkAchievements();
    saveState();
    updateUI();
  }

  function updateSimulation(dt, now) {
    ensureFishMotion();
    dt = Math.min(0.05, dt || 0.016);

    // 颗粒
    for (var i = pellets.length - 1; i >= 0; i--) {
      var p = pellets[i];
      p.age += dt;
      if (!p.eaten) {
        if (p.y > 0.12) {
          p.vy -= 0.9 * dt;
          p.y += p.vy * dt;
          if (p.y < 0.1) { p.y = 0.1; p.vy = 0; }
        }
      }
      if (p.eaten || p.age > 12) pellets.splice(i, 1);
    }

    // 涟漪
    for (var r = ripples.length - 1; r >= 0; r--) {
      ripples[r].age += dt;
      if (ripples[r].age > 1.3) ripples.splice(r, 1);
    }

    // 鱼群
    state.fish.forEach(function (f) {
      var sp = speciesOf(f);
      var distress = f.distressUntil && f.distressUntil > now;
      var speed = 0.55 + sp.speed * 0.35;
      if (f.hunger > 85) speed *= 0.72;
      if (distress) speed *= 1.4;
      var target = null;
      var tx, ty, tz;
      var p = !distress ? nearestPellet(f) : null;

      if (distress) {
        tx = f.x + Math.sin(now / 180 + f.phase) * 0.6;
        ty = BOUNDS.yMax - 0.05;
        tz = f.z + Math.cos(now / 220 + f.phase) * 0.4;
      } else if (p) {
        tx = p.x; ty = p.y; tz = p.z;
        target = p;
      } else if (f.scatter && f.scatter.until > now) {
        tx = f.scatter.x; ty = f.scatter.y; tz = f.scatter.z;
      } else {
        if (now > f.nextWander) {
          f.tx = rand(-BOUNDS.x * 0.86, BOUNDS.x * 0.86);
          f.ty = rand(BOUNDS.yMin + 0.08, BOUNDS.yMax - 0.06);
          f.tz = rand(-BOUNDS.z * 0.9, BOUNDS.z * 0.9);
          f.nextWander = now + rand(1200, 4200);
        }
        tx = f.tx; ty = f.ty; tz = f.tz;
      }

      var dx = tx - f.x, dy = ty - f.y, dz = tz - f.z;
      var len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      var accel = 2.4;
      f.vx += (dx / len) * accel * dt;
      f.vy += (dy / len) * accel * 0.55 * dt;
      f.vz += (dz / len) * accel * dt;
      var vlen = Math.sqrt(f.vx * f.vx + f.vy * f.vy + f.vz * f.vz) || 1;
      var maxV = speed;
      if (vlen > maxV) { f.vx = (f.vx / vlen) * maxV; f.vy = (f.vy / vlen) * maxV; f.vz = (f.vz / vlen) * maxV; }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.z += f.vz * dt;

      if (f.x > BOUNDS.x) { f.x = BOUNDS.x; f.vx = -Math.abs(f.vx); }
      if (f.x < -BOUNDS.x) { f.x = -BOUNDS.x; f.vx = Math.abs(f.vx); }
      if (f.y > BOUNDS.yMax) { f.y = BOUNDS.yMax; f.vy = -Math.abs(f.vy); }
      if (f.y < BOUNDS.yMin) { f.y = BOUNDS.yMin; f.vy = Math.abs(f.vy); }
      if (f.z > BOUNDS.z) { f.z = BOUNDS.z; f.vz = -Math.abs(f.vz); }
      if (f.z < -BOUNDS.z) { f.z = -BOUNDS.z; f.vz = Math.abs(f.vz); }

      f.angle = Math.atan2(f.vy, f.vx || 0.0001);
      f.yaw = Math.atan2(-f.vz, f.vx || 0.0001);
      f.phase += dt * (3.5 + sp.speed * 2.4);

      var puffTarget = (sp.body === "puffer" && f.fullness > 55) ? 1.22 : 1;
      f.puff += (puffTarget - f.puff) * Math.min(1, dt * 3);

      if (p && !p.eaten) {
        var ddx = p.x - f.x, ddy = p.y - f.y, ddz = p.z - f.z;
        if (ddx * ddx + ddy * ddy + ddz * ddz < 0.028) eatPellet(f, p);
      }
    });

    tickDistress(now);

    if (now - lastSaveAt > 4000 && dirty) {
      lastSaveAt = now;
      saveState(true);
    }
  }

  /* ---------------- 2D 渲染 ---------------- */
  var canvas2d = null;
  var ctx2d = null;
  var view2d = { w: 0, h: 0, dpr: 1 };
  var bubbles2d = [];
  var particles2d = [];

  function resize2D() {
    canvas2d = $("tank2d");
    if (!canvas2d) return;
    ctx2d = canvas2d.getContext("2d");
    if (!ctx2d) return;
    var rect = canvas2d.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    view2d.w = Math.max(1, rect.width);
    view2d.h = Math.max(1, rect.height);
    view2d.dpr = dpr;
    canvas2d.width = Math.round(view2d.w * dpr);
    canvas2d.height = Math.round(view2d.h * dpr);
    if (!bubbles2d.length) {
      for (var i = 0; i < 18; i++) {
        bubbles2d.push({ x: Math.random(), y: Math.random(), r: rand(1.2, 3.4), s: rand(0.015, 0.05), w: rand(0.4, 1.2) });
      }
    }
  }

  function mapX2D(wx, W) { return W * 0.5 + (wx / (BOUNDS.x * 1.08)) * W * 0.42; }
  function mapY2D(wy, H) { return H * 0.56 - wy * H * 0.25; }

  function draw2D(now) {
    if (!canvas2d) canvas2d = $("tank2d");
    if (!ctx2d && canvas2d) ctx2d = canvas2d.getContext("2d");
    if (!canvas2d || !ctx2d) return;
    var rect = canvas2d.getBoundingClientRect();
    if (Math.abs(rect.width - view2d.w) > 1 || Math.abs(rect.height - view2d.h) > 1) {
      resize2D();
      if (!ctx2d) return;
    }
    var W = view2d.w, H = view2d.h;
    var ctx = ctx2d;
    ctx.setTransform(view2d.dpr, 0, 0, view2d.dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    var theme = backgroundOf(state.background);
    var sky = ctx.createLinearGradient(0, 0, 0, H * 0.3);
    sky.addColorStop(0, theme.sky[0]);
    sky.addColorStop(1, theme.sky[1]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H * 0.3);

    var water = ctx.createLinearGradient(0, H * 0.18, 0, H);
    water.addColorStop(0, theme.water[0]);
    water.addColorStop(1, theme.water[1]);
    ctx.fillStyle = water;
    ctx.fillRect(0, H * 0.18, W, H * 0.82);

    // 水面波光
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 1.4;
    for (var s = 0; s < 4; s++) {
      ctx.beginPath();
      var yy = H * 0.2 + s * 4;
      for (var xx = 0; xx <= W; xx += 12) {
        var wy = yy + Math.sin(xx / 42 + now / 900 + s) * 2.4;
        if (xx === 0) ctx.moveTo(xx, wy); else ctx.lineTo(xx, wy);
      }
      ctx.stroke();
    }
    ctx.restore();

    // 沙底
    var sandY = H * 0.84;
    ctx.fillStyle = theme.sand;
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, sandY);
    for (var bx = 0; bx <= W; bx += 24) {
      ctx.lineTo(bx, sandY + Math.sin(bx / 60) * 5 + 3);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    drawDecorations2D(ctx, W, H, theme, now);

    // 背景气泡
    bubbles2d.forEach(function (b) {
      b.y -= b.s * 0.012;
      if (b.y < 0.2) { b.y = 0.86; b.x = Math.random(); }
      ctx.beginPath();
      ctx.arc(b.x * W, b.y * H, b.r, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,255,255,0.34)";
      ctx.lineWidth = b.w;
      ctx.stroke();
    });

    // 主题粒子
    drawThemeParticles2D(ctx, W, H, theme, now);

    // 鱼（按深度排序）
    var order = state.fish.slice().sort(function (a, b) { return (a.y + a.z * 0.2) - (b.y + b.z * 0.2); });
    order.forEach(function (f) {
      var size = fishSize(f) * (W / 500);
      var cx = mapX2D(f.x, W);
      var cy = mapY2D(f.y + f.z * 0.16, H);
      drawFish2D(ctx, f, cx, cy, size, now);
    });

    // 颗粒与涟漪
    pellets.forEach(function (p) {
      var px = mapX2D(p.x, W), py = mapY2D(p.y, H);
      ctx.beginPath();
      ctx.arc(px, py, 3.1, 0, Math.PI * 2);
      ctx.fillStyle = "#C98A3E";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px - 0.8, py - 0.9, 1.1, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.fill();
    });
    ripples.forEach(function (r) {
      var age = r.age;
      var px = mapX2D(r.x, W), py = H * 0.2;
      ctx.beginPath();
      ctx.ellipse(px, py, 6 + age * 34, 2 + age * 9, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,255,255," + (0.5 * (1 - age)) + ")";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    });

    // 水质浑浊
    if (state.waterChangeEnabled && state.waterQuality < 70) {
      var murk = (1 - state.waterQuality / 100) * 0.2;
      ctx.fillStyle = "rgba(96, 118, 62, " + murk + ")";
      ctx.fillRect(0, H * 0.18, W, H * 0.82);
    }

    // 水面高光
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(0, H * 0.18, W, 2);

    var vw = $("quality-warn");
    if (vw) vw.classList.toggle("hidden", !(state.waterChangeEnabled && state.waterQuality < 30));
  }

  function drawFish2D(ctx, f, cx, cy, size, now) {
    var sp = speciesOf(f);
    var bodyW = 27 * size;
    var bodyH = 15 * size;
    if (sp.body === "slender") { bodyW *= 1.18; bodyH *= 0.86; }
    if (sp.body === "tall") { bodyW *= 0.84; bodyH *= 1.26; }
    if (sp.body === "long") { bodyW *= 1.3; bodyH *= 0.82; }
    if (sp.body === "puffer") { bodyW *= 1.02; bodyH *= 1.02; }
    if (sp.body === "flat") { bodyW *= 1.12; bodyH *= 0.6; }
    if (sp.body === "whale") { bodyW *= 1.22; bodyH *= 1.0; }
    var puff = f.puff || 1;
    bodyW *= puff;
    bodyH *= puff;
    var distress = f.distressUntil && f.distressUntil > now;
    var hungry = f.hunger > 85;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(f.angle || 0);
    if (hungry) ctx.globalAlpha = 0.82;
    ctx.shadowColor = "rgba(18, 60, 55, 0.18)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;

    // 尾巴
    var wig = Math.sin(f.phase) * 0.36;
    ctx.save();
    ctx.translate(-bodyW * 0.9, 0);
    ctx.rotate(wig);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-bodyW * 0.42, -bodyH * 0.52, -bodyW * 0.62, -bodyH * 0.38);
    ctx.quadraticCurveTo(-bodyW * 0.46, 0, -bodyW * 0.62, bodyH * 0.38);
    ctx.quadraticCurveTo(-bodyW * 0.42, bodyH * 0.52, 0, 0);
    ctx.closePath();
    ctx.fillStyle = sp.colors[1];
    ctx.globalAlpha *= 0.92;
    ctx.fill();
    ctx.restore();

    // 背鳍 / 腹鳍
    ctx.beginPath();
    ctx.moveTo(-bodyW * 0.2, -bodyH * 0.86);
    ctx.quadraticCurveTo(bodyW * 0.16, -bodyH * 1.25, bodyW * 0.34, -bodyH * 0.82);
    ctx.closePath();
    ctx.fillStyle = sp.colors[1];
    ctx.globalAlpha *= 0.85;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-bodyW * 0.05, bodyH * 0.82);
    ctx.quadraticCurveTo(bodyW * 0.2, bodyH * 1.18, bodyW * 0.36, bodyH * 0.78);
    ctx.closePath();
    ctx.fill();

    // 身体
    ctx.globalAlpha = hungry ? 0.82 : 1;
    var grad = ctx.createLinearGradient(0, -bodyH, 0, bodyH);
    grad.addColorStop(0, sp.colors[0]);
    grad.addColorStop(0.62, sp.colors[0]);
    grad.addColorStop(1, sp.colors[2] || sp.colors[1]);
    ctx.beginPath();
    ctx.ellipse(0, 0, bodyW, bodyH, 0, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // 花纹
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, bodyW, bodyH, 0, 0, Math.PI * 2);
    ctx.clip();
    if (sp.pattern === "stripes") {
      ctx.fillStyle = sp.colors[1];
      for (var sx = -bodyW; sx < bodyW; sx += bodyW * 0.28) ctx.fillRect(sx, -bodyH, bodyW * 0.12, bodyH * 2);
    } else if (sp.pattern === "bands") {
      ctx.fillStyle = sp.colors[1];
      [-0.55, 0.05, 0.62].forEach(function (bx) {
        ctx.save();
        ctx.translate(bodyW * bx, 0);
        ctx.rotate(-0.1);
        ctx.fillRect(-bodyW * 0.07, -bodyH * 1.2, bodyW * 0.14, bodyH * 2.4);
        ctx.restore();
      });
    } else if (sp.pattern === "patches") {
      ctx.fillStyle = sp.colors[1];
      [[-0.38, -0.2, 0.28, 0.24], [0.2, 0.22, 0.34, 0.2], [0.55, -0.28, 0.2, 0.16]].forEach(function (p) {
        ctx.beginPath();
        ctx.ellipse(p[0] * bodyW, p[1] * bodyH, p[2] * bodyW, p[3] * bodyH, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (sp.pattern === "gradient") {
      var gg = ctx.createLinearGradient(-bodyW, 0, bodyW, 0);
      gg.addColorStop(0, sp.colors[1]);
      gg.addColorStop(0.5, sp.colors[0]);
      gg.addColorStop(1, sp.colors[0]);
      ctx.fillStyle = gg;
      ctx.globalAlpha *= 0.55;
      ctx.fillRect(-bodyW, -bodyH, bodyW * 2, bodyH * 2);
    } else if (sp.pattern === "starry") {
      ctx.fillStyle = sp.colors[2];
      for (var d = 0; d < 12; d++) {
        var dx = Math.sin(d * 7.3) * bodyW * 0.82;
        var dy = Math.cos(d * 5.1) * bodyH * 0.74;
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.arc(dx, dy, Math.max(0.8, size * 0.9), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sp.pattern === "rainbow") {
      var hues = ["#F08A7E", "#F2B84B", "#7BE0C0", "#5B9BD5", "#8B7BD8"];
      for (var h = 0; h < 5; h++) {
        ctx.globalAlpha = 0.36;
        ctx.fillStyle = hues[h];
        ctx.fillRect(-bodyW + (bodyW * 2 / 5) * h, -bodyH, bodyW * 2 / 5 + 1, bodyH * 2);
      }
    }
    ctx.restore();

    // 眼睛
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(bodyW * 0.58, -bodyH * 0.16, Math.max(1.6, 2.3 * size), 0, Math.PI * 2);
    ctx.fillStyle = "#233B37";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bodyW * 0.58 + 0.6, -bodyH * 0.16 - 0.6, Math.max(0.6, 0.8 * size), 0, Math.PI * 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();

    // 胸鳍
    ctx.beginPath();
    ctx.moveTo(bodyW * 0.08, bodyH * 0.18);
    ctx.quadraticCurveTo(bodyW * 0.42, bodyH * 0.62, bodyW * 0.22, bodyH * 0.86);
    ctx.quadraticCurveTo(-bodyW * 0.02, bodyH * 0.58, bodyW * 0.08, bodyH * 0.18);
    ctx.closePath();
    ctx.fillStyle = sp.colors[1];
    ctx.globalAlpha = 0.72;
    ctx.fill();

    ctx.restore();

    if (distress) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.beginPath();
      ctx.arc(0, 0, bodyW * 1.5, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(240, 138, 126, " + (0.5 + 0.4 * Math.sin(now / 120)) + ")";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawDecorations2D(ctx, W, H, theme, now) {
    var baseY = H * 0.86;
    var slots = { left: W * 0.16, mid: W * 0.5, right: W * 0.84, back: W * 0.3 };
    DECORATIONS.forEach(function (d) {
      if (state.ownedDecor.indexOf(d.id) < 0 || !state.decorOn[d.id]) return;
      var x = slots[d.slot] || W * 0.5;
      drawDecor2D(ctx, d.kind, x, baseY, W, H, theme, now);
    });
  }

  function drawDecor2D(ctx, kind, x, y, W, H, theme, now) {
    ctx.save();
    if (kind === "plants") {
      for (var i = 0; i < 4; i++) {
        var px = x + (i - 1.5) * 15;
        var sway = Math.sin(now / 900 + i) * 6;
        ctx.beginPath();
        ctx.moveTo(px, y);
        ctx.quadraticCurveTo(px + sway, y - H * 0.18, px + sway * 0.6, y - H * 0.3);
        ctx.strokeStyle = i % 2 ? "#4F9A6A" : "#6FB77F";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.stroke();
        for (var l = 0; l < 3; l++) {
          ctx.beginPath();
          ctx.ellipse(px + sway * l * 0.3, y - H * 0.1 - l * 13, 10, 4, -0.5 + l * 0.4, 0, Math.PI * 2);
          ctx.fillStyle = i % 2 ? "#5FAE74" : "#7CC48B";
          ctx.globalAlpha = 0.85;
          ctx.fill();
        }
      }
    } else if (kind === "shell") {
      ctx.translate(x, y - 6);
      ctx.fillStyle = "#F3C7B8";
      ctx.beginPath();
      ctx.arc(0, 0, 17, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(196, 122, 102, 0.5)";
      ctx.lineWidth = 1;
      for (var a = 0; a < 5; a++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(Math.PI + a * Math.PI / 4) * 16, Math.sin(Math.PI + a * Math.PI / 4) * 16);
        ctx.stroke();
      }
    } else if (kind === "pebbles") {
      ctx.fillStyle = "#C9BBA4";
      [[-18, -3, 8, 5], [2, -2, 11, 6], [20, -4, 7, 4]].forEach(function (p) {
        ctx.beginPath();
        ctx.ellipse(x + p[0], y + p[1], p[2], p[3], 0, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (kind === "castle") {
      ctx.fillStyle = "#CFB999";
      ctx.fillRect(x - 22, y - 44, 44, 44);
      ctx.fillRect(x - 30, y - 62, 16, 62);
      ctx.fillRect(x + 14, y - 56, 16, 56);
      ctx.fillStyle = "#B79F7E";
      ctx.beginPath(); ctx.moveTo(x - 30, y - 62); ctx.lineTo(x - 22, y - 76); ctx.lineTo(x - 14, y - 62); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 14, y - 56); ctx.lineTo(x + 22, y - 70); ctx.lineTo(x + 30, y - 56); ctx.fill();
      ctx.fillStyle = "#8FB9D8";
      ctx.fillRect(x - 6, y - 28, 12, 16);
    } else if (kind === "wreck") {
      ctx.translate(x, y - 8);
      ctx.rotate(-0.12);
      ctx.fillStyle = "#8A6A4E";
      ctx.beginPath();
      ctx.moveTo(-34, 0); ctx.quadraticCurveTo(0, 18, 34, 0); ctx.lineTo(24, -14); ctx.quadraticCurveTo(0, -4, -24, -14); ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#6E523C";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -44); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(20, -28); ctx.stroke();
    } else if (kind === "bubbler") {
      ctx.fillStyle = "#9AA8A0";
      ctx.beginPath(); ctx.ellipse(x, y - 5, 15, 9, 0, 0, Math.PI * 2); ctx.fill();
      for (var b = 0; b < 4; b++) {
        var by = y - 18 - ((now / 18 + b * 37) % 70);
        ctx.beginPath(); ctx.arc(x + Math.sin(b * 2.3 + now / 600) * 6, by, 2.4, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.stroke();
      }
    } else if (kind === "lights") {
      ctx.strokeStyle = "rgba(80, 98, 90, 0.5)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(W * 0.18, H * 0.3);
      ctx.quadraticCurveTo(W * 0.5, H * 0.42, W * 0.84, H * 0.3);
      ctx.stroke();
      for (var l = 0; l < 7; l++) {
        var t = l / 6;
        var lx = W * 0.18 + (W * 0.66) * t;
        var ly = H * 0.3 + Math.sin(t * Math.PI) * H * 0.11;
        ctx.beginPath(); ctx.arc(lx, ly + 4, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = ["#F2B84B", "#F08A7E", "#7BE0C0"][l % 3];
        ctx.fill();
      }
    } else if (kind === "bridge") {
      ctx.strokeStyle = "#B98A5A";
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(x, y - 2, 30, Math.PI, 0); ctx.stroke();
      ctx.strokeStyle = "#8A6440";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y - 2, 24, Math.PI, 0); ctx.stroke();
    } else if (kind === "coral") {
      ctx.strokeStyle = "#F08A7E";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      [[-0.4, -0.5], [0, -1], [0.4, -0.35]].forEach(function (c) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + c[0] * 26, y - 18, x + c[0] * 34, y - 46 + c[1] * 18);
        ctx.stroke();
      });
    } else if (kind === "mushroom") {
      ctx.fillStyle = "#F2E7D0";
      ctx.fillRect(x - 7, y - 34, 14, 34);
      ctx.fillStyle = "#E86A5C";
      ctx.beginPath(); ctx.ellipse(x, y - 36, 25, 15, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = "#FFF1E8";
      [[-12, -40, 3], [4, -44, 2.4], [14, -38, 2]].forEach(function (p) {
        ctx.beginPath(); ctx.arc(x + p[0], y + p[1], p[2], 0, Math.PI * 2); ctx.fill();
      });
    } else if (kind === "chest") {
      ctx.fillStyle = "#9A6A3A";
      ctx.fillRect(x - 22, y - 22, 44, 22);
      ctx.fillStyle = "#B77A46";
      ctx.beginPath(); ctx.arc(x, y - 22, 22, Math.PI, 0); ctx.fill();
      ctx.fillStyle = "#F2B84B";
      ctx.fillRect(x - 4, y - 18, 8, 12);
    } else if (kind === "duck") {
      ctx.fillStyle = "#F6D24A";
      ctx.beginPath(); ctx.ellipse(x, y - 12, 16, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 10, y - 26, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#E08A3C";
      ctx.beginPath(); ctx.moveTo(x + 17, y - 26); ctx.lineTo(x + 26, y - 23); ctx.lineTo(x + 17, y - 20); ctx.fill();
      ctx.fillStyle = "#233B37";
      ctx.beginPath(); ctx.arc(x + 12, y - 28, 1.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawThemeParticles2D(ctx, W, H, theme, now) {
    if (!particles2d.length) {
      for (var i = 0; i < 14; i++) particles2d.push({ x: Math.random(), y: Math.random(), s: rand(0.4, 1.2), p: rand(0, 6.28) });
    }
    var color = theme.accent;
    particles2d.forEach(function (p) {
      p.y += p.s * 0.0016;
      if (p.y > 1) { p.y = 0.2; p.x = Math.random(); }
      var px = p.x * W + Math.sin(now / 1400 + p.p) * 8;
      var py = H * 0.2 + p.y * H * 0.72;
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = color;
      if (theme.particle === "petal") {
        ctx.beginPath(); ctx.ellipse(px, py, 3.4, 1.8, p.p, 0, Math.PI * 2); ctx.fill();
      } else if (theme.particle === "star" || theme.particle === "firefly") {
        ctx.beginPath(); ctx.arc(px, py, 1.5, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(px, py, 1.2, 0, Math.PI * 2); ctx.fill();
      }
    });
    ctx.globalAlpha = 1;
  }

  /* ---------------- WebGL 3D 渲染 ---------------- */
  var gl = null;
  var glCanvas = null;
  var glProgram = null;
  var glLoc = {};
  var glReady = false;
  var glFailed = false;
  var view3d = { w: 2, h: 2 };
  var fishMeshCache = {};
  var decorMeshCache = {};
  var sceneCache = {};
  var frameMesh = null;
  var bubbleMesh = null;
  var pelletMesh = null;
  var bubbleSeeds3d = [];
  var BODY_TEMPLATES = {
    round: [1, 1, 1],
    slender: [1.08, 0.82, 0.86],
    tall: [0.82, 1.28, 0.78],
    long: [1.32, 0.78, 0.78],
    puffer: [1, 1.08, 1],
    flat: [1.1, 0.55, 1.12],
    whale: [1.22, 0.98, 1]
  };

  var VERT_SRC = [
    "attribute vec3 aPos;",
    "attribute vec3 aNormal;",
    "attribute vec3 aColor;",
    "uniform mat4 uProj;",
    "uniform mat4 uView;",
    "uniform mat4 uModel;",
    "uniform vec3 uLight;",
    "varying vec3 vColor;",
    "varying float vLight;",
    "void main() {",
    "  vec4 wp = uModel * vec4(aPos, 1.0);",
    "  gl_Position = uProj * uView * wp;",
    "  vec3 n = normalize((uModel * vec4(aNormal, 0.0)).xyz);",
    "  vLight = 0.54 + 0.46 * max(dot(n, normalize(uLight)), 0.0);",
    "  vColor = aColor;",
    "}"
  ].join("\n");

  var FRAG_SRC = [
    "precision mediump float;",
    "varying vec3 vColor;",
    "varying float vLight;",
    "uniform float uAlpha;",
    "void main() {",
    "  gl_FragColor = vec4(vColor * vLight, uAlpha);",
    "}"
  ].join("\n");

  function vec3Sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function vec3Cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function vec3Dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function vec3Norm(a) { var l = Math.sqrt(vec3Dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

  function m4Identity() {
    return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  }

  function m4Multiply(a, b) {
    var out = new Float32Array(16);
    for (var c = 0; c < 4; c++) {
      for (var r = 0; r < 4; r++) {
        out[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return out;
  }

  function m4Perspective(fovy, aspect, near, far) {
    var f = 1 / Math.tan(fovy / 2);
    var nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0
    ]);
  }

  function m4LookAt(eye, center, up) {
    var z = vec3Norm(vec3Sub(eye, center));
    var x = vec3Norm(vec3Cross(up, z));
    var y = vec3Cross(z, x);
    return new Float32Array([
      x[0], y[0], z[0], 0,
      x[1], y[1], z[1], 0,
      x[2], y[2], z[2], 0,
      -vec3Dot(x, eye), -vec3Dot(y, eye), -vec3Dot(z, eye), 1
    ]);
  }

  function m4Translate(x, y, z) {
    return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  }

  function m4Scale(x, y, z) {
    return new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
  }

  function m4RotateY(a) {
    var c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
  }

  function m4RotateZ(a) {
    var c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  }

  function hexRgb(hex) {
    var h = String(hex || "#888888").replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
  }

  function rgbMix(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360;
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    var p = 2 * l - q;
    function hue(t) {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    }
    return [hue(h + 1 / 3), hue(h), hue(h - 1 / 3)];
  }

  function hash01(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function geomNew() { return { pos: [], norm: [], col: [], idx: [] }; }
  function geomVert(g, p, n, c) {
    g.pos.push(p[0], p[1], p[2]);
    g.norm.push(n[0], n[1], n[2]);
    g.col.push(c[0], c[1], c[2]);
    return g.pos.length / 3 - 1;
  }
  function geomTri(g, a, b, c) { g.idx.push(a, b, c); }
  function geomQuad(g, a, b, c, d) { g.idx.push(a, b, c, a, c, d); }

  function geomMerge(list) {
    var out = geomNew();
    list.forEach(function (g) {
      var off = out.pos.length / 3;
      out.pos = out.pos.concat(g.pos);
      out.norm = out.norm.concat(g.norm);
      out.col = out.col.concat(g.col);
      g.idx.forEach(function (i) { out.idx.push(i + off); });
    });
    return out;
  }

  function geomTranslate(g, x, y, z) {
    var o = geomNew();
    for (var i = 0; i < g.pos.length; i += 3) {
      o.pos.push(g.pos[i] + x, g.pos[i + 1] + y, g.pos[i + 2] + z);
    }
    o.norm = g.norm.slice();
    o.col = g.col.slice();
    o.idx = g.idx.slice();
    return o;
  }

  function geomSphere(rx, ry, rz, seg, rings, colorFn) {
    var g = geomNew();
    for (var i = 0; i <= rings; i++) {
      var phi = Math.PI * i / rings;
      var sp = Math.sin(phi), cp = Math.cos(phi);
      for (var j = 0; j <= seg; j++) {
        var th = Math.PI * 2 * j / seg;
        var x = rx * sp * Math.cos(th);
        var y = ry * cp;
        var z = rz * sp * Math.sin(th);
        var nx = x / (rx * rx || 1), ny = y / (ry * ry || 1), nz = z / (rz * rz || 1);
        var nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        var u = (x / (rx || 1));
        var v = (y / (ry || 1));
        var w = (z / (rz || 1));
        var c = colorFn(u, v, w, i / rings, j / seg, g.pos.length / 3);
        geomVert(g, [x, y, z], [nx / nl, ny / nl, nz / nl], c);
      }
    }
    for (i = 0; i < rings; i++) {
      for (j = 0; j < seg; j++) {
        var a = i * (seg + 1) + j;
        var b = a + seg + 1;
        geomQuad(g, a, b, b + 1, a + 1);
      }
    }
    return g;
  }

  function geomBox(w, h, d, color) {
    var g = geomNew();
    var c = color;
    var hx = w / 2, hy = h / 2, hz = d / 2;
    function face(verts, n) {
      var base = g.pos.length / 3;
      verts.forEach(function (v) { geomVert(g, v, n, c); });
      geomQuad(g, base, base + 1, base + 2, base + 3);
    }
    face([[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]], [0, 0, 1]);
    face([[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]], [0, 0, -1]);
    face([[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]], [0, 1, 0]);
    face([[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]], [0, -1, 0]);
    face([[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]], [1, 0, 0]);
    face([[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]], [-1, 0, 0]);
    return g;
  }

  function geomCone(r, h, seg, color) {
    var g = geomNew();
    var c = color;
    var base = g.pos.length / 3;
    for (var i = 0; i <= seg; i++) {
      var a = Math.PI * 2 * i / seg;
      var x = Math.cos(a) * r, z = Math.sin(a) * r;
      geomVert(g, [x, 0, z], [Math.cos(a), r / (h || 1), Math.sin(a)], c);
    }
    var tip = geomVert(g, [0, h, 0], [0, 1, 0], c);
    for (i = 0; i < seg; i++) geomTri(g, base + i, base + i + 1, tip);
    var center = geomVert(g, [0, 0, 0], [0, -1, 0], c);
    for (i = 0; i < seg; i++) geomTri(g, center, base + i + 1, base + i);
    return g;
  }

  function geomCylinder(r, h, seg, color) {
    var g = geomNew();
    var c = color;
    var bottom = g.pos.length / 3;
    for (var i = 0; i <= seg; i++) {
      var a = Math.PI * 2 * i / seg;
      geomVert(g, [Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a), 0, Math.sin(a)], c);
    }
    var top = g.pos.length / 3;
    for (i = 0; i <= seg; i++) {
      var b = Math.PI * 2 * i / seg;
      geomVert(g, [Math.cos(b) * r, h, Math.sin(b) * r], [Math.cos(b), 0, Math.sin(b)], c);
    }
    for (i = 0; i < seg; i++) geomQuad(g, bottom + i, top + i, top + i + 1, bottom + i + 1);
    var cb = geomVert(g, [0, 0, 0], [0, -1, 0], c);
    var ct = geomVert(g, [0, h, 0], [0, 1, 0], c);
    for (i = 0; i < seg; i++) {
      geomTri(g, cb, bottom + i + 1, bottom + i);
      geomTri(g, ct, top + i, top + i + 1);
    }
    return g;
  }

  function geomPlane(w, h, topColor, bottomColor) {
    var g = geomNew();
    var hx = w / 2, hy = h / 2;
    var a = geomVert(g, [-hx, -hy, 0], [0, 0, 1], bottomColor);
    var b = geomVert(g, [hx, -hy, 0], [0, 0, 1], bottomColor);
    var c = geomVert(g, [hx, hy, 0], [0, 0, 1], topColor);
    var d = geomVert(g, [-hx, hy, 0], [0, 0, 1], topColor);
    geomQuad(g, a, b, c, d);
    return g;
  }

  function patternColor(sp, x, y, z, idx) {
    var c0 = hexRgb(sp.colors[0]);
    var c1 = hexRgb(sp.colors[1]);
    var c2 = hexRgb(sp.colors[2] || sp.colors[1]);
    if (sp.pattern === "stripes") return Math.floor((y + 1) * 2.2) % 2 === 0 ? c1 : c0;
    if (sp.pattern === "bands") {
      var d1 = Math.min(Math.abs(x + 0.52), Math.abs(x - 0.06), Math.abs(x - 0.62));
      return d1 < 0.13 ? c1 : (y < -0.35 ? c2 : c0);
    }
    if (sp.pattern === "patches") {
      if (Math.sin(x * 5.3 + y * 4.1 + z * 3.7) > 0.28) return c1;
      if (y < -0.38) return c2;
      return c0;
    }
    if (sp.pattern === "gradient") {
      if (y < -0.32) return c2;
      return rgbMix(c1, c0, (y + 1) / 2);
    }
    if (sp.pattern === "starry") {
      if (hash01(idx + 7) < 0.08) return c2;
      return y < -0.4 ? c2 : c0;
    }
    if (sp.pattern === "rainbow") {
      return hslToRgb((x + 1) * 170 + 20, 0.68, 0.62);
    }
    return y < -0.4 ? c2 : c0;
  }

  function buildFishMeshes(sp) {
    if (fishMeshCache[sp.id]) return fishMeshCache[sp.id];
    var bodyGeom = geomSphere(1, 1, 1, 14, 8, function (x, y, z, u, v, i) {
      return patternColor(sp, x, y, z, i);
    });
    var accent = hexRgb(sp.colors[1]);
    var tail = geomNew();
    var tb = tail.pos.length / 3;
    geomVert(tail, [0, 0, 0], [0, 0, 1], accent);
    geomVert(tail, [-0.52, 0.32, 0], [0, 0, 1], accent);
    geomVert(tail, [-0.34, 0, 0], [0, 0, 1], accent);
    geomVert(tail, [-0.52, -0.32, 0], [0, 0, 1], accent);
    geomTri(tail, 0, 1, 2); geomTri(tail, 0, 2, 3);

    var finTop = geomNew();
    var fb = finTop.pos.length / 3;
    geomVert(finTop, [0, 0, 0], [0, 0, 1], accent);
    geomVert(finTop, [-0.3, 0.4, 0], [0, 0, 1], accent);
    geomVert(finTop, [0.14, 0.2, 0], [0, 0, 1], accent);
    geomTri(finTop, 0, 1, 2);

    var finSide = geomNew();
    geomVert(finSide, [0, 0, 0], [0, 0, 1], accent);
    geomVert(finSide, [-0.2, 0.14, 0], [0, 0, 1], accent);
    geomVert(finSide, [-0.06, -0.16, 0], [0, 0, 1], accent);
    geomTri(finSide, 0, 1, 2);

    var eyeGeom = geomSphere(1, 1, 1, 7, 4, function () { return [0.08, 0.12, 0.11]; });
    var cache = {
      body: uploadGeom(bodyGeom),
      tail: uploadGeom(tail),
      finTop: uploadGeom(finTop),
      finSide: uploadGeom(finSide),
      eye: uploadGeom(eyeGeom)
    };
    fishMeshCache[sp.id] = cache;
    return cache;
  }

  function decorateMesh(kind) {
    if (decorMeshCache[kind]) return decorMeshCache[kind];
    var g = null;
    if (kind === "plants") {
      g = geomMerge([
        geomTranslate(geomCone(0.07, 0.62, 6, hexRgb("#5FAE74")), -0.14, 0, 0),
        geomTranslate(geomCone(0.06, 0.5, 6, hexRgb("#7CC48B")), 0.02, 0, 0.06),
        geomTranslate(geomCone(0.055, 0.42, 6, hexRgb("#4F9A6A")), 0.15, 0, -0.04)
      ]);
    } else if (kind === "shell") {
      g = geomMerge([
        geomTranslate(geomSphere(0.18, 0.09, 0.14, 10, 5, function () { return hexRgb("#F3C7B8"); }), 0, 0.08, 0),
        geomTranslate(geomCone(0.16, 0.12, 8, hexRgb("#E8A79A")), 0, 0.02, 0)
      ]);
    } else if (kind === "pebbles") {
      g = geomMerge([
        geomTranslate(geomSphere(0.12, 0.07, 0.1, 8, 4, function () { return hexRgb("#C9BBA4"); }), -0.14, 0.05, 0),
        geomTranslate(geomSphere(0.09, 0.06, 0.08, 8, 4, function () { return hexRgb("#B8A88E"); }), 0.1, 0.04, 0.06),
        geomTranslate(geomSphere(0.06, 0.04, 0.05, 7, 4, function () { return hexRgb("#D8CBB6"); }), 0.02, 0.03, -0.06)
      ]);
    } else if (kind === "castle") {
      g = geomMerge([
        geomTranslate(geomBox(0.44, 0.5, 0.3, hexRgb("#CFB999")), 0, 0.25, 0),
        geomTranslate(geomBox(0.14, 0.62, 0.14, hexRgb("#BFA785")), -0.24, 0.31, 0),
        geomTranslate(geomBox(0.14, 0.56, 0.14, hexRgb("#BFA785")), 0.24, 0.28, 0),
        geomTranslate(geomCone(0.12, 0.18, 6, hexRgb("#B79F7E")), -0.24, 0.62, 0),
        geomTranslate(geomCone(0.12, 0.18, 6, hexRgb("#B79F7E")), 0.24, 0.56, 0),
        geomTranslate(geomBox(0.1, 0.16, 0.04, hexRgb("#8FB9D8")), 0, 0.32, 0.16)
      ]);
    } else if (kind === "wreck") {
      g = geomMerge([
        geomTranslate(geomBox(0.55, 0.16, 0.22, hexRgb("#8A6A4E")), 0, 0.12, 0),
        geomTranslate(geomCylinder(0.025, 0.42, 6, hexRgb("#6E523C")), 0, 0.18, 0),
        geomTranslate(geomBox(0.3, 0.03, 0.03, hexRgb("#6E523C")), 0.12, 0.46, 0)
      ]);
    } else if (kind === "bubbler") {
      g = geomMerge([
        geomTranslate(geomSphere(0.16, 0.08, 0.14, 9, 5, function () { return hexRgb("#9AA8A0"); }), 0, 0.06, 0),
        geomTranslate(geomSphere(0.03, 0.03, 0.03, 7, 4, function () { return hexRgb("#FFFFFF"); }), 0.04, 0.22, 0),
        geomTranslate(geomSphere(0.024, 0.024, 0.024, 7, 4, function () { return hexRgb("#FFFFFF"); }), -0.03, 0.34, 0)
      ]);
    } else if (kind === "lights") {
      var parts = [geomTranslate(geomBox(1.3, 0.018, 0.018, hexRgb("#8A9A90")), 0, 0.48, 0)];
      for (var li = 0; li < 7; li++) {
        parts.push(geomTranslate(geomSphere(0.028, 0.028, 0.028, 7, 4, function () { return hexRgb(["#F2B84B", "#F08A7E", "#7BE0C0"][li % 3]); }), -0.55 + li * 0.18, 0.48 + Math.sin(li / 6 * Math.PI) * 0.08, 0.02));
      }
      g = geomMerge(parts);
    } else if (kind === "bridge") {
      var bp = [];
      for (var bi = 0; bi < 5; bi++) {
        var bx = -0.4 + bi * 0.2;
        bp.push(geomTranslate(geomBox(0.18, 0.05, 0.16, hexRgb("#B98A5A")), bx, 0.12 + Math.sin((bi + 0.5) / 5 * Math.PI) * 0.16, 0));
      }
      bp.push(geomTranslate(geomBox(0.05, 0.22, 0.05, hexRgb("#8A6440")), -0.42, 0.11, 0.05));
      bp.push(geomTranslate(geomBox(0.05, 0.22, 0.05, hexRgb("#8A6440")), 0.42, 0.11, 0.05));
      g = geomMerge(bp);
    } else if (kind === "coral") {
      g = geomMerge([
        geomTranslate(geomCylinder(0.04, 0.28, 6, hexRgb("#F08A7E")), 0, 0, 0),
        geomTranslate(geomCylinder(0.035, 0.22, 6, hexRgb("#F3A6C2")), -0.1, 0, 0.04),
        geomTranslate(geomCylinder(0.03, 0.32, 6, hexRgb("#E86A5C")), 0.11, 0, -0.03)
      ]);
    } else if (kind === "mushroom") {
      g = geomMerge([
        geomTranslate(geomCylinder(0.06, 0.28, 8, hexRgb("#F2E7D0")), 0, 0, 0),
        geomTranslate(geomCone(0.24, 0.18, 10, hexRgb("#E86A5C")), 0, 0.28, 0),
        geomTranslate(geomSphere(0.03, 0.02, 0.02, 6, 4, function () { return hexRgb("#FFF1E8"); }), -0.06, 0.36, 0.08)
      ]);
    } else if (kind === "chest") {
      g = geomMerge([
        geomTranslate(geomBox(0.42, 0.22, 0.28, hexRgb("#9A6A3A")), 0, 0.13, 0),
        geomTranslate(geomBox(0.42, 0.12, 0.28, hexRgb("#B77A46")), 0, 0.3, 0),
        geomTranslate(geomBox(0.06, 0.1, 0.02, hexRgb("#F2B84B")), 0, 0.18, 0.15)
      ]);
    } else if (kind === "duck") {
      g = geomMerge([
        geomTranslate(geomSphere(0.16, 0.11, 0.12, 10, 5, function () { return hexRgb("#F6D24A"); }), 0, 0.12, 0),
        geomTranslate(geomSphere(0.1, 0.1, 0.09, 10, 5, function () { return hexRgb("#F6D24A"); }), 0.13, 0.26, 0),
        geomTranslate(geomCone(0.04, 0.08, 6, hexRgb("#E08A3C")), 0.21, 0.25, 0)
      ]);
    }
    if (!g) g = geomBox(0.2, 0.2, 0.2, hexRgb("#CCCCCC"));
    decorMeshCache[kind] = uploadGeom(g);
    return decorMeshCache[kind];
  }

  function uploadGeom(g) {
    if (!gl) return null;
    var m = {
      pos: gl.createBuffer(),
      norm: gl.createBuffer(),
      col: gl.createBuffer(),
      idx: gl.createBuffer(),
      count: g.idx.length
    };
    gl.bindBuffer(gl.ARRAY_BUFFER, m.pos);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.pos), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.norm);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.norm), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.col);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.col), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.idx);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(g.idx), gl.STATIC_DRAW);
    return m;
  }

  function compileShader(type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      try { if (window.console) console.warn(gl.getShaderInfoLog(sh)); } catch (e) { }
      return null;
    }
    return sh;
  }

  function init3D() {
    if (glReady) return true;
    glCanvas = $("tank3d");
    if (!glCanvas) return false;
    try {
      gl = glCanvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: false }) ||
        glCanvas.getContext("experimental-webgl", { alpha: true });
    } catch (e) { gl = null; }
    if (!gl) {
      glFailed = true;
      setMode("2d");
      toast("3D 不可用，已切换到 2D");
      return false;
    }
    var vs = compileShader(gl.VERTEX_SHADER, VERT_SRC);
    var fs = compileShader(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      glFailed = true;
      setMode("2d");
      return false;
    }
    glProgram = gl.createProgram();
    gl.attachShader(glProgram, vs);
    gl.attachShader(glProgram, fs);
    gl.linkProgram(glProgram);
    if (!gl.getProgramParameter(glProgram, gl.LINK_STATUS)) {
      glFailed = true;
      setMode("2d");
      return false;
    }
    gl.useProgram(glProgram);
    glLoc = {
      apos: gl.getAttribLocation(glProgram, "aPos"),
      anorm: gl.getAttribLocation(glProgram, "aNormal"),
      acol: gl.getAttribLocation(glProgram, "aColor"),
      proj: gl.getUniformLocation(glProgram, "uProj"),
      view: gl.getUniformLocation(glProgram, "uView"),
      model: gl.getUniformLocation(glProgram, "uModel"),
      light: gl.getUniformLocation(glProgram, "uLight"),
      alpha: gl.getUniformLocation(glProgram, "uAlpha")
    };
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    bubbleMesh = uploadGeom(geomSphere(0.032, 0.032, 0.032, 7, 4, function () { return [0.92, 0.98, 1]; }));
    pelletMesh = uploadGeom(geomSphere(0.038, 0.038, 0.038, 7, 4, function () { return hexRgb("#C98A3E"); }));
    frameMesh = uploadGeom(geomMerge([
      geomTranslate(geomBox(0.05, 2.0, 0.05, hexRgb("#EAF7F2")), -1.55, 0.02, 0.8),
      geomTranslate(geomBox(0.05, 2.0, 0.05, hexRgb("#EAF7F2")), 1.55, 0.02, 0.8),
      geomTranslate(geomBox(0.05, 2.0, 0.05, hexRgb("#EAF7F2")), -1.55, 0.02, -0.8),
      geomTranslate(geomBox(0.05, 2.0, 0.05, hexRgb("#EAF7F2")), 1.55, 0.02, -0.8),
      geomTranslate(geomBox(3.15, 0.05, 0.05, hexRgb("#EAF7F2")), 0, 1.0, 0.8),
      geomTranslate(geomBox(3.15, 0.05, 0.05, hexRgb("#EAF7F2")), 0, -0.96, 0.8),
      geomTranslate(geomBox(3.15, 0.05, 0.05, hexRgb("#EAF7F2")), 0, 1.0, -0.8),
      geomTranslate(geomBox(3.15, 0.05, 0.05, hexRgb("#EAF7F2")), 0, -0.96, -0.8)
    ]));
    bubbleSeeds3d = [];
    for (var i = 0; i < 16; i++) {
      bubbleSeeds3d.push({
        x: rand(-1.35, 1.35), y: rand(-0.7, 0.7), z: rand(-0.55, 0.55),
        s: rand(0.015, 0.04), v: rand(0.05, 0.14), p: rand(0, 6.28)
      });
    }
    sceneCache = {};
    glReady = true;
    resize3D();
    glCanvas.addEventListener("webglcontextlost", function (ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      glReady = false;
      setMode("2d");
      toast("3D 上下文丢失，已切到 2D");
    }, false);
    return true;
  }

  function resize3D() {
    if (!glCanvas) return;
    var rect = glCanvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) {
      var stage = $("tank-stage");
      if (stage) rect = stage.getBoundingClientRect();
    }
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.max(2, Math.round(rect.width * dpr));
    var h = Math.max(2, Math.round(rect.height * dpr));
    if (glCanvas.width !== w || glCanvas.height !== h) {
      glCanvas.width = w;
      glCanvas.height = h;
    }
    view3d.w = w;
    view3d.h = h;
  }

  function sceneFor(theme) {
    if (sceneCache[theme.id]) return sceneCache[theme.id];
    var bg = uploadGeom(geomPlane(14, 10, hexRgb(theme.sky[0]), hexRgb(theme.sky[1])));
    var sand = uploadGeom(geomBox(3.15, 0.2, 1.7, hexRgb(theme.sand)));
    var water = uploadGeom(geomBox(3.05, 1.6, 1.6, hexRgb(theme.water[1])));
    sceneCache[theme.id] = { bg: bg, sand: sand, water: water };
    return sceneCache[theme.id];
  }

  function drawMesh(mesh, model, alpha) {
    if (!mesh || !gl) return;
    gl.uniformMatrix4fv(glLoc.model, false, model);
    gl.uniform1f(glLoc.alpha, alpha == null ? 1 : alpha);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.pos);
    gl.enableVertexAttribArray(glLoc.apos);
    gl.vertexAttribPointer(glLoc.apos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.norm);
    gl.enableVertexAttribArray(glLoc.anorm);
    gl.vertexAttribPointer(glLoc.anorm, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.col);
    gl.enableVertexAttribArray(glLoc.acol);
    gl.vertexAttribPointer(glLoc.acol, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idx);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
  }

  function drawFish3D(f, now) {
    var sp = speciesOf(f);
    var cache = buildFishMeshes(sp);
    var tmpl = BODY_TEMPLATES[sp.body] || BODY_TEMPLATES.round;
    var size = fishSize(f) * (f.puff || 1);
    var len = 0.30 * size * tmpl[0];
    var hgt = 0.19 * size * tmpl[1];
    var dep = 0.16 * size * tmpl[2];
    var pitch = Math.atan2(f.vy || 0, Math.sqrt((f.vx || 0) * (f.vx || 0) + (f.vz || 0) * (f.vz || 0)) + 0.0001);
    var base = m4Multiply(
      m4Translate(f.x, f.y, f.z),
      m4Multiply(m4RotateY(f.yaw || 0), m4RotateZ(clamp(pitch * 0.55, -0.5, 0.5)))
    );
    drawMesh(cache.body, m4Multiply(base, m4Scale(len, hgt, dep)), 1);
    var wag = Math.sin(f.phase) * 0.5;
    var tailScale = size * 0.72;
    var tailModel = m4Multiply(base, m4Multiply(m4Translate(-len * 0.92, 0, 0), m4Multiply(m4RotateY(wag), m4Scale(tailScale, tailScale, tailScale))));
    drawMesh(cache.tail, tailModel, 0.96);
    drawMesh(cache.finTop, m4Multiply(base, m4Scale(size * 0.8, size * 0.8, size * 0.8)), 0.95);
    var sideScale = m4Scale(size * 0.8, size * 0.8, size * 0.8);
    drawMesh(cache.finSide, m4Multiply(base, m4Multiply(m4Translate(0.02, 0, dep * 0.8), sideScale)), 0.9);
    drawMesh(cache.finSide, m4Multiply(base, m4Multiply(m4Translate(0.02, 0, -dep * 0.8), sideScale)), 0.9);
    var eyeScale = m4Scale(0.03, 0.03, 0.025);
    drawMesh(cache.eye, m4Multiply(base, m4Multiply(m4Translate(len * 0.58, hgt * 0.22, dep * 0.66), eyeScale)), 1);
    drawMesh(cache.eye, m4Multiply(base, m4Multiply(m4Translate(len * 0.58, hgt * 0.22, -dep * 0.66), eyeScale)), 1);
  }

  function draw3D(now) {
    if (!glReady || !gl) return;
    resize3D();
    var W = view3d.w, H = view3d.h;
    gl.viewport(0, 0, W, H);
    var theme = backgroundOf(state.background);
    var scene = sceneFor(theme);
    gl.clearColor(hexRgb(theme.sky[1])[0], hexRgb(theme.sky[1])[1], hexRgb(theme.sky[1])[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(glProgram);
    var proj = m4Perspective(42 * Math.PI / 180, W / H, 0.1, 30);
    var view = m4LookAt([0, 0.52, 4.25], [0, 0.03, 0], [0, 1, 0]);
    gl.uniformMatrix4fv(glLoc.proj, false, proj);
    gl.uniformMatrix4fv(glLoc.view, false, view);
    gl.uniform3f(glLoc.light, 0.35, 0.7, 0.9);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);

    drawMesh(scene.bg, m4Translate(0, 0.2, -1.9), 1);
    drawMesh(scene.sand, m4Translate(0, -0.82, 0), 1);

    var slots = { left: -1.0, mid: 0, right: 1.0, back: 0.2 };
    var used = { left: 0, mid: 0, right: 0, back: 0 };
    DECORATIONS.forEach(function (d) {
      if (state.ownedDecor.indexOf(d.id) < 0 || !state.decorOn[d.id]) return;
      var slot = d.slot;
      var x = (slots[slot] || 0) + used[slot] * 0.22 - 0.11;
      used[slot] += 1;
      var z = slot === "back" ? -0.46 : 0.14;
      drawMesh(decorateMesh(d.kind), m4Translate(x, -0.72, z), 1);
    });

    // 鱼
    state.fish.slice().sort(function (a, b) { return a.z - b.z; }).forEach(function (f) {
      drawFish3D(f, now);
    });

    // 颗粒
    pellets.forEach(function (p) {
      drawMesh(pelletMesh, m4Translate(p.x, p.y, p.z), 1);
    });

    // 气泡
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    bubbleSeeds3d.forEach(function (b) {
      b.y += b.v * 0.012;
      if (b.y > 0.82) { b.y = -0.74; b.x = rand(-1.35, 1.35); b.z = rand(-0.55, 0.55); }
      var sc = b.s * (1 + Math.sin(now / 700 + b.p) * 0.12);
      drawMesh(bubbleMesh, m4Translate(b.x + Math.sin(now / 900 + b.p) * 0.02, b.y, b.z), 0.42);
    });

    // 水体 + 玻璃（透明）
    drawMesh(scene.water, m4Translate(0, 0.02, 0), 0.07);
    drawMesh(frameMesh, m4Identity(), 0.46);
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    var vw = $("quality-warn");
    if (vw) vw.classList.toggle("hidden", !(state.waterChangeEnabled && state.waterQuality < 30));
  }

  /* ---------------- UI ---------------- */
  var modalKind = "";
  var modalTab = "";
  var modalFish = null;
  var sellArmed = false;
  var resetArmed = false;
  var bound = false;
  var lastDockAt = 0;
  var feedDrag = false;
  var lastFeedAt = 0;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function toast(msg) {
    var el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2600);
  }

  function updateDock() {
    if (!host) return;
    var now = Date.now();
    if (now - lastDockAt < 1000) return;
    lastDockAt = now;
    var tip = t("dockTip");
    if (state.waterChangeEnabled && state.waterQuality < 30) tip += " · 水质偏低";
    hostDock({
      value: String(state.fedToday),
      unit: "粒",
      badge: state.fish.length,
      tooltip: tip,
      accent: state.waterQuality < 30 ? "amber" : "sky"
    });
  }

  function updateUI() {
    if (!state) return;
    $("coin-val").textContent = fmtNum(state.coins);
    $("streak-val").textContent = String(state.streak);
    $("food-count").textContent = String(state.food);
    $("fish-count").textContent = String(state.fish.length);
    $("fed-today").textContent = String(state.fedToday);
    $("member-count").textContent = state.fish.length + "/" + MAX_FISH;
    $("app-title").textContent = t("title");
    $("app-sub").textContent = state.demo ? t("demo") : t("sub");

    var waterPct = state.waterChangeEnabled ? state.waterQuality : 100;
    $("water-fill").style.width = waterPct + "%";
    $("water-val").textContent = state.waterChangeEnabled ? Math.round(waterPct) + "%" : t("waterOff");
    $("water-label").textContent = t("water");
    var ww = document.querySelector(".water-wrap");
    if (ww) ww.classList.toggle("is-warn", state.waterChangeEnabled && state.waterQuality < 30);
    $("btn-water").disabled = !state.waterChangeEnabled || state.waterQuality >= 100;

    var qw = $("quality-warn");
    if (qw) qw.classList.toggle("hidden", !(state.waterChangeEnabled && state.waterQuality < 30));

    $("btn-feed").disabled = state.food <= 0 || state.fish.length <= 0;
    $("feed-tip").textContent = state.food <= 0 ? t("foodNotEnough") : state.fish.length ? "鱼吃饱就停，别过量" : t("noFish");

    var modeBtn = $("btn-mode");
    if (modeBtn) {
      modeBtn.textContent = state.settings.mode === "3d" ? "3D" : "2D";
      modeBtn.title = t("mode3dSub");
    }
    document.body.classList.toggle("is-3d", state.settings.mode === "3d");
    document.body.classList.toggle("is-2d", state.settings.mode === "2d");

    var perch = $("cat-perch");
    if (perch) perch.classList.toggle("hidden", !state.settings.showCat);

    renderMembers();
    renderTasks();
    updateDock();
  }

  function renderMembers() {
    var strip = $("member-strip");
    if (!strip) return;
    strip.innerHTML = "";
    if (!state.fish.length) {
      var empty = document.createElement("div");
      empty.className = "member-card";
      empty.innerHTML = '<div class="member-name">' + esc(t("emptyTank")) + '</div>' +
        '<button class="buy-btn" id="btn-adopt" type="button" style="margin-top:6px">' + esc(t("adopt")) + '</button>';
      strip.appendChild(empty);
      var ab = $("btn-adopt");
      if (ab) ab.onclick = adoptFreeFish;
      return;
    }
    state.fish.forEach(function (f) {
      var sp = speciesOf(f);
      var distress = f.distressUntil && f.distressUntil > Date.now();
      var card = document.createElement("div");
      card.className = "member-card" + (distress ? " is-distress" : "");
      card.style.setProperty("--fish-a", sp.colors[0]);
      card.style.setProperty("--fish-b", sp.colors[1]);
      card.innerHTML =
        '<div class="member-top">' +
        '<span class="fish-icon"></span>' +
        '<span class="member-name">' + esc(loc(sp.name)) + '</span>' +
        '<span class="member-star">' + stars(sp.star) + '</span>' +
        '</div>' +
        '<div class="member-meta"><span>' + esc(stageName(stageOf(f))) + '</span><span>' + esc(t("fullness")) + " " + Math.round(f.fullness) + '%</span></div>' +
        '<div class="member-bar' + (f.fullness > 78 ? " full" : "") + '"><i style="width:' + clamp(f.fullness, 0, 100) + '%"></i></div>';
      card.onclick = function () { openFish(f); };
      strip.appendChild(card);
    });
  }

  function renderTasks() {
    var list = $("task-list");
    if (!list) return;
    var tasks = activeTasks();
    var done = 0;
    var html = "";
    tasks.forEach(function (task) {
      var ok = !!state.tasks[task.id];
      if (ok) done++;
      html += '<div class="task-row' + (ok ? " done" : "") + '">' +
        '<span class="task-check">✓</span>' +
        '<span class="task-name">' + esc(loc(task.name)) + '</span>' +
        '<span class="task-reward">+' + task.coins + ' 🪙</span>' +
        '</div>';
    });
    list.innerHTML = html;
    $("task-progress").textContent = done + "/" + tasks.length;
  }

  function openModal(kind, tab) {
    // 打开商店即完成「逛一次商店」任务
    if (kind === "shop") completeTask("shop");
    modalKind = kind;
    modalTab = tab || (kind === "shop" ? "fish" : kind === "catalog" ? "all" : kind === "decor" ? "backgrounds" : "");
    modalFish = null;
    sellArmed = false;
    resetArmed = false;
    var m = $("modal");
    if (m) m.classList.remove("hidden");
    renderModal();
  }

  function openFish(f) {
    if (!f) return;
    chosenFish = f;
    completeTask("pet");
    modalKind = "fish";
    modalTab = "";
    modalFish = f;
    sellArmed = false;
    var m = $("modal");
    if (m) m.classList.remove("hidden");
    renderModal();
  }

  function closeModal() {
    var m = $("modal");
    if (m) m.classList.add("hidden");
    modalFish = null;
    sellArmed = false;
    resetArmed = false;
  }

  function renderModal() {
    var m = $("modal");
    if (!m || m.classList.contains("hidden")) return;
    var title = t("shop");
    var tabs = [];
    if (modalKind === "shop") {
      title = t("shop");
      tabs = [["fish", t("shopFish")], ["food", t("shopFood")], ["backgrounds", t("shopBg")], ["decor", t("shopDecor")]];
    } else if (modalKind === "catalog") {
      title = t("catalog");
      tabs = [["all", t("all")], ["1", "★"], ["2", "★★"], ["3", "★★★"], ["4", "★★★★"], ["5", "★★★★★"], ["ach", t("achievements")]];
    } else if (modalKind === "decor") {
      title = t("decor");
      tabs = [["backgrounds", t("shopBg")], ["decor", t("shopDecor")]];
    } else if (modalKind === "settings") {
      title = t("settings");
    } else if (modalKind === "fish" && modalFish) {
      title = loc(speciesOf(modalFish).name);
    }
    $("modal-title").textContent = title;

    var tabHtml = "";
    tabs.forEach(function (tab) {
      tabHtml += '<button class="tab' + (modalTab === tab[0] ? " active" : "") + '" type="button" data-tab="' + tab[0] + '">' + esc(tab[1]) + '</button>';
    });
    $("modal-tabs").innerHTML = tabHtml;

    var body = "";
    if (modalKind === "shop") {
      if (modalTab === "fish") body = renderSpeciesCards(true, 0);
      else if (modalTab === "food") body = renderFoodCards();
      else if (modalTab === "backgrounds") body = renderBackgroundCards();
      else body = renderDecorCards();
    } else if (modalKind === "catalog") {
      if (modalTab === "ach") body = renderAchievements();
      else body = renderSpeciesCards(false, modalTab === "all" ? 0 : Number(modalTab));
    } else if (modalKind === "decor") {
      body = modalTab === "backgrounds" ? renderBackgroundCards() : renderDecorCards();
    } else if (modalKind === "settings") {
      body = renderSettings();
    } else if (modalKind === "fish" && modalFish) {
      body = renderFishDetail(modalFish);
    }
    $("modal-body").innerHTML = body;
    $("modal-body").scrollTop = 0;
  }

  function renderSpeciesCards(buy, starFilter) {
    var html = '<div class="grid">';
    SPECIES.slice().sort(function (a, b) { return a.star - b.star || a.price - b.price; }).forEach(function (sp) {
      if (starFilter && sp.star !== starFilter) return;
      var owned = state.fish.filter(function (f) { return f.species === sp.id; }).length;
      var collected = !!state.collected[sp.id];
      var locked = !starUnlocked(sp);
      var canBuy = buy && !locked && state.coins >= sp.price && state.fish.length < MAX_FISH;
      var action = "";
      if (buy) {
        if (locked) action = '<span class="lock-note">' + esc(starLockText(sp)) + '</span>';
        else action = '<button class="buy-btn" type="button" data-act="buy-fish" data-id="' + sp.id + '"' + (canBuy ? "" : " disabled") + '>' + esc(t("buy")) + '</button>';
      } else {
        action = '<span class="muted">' + esc(collected ? t("collected") : "—") + '</span>';
      }
      html += '<div class="card' + (locked ? " is-locked" : "") + (owned ? " is-owned" : "") + '">' +
        '<div class="card-top">' +
        '<span class="card-fish" style="--fish-a:' + sp.colors[0] + ';--fish-b:' + sp.colors[1] + '"></span>' +
        '<div><div class="card-title">' + esc(loc(sp.name)) + '</div><div class="card-stars">' + stars(sp.star) + '</div></div>' +
        '</div>' +
        '<div class="card-desc">' + esc(loc(sp.desc)) + '</div>' +
        '<div class="card-foot"><span class="price">🪙 ' + sp.price + '</span>' + action + '</div>' +
        '<div class="muted" style="font-size:9px">' + esc(t("owned")) + ' ' + owned + '</div>' +
        '</div>';
    });
    return html + "</div>";
  }

  function renderFoodCards() {
    return '<div class="grid">' +
      '<div class="card"><div class="card-title">🍤 ' + esc(t("shopFood")) + ' ×1</div>' +
      '<div class="card-desc">每次投喂消耗 1 粒，鱼吃饱就停。</div>' +
      '<div class="card-foot"><span class="price">🪙 ' + ECON.foodPrice + '</span><button class="buy-btn" type="button" data-act="buy-food" data-id="1">' + esc(t("buy")) + '</button></div></div>' +
      '<div class="card"><div class="card-title">🍤 ' + esc(t("shopFood")) + ' ×5</div>' +
      '<div class="card-desc">小包装更划算，适合连续照顾。</div>' +
      '<div class="card-foot"><span class="price">🪙 ' + ECON.foodPackPrice + '</span><button class="buy-btn" type="button" data-act="buy-food" data-id="5">' + esc(t("buy")) + '</button></div></div>' +
      '</div>';
  }

  function renderBackgroundCards() {
    var html = '<div class="grid">';
    BACKGROUNDS.forEach(function (bg) {
      var owned = state.ownedBackgrounds.indexOf(bg.id) >= 0;
      var current = state.background === bg.id;
      var grad = "linear-gradient(180deg," + bg.sky[0] + "," + bg.sky[1] + " 42%," + bg.water[0] + " 46%," + bg.water[1] + " 100%)";
      var btn = current
        ? '<button class="buy-btn secondary" type="button" disabled>' + esc(t("apply")) + '</button>'
        : '<button class="buy-btn" type="button" data-act="buy-bg" data-id="' + bg.id + '"' + (!owned && state.coins < bg.price ? " disabled" : "") + '>' + (owned ? esc(t("apply")) : esc(t("buy"))) + '</button>';
      html += '<div class="card' + (current ? " is-owned" : "") + '">' +
        '<div style="height:44px;border-radius:10px;background:' + grad + ';border:1px solid rgba(47,126,120,.14)"></div>' +
        '<div class="card-title">' + esc(loc(bg.name)) + '</div>' +
        '<div class="card-foot"><span class="price">' + (owned ? "✓" : "🪙 " + bg.price) + '</span>' + btn + '</div>' +
        '</div>';
    });
    return html + "</div>";
  }

  function renderDecorCards() {
    var html = '<div class="grid">';
    DECORATIONS.forEach(function (d) {
      var owned = state.ownedDecor.indexOf(d.id) >= 0;
      var on = !!state.decorOn[d.id];
      var btn = owned
        ? '<button class="buy-btn' + (on ? " secondary" : "") + '" type="button" data-act="toggle-decor" data-id="' + d.id + '">' + (on ? esc(t("unequip")) : esc(t("equip"))) + '</button>'
        : '<button class="buy-btn" type="button" data-act="buy-decor" data-id="' + d.id + '"' + (state.coins < d.price ? " disabled" : "") + '>' + esc(t("buy")) + '</button>';
      html += '<div class="card' + (owned ? " is-owned" : "") + '">' +
        '<div class="card-title">🪸 ' + esc(loc(d.name)) + '</div>' +
        '<div class="card-desc">' + (owned ? (on ? "已布置" : "已收起") : "可放入鱼缸") + '</div>' +
        '<div class="card-foot"><span class="price">' + (owned ? "✓" : "🪙 " + d.price) + '</span>' + btn + '</div>' +
        '</div>';
    });
    return html + "</div>";
  }

  function renderSettings() {
    var waterOn = state.waterChangeEnabled;
    var remOn = state.settings.reminder;
    var catOn = state.settings.showCat;
    var modeOn = state.settings.mode === "3d";
    return '<div class="settings-list">' +
      '<div class="setting-row"><div>' + esc(t("waterToggle")) + '<small>' + esc(t("waterToggleSub")) + '</small></div><button class="switch' + (waterOn ? " on" : "") + '" type="button" data-act="toggle-water" aria-label="water"></button></div>' +
      '<div class="setting-row"><div>' + esc(t("reminderToggle")) + '<small>' + esc(t("reminderToggleSub")) + '</small></div><button class="switch' + (remOn ? " on" : "") + '" type="button" data-act="toggle-reminder" aria-label="reminder"></button></div>' +
      '<div class="setting-row"><div>' + esc(t("catToggle")) + '<small>' + esc(t("catToggleSub")) + '</small></div><button class="switch' + (catOn ? " on" : "") + '" type="button" data-act="toggle-cat" aria-label="cat"></button></div>' +
      '<div class="setting-row"><div>' + esc(t("mode3d")) + '<small>' + esc(t("mode3dSub")) + '</small></div><button class="switch' + (modeOn ? " on" : "") + '" type="button" data-act="toggle-mode" aria-label="mode"></button></div>' +
      '<div class="setting-row"><div>' + esc(t("remindTime")) + '<small>' + esc(state.settings.remindTime) + '</small></div><input class="time-input" type="time" id="set-time" value="' + esc(state.settings.remindTime) + '"></div>' +
      '<button class="link-btn" type="button" data-act="reset">' + esc(resetArmed ? t("resetConfirm") : t("reset")) + '</button>' +
      '<button class="link-btn" type="button" data-act="show-achievements">🏅 ' + esc(t("achievements")) + '</button>' +
      '<button class="link-btn" type="button" data-act="source">' + esc(t("source")) + '</button>' +
      '<div class="privacy-box">' + esc(t("privacy")) + '<br><br>独立鱼缸 · 不读取客户端钓鱼数据 · 作者 CJP · MIT</div>' +
      '</div>';
  }

  function renderFishDetail(f) {
    var sp = speciesOf(f);
    var st = stageOf(f);
    var sell = st >= 3;
    var price = sellPrice(f);
    return '<div class="card" style="min-height:auto;gap:9px">' +
      '<div class="card-top"><span class="card-fish" style="--fish-a:' + sp.colors[0] + ';--fish-b:' + sp.colors[1] + '"></span>' +
      '<div><div class="card-title">' + esc(loc(sp.name)) + '</div><div class="card-stars">' + stars(sp.star) + '</div></div></div>' +
      '<div class="card-desc">' + esc(loc(sp.desc)) + '</div>' +
      bar(t("growth"), f.growth, 100) +
      bar(t("hunger"), f.hunger, 100) +
      bar(t("fullness"), f.fullness, 100) +
      '<div class="muted">' + esc(stageName(st)) + ' · ' + esc(t("growth")) + ' ' + Math.round(f.growth) + '% · 完美照顾 ' + (f.perfectDays || 0) + ' 天</div>' +
      (sell
        ? '<div class="card-foot"><span class="price">' + esc(t("sellPrice")) + ' 🪙 ' + price + '</span><button class="buy-btn" type="button" data-act="sell">' + esc(sellArmed ? t("confirmSell") : t("sell")) + '</button></div>'
        : '<div class="lock-note">' + esc(t("notMature")) + '：' + esc(t("matureOnly")) + '</div>') +
      '</div>';
  }

  function bar(label, value, max) {
    var pct = clamp((value / max) * 100, 0, 100);
    return '<div><div class="muted" style="display:flex;justify-content:space-between"><span>' + esc(label) + '</span><span>' + Math.round(value) + '</span></div><div class="member-bar' + (pct > 78 ? " full" : "") + '"><i style="width:' + pct + '%"></i></div></div>';
  }

  function renderAchievements() {
    var html = '<div class="ach-grid">';
    ACHIEVEMENTS.forEach(function (a) {
      var on = !!state.achievements[a.id];
      html += '<div class="ach' + (on ? " unlocked" : "") + '">' +
        '<div class="ach-ico">' + a.icon + '</div>' +
        '<div><div class="ach-name">' + esc(loc(a.name)) + '</div><div class="ach-desc">' + esc(loc(a.desc)) + '</div></div>' +
        '</div>';
    });
    return html + "</div>";
  }

  function closestAct(el) {
    while (el && el !== document.body) {
      if (el.getAttribute && (el.getAttribute("data-act") || el.getAttribute("data-tab"))) return el;
      el = el.parentElement;
    }
    return null;
  }

  function showRescue(f) {
    if (!f) return;
    var overlay = $("rescue");
    if (!overlay) return;
    var sp = speciesOf(f);
    $("rescue-desc").textContent = loc(sp.name) + " 吃得太撑了，6 秒内点抢救！";
    overlay.classList.remove("hidden");
    updateRescueCountdown(6);
  }

  function hideRescue() {
    var overlay = $("rescue");
    if (overlay) overlay.classList.add("hidden");
  }

  function updateRescueCountdown(sec) {
    var el = $("rescue-sec");
    if (el) el.textContent = String(Math.max(0, sec));
    var ring = document.querySelector(".rescue-ring");
    if (ring) ring.style.setProperty("--p", String(clamp(sec / 6, 0, 1)));
  }

  function refreshCat() {
    var perch = $("cat-perch");
    if (!perch) return;
    perch.classList.toggle("hidden", !state.settings.showCat);
    if (!state.settings.showCat) return;
    var name = petMeta && petMeta.name ? String(petMeta.name) : "KuroCat";
    $("cat-name").textContent = name;
    hostSnapshot().then(function (res) {
      var img = $("cat-img");
      var fb = $("cat-fallback");
      if (res && res.dataUrl && img) {
        catUrl = res.dataUrl;
        img.src = res.dataUrl;
        img.style.display = "block";
        if (fb) fb.style.display = "none";
      } else if (img) {
        img.removeAttribute("src");
        img.style.display = "none";
        if (fb) fb.style.display = "grid";
      }
    });
  }

  function adoptFreeFish() {
    if (state.fish.length) return;
    addFish("goldfish");
    toast("🐟 +1");
    updateUI();
  }

  function toggleMode() {
    var next = state.settings.mode === "3d" ? "2d" : "3d";
    if (next === "3d") {
      if (glFailed || !init3D()) {
        setMode("2d");
        toast("3D 不可用，已切换到 2D");
        updateUI();
        return;
      }
      resize3D();
    }
    setMode(next);
    updateUI();
  }

  function resetTank() {
    activeDistress = null;
    chosenFish = null;
    pellets = [];
    ripples = [];
    hideRescue();
    state = initialState();
    state.demo = !host;
    ensureFishMotion();
    saveState(true);
    closeModal();
    updateUI();
    toast("鱼缸已重置");
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function exportPostcard() {
    var W = 1080, H = 1440;
    var canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext("2d");
    if (!ctx) return "";
    var theme = backgroundOf(state.background);
    ctx.fillStyle = "#FFF9EF";
    ctx.fillRect(0, 0, W, H);

    var glow = ctx.createRadialGradient(W * 0.2, 0, 0, W * 0.2, 0, W);
    glow.addColorStop(0, "rgba(255, 230, 194, 0.9)");
    glow.addColorStop(1, "rgba(255, 249, 239, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#2A3A37";
    ctx.font = "800 54px 'PingFang SC','Microsoft YaHei',sans-serif";
    ctx.fillText(t("title"), 70, 118);
    ctx.font = "500 24px 'PingFang SC','Microsoft YaHei',sans-serif";
    ctx.fillStyle = "#7C8C87";
    ctx.fillText(todayStr() + " · KuroCat", 72, 156);

    var tx = 60, ty = 200, tw = W - 120, th = 760;
    ctx.save();
    roundRect(ctx, tx, ty, tw, th, 40);
    ctx.clip();
    var sky = ctx.createLinearGradient(0, ty, 0, ty + th * 0.28);
    sky.addColorStop(0, theme.sky[0]);
    sky.addColorStop(1, theme.sky[1]);
    ctx.fillStyle = sky;
    ctx.fillRect(tx, ty, tw, th);
    var water = ctx.createLinearGradient(0, ty + th * 0.2, 0, ty + th);
    water.addColorStop(0, theme.water[0]);
    water.addColorStop(1, theme.water[1]);
    ctx.fillStyle = water;
    ctx.fillRect(tx, ty + th * 0.2, tw, th * 0.8);
    ctx.fillStyle = theme.sand;
    ctx.fillRect(tx, ty + th * 0.86, tw, th * 0.14);

    for (var i = 0; i < 4; i++) {
      var px = tx + tw * (0.14 + i * 0.24);
      ctx.beginPath();
      ctx.moveTo(px, ty + th * 0.9);
      ctx.quadraticCurveTo(px + 20, ty + th * 0.7, px + 8, ty + th * 0.56);
      ctx.strokeStyle = "#4F9A6A";
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.stroke();
    }

    state.fish.forEach(function (f) {
      var fx = tx + tw * 0.5 + (f.x / (BOUNDS.x * 1.08)) * tw * 0.42;
      var fy = ty + th * 0.56 - (f.y + f.z * 0.16) * th * 0.25;
      var pf = {};
      for (var k in f) pf[k] = f[k];
      pf.angle = clamp(f.angle || 0, -0.55, 0.55);
      drawFish2D(ctx, pf, fx, fy, fishSize(f) * (tw / 500) * 1.1, Date.now());
    });

    var catImg = $("cat-img");
    if (catImg && catImg.complete && catImg.naturalWidth) {
      try { ctx.drawImage(catImg, tx + tw - 250, ty + th - 270, 230, 230); } catch (e) { }
    } else {
      ctx.save();
      ctx.font = "150px 'Segoe UI Emoji','Apple Color Emoji',sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("🐈", tx + tw - 145, ty + th - 55);
      ctx.textAlign = "start";
      ctx.restore();
    }

    ctx.restore();
    roundRect(ctx, tx, ty, tw, th, 40);
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.fillStyle = "#2A3A37";
    ctx.font = "800 30px 'PingFang SC','Microsoft YaHei',sans-serif";
    ctx.fillText("🐟 " + state.fish.length + " 条鱼", 72, 1030);
    ctx.fillText("🔥 " + state.streak + " 天连续照顾", 72, 1082);
    ctx.fillText("🍤 今日投喂 " + state.fedToday + " 粒", 72, 1134);
    ctx.fillStyle = "#7C8C87";
    ctx.font = "500 22px 'PingFang SC','Microsoft YaHei',sans-serif";
    ctx.fillText("猫咪养鱼 · cat-aquarium · KCS-CAT-AQUARIUM", 72, 1240);
    ctx.fillText("100% local & offline · MIT · CJP", 72, 1280);
    ctx.fillText("主题：" + loc(theme.name) + " · 水质 " + Math.round(state.waterQuality) + "%", 72, 1320);

    return canvas.toDataURL("image/png");
  }

  function doShare() {
    var dataUrl = exportPostcard();
    if (!dataUrl) { toast("分享图生成失败"); return; }
    if (host) {
      hostImageSave(dataUrl, "cat-aquarium-" + todayStr() + ".png").then(function (res) {
        if (res && res.path) toast("已保存：" + res.path);
        else hostImageCopy(dataUrl).then(function () { toast("已复制分享图"); });
      });
    } else {
      toast("示例模式：分享图已生成（宿主内可保存）");
    }
  }

  // 计算每条鱼在当前渲染模式下的屏幕坐标（用于点击命中与调试）
  function fishScreenPositions() {
    var stage = $("tank-stage");
    if (!stage) return [];
    var rect = stage.getBoundingClientRect();
    var use3d = state.settings.mode === "3d" && glReady;
    var mvp = null;
    if (use3d) {
      var proj = m4Perspective(42 * Math.PI / 180, rect.width / Math.max(1, rect.height), 0.1, 30);
      var view = m4LookAt([0, 0.52, 4.25], [0, 0.03, 0], [0, 1, 0]);
      mvp = m4Multiply(proj, view);
    }
    return state.fish.map(function (f) {
      var sx, sy;
      if (use3d && mvp) {
        var w = mvp[3] * f.x + mvp[7] * f.y + mvp[11] * f.z + mvp[15];
        if (w <= 0.0001) return { f: f, x: -9999, y: -9999 };
        var nx = (mvp[0] * f.x + mvp[4] * f.y + mvp[8] * f.z + mvp[12]) / w;
        var ny = (mvp[1] * f.x + mvp[5] * f.y + mvp[9] * f.z + mvp[13]) / w;
        sx = (nx * 0.5 + 0.5) * rect.width;
        sy = (1 - (ny * 0.5 + 0.5)) * rect.height;
      } else {
        sx = mapX2D(f.x, rect.width);
        sy = mapY2D(f.y + f.z * 0.16, rect.height);
      }
      return { f: f, x: sx, y: sy };
    });
  }

  function bindEvents() {
    if (bound) return;
    bound = true;

    var modeBtn = $("btn-mode");
    if (modeBtn) modeBtn.onclick = toggleMode;
    var settingsBtn = $("btn-settings");
    if (settingsBtn) settingsBtn.onclick = function () { openModal("settings"); };
    var waterBtn = $("btn-water");
    if (waterBtn) waterBtn.onclick = changeWater;
    var feedBtn = $("btn-feed");
    if (feedBtn) feedBtn.onclick = function () { feedPelletAt(rand(0.3, 0.7)); };
    var shopBtn = $("btn-shop");
    if (shopBtn) shopBtn.onclick = function () { openModal("shop", "fish"); };
    var catalogBtn = $("btn-catalog");
    if (catalogBtn) catalogBtn.onclick = function () { openModal("catalog", "all"); };
    var decorBtn = $("btn-decor");
    if (decorBtn) decorBtn.onclick = function () { openModal("decor", "backgrounds"); };
    var shareBtn = $("btn-share");
    if (shareBtn) shareBtn.onclick = doShare;

    var zone = $("feeding-zone");
    if (zone) {
      zone.addEventListener("pointerdown", function (e) {
        feedDrag = true;
        var rect = zone.getBoundingClientRect();
        var nx = (e.clientX - rect.left) / Math.max(1, rect.width);
        feedPelletAt(nx);
        lastFeedAt = Date.now();
      });
      zone.addEventListener("pointermove", function (e) {
        if (!feedDrag) return;
        if (Date.now() - lastFeedAt < 320) return;
        var rect = zone.getBoundingClientRect();
        var nx = (e.clientX - rect.left) / Math.max(1, rect.width);
        feedPelletAt(nx);
        lastFeedAt = Date.now();
      });
    }
    document.addEventListener("pointerup", function () { feedDrag = false; });
    document.addEventListener("pointercancel", function () { feedDrag = false; });

    // 点击鱼缸里的鱼：2D 用侧视投影、3D 用当前相机投影做命中，打开鱼详情并完成「点一点鱼」任务
    var stageEl = $("tank-stage");
    if (stageEl) {
      stageEl.addEventListener("click", function (e) {
        if (e.target && e.target.closest && e.target.closest("#feeding-zone")) return;
        var rect = stageEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        var hit = null;
        var best = 1e9;
        fishScreenPositions().forEach(function (pos) {
          var dx = pos.x - x;
          var dy = pos.y - y;
          var radius = Math.max(32, 48 * (rect.width / 500) * fishSize(pos.f));
          var d = dx * dx + dy * dy;
          if (d < radius * radius && d < best) { best = d; hit = pos.f; }
        });
        if (hit) openFish(hit);
      });
    }

    var closeBtn = $("modal-close");
    if (closeBtn) closeBtn.onclick = closeModal;
    var modal = $("modal");
    if (modal) {
      modal.addEventListener("click", function (e) {
        if (e.target === modal) closeModal();
      });
    }
    var tabs = $("modal-tabs");
    if (tabs) {
      tabs.addEventListener("click", function (e) {
        var t = closestAct(e.target);
        if (!t || !t.getAttribute("data-tab")) return;
        modalTab = t.getAttribute("data-tab");
        renderModal();
      });
    }
    var body = $("modal-body");
    if (body) {
      body.addEventListener("click", function (e) {
        var t = closestAct(e.target);
        if (!t) return;
        var act = t.getAttribute("data-act");
        var id = t.getAttribute("data-id");
        if (!act) return;
        if (act === "buy-fish") {
          var sp = SPECIES.filter(function (x) { return x.id === id; })[0];
          if (sp) buyFish(sp);
          renderModal(); updateUI();
        } else if (act === "buy-food") {
          buyFood(id === "5");
          renderModal(); updateUI();
        } else if (act === "buy-bg") {
          var bg = BACKGROUNDS.filter(function (x) { return x.id === id; })[0];
          if (bg) buyBackground(bg);
          renderModal(); updateUI();
        } else if (act === "buy-decor") {
          var d = DECORATIONS.filter(function (x) { return x.id === id; })[0];
          if (d) buyDecoration(d);
          renderModal(); updateUI();
        } else if (act === "toggle-decor") {
          toggleDecoration(id);
          renderModal(); updateUI();
        } else if (act === "sell") {
          if (!modalFish) return;
          if (!sellArmed) { sellArmed = true; renderModal(); }
          else { sellFish(modalFish); closeModal(); updateUI(); }
        } else if (act === "toggle-water") {
          state.waterChangeEnabled = !state.waterChangeEnabled;
          if (!state.waterChangeEnabled) state.waterQuality = 100;
          saveState(); renderModal(); updateUI();
        } else if (act === "toggle-reminder") {
          state.settings.reminder = !state.settings.reminder;
          saveState(); renderModal();
        } else if (act === "toggle-cat") {
          state.settings.showCat = !state.settings.showCat;
          saveState(); refreshCat(); renderModal(); updateUI();
        } else if (act === "toggle-mode") {
          toggleMode(); renderModal();
        } else if (act === "reset") {
          if (!resetArmed) { resetArmed = true; renderModal(); }
          else resetTank();
        } else if (act === "show-achievements") {
          openModal("catalog", "ach");
        } else if (act === "source") {
          try {
            if (host && host.window && typeof host.window.openSource === "function") host.window.openSource();
            else toast("宿主内可查看开源源码");
          } catch (err) { }
        }
      });
      body.addEventListener("change", function (e) {
        if (e.target && e.target.id === "set-time") {
          state.settings.remindTime = e.target.value || "19:00";
          saveState();
        }
      });
    }

    var rescueBtn = $("btn-rescue");
    if (rescueBtn) rescueBtn.onclick = function () { if (activeDistress) rescueFish(activeDistress); };

    window.addEventListener("resize", function () {
      resize2D();
      if (glReady) resize3D();
    });
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) grantActivityFood();
    });
    window.addEventListener("pagehide", function () {
      saveState(true);
      hostDockClear();
    });
    hostOn("pet-changed", refreshCat);
  }

  function boot() {
    if (!state) state = initialState();
    state.demo = !host;
    ensureFishMotion();
    dailyRollover();
    setMode(state.settings.mode || "3d");
    bindEvents();
    resize2D();
    updateUI();
    refreshCat();
    if (state.settings.mode === "3d") {
      if (!init3D()) setMode("2d");
    }
    if (!running) {
      running = true;
      lastFrame = 0;
      requestAnimationFrame(loop);
    }
    setInterval(maybeRemind, 60000);
    setInterval(grantActivityFood, 300000);
    updateDock();
  }

  function loop(ts) {
    var now = ts || Date.now();
    var wall = Date.now();
    var dt = lastFrame ? (now - lastFrame) / 1000 : 0.016;
    lastFrame = now;
    if (!document.hidden) {
      updateSimulation(dt, wall);
      if (state.settings.mode === "3d" && glReady) draw3D(wall);
      else draw2D(wall);
    }
    requestAnimationFrame(loop);
  }

  function seedDemo() {
    state.coins = 260;
    state.food = 16;
    state.streak = 4;
    state.waterQuality = 76;
    state.food = 9;
    state.fish = [freshFish("goldfish"), freshFish("guppy"), freshFish("clownfish"), freshFish("koi"), freshFish("puffer")];
    state.fish.forEach(function (f) {
      f.growth = rand(15, 82);
      f.hunger = rand(8, 46);
    });
    state.collected = { goldfish: true, guppy: true, clownfish: true, koi: true, puffer: true };
    state.ownedBackgrounds = ["cream-beach", "sakura", "bamboo"];
    state.background = "cream-beach";
    state.ownedDecor = ["plants", "pebbles", "shell", "castle", "coral", "lights"];
    state.decorOn = { plants: true, pebbles: true, shell: true, castle: true, coral: true, lights: true };
    state.achievements = { firstFish: true, fiveSpecies: true, decorator: true };
    var xs = [-0.95, -0.35, 0.25, 0.95, 0.08];
    var zs = [-0.32, 0.28, -0.42, 0.18, -0.08];
    state.fish.forEach(function (f, i) {
      f.x = xs[i] || 0;
      f.z = zs[i] || 0;
      f.y = rand(-0.35, 0.55);
    });
    state.settings.mode = "3d";
  }

  function init() {
    lang = (navigator.language || "").toLowerCase().indexOf("zh") === 0 ? "zh" : "en";
    if (!host) {
      state = initialState();
      state.demo = true;
      seedDemo();
      boot();
      return;
    }
    hostReady().then(function (initData) {
      if (initData) {
        if (initData.locale) lang = String(initData.locale).toLowerCase().indexOf("zh") === 0 ? "zh" : "en";
        if (initData.petMeta) petMeta = initData.petMeta;
      }
      return hostGet(STORE_KEY);
    }).then(function (raw) {
      var merged = mergeLoaded(raw);
      state = merged || initialState();
      state.demo = false;
      boot();
      checkIn();
      grantActivityFood();
      updateUI();
    }).catch(function () {
      state = initialState();
      state.demo = false;
      boot();
    });
  }

  window.__catAquarium = {
    getState: function () { return state; },
    open: function (kind, tab) { openModal(kind, tab); },
    close: closeModal,
    feed: function (nx) { feedPelletAt(typeof nx === "number" ? nx : 0.5); },
    water: changeWater,
    mode: function (m) {
      if (m === "3d" && init3D()) { setMode("3d"); resize3D(); }
      else setMode("2d");
      updateUI();
    },
    postcard: exportPostcard,
    fish: function (id) {
      var f = state.fish.filter(function (x) { return x.species === id; })[0];
      if (f) openFish(f);
    },
    distress: function () { if (state.fish[0]) distressFish(state.fish[0]); },
    rollover: dailyRollover,
    fishScreen: function () {
      var ps = fishScreenPositions();
      var stage = $("tank-stage");
      var r = stage ? stage.getBoundingClientRect() : { left: 0, top: 0 };
      return ps.map(function (p) {
        return { species: p.f.species, x: p.x + r.left, y: p.y + r.top };
      });
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

})();
