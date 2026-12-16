/* ============================================================
 * 猫咪种田 · Cat Farm  (KCS-CAT-FARM)
 * ------------------------------------------------------------
 * 纯离线沙箱技能：零网络请求、零按键内容记录。
 * 生长养分来自宿主 Rust 内核聚合的「每小时按键次数」，
 * 只读取总数，不接触任何字符、密码框或窗口标题。
 * 全部逻辑明文可读，MIT License，作者：IOoOI
 * ============================================================ */

(function () {
  'use strict';

  /* ----------------------------------------------------------
   * 0. 常量与数值平衡
   * -------------------------------------------------------- */

  var VERSION = '1.0.2';
  var SAVE_KEY = 'catFarmState';
  var SAVE_BUDGET = 60 * 1024;
  var FIELD_COUNT = 12;
  var PAGE_SIZE = 6;
  var FREE_PLOTS = 3;
  var POLL_MS = 25000;
  var WATER_LIMIT = 3;
  var WATER_RATIO = 0.09;

  /* 第 1–3 块免费；第 4 块起用金币解锁（共 12 块，分两页）
   * 解锁曲线按「约一个月集齐」设计：合计 2,430 G，
   * 以日均 7,000 键、平均 80–90 G/天估算约 27–30 天；第 4 块约 1 天、第 5 块约 2 天 */
  var PLOT_COSTS = [0, 0, 0, 40, 80, 140, 200, 280, 340, 400, 450, 500];

  /* 无级生长节奏：need = 基础键数 × paceMul
   * 0.5× = 最快（悠闲），1.0× = 标准，4.0× = 最耐玩（肝帝） */
  var PACE_MIN = 0.5;
  var PACE_MAX = 4.0;
  var PACE_STEP = 0.05;

  /* 田地档位：按累计收获次数解锁 */
  var TIERS = [
    { id: 1, nick: '入门', en: 'Starter', unlock: 0 },
    { id: 2, nick: '时令', en: 'Seasonal', unlock: 6 },
    { id: 3, nick: '精细', en: 'Premium', unlock: 18 },
    { id: 4, nick: '珍稀', en: 'Rare', unlock: 40 }
  ];

  /* 18 种作物 · 4 档
   * seed  = 种子售价（金币）
   * lb    = 一茬产量（斤）
   * price = 收购价（金币/斤），参考现实菜市场零售价
   * need  = 「标准」节奏下成熟所需键入次数
   *
   * 设计逻辑（按真实节奏 ≈1000 键/小时校准）：
   *   同键数收益随档位阶梯上升：入门 ≈6 G/千键 → 时令 ≈9 → 精细 ≈12 → 珍稀 ≈16
   *   入门一茬 42–66 分钟，时令 1.5–2.3 小时，精细 2.6–3.5 小时，珍稀 3.8–4.7 小时
   *   同档内需要键数越高、单茬净赚越多，但「每千键收益」基本持平，不存在明显吃亏的作物
   */
  var CROPS = [
    { id: 'baicai', zh: '小白菜', tw: '小白菜', en: 'Pak Choi', emoji: '🥬', tier: 1, seed: 2, lb: 4, price: 1.5, need: 700 },
    { id: 'tudou', zh: '土豆', tw: '馬鈴薯', en: 'Potato', emoji: '🥔', tier: 1, seed: 3, lb: 3, price: 2.5, need: 800 },
    { id: 'xiaomai', zh: '小麦', tw: '小麥', en: 'Wheat', emoji: '🌾', tier: 1, seed: 5, lb: 3, price: 3.5, need: 900 },
    { id: 'yumi', zh: '玉米', tw: '玉米', en: 'Corn', emoji: '🌽', tier: 1, seed: 3, lb: 3, price: 3, need: 1000 },
    { id: 'hongshu', zh: '红薯', tw: '番薯', en: 'Sweet Potato', emoji: '🍠', tier: 1, seed: 3, lb: 4, price: 2.5, need: 1100 },

    { id: 'huluobo', zh: '胡萝卜', tw: '紅蘿蔔', en: 'Carrot', emoji: '🥕', tier: 2, seed: 2, lb: 4, price: 4, need: 1500 },
    { id: 'huanggua', zh: '黄瓜', tw: '黃瓜', en: 'Cucumber', emoji: '🥒', tier: 2, seed: 5, lb: 5, price: 4, need: 1700 },
    { id: 'lajiao', zh: '辣椒', tw: '辣椒', en: 'Chili', emoji: '🌶️', tier: 2, seed: 7, lb: 3, price: 8, need: 1900 },
    { id: 'fanqie', zh: '番茄', tw: '番茄', en: 'Tomato', emoji: '🍅', tier: 2, seed: 6, lb: 5, price: 5, need: 2100 },
    { id: 'qiezi', zh: '茄子', tw: '茄子', en: 'Eggplant', emoji: '🍆', tier: 2, seed: 2, lb: 5, price: 4.5, need: 2300 },

    { id: 'nangua', zh: '南瓜', tw: '南瓜', en: 'Pumpkin', emoji: '🎃', tier: 3, seed: 4, lb: 14, price: 2.5, need: 2600 },
    { id: 'xianggu', zh: '香菇', tw: '香菇', en: 'Shiitake', emoji: '🍄', tier: 3, seed: 13, lb: 4, price: 12, need: 2900 },
    { id: 'caomei', zh: '草莓', tw: '草莓', en: 'Strawberry', emoji: '🍓', tier: 3, seed: 10, lb: 4, price: 12, need: 3200 },
    { id: 'xigua', zh: '西瓜', tw: '西瓜', en: 'Watermelon', emoji: '🍉', tier: 3, seed: 6, lb: 16, price: 3, need: 3500 },

    { id: 'putao', zh: '葡萄', tw: '葡萄', en: 'Grape', emoji: '🍇', tier: 4, seed: 14, lb: 5, price: 15, need: 3800 },
    { id: 'mangguo', zh: '芒果', tw: '芒果', en: 'Mango', emoji: '🥭', tier: 4, seed: 6, lb: 6, price: 12, need: 4100 },
    { id: 'boluo', zh: '菠萝', tw: '鳳梨', en: 'Pineapple', emoji: '🍍', tier: 4, seed: 11, lb: 9, price: 9, need: 4400 },
    { id: 'chelizi', zh: '车厘子', tw: '車厘子', en: 'Cherry', emoji: '🍒', tier: 4, seed: 15, lb: 3, price: 30, need: 4700 }
  ];

  var CROP_MAP = {};
  for (var ci = 0; ci < CROPS.length; ci++) {
    CROP_MAP[CROPS[ci].id] = CROPS[ci];
  }

  /* 内置手绘小黑猫：抓不到用户猫咪时兜底，也用于纯浏览器预览 */
  var FALLBACK_CAT_SVG =
    '<svg viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<ellipse cx="120" cy="228" rx="66" ry="9" fill="rgba(60,45,30,0.16)"/>' +
    '<path d="M168 196c26-6 42-28 34-48-4-10-14-14-22-9-7 4-9 13-5 20 3 6 10 8 16 6" fill="none" stroke="#37324a" stroke-width="13" stroke-linecap="round"/>' +
    '<ellipse cx="120" cy="166" rx="54" ry="60" fill="#37324a"/>' +
    '<ellipse cx="120" cy="150" rx="30" ry="40" fill="#f4ecdb"/>' +
    '<ellipse cx="96" cy="208" rx="17" ry="10" fill="#f4ecdb"/>' +
    '<ellipse cx="144" cy="208" rx="17" ry="10" fill="#f4ecdb"/>' +
    '<path d="M80 72 74 34l34 18z" fill="#37324a"/>' +
    '<path d="M160 72l6-38-34 18z" fill="#37324a"/>' +
    '<path d="M84 64l-4-22 20 11z" fill="#e8a0a8"/>' +
    '<path d="M156 64l4-22-20 11z" fill="#e8a0a8"/>' +
    '<circle cx="120" cy="96" r="50" fill="#3b3652"/>' +
    '<ellipse cx="101" cy="94" rx="10" ry="12" fill="#f7d774"/>' +
    '<ellipse cx="139" cy="94" rx="10" ry="12" fill="#f7d774"/>' +
    '<ellipse cx="101" cy="95" rx="3.6" ry="9" fill="#241f33"/>' +
    '<ellipse cx="139" cy="95" rx="3.6" ry="9" fill="#241f33"/>' +
    '<circle cx="103" cy="90" r="2.6" fill="#fffdf4"/>' +
    '<circle cx="141" cy="90" r="2.6" fill="#fffdf4"/>' +
    '<ellipse cx="120" cy="116" rx="16" ry="11" fill="#f4ecdb"/>' +
    '<path d="M120 110l-6 5h12z" fill="#e08b9b"/>' +
    '<path d="M120 116v5M120 121c-2 3-6 3-8 0M120 121c2 3 6 3 8 0" stroke="#6b5b46" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<path d="M92 112l-24-5M92 120l-24 4M148 112l24-5M148 120l24 4" stroke="#efe6d4" stroke-width="2.4" stroke-linecap="round" opacity="0.85"/>' +
    '</svg>';

  /* ----------------------------------------------------------
   * 1. 文案（zh-CN / zh-TW / en-US，其余语言回落到 en-US）
   * -------------------------------------------------------- */

  var STRINGS = {
    'zh-CN': {
      title: '猫咪种田',
      farmSuffix: '的农场',
      todayKeys: '今日键入',
      growing: '生长中',
      harvested: '累计收获',
      income: '总收入',
      shop: '种子商店',
      bag: '背包',
      card: '收成卡',
      settings: '设置',
      close: '关闭',
      paceFast: '悠闲',
      paceStd: '标准',
      paceSlow: '肝帝',
      harvestAll: '一键收获',
      empty: '空地',
      emptyHint: '点一下，种点什么',
      statusGrowing: '生长中',
      statusMature: '可收获',
      statusPest: '生虫了',
      statusSprout: '发芽',
      plotNo: '第 {n} 块',
      keysLeft: '还差 {n} 键',
      water: '浇水',
      waterTitle: '浇水催熟 9%',
      sellTag: '卖 {n} G',
      shopTitle: '种子商店',
      bagTitle: '背包',
      seedsTab: '种子',
      stockTab: '仓库',
      stockTitle: '仓库',
      stockHint: '收获的作物会先放进仓库；可手动卖出，也可以切成自动卖出。',
      stockEmpty: '仓库还是空的，去田里收获吧',
      autoSell: '自动卖出',
      manualSell: '手动卖出',
      sellModeHint: '自动卖出：成熟收获直接换金币；手动卖出：先入库，需要在这里卖出。',
      sellOne: '卖出',
      sellAll: '全部卖出',
      sellAllValue: '全部卖出 +{n} G',
      stockUnit: '{lb} 斤/份',
      stockMeta: '×{n} · 共 {gold} G',
      storedToast: '{name} 已入库（{lb} 斤）',
      harvestedAllStock: '一键收获 {n} 茬，已入库',
      harvestStore: '收获入库',
      harvestSell: '收获 +{n} G',
      soldToast: '卖出 {name} ×{n} 份，+{gold} G',
      soldAllToast: '仓库已清空，+{n} G',
      autoSellOn: '已开启自动卖出：收获直接换金币',
      autoSellOff: '已切换为手动卖出：收获会先入库',
      settingsTitle: '农场设置',
      plantTitle: '第 {n} 块田 · 选种子',
      cardTitle: '农场收成卡',
      buy: '买种子',
      bought: '买到 {name} ×1',
      notEnoughGold: '金币不够，先去仓库卖点收成吧',
      locked: '未解锁',
      lockedHint: '累计收获 {n} 次后解锁「{tier}」档',
      lockedPlot: '未解锁',
      unlock: '解锁',
      unlockOrder: '需按顺序 · 先解第 {n} 块',
      unlockNeedGold: '还差 {n} G 才能解锁这块地',
      unlockDone: '解锁了第 {n} 块地！',
      pageLabel: '第 {n} 页',
      onlyInClient: '此功能仅在 KuroCat 客户端内可用',
      needKeys: '约 {n} 键成熟',
      sellFor: '卖出 {n} G',
      net: '净赚 {n} G',
      plant: '种下',
      planted: '种下 {name}，接着敲键盘吧',
      matureTip: '「{name}」熟了，可以收获了',
      growingTip: '还差 {n} 键，继续敲',
      waterDone: '浇水成功，{name} 长得更快了',
      waterFull: '这块田今天浇够水啦',
      pestFirst: '先点 🐛 把虫捉掉再浇水',
      pestCaught: '抓到一只虫！作物恢复生长',
      pestSpawn: '有块田生虫了，点 🐛 捉掉它',
      harvestedToast: '卖出 {name} {lb} 斤，+{n} G',
      harvestedAll: '一键收获，+{n} G',
      noSeeds: '背包里没有可种的种子',
      bagEmpty: '背包空空，先去商店买种子',
      save: '保存 PNG',
      copy: '复制 PNG',
      cardSaved: '收成卡已保存',
      cardCopied: '收成卡已复制，去粘贴吧',
      cardFailed: '导出失败，请重试',
      noExport: '当前客户端不支持导出图片',
      reset: '清空农场',
      resetConfirm: '再点一次确认清空',
      resetDone: '农场已清空，重新开始',
      source: '查看开源代码',
      privacy: '纯本地离线运行，只读取每小时按键次数，不记录任何按键内容。',
      language: '语言',
      langAuto: '自动',
      langZh: '简体',
      langZhTw: '繁體',
      langEn: 'English',
      paceTitle: '生长节奏',
      paceNote: '拖动滑块无级调节：0.5× 最快、1× 标准、4× 最耐玩；换档时当前作物进度百分比保持不变。',
      reminderTitle: '下班提醒',
      reminderDesc: '在客户端「互动 → 技能」里开启下班时间提醒后，到点小猫会提醒你回农场收菜。',
      cardHint: '收成卡会带上你的猫、金币与六块田的近况。',
      paused: '暂停生长',
      totalEarned: '总收入 {n} G',
      account: '{days} 天 · 收获 {n} 茬',
      statLine: '收获 {n} 茬 · 今日 {keys} 键 · Lv.{lv}',
      catTalk: ['喵～该浇水啦', '这块田我守着', '熟了熟了，快收', '（蹲在田埂上发呆）', '小鱼干有着落了'],
    },
    'zh-TW': {
      title: '貓咪種田',
      farmSuffix: '的農場',
      todayKeys: '今日鍵入',
      growing: '生長中',
      harvested: '累計收成',
      income: '總收入',
      shop: '種子商店',
      bag: '背包',
      card: '收成卡',
      settings: '設定',
      close: '關閉',
      paceFast: '悠閒',
      paceStd: '標準',
      paceSlow: '爆肝',
      harvestAll: '一鍵收成',
      empty: '空地',
      emptyHint: '點一下，種點什麼',
      statusGrowing: '生長中',
      statusMature: '可收成',
      statusPest: '長蟲了',
      statusSprout: '發芽',
      plotNo: '第 {n} 塊',
      keysLeft: '還差 {n} 鍵',
      water: '澆水',
      waterTitle: '澆水催熟 9%',
      sellTag: '賣 {n} G',
      shopTitle: '種子商店',
      bagTitle: '背包',
      seedsTab: '種子',
      stockTab: '倉庫',
      stockTitle: '倉庫',
      stockHint: '收成的作物會先放進倉庫；可手動賣出，也可以切成自動賣出。',
      stockEmpty: '倉庫還是空的，去田裡收成吧',
      autoSell: '自動賣出',
      manualSell: '手動賣出',
      sellModeHint: '自動賣出：成熟收成直接換金幣；手動賣出：先入庫，需要在這裡賣出。',
      sellOne: '賣出',
      sellAll: '全部賣出',
      sellAllValue: '全部賣出 +{n} G',
      stockUnit: '{lb} 斤/份',
      stockMeta: '×{n} · 共 {gold} G',
      storedToast: '{name} 已入庫（{lb} 斤）',
      harvestedAllStock: '一鍵收成 {n} 茬，已入庫',
      harvestStore: '收成入庫',
      harvestSell: '收成 +{n} G',
      soldToast: '賣出 {name} ×{n} 份，+{gold} G',
      soldAllToast: '倉庫已清空，+{n} G',
      autoSellOn: '已開啟自動賣出：收成直接換金幣',
      autoSellOff: '已切換為手動賣出：收成會先入庫',
      settingsTitle: '農場設定',
      plantTitle: '第 {n} 塊田 · 選種子',
      cardTitle: '農場收成卡',
      buy: '買種子',
      bought: '買到 {name} ×1',
      notEnoughGold: '金幣不夠，先去倉庫賣點收成吧',
      locked: '未解鎖',
      lockedHint: '累計收成 {n} 次後解鎖「{tier}」檔',
      lockedPlot: '未解鎖',
      unlock: '解鎖',
      unlockOrder: '需按順序 · 先解第 {n} 塊',
      unlockNeedGold: '還差 {n} G 才能解鎖這塊地',
      unlockDone: '解鎖了第 {n} 塊地！',
      pageLabel: '第 {n} 頁',
      onlyInClient: '此功能僅在 KuroCat 客戶端內可用',
      needKeys: '約 {n} 鍵成熟',
      sellFor: '賣出 {n} G',
      net: '淨賺 {n} G',
      plant: '種下',
      planted: '種下 {name}，接著敲鍵盤吧',
      matureTip: '「{name}」熟了，可以收成了',
      growingTip: '還差 {n} 鍵，繼續敲',
      waterDone: '澆水成功，{name} 長得更快了',
      waterFull: '這塊田今天澆夠水啦',
      pestFirst: '先點 🐛 把蟲捉掉再澆水',
      pestCaught: '抓到一隻蟲！作物恢復生長',
      pestSpawn: '有塊田長蟲了，點 🐛 捉掉它',
      harvestedToast: '賣出 {name} {lb} 斤，+{n} G',
      harvestedAll: '一鍵收成，+{n} G',
      noSeeds: '背包裡沒有可種的種子',
      bagEmpty: '背包空空，先去商店買種子',
      save: '儲存 PNG',
      copy: '複製 PNG',
      cardSaved: '收成卡已儲存',
      cardCopied: '收成卡已複製，去貼上吧',
      cardFailed: '匯出失敗，請重試',
      noExport: '目前客戶端不支援匯出圖片',
      reset: '清空農場',
      resetConfirm: '再點一次確認清空',
      resetDone: '農場已清空，重新開始',
      source: '查看開源程式碼',
      privacy: '純本地離線運行，只讀取每小時按鍵次數，不記錄任何按鍵內容。',
      language: '語言',
      langAuto: '自動',
      langZh: '簡體',
      langZhTw: '繁體',
      langEn: 'English',
      paceTitle: '生長節奏',
      paceNote: '拖動滑桿無級調節：0.5× 最快、1× 標準、4× 最耐玩；換檔時作物進度百分比保持不變。',
      reminderTitle: '下班提醒',
      reminderDesc: '在客戶端「互動 → 技能」開啟下班時間提醒後，到點小貓會提醒你回農場收菜。',
      cardHint: '收成卡會帶上你的貓、金幣與六塊田的近況。',
      paused: '暫停生長',
      totalEarned: '總收入 {n} G',
      account: '{days} 天 · 收成 {n} 茬',
      statLine: '收成 {n} 茬 · 今日 {keys} 鍵 · Lv.{lv}',
      catTalk: ['喵～該澆水啦', '這塊田我守著', '熟了熟了，快收', '（蹲在田埂上發呆）', '小魚乾有著落了'],
    },
    'en-US': {
      title: 'Cat Farm',
      farmSuffix: "'s farm",
      todayKeys: 'Keys today',
      growing: 'Growing',
      harvested: 'Harvests',
      income: 'Earned',
      shop: 'Seed Shop',
      bag: 'Bag',
      card: 'Harvest Card',
      settings: 'Settings',
      close: 'Close',
      paceFast: 'Chill',
      paceStd: 'Standard',
      paceSlow: 'Grind',
      harvestAll: 'Harvest all',
      empty: 'Empty plot',
      emptyHint: 'Tap to plant something',
      statusGrowing: 'Growing',
      statusMature: 'Ripe',
      statusPest: 'Pests!',
      statusSprout: 'Sprout',
      plotNo: 'Plot {n}',
      keysLeft: '{n} keys to go',
      water: 'Water',
      waterTitle: 'Water for +9% growth',
      sellTag: 'Sell {n} G',
      shopTitle: 'Seed Shop',
      bagTitle: 'Bag',
      seedsTab: 'Seeds',
      stockTab: 'Storage',
      stockTitle: 'Storage',
      stockHint: 'Harvests go to storage first. Sell them here, or switch to auto-sell.',
      stockEmpty: 'Storage is empty — go harvest something',
      autoSell: 'Auto-sell',
      manualSell: 'Manual sell',
      sellModeHint: 'Auto-sell: ripe harvests turn into gold instantly. Manual: harvests go to storage and you sell them here.',
      sellOne: 'Sell',
      sellAll: 'Sell all',
      sellAllValue: 'Sell all +{n} G',
      stockUnit: '{lb} lb/batch',
      stockMeta: '×{n} · {gold} G total',
      storedToast: '{name} stored ({lb} lb)',
      harvestedAllStock: 'Harvested {n} batches into storage',
      harvestStore: 'Store',
      harvestSell: 'Harvest +{n} G',
      soldToast: 'Sold {name} ×{n} for +{gold} G',
      soldAllToast: 'Storage cleared, +{n} G',
      autoSellOn: 'Auto-sell on: harvests turn into gold',
      autoSellOff: 'Manual sell on: harvests go to storage',
      settingsTitle: 'Farm Settings',
      plantTitle: 'Plot {n} · pick a seed',
      cardTitle: 'Harvest Card',
      buy: 'Buy',
      bought: 'Bought {name} ×1',
      notEnoughGold: 'Not enough gold — sell some produce in storage first',
      locked: 'Locked',
      lockedHint: 'Harvest {n} times to unlock {tier}',
      lockedPlot: 'Locked',
      unlock: 'Unlock',
      unlockOrder: 'In order · unlock plot {n} first',
      unlockNeedGold: '{n} more G needed to unlock this plot',
      unlockDone: 'Plot {n} unlocked!',
      pageLabel: 'Page {n}',
      onlyInClient: 'Available only inside the KuroCat client',
      needKeys: '~{n} keys to ripen',
      sellFor: 'Sells for {n} G',
      net: 'Net +{n} G',
      plant: 'Plant',
      planted: 'Planted {name} — keep typing!',
      matureTip: '{name} is ripe — ready to harvest',
      growingTip: '{n} keys to go, keep typing',
      waterDone: 'Watered! {name} grows faster',
      waterFull: 'This plot is fully watered',
      pestFirst: 'Shoo the 🐛 first, then water',
      pestCaught: 'Pest caught! Growth resumes',
      pestSpawn: 'Pests appeared — tap the 🐛',
      harvestedToast: 'Sold {name} {lb} lb for +{n} G',
      harvestedAll: 'Harvested all, +{n} G',
      noSeeds: 'No seeds in your bag',
      bagEmpty: 'Bag is empty — visit the seed shop',
      save: 'Save PNG',
      copy: 'Copy PNG',
      cardSaved: 'Harvest card saved',
      cardCopied: 'Harvest card copied',
      cardFailed: 'Export failed, please retry',
      noExport: 'This client cannot export images',
      reset: 'Reset farm',
      resetConfirm: 'Tap again to confirm',
      resetDone: 'Farm reset — fresh start',
      source: 'View source',
      privacy: 'Fully local & offline: only hourly key counts are read, never key contents.',
      language: 'Language',
      langAuto: 'Auto',
      langZh: '简体',
      langZhTw: '繁體',
      langEn: 'English',
      paceTitle: 'Growth pace',
      paceNote: 'Drag for continuous pace: 0.5× fastest, 1× standard, 4× hardest; current crop progress stays the same percentage.',
      reminderTitle: 'Clock-out reminder',
      reminderDesc: 'Enable a clock-out time in Interact → Skills and your cat will nudge you back to harvest.',
      cardHint: 'Your card includes your cat, your gold and all six plots.',
      paused: 'Paused',
      totalEarned: 'Earned {n} G',
      account: '{days} days · {n} harvests',
      statLine: '{n} harvests · {keys} keys today · Lv.{lv}',
      catTalk: ['Meow~ time to water', 'I am guarding this row', 'Ripe! Harvest me', '(sitting on the ridge, doing nothing)', 'Fish treats secured!']
    }
  };

  var LOCALE = 'zh-CN';
  var IS_EN = false;

  function resolveLocale(raw) {
    var s = String(raw || '').toLowerCase();
    if (s.indexOf('zh-tw') === 0 || s.indexOf('zh-hk') === 0 || s.indexOf('zh-hant') === 0) return 'zh-TW';
    if (s.indexOf('zh') === 0) return 'zh-CN';
    if (s.indexOf('en') === 0) return 'en-US';
    return 'en-US';
  }

  function browserLang() {
    try {
      if (typeof navigator === 'undefined') return '';
      return (navigator.languages && navigator.languages[0]) || navigator.language || '';
    } catch (err) {
      return '';
    }
  }

  /* 语言优先级：技能内手动选择 > 宿主/浏览器语言 > 兜底简体中文 */
  function pickLocale(hostLocale) {
    if (state.lang && state.lang !== 'auto') return state.lang;
    var raw = hostLocale || browserLang();
    if (!raw) return 'zh-CN';
    return resolveLocale(raw);
  }

  function pack(key, vars) {
    var table = STRINGS[LOCALE] || STRINGS['en-US'];
    var text = table[key];
    if (text === undefined) text = STRINGS['en-US'][key];
    if (text === undefined) text = STRINGS['zh-CN'][key];
    if (text === undefined) return '';
    /* 数组（如猫咪台词）原样返回，其余做占位符替换 */
    if (typeof text !== 'string') return text;
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        text = text.split('{' + k + '}').join(String(vars[k]));
      });
    }
    return text;
  }

  function cropName(crop) {
    if (!crop) return '';
    if (LOCALE === 'zh-TW') return crop.tw || crop.zh;
    if (LOCALE === 'zh-CN') return crop.zh;
    return crop.en;
  }

  /* @crop-icons:start
   * 18 种作物的阶段性矢量图标（苗 / 叶藤 / 花，0–99.9% 进度）
   * 100% 成熟不在这里绘制：由 cropIconHtml() 回落到 emoji 果实。
   * 所有图形共用一个 48×48 画布，土面固定在 y=42.5，植物放在 .ico-plant 组里。
   */
  function icoF(n) {
    return Math.round(n * 10) / 10;
  }

  function icoStroke(d, color, w) {
    return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + (w || 1.8) +
      '" stroke-linecap="round" stroke-linejoin="round"/>';
  }

  function icoShape(d, fill, stroke, sw) {
    return '<path d="' + d + '" fill="' + fill + '"' +
      (stroke ? ' stroke="' + stroke + '" stroke-width="' + (sw || 0.8) + '"' : '') +
      ' stroke-linejoin="round"/>';
  }

  /* 叶片：从叶柄 (x,y) 向 rot 方向伸出，len 为叶长、w 为半宽 */
  function icoLeaf(x, y, len, w, rot, fill, stroke) {
    var d = 'M0,0C' + icoF(len * 0.26) + ',' + icoF(-w) + ' ' + icoF(len * 0.76) + ',' + icoF(-w) +
      ' ' + icoF(len) + ',0C' + icoF(len * 0.76) + ',' + icoF(w) + ' ' + icoF(len * 0.26) + ',' + icoF(w) + ' 0,0Z';
    return '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') rotate(' + icoF(rot) + ')">' +
      '<g class="ico-leaf">' + icoShape(d, fill, stroke || 'rgba(56,82,38,.3)', 0.75) +
      icoStroke('M1,0L' + icoF(len * 0.78) + ',0', 'rgba(255,255,255,.42)', 0.65) +
      '</g></g>';
  }

  /* 椭圆叶（菜心、子叶、茄叶） */
  function icoOval(cx, cy, rx, ry, rot, fill, stroke) {
    return '<g transform="translate(' + icoF(cx) + ',' + icoF(cy) + ') rotate(' + icoF(rot || 0) + ')">' +
      '<g class="ico-leaf"><ellipse cx="0" cy="0" rx="' + icoF(rx) + '" ry="' + icoF(ry) + '" fill="' + fill + '"' +
      (stroke ? ' stroke="' + stroke + '" stroke-width=".75"' : '') + '/></g></g>';
  }

  /* 草叶 / 剑叶：从 (x,y) 向上长，dx 为横向偏移，h 为高度 */
  function icoBlade(x, y, dx, h, bend, fill, stroke) {
    var tx = x + dx;
    var ty = y - h;
    var d = 'M' + icoF(x - 1.6) + ',' + icoF(y) +
      'Q' + icoF(x + bend) + ',' + icoF(y - h * 0.58) + ' ' + icoF(tx) + ',' + icoF(ty) +
      'Q' + icoF(x + bend + (dx >= 0 ? 1.4 : -1.4)) + ',' + icoF(y - h * 0.62) + ' ' + icoF(x + 1.6) + ',' + icoF(y) + 'Z';
    return '<g class="ico-leaf">' + icoShape(d, fill, stroke || 'rgba(56,82,38,.2)', 0.55) + '</g>';
  }

  /* 宽基剑叶（菠萝冠叶）：比草叶更硬、更宽 */
  function icoSword(x, y, dx, h, fill, stroke) {
    var tx = x + dx;
    var ty = y - h;
    var d = 'M' + icoF(x - 3.1) + ',' + icoF(y) +
      'Q' + icoF(x + dx * 0.18) + ',' + icoF(y - h * 0.58) + ' ' + icoF(tx) + ',' + icoF(ty) +
      'Q' + icoF(x + dx * 0.58) + ',' + icoF(y - h * 0.48) + ' ' + icoF(x + 3.1) + ',' + icoF(y) + 'Z';
    return '<g class="ico-leaf">' + icoShape(d, fill, stroke || 'rgba(56,82,38,.24)', 0.55) +
      icoStroke('M' + icoF(x) + ',' + icoF(y - 1) + 'L' + icoF(x + dx * 0.72) + ',' + icoF(y - h * 0.78), 'rgba(255,255,255,.24)', 0.5) + '</g>';
  }

  /* 羽状叶（胡萝卜）：主脉 + 4 对小叶 */
  function icoFern(x, y, rot, len, fill, stroke) {
    var out = '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') rotate(' + icoF(rot) + ')">';
    out += icoStroke('M0,0L' + icoF(len) + ',0', stroke, 1);
    for (var i = 1; i <= 4; i++) {
      var px = len * i / 5;
      var w = len * 0.17 * (1 - i * 0.08);
      out += '<g class="ico-leaf"><ellipse cx="' + icoF(px) + '" cy="' + icoF(-w) + '" rx="' + icoF(w * 1.25) +
        '" ry="' + icoF(w * 0.52) + '" transform="rotate(-30 ' + icoF(px) + ' ' + icoF(-w) + ')" fill="' + fill + '"/></g>';
      out += '<g class="ico-leaf"><ellipse cx="' + icoF(px) + '" cy="' + icoF(w) + '" rx="' + icoF(w * 1.25) +
        '" ry="' + icoF(w * 0.52) + '" transform="rotate(30 ' + icoF(px) + ' ' + icoF(w) + ')" fill="' + fill + '"/></g>';
    }
    out += icoLeaf(len, 0, len * 0.2, len * 0.07, 0, fill);
    return out + '</g>';
  }

  /* 掌状叶（葡萄、黄瓜、南瓜、西瓜）：lobes 个指状裂片 */
  function icoPalm(x, y, r, rot, fill, stroke, lobes, spread) {
    lobes = lobes || 5;
    spread = spread || 112;
    var out = '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') rotate(' + icoF(rot) + ')">';
    for (var i = 0; i < lobes; i++) {
      var ang = -spread / 2 + (spread / (lobes - 1)) * i;
      out += '<g class="ico-leaf"><ellipse cx="0" cy="' + icoF(-r * 0.5) + '" rx="' + icoF(r * (lobes > 5 ? 0.19 : 0.27)) +
        '" ry="' + icoF(r * 0.6) + '" transform="rotate(' + icoF(ang) + ')" fill="' + fill + '"' +
        (stroke ? ' stroke="' + stroke + '" stroke-width=".55"' : '') + '/></g>';
    }
    out += icoStroke('M0,0L0,' + icoF(-r * 0.78), 'rgba(40,66,28,.3)', 0.75);
    for (var k = -2; k <= 2; k++) {
      if (!k) continue;
      out += icoStroke('M0,0L' + icoF(k * r * 0.24) + ',' + icoF(-r * 0.6), 'rgba(40,66,28,.2)', 0.5);
    }
    return out + '</g>';
  }

  /* 五瓣花（圆瓣，用于土豆、黄瓜、草莓等） */
  function icoFlower5(x, y, r, petal, center, rot) {
    var out = '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') rotate(' + icoF(rot || 0) + ')"><g class="ico-flower">';
    for (var i = 0; i < 5; i++) {
      out += '<ellipse cx="0" cy="' + icoF(-r * 0.58) + '" rx="' + icoF(r * 0.4) + '" ry="' + icoF(r * 0.62) +
        '" fill="' + petal + '" transform="rotate(' + (i * 72) + ')"/>';
    }
    out += '<circle cx="0" cy="0" r="' + icoF(r * 0.27) + '" fill="' + center + '"/></g></g>';
    return out;
  }

  /* 尖瓣花（番茄、辣椒、茄子、车厘子） */
  function icoStar(x, y, r, fill, center, petals, rot) {
    petals = petals || 5;
    var petal = 'M0,0C' + icoF(-r * 0.3) + ',' + icoF(-r * 0.35) + ' ' + icoF(-r * 0.42) + ',' + icoF(-r * 0.8) + ' 0,' + icoF(-r) +
      'C' + icoF(r * 0.42) + ',' + icoF(-r * 0.8) + ' ' + icoF(r * 0.3) + ',' + icoF(-r * 0.35) + ' 0,0Z';
    var out = '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') rotate(' + icoF(rot || 0) + ')"><g class="ico-flower">';
    for (var i = 0; i < petals; i++) {
      out += '<path d="' + petal + '" fill="' + fill + '" transform="rotate(' + icoF((360 / petals) * i) + ')"/>';
    }
    out += '<circle cx="0" cy="0" r="' + icoF(r * 0.27) + '" fill="' + center + '"/></g></g>';
    return out;
  }

  /* 喇叭花（红薯、南瓜） */
  function icoTrumpet(x, y, s, fill, inner) {
    var out = '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') scale(' + (s || 1) + ')"><g class="ico-flower">';
    out += icoShape('M-1,0C-1.6,-2.6-4,-5.4-6,-8C-3.4,-7.2-1.8,-6.8 0,-6.8C1.8,-6.8 3.4,-7.2 6,-8C4,-5.4 1.6,-2.6 1,0Z',
      fill, 'rgba(120,80,20,.22)', 0.5);
    out += icoShape('M-6,-8C-4,-10.6-2,-11.6 0,-11.6C2,-11.6 4,-10.6 6,-8C3.6,-9 1.8,-9.4 0,-9.4C-1.8,-9.4-3.6,-9-6,-8Z',
      inner || fill, null, 0);
    out += '<circle cx="0" cy="-2.6" r="1.2" fill="#f4cf5e"/>';
    return out + '</g></g>';
  }

  /* 卷须 */
  function icoTendril(x, y, dir, color) {
    return '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') scale(' + (dir || 1) + ',1)">' +
      icoStroke('M0,0C4.6,0 6.4,-4.2 3.6,-5.4C1.2,-6.4-0.4,-3.2 1.6,-2.4', color || 'rgba(86,120,56,.8)', 1.1) + '</g>';
  }

  /* 复叶（土豆、番茄）：一根叶轴 + 3 对小叶 + 顶叶 */
  function icoCompound(x, y, rot, len, fill, stem, serrated) {
    var out = '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') rotate(' + icoF(rot) + ')">';
    out += icoStroke('M0,0L' + icoF(len) + ',0', stem, 1.1);
    for (var i = 1; i <= 3; i++) {
      var px = len * i / 4;
      var s = 1 - i * 0.1;
      var leafFn = serrated ? icoSerrated : icoLeaf;
      out += leafFn(px, 0, len * 0.34 * s, len * 0.15 * s, -58, fill);
      out += leafFn(px, 0, len * 0.34 * s, len * 0.15 * s, 58, fill);
    }
    out += icoLeaf(len, 0, len * 0.36, len * 0.16, 0, fill);
    return out + '</g>';
  }

  /* 边缘带缺刻的叶（番茄、草莓、车厘子） */
  function icoSerrated(x, y, len, w, rot, fill, stroke) {
    var k = len / 7.4;
    var d = 'M0,0C' + icoF(2 * k) + ',' + icoF(-w * 0.55) + ' ' + icoF(4.4 * k) + ',' + icoF(-w * 1.08) + ' ' + icoF(7 * k) + ',' + icoF(-w * 0.95) +
      'C' + icoF(5.8 * k) + ',' + icoF(-w * 0.52) + ' ' + icoF(5.8 * k) + ',' + icoF(-w * 0.18) + ' ' + icoF(7.4 * k) + ',0' +
      'C' + icoF(5.8 * k) + ',' + icoF(w * 0.18) + ' ' + icoF(5.8 * k) + ',' + icoF(w * 0.52) + ' ' + icoF(7 * k) + ',' + icoF(w * 0.95) +
      'C' + icoF(4.4 * k) + ',' + icoF(w * 1.08) + ' ' + icoF(2 * k) + ',' + icoF(w * 0.55) + ' 0,0Z';
    return '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') rotate(' + icoF(rot) + ')">' +
      '<g class="ico-leaf">' + icoShape(d, fill, stroke || 'rgba(56,82,38,.3)', 0.7) +
      icoStroke('M1,0L' + icoF(len * 0.8) + ',0', 'rgba(255,255,255,.35)', 0.6) + '</g></g>';
  }

  /* 宽卵形叶（茄子、白菜帮） */
  function icoWide(x, y, rx, ry, rot, fill, stroke) {
    var out = '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') rotate(' + icoF(rot || 0) + ')"><g class="ico-leaf">';
    out += icoShape('M0,' + icoF(-ry) +
      'C' + icoF(rx * 0.5) + ',' + icoF(-ry * 1.04) + ' ' + icoF(rx * 0.92) + ',' + icoF(-ry * 0.72) + ' ' + icoF(rx * 0.94) + ',' + icoF(-ry * 0.2) +
      'C' + icoF(rx * 1.05) + ',' + icoF(ry * 0.15) + ' ' + icoF(rx * 0.6) + ',' + icoF(ry * 0.62) + ' 0,' + icoF(ry) +
      'C' + icoF(-rx * 0.6) + ',' + icoF(ry * 0.62) + ' ' + icoF(-rx * 1.05) + ',' + icoF(ry * 0.15) + ' ' + icoF(-rx * 0.94) + ',' + icoF(-ry * 0.2) +
      'C' + icoF(-rx * 0.92) + ',' + icoF(-ry * 0.72) + ' ' + icoF(-rx * 0.5) + ',' + icoF(-ry * 1.04) + ' 0,' + icoF(-ry) + 'Z',
      fill, stroke || 'rgba(56,82,38,.3)', 0.7);
    out += icoStroke('M0,' + icoF(ry * 0.85) + 'L0,' + icoF(-ry * 0.75), 'rgba(255,255,255,.32)', 0.65);
    return out + '</g></g>';
  }

  /* 波浪边圆叶：用于包心白菜的俯视叶层，叶缘一圈小起伏 */
  function icoWavy(cx, cy, r, amp, lobes, fill, stroke, sw) {
    var d = '';
    for (var i = 0; i <= 48; i++) {
      var a = -Math.PI / 2 + (i * Math.PI * 2) / 48;
      var rr = r + amp * Math.cos(lobes * a);
      d += (i === 0 ? 'M' : 'L') + icoF(cx + Math.cos(a) * rr) + ',' + icoF(cy + Math.sin(a) * rr);
    }
    return icoShape(d + 'Z', fill, stroke || 'rgba(56,82,38,.3)', sw || 0.8);
  }

  /* 麦穗 */
  function icoEar(x, y, h, fill, awn) {
    var out = '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ')"><g class="ico-leaf">';
    out += icoShape('M0,0C3,-' + icoF(h * 0.18) + ' 3,-' + icoF(h * 0.82) + ' 0,-' + icoF(h) +
      'C-3,-' + icoF(h * 0.82) + ' -3,-' + icoF(h * 0.18) + ' 0,0Z', fill, 'rgba(140,110,40,.35)', 0.55);
    for (var k = 0; k < 2; k++) {
      var yy = -h * 0.28 - k * h * 0.26;
      out += icoStroke('M-2.2,' + icoF(yy) + 'L-4.6,' + icoF(yy - 1.4), awn, 0.7);
      out += icoStroke('M2.2,' + icoF(yy) + 'L4.6,' + icoF(yy - 1.4), awn, 0.7);
    }
    out += icoStroke('M0,' + icoF(-h) + 'L0,' + icoF(-h - 2.8), awn, 0.75);
    return out + '</g></g>';
  }

  /* 香菇 */
  function icoShroom(x, y, s, cap, stem, open) {
    var out = '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') scale(' + (s || 1) + ')"><g class="ico-leaf">';
    out += icoShape('M-2,0C-2.5,-4-2.3,-8.4 0,-9.2C2.3,-8.4 2.5,-4 2,0Z', stem, 'rgba(150,120,80,.4)', 0.5);
    if (open) {
      out += icoShape('M-8.6,-9.4C-5.8,-12.8 5.8,-12.8 8.6,-9.4C6.4,-7.2-6.4,-7.2-8.6,-9.4Z', cap, 'rgba(90,56,32,.5)', 0.6);
      out += icoStroke('M-5.4,-8.2L-5.8,-9.6M-2.8,-8.2L-3,-9.8M0,-8.2L0,-10M2.8,-8.2L3,-9.8M5.4,-8.2L5.8,-9.6', 'rgba(255,244,220,.6)', 0.55);
      out += icoShape('M-6.8,-9C-3.4,-7.8 3.4,-7.8 6.8,-9C5,-7.2 2.6,-6.4 0,-6.4C-2.6,-6.4-5,-7.2-6.8,-9Z', '#e8d4b0', null, 0);
    } else {
      out += icoShape('M-7,-9.2C-6,-14 -3,-16 0,-16C3,-16 6,-14 7,-9.2C4.4,-7.4-4.4,-7.4-7,-9.2Z', cap, 'rgba(90,56,32,.5)', 0.6);
      out += icoStroke('M-4.6,-11.6L-3.4,-13.4M0,-12.6L0,-14.8M4.2,-12L3.2,-13.8', 'rgba(255,244,220,.55)', 0.55);
    }
    return out + '</g></g>';
  }

  /* 草莓三出复叶 */
  function icoTrifoliate(x, y, rot, size, fill, stem) {
    var out = '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') rotate(' + icoF(rot) + ')">';
    out += icoStroke('M0,0L0,' + icoF(-size * 0.55), stem, 0.9);
    out += icoSerrated(0, -size * 0.55, size * 0.46, size * 0.18, -90, fill);
    out += icoSerrated(0, -size * 0.5, size * 0.4, size * 0.16, -138, fill);
    out += icoSerrated(0, -size * 0.5, size * 0.4, size * 0.16, -42, fill);
    return out + '</g>';
  }

  /* ---------- 各作物调色板与阶段名 ---------- */
  var CROP_ART = {
    baicai: { draw: drawBaicai, stages: ['菜苗', '长叶', '包心'], leaf: '#8cc45f', light: '#b9df8c', dark: '#5c8a3d', stem: '#6f9e4a' },
    tudou: { draw: drawTudou, stages: ['种薯发芽', '茎叶', '小花'], leaf: '#6f9e4f', light: '#9ec477', dark: '#4e7336', stem: '#5d8a3c', skin: '#c9a06a', shade: '#9a7445' },
    xiaomai: { draw: drawXiaomai, stages: ['分蘖', '拔节', '抽穗'], leaf: '#86b45c', light: '#a9ce7e', dark: '#5e8a3d', stem: '#6f9e4a', ear: '#e0b84e', awn: '#b8993f' },
    yumi: { draw: drawYumi, stages: ['单苗', '拔节', '抽雄'], leaf: '#7fae55', light: '#a5c97c', dark: '#547d37', stem: '#5f8c3f', tassel: '#c9b765' },
    hongshu: { draw: drawHongshu, stages: ['薯块发芽', '匍匐藤', '喇叭花'], leaf: '#6f9e4f', light: '#a3c77a', dark: '#4e7336', stem: '#5b7f3d', skin: '#b96b58', shade: '#8e4c3d', flower: '#b985c1' },
    huluobo: { draw: drawHuluobo, stages: ['苗', '羽状叶', '根肩膨大'], leaf: '#79a94f', light: '#a9cd7e', dark: '#578136', stem: '#5f8c3f', skin: '#e88b3a', shade: '#c46f26' },
    huanggua: { draw: drawHuanggua, stages: ['苗', '抽藤', '开花'], leaf: '#6fa54a', light: '#9cc472', dark: '#4f7f33', stem: '#5b8a3c', flower: '#f5d34e', fruit: '#6fae55' },
    lajiao: { draw: drawLajiao, stages: ['苗', '分枝', '开花'], leaf: '#6a9c4a', light: '#98c072', dark: '#4b7532', stem: '#557f38', flower: '#f7f3e2' },
    fanqie: { draw: drawFanqie, stages: ['苗', '复叶', '开花'], leaf: '#6a9c4a', light: '#99c173', dark: '#4b7532', stem: '#557f38', flower: '#f5cf45' },
    qiezi: { draw: drawQiezi, stages: ['苗', '大叶', '开花'], leaf: '#5f8f4a', light: '#8fb873', dark: '#436b32', stem: '#7a6a8f', flower: '#b48fd0' },
    nangua: { draw: drawNangua, stages: ['苗', '爬藤', '开花'], leaf: '#6a9c4a', light: '#97bf70', dark: '#4b7532', stem: '#5b8a3c', flower: '#f2b93c', fruit: '#8fbf5a' },
    xianggu: { draw: drawXianggu, stages: ['菌丝菇蕾', '菌盖展开', '开伞'], cap: '#a9744f', cap2: '#8a5a3a', stem: '#efe2c8', log: '#9a774f' },
    caomei: { draw: drawCaomei, stages: ['苗', '三出叶', '开花'], leaf: '#5f9448', light: '#8fbb6b', dark: '#426b31', stem: '#557f38', flower: '#fffdf5', berry: '#cfe3a8' },
    xigua: { draw: drawXigua, stages: ['苗', '爬藤', '开花'], leaf: '#6a9c4a', light: '#98c071', dark: '#4b7532', stem: '#5b8a3c', flower: '#f4d35e', fruit: '#4f9d5a' },
    putao: { draw: drawPutao, stages: ['扦插苗', '攀架藤', '花序'], leaf: '#5f9448', light: '#8fbb6b', dark: '#426b31', stem: '#4f7f33', wood: '#9a774f', flower: '#c9d78a' },
    mangguo: { draw: drawMangguo, stages: ['苗', '新叶', '花序'], leaf: '#4f8a44', light: '#79ab62', dark: '#386630', stem: '#557f38', wood: '#9a774f', flower: '#e9d78a' },
    boluo: { draw: drawBoluo, stages: ['冠芽', '冠叶展开', '花序'], leaf: '#6fa54a', light: '#a3c77a', dark: '#4f7f33', stem: '#5b8a3c', flower: '#c96f7a' },
    chelizi: { draw: drawChelizi, stages: ['苗', '新叶', '开花'], leaf: '#4f8a44', light: '#7cae65', dark: '#386630', stem: '#557f38', wood: '#9a774f', flower: '#f6e6ea' }
  };

  function stageOf(ratio) {
    if (ratio < 1 / 3) return 0;
    if (ratio < 2 / 3) return 1;
    return 2;
  }

  function cropIconSvg(crop, ratio) {
    var art = crop && CROP_ART[crop.id];
    if (!art) return '';
    var stage = stageOf(typeof ratio === 'number' ? ratio : 0);
    var body = art.draw(stage, art);
    /* 苗期放大一点，让 40px 田块里也看得清；土面不参与缩放 */
    var scale = stage === 0 ? 1.48 : stage === 1 ? 1.32 : 1.18;
    return '<svg class="crop-svg" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
      '<ellipse class="ico-soil-shadow" cx="24" cy="44" rx="12.6" ry="2.7" fill="#c9a97a" opacity=".8"/>' +
      '<ellipse class="ico-soil-top" cx="24" cy="43.1" rx="10.9" ry="1.9" fill="#a9865c" opacity=".85"/>' +
      '<g transform="translate(24 43) scale(' + scale + ') translate(-24 -43)"><g class="ico-plant">' + body + '</g></g></svg>';
  }

  function cropIconHtml(crop, ratio, mature) {
    if (!crop) return '';
    if (mature || ratio >= 1) {
      return '<span class="plot-crop-emoji">' + crop.emoji + '</span>';
    }
    var svg = cropIconSvg(crop, ratio);
    return svg || '<span class="plot-crop-emoji">' + crop.emoji + '</span>';
  }

  /* ---------- 01 小白菜：菜苗 → 长叶 → 包心（两个半重叠椭圆） ---------- */
  function drawBaicai(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,34', a.stem, 1.8) +
        icoOval(22, 32.6, 4.6, 3.2, -24, a.light, a.dark) +
        icoOval(26, 32.6, 4.6, 3.2, 24, a.light, a.dark);
    }
    if (stage === 1) {
      var out = icoStroke('M24,42L24,36', a.stem, 2);
      var fan = [[24, 41, 14, 4.6, -166, 0], [24, 41, 14, 4.6, -14, 0], [24, 39, 13, 4.3, -138, 1],
        [24, 39, 13, 4.3, -42, 1], [24, 37, 11, 3.8, -108, 0], [24, 37, 11, 3.8, -72, 0]];
      for (var i = 0; i < fan.length; i++) {
        out += icoLeaf(fan[i][0], fan[i][1], fan[i][2], fan[i][3], fan[i][4], fan[i][5] ? a.light : a.leaf, a.dark);
      }
      return out;
    }
    /* 包心：俯视的菜头，波浪叶缘一层层收进中心，配两片外翻菜叶，不用椭圆 */
    var head = icoStroke('M24,42L24,38.2', a.stem, 2.1);
    head += icoLeaf(19.8, 40, 9.4, 3.7, -156, a.leaf, a.dark) +
      icoLeaf(28.2, 40, 9.4, 3.7, -24, a.leaf, a.dark);
    head += icoWavy(24, 29, 9.6, 0.62, 7, a.leaf, a.dark, 1);
    head += icoWavy(24.2, 28.6, 6.9, 0.5, 6, '#a9d07a', a.dark, 0.85);
    head += icoWavy(23.8, 29, 4.3, 0.36, 5, '#cfe8a6', a.dark, 0.75);
    head += icoWavy(24, 29, 2.3, 0.22, 4, '#edf8d8', a.dark, 0.55);
    head += icoStroke('M20.2,24.4C19.4,26.2 19.4,28.2 20,30M28.2,23.6C29.2,25.4 29.4,27.4 28.8,29.4', 'rgba(65,100,40,.32)', 0.55) +
      icoStroke('M21.2,32.8C22.4,33.8 23.8,34.2 25.2,34', 'rgba(255,255,255,.22)', 0.5);
    return head;
  }

  /* ---------- 02 土豆：种薯发芽 → 茎叶 → 小花 ---------- */
  function icoTudouPlant(a) {
    var out = icoStroke('M24,42L24,24', a.stem, 2.2);
    out += icoCompound(24, 36, -38, 10, a.leaf, a.stem);
    out += icoCompound(24, 31, 36, 11, a.leaf, a.stem);
    out += icoCompound(24, 27, -62, 8, a.light, a.stem);
    out += icoLeaf(24, 24, 8, 3.2, -96, a.leaf, a.dark);
    return out;
  }
  function drawTudou(stage, a) {
    if (stage === 0) {
      return '<ellipse cx="24" cy="40.4" rx="7.2" ry="3.8" fill="' + a.skin + '" stroke="' + a.shade + '" stroke-width=".9"/>' +
        '<ellipse cx="24" cy="41.8" rx="5.6" ry="1.5" fill="' + a.shade + '" opacity=".45"/>' +
        '<circle cx="21.4" cy="39.5" r=".8" fill="' + a.shade + '" opacity=".75"/>' +
        '<circle cx="26.2" cy="40.6" r=".7" fill="' + a.shade + '" opacity=".7"/>' +
        icoStroke('M22,37.6C20.4,35.4 20,32.8 19.4,30.2', '#8fae63', 1.5) +
        icoStroke('M26,37.8C27.2,35.4 27,33.2 27.4,31', '#9a8bb5', 1.4) +
        icoLeaf(19.4, 30.2, 6.2, 2.5, -142, a.light, a.dark) +
        icoLeaf(19.4, 30.2, 5.4, 2.2, -34, a.light, a.dark) +
        icoLeaf(27.4, 31, 5.6, 2.2, -128, a.light, a.dark);
    }
    var out = icoTudouPlant(a);
    if (stage === 2) {
      out += icoFlower5(18.2, 20.4, 5, '#f1e6f7', '#f2cd5e') +
        icoFlower5(29.6, 18, 4.4, '#e3d2ee', '#f2cd5e') +
        '<circle cx="23.6" cy="17.2" r="1.8" fill="#d9c7e8"/>' +
        icoStroke('M23.8,43.4C22.6,42.2 21.6,42.2 20.8,42.8M24.2,43.4C25.4,42.1 26.6,42.1 27.4,42.7', 'rgba(122,92,58,.55)', 0.8);
    }
    return out;
  }

  /* ---------- 03 小麦：分蘖 → 拔节 → 抽穗 ---------- */
  function icoWheatStems(a, tall) {
    var out = '';
    var n = tall ? 3 : 4;
    for (var i = 0; i < n; i++) {
      var x = 24 + (i - (n - 1) / 2) * 3.5;
      var top = tall ? 15 + (i % 2) * 1.6 : 24 + (i % 2) * 1.6;
      out += icoStroke('M' + icoF(x) + ',42Q' + icoF(x + (i - (n - 1) / 2) * 1.1) + ',' + icoF((42 + top) / 2) + ' ' + icoF(x) + ',' + icoF(top), a.stem, 1.5);
      if (!tall) {
        out += icoStroke('M' + icoF(x - 1.5) + ',34L' + icoF(x + 1.5) + ',34', a.dark, 0.65);
        out += icoStroke('M' + icoF(x - 1.5) + ',29L' + icoF(x + 1.5) + ',29', a.dark, 0.65);
        out += icoBlade(x, 36, i < 2 ? -7 : 7, 9, i < 2 ? -3 : 3, a.light);
        out += icoBlade(x, 31, i < 2 ? 7 : -7, 8, i < 2 ? 3 : -3, a.leaf);
      } else {
        out += icoBlade(x, 31 + i * 2, i % 2 ? 6 : -6, 8, i % 2 ? 3 : -3, a.light);
      }
    }
    return out;
  }
  function drawXiaomai(stage, a) {
    if (stage === 0) {
      var out = '';
      var spec = [[-9, 14, -4, 0], [-5, 17, -2, 1], [0, 16, 0, 0], [5, 18, 2, 1], [9, 14, 4, 0]];
      for (var i = 0; i < spec.length; i++) {
        out += icoBlade(24, 42, spec[i][0], spec[i][1], spec[i][2], spec[i][3] ? a.light : a.leaf);
      }
      return out;
    }
    var stems = icoWheatStems(a, stage === 2);
    if (stage === 2) {
      for (var k = 0; k < 3; k++) {
        var x = 24 + (k - 1) * 3.5;
        var top = 15 + (k % 2) * 1.6;
        stems += icoEar(x, top + 1, 10, a.ear, a.awn);
      }
    }
    return stems;
  }

  /* ---------- 04 玉米：单苗 → 拔节 → 抽雄 ---------- */
  function icoCornStalk(a) {
    var out = icoStroke('M24,42L24,15', a.stem, 2.5);
    var spec = [[38, -1, 13], [34, 1, 14], [29, -1, 12], [24, 1, 10], [20, -1, 8]];
    for (var i = 0; i < spec.length; i++) {
      out += icoStrap(24, spec[i][0], spec[i][1], spec[i][2], 3.4, i % 2 ? a.light : a.leaf);
      out += icoStroke('M' + (spec[i][1] < 0 ? 21.8 : 26.2) + ',' + (spec[i][0] - 0.2) + 'L' + (spec[i][1] < 0 ? 18.4 : 29.6) + ',' + (spec[i][0] + 0.6), a.dark, 0.65);
    }
    return out;
  }
  function icoStrap(x, y, dir, len, w, fill) {
    var tx = x + dir * len;
    var ty = y - len * 0.86;
    var d = 'M' + icoF(x - 2) + ',' + icoF(y) +
      'C' + icoF(x + dir * len * 0.15) + ',' + icoF(y - len * 0.5) + ' ' + icoF(x + dir * len * 0.6) + ',' + icoF(y - len * 0.86) + ' ' + icoF(tx) + ',' + icoF(ty) +
      'C' + icoF(x + dir * len * 0.56) + ',' + icoF(y - len * 0.55) + ' ' + icoF(x + dir * len * 0.24) + ',' + icoF(y - len * 0.2) + ' ' + icoF(x + 2) + ',' + icoF(y) + 'Z';
    return '<g class="ico-leaf">' + icoShape(d, fill, 'rgba(56,82,38,.26)', 0.6) + '</g>';
  }
  function drawYumi(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,34', a.stem, 2.4) +
        icoStrap(24, 37, -1, 13, 5, a.leaf) + icoStrap(24, 37, 1, 13, 5, a.light) +
        icoLeaf(24, 34, 6, 2.2, -88, a.light, a.dark);
    }
    var out = icoCornStalk(a);
    if (stage === 2) {
      out += icoStroke('M24,15L24,7', a.stem, 1.5);
      out += icoStroke('M24,9C22,7 20,5.4 18.6,4.2M24,9C23.4,6.6 22.6,4.8 22,3.2M24,9L24,2.4M24,9C24.6,6.6 25.4,4.8 26,3.2M24,9C26,7 28,5.4 29.4,4.2', a.tassel, 1.15);
      out += '<circle cx="18.4" cy="4" r="1" fill="#d8c477"/><circle cx="22" cy="3" r="1" fill="#d8c477"/>' +
        '<circle cx="24" cy="2.2" r="1" fill="#d8c477"/><circle cx="26" cy="3" r="1" fill="#d8c477"/><circle cx="29.6" cy="4" r="1" fill="#d8c477"/>';
      out += icoOval(28.4, 29.6, 2.4, 5.2, 14, '#b7d18a', a.dark) +
        icoStroke('M27.8,24.8C27.2,23.4 27,22.4 27.2,21.6M29,24.8C29.4,23.4 29.8,22.4 30.2,21.6', '#c9a96a', 0.8);
    }
    return out;
  }

  /* ---------- 05 红薯：薯块发芽 → 匍匐藤 → 喇叭花 ---------- */
  function icoHongshuVine(a) {
    var out = icoStroke('M11,41C15,36 19,39 24,38.6C29,38.2 33,36 37,32.4', a.stem, 1.9);
    out += icoStroke('M15,38.4L13.4,35.4M20.6,38.4L20.8,34.4M28.8,38.6L28.6,36.6M34.4,34.2L34.6,31.6', a.stem, 0.9);
    out += icoHeart(13.4, 35.4, 7.4, 158, a.leaf, a.dark) +
      icoHeart(20.8, 34.4, 7.8, 198, a.light, a.dark) +
      icoHeart(28.6, 36.6, 7.4, 164, a.leaf, a.dark) +
      icoHeart(34.6, 31.6, 6.4, 204, a.light, a.dark);
    out += icoStroke('M18,39.6L17.6,42.2M26,38.4L26.2,42.2M32,36.2L32.4,42', 'rgba(120,82,52,.55)', 0.8);
    out += icoTendril(23.4, 38.2, 1, 'rgba(86,120,56,.7)');
    return out;
  }
  function icoHeart(x, y, s, rot, fill, stroke) {
    return '<g transform="translate(' + icoF(x) + ',' + icoF(y) + ') rotate(' + icoF(rot) + ') scale(' + (s / 6) + ')">' +
      '<g class="ico-leaf">' + icoShape('M0,0C-3,-3 -6,-1 -6,2C-6,6 -2,8 0,10C2,8 6,6 6,2C6,-1 3,-3 0,0Z',
        fill, stroke || 'rgba(56,82,38,.3)', 0.75) +
      icoStroke('M0,1L0,7.4', 'rgba(255,255,255,.35)', 0.6) + '</g></g>';
  }
  function drawHongshu(stage, a) {
    if (stage === 0) {
      return icoShape('M14.8,39.4C15.4,37.4 18.8,36.6 22.2,36.8C26.4,37.1 30.4,37.8 31.6,39.4C32.6,40.8 30.4,42.4 26.8,42.8C22.8,43.2 18.4,42.8 16,41.8C15,41.4 14.6,40.6 14.8,39.4Z', a.skin, a.shade, 0.9) +
        icoStroke('M16.6,39C19.4,38.2 23,38 26.4,38.4', 'rgba(255,220,200,.45)', 0.8) +
        icoStroke('M20,40.8C22,40.4 24.4,40.4 26.4,40.8M18.4,42C21,42.2 23.6,42.2 25.8,41.9', 'rgba(110,60,46,.28)', 0.6) +
        icoStroke('M14.6,40.4C13.4,40.8 12.6,41.4 12.2,42M31.6,39.8C32.8,40.2 33.6,40.8 34,41.4', 'rgba(120,82,52,.55)', 0.7) +
        icoStroke('M21.4,37C20,34.8 19.8,32.6 19.6,30.8', a.stem, 1.5) +
        icoStroke('M25,37C26.4,35.2 26.8,33.8 26.8,32.4', a.stem, 1.2) +
        icoHeart(19.6, 30.8, 5.6, 166, a.leaf, a.dark) +
        icoHeart(26.8, 32.4, 4.4, 204, a.light, a.dark);
    }
    var out = icoHongshuVine(a);
    if (stage === 2) {
      out += icoTrumpet(18, 32.4, 1.05, a.flower, '#dcc0e2') +
        icoTrumpet(31.6, 29.8, 0.92, a.flower, '#dcc0e2') +
        icoOval(24.6, 29.6, 1.3, 2.4, 24, '#c6a3cf', null);
      out += icoHeart(24, 34.2, 5, 30, a.leaf, a.dark);
    }
    return out;
  }

  /* ---------- 06 胡萝卜：苗 → 羽状叶 → 根肩膨大 ---------- */
  function drawHuluobo(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,35', a.stem, 1.6) +
        icoFern(24, 35, -122, 10, a.light, a.stem) +
        icoFern(24, 35, -58, 10, a.light, a.stem) +
        icoLeaf(24, 35, 6, 2, -90, a.leaf, a.dark);
    }
    var out = icoStroke('M24,42L24,38', a.stem, 1.8);
    var fan = [[-150, 14], [-122, 13], [-90, 12], [-58, 13], [-30, 14]];
    for (var i = 0; i < fan.length; i++) {
      out += icoFern(24, 39, fan[i][0], fan[i][1], i % 2 ? a.light : a.leaf, a.stem);
    }
    if (stage === 2) {
      out += '<path d="M18.4,40.4C18.4,38.8 20.8,38 24,38C27.2,38 29.6,38.8 29.6,40.4C29.6,42.4 27.2,43.6 24,43.6C20.8,43.6 18.4,42.4 18.4,40.4Z" fill="' + a.skin + '" stroke="' + a.shade + '" stroke-width=".8"/>' +
        icoStroke('M20.2,39.6C22,40.2 26,40.2 27.8,39.6M20.8,41.4C22.4,41.9 25.6,41.9 27.2,41.4', a.shade, 0.7);
    }
    return out;
  }

  /* ---------- 07 黄瓜：苗 → 抽藤 → 开花 ---------- */
  function icoCucumberVine(a) {
    var out = icoStroke('M14,42C16,35 22,37 25,30C27,25 31,26 34,21', a.stem, 1.9);
    out += icoPalm(15.4, 35.6, 6.6, -38, a.leaf, a.dark) +
      icoPalm(24.4, 32.4, 6.4, 26, a.light, a.dark) +
      icoPalm(33.8, 23.2, 5.4, -22, a.leaf, a.dark);
    out += icoTendril(20.2, 36.4, 1, 'rgba(86,120,56,.75)') +
      icoTendril(30.4, 27.4, -1, 'rgba(86,120,56,.75)');
    return out;
  }
  function drawHuanggua(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,35', a.stem, 1.8) +
        icoOval(21.4, 33.2, 4.4, 3.4, -22, a.light, a.dark) +
        icoOval(26.6, 33.2, 4.4, 3.4, 22, a.light, a.dark);
    }
    var out = icoCucumberVine(a);
    if (stage === 2) {
      out += icoFlower5(35.2, 19.4, 4.8, a.flower, '#e8a83c') +
        icoFlower5(24.6, 28.2, 4.1, a.flower, '#e8a83c') +
        icoOval(35.6, 32.4, 2.1, 5.2, 10, a.fruit, '#3f7030') +
        '<circle cx="35" cy="30.8" r=".55" fill="#d7e8b8"/><circle cx="36.2" cy="32.6" r=".55" fill="#d7e8b8"/><circle cx="35.2" cy="34.4" r=".55" fill="#d7e8b8"/>';
    }
    return out;
  }

  /* ---------- 08 辣椒：苗 → 分枝 → 开花 ---------- */
  function icoPepperBush(a) {
    var out = icoStroke('M24,42L24,27', a.stem, 2);
    out += icoStroke('M24,34C21.4,30.6 19.4,28.2 17.2,25.6M24,31C26.8,28.2 28.8,26.2 30.8,23.4', a.stem, 1.5);
    out += icoLeaf(17.2, 25.6, 8.4, 2.6, -132, a.leaf, a.dark) +
      icoLeaf(17.4, 27.6, 7, 2.2, -174, a.light, a.dark) +
      icoLeaf(30.8, 23.4, 8, 2.5, -48, a.leaf, a.dark) +
      icoLeaf(30.4, 25.4, 6.6, 2.1, -6, a.light, a.dark) +
      icoLeaf(24, 27, 7.6, 2.4, -92, a.leaf, a.dark) +
      icoLeaf(22, 31, 6.2, 2, -156, a.light, a.dark);
    return out;
  }
  function drawLajiao(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,35', a.stem, 1.7) +
        icoLeaf(23.4, 34, 8.6, 2.9, -148, a.light, a.dark) +
        icoLeaf(24.6, 34, 8.6, 2.9, -32, a.light, a.dark);
    }
    var out = icoPepperBush(a);
    if (stage === 2) {
      out += icoStar(17.6, 22.4, 5.2, a.flower, '#e8c95a', 5) +
        icoStar(30.6, 20.6, 4.8, a.flower, '#e8c95a', 5) +
        icoShape('M32.2,28.8C36.4,29.6 38.4,34.2 35.8,38.6C34.2,41.2 31.4,38.6 31.8,35C32,32.4 31.8,30.6 32.2,28.8Z', '#a9d45f', '#3f6a2b', 0.9) +
        icoStroke('M33.6,31.4C34.8,33.4 34.6,36 33.4,37.8', 'rgba(255,255,255,.45)', 0.7) +
        icoStar(32.2, 28.6, 2.6, a.leaf, a.dark, 5);
    }
    return out;
  }

  /* ---------- 09 番茄：苗 → 复叶 → 开花 ---------- */
  function icoTomatoPlant(a) {
    var out = icoStroke('M24,42L24,22', a.stem, 2.1);
    out += icoCompound(24, 36, -32, 10, a.leaf, a.stem, true) +
      icoCompound(24, 31, 32, 10, a.light, a.stem, true) +
      icoCompound(24, 26, -52, 8.4, a.leaf, a.stem, true);
    out += icoLeaf(21.6, 39.4, 7.2, 2.8, -152, a.light, a.dark) +
      icoLeaf(26.4, 39.4, 7.2, 2.8, -28, a.leaf, a.dark);
    out += icoLeaf(24, 22, 7.4, 2.8, -96, a.light, a.dark);
    return out;
  }
  function drawFanqie(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,35', a.stem, 1.7) +
        icoSerrated(23.4, 34, 8, 3.1, -150, a.light, a.dark) +
        icoSerrated(24.6, 34, 8, 3.1, -30, a.light, a.dark);
    }
    var out = icoTomatoPlant(a);
    if (stage === 2) {
      out += icoStroke('M24,23C27,21 30,20.4 32.4,20', a.stem, 1.1);
      out += icoStar(26.6, 20.2, 4.2, a.flower, '#e8a83c', 5) +
        icoStar(31, 18.4, 3.9, a.flower, '#e8a83c', 5) +
        icoStar(34.6, 19.8, 3.5, a.flower, '#e8a83c', 5) +
        '<circle cx="32.6" cy="27" r="3.3" fill="#a9cc74" stroke="' + a.dark + '" stroke-width=".7"/>' +
        '<circle cx="29.4" cy="30.2" r="2.6" fill="#bcd98a" stroke="' + a.dark + '" stroke-width=".7"/>' +
        icoStar(32.6, 23.8, 2, a.leaf, a.dark, 5);
    }
    return out;
  }

  /* ---------- 10 茄子：苗 → 大叶 → 开花 ---------- */
  function drawQiezi(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,35', a.stem, 1.7) +
        icoOval(22, 33.6, 4.4, 3.6, -24, a.light, a.dark) +
        icoOval(26, 33.6, 4.4, 3.6, 24, a.light, a.dark);
    }
    var out = icoStroke('M24,42L24,24', a.stem, 2.2);
    out += icoWide(15.8, 31.8, 6.6, 4.8, -24, a.leaf, a.dark) +
      icoWide(32, 28.4, 6.4, 4.6, 26, a.light, a.dark) +
      icoWide(18.8, 24, 5.6, 4.2, -40, a.light, a.dark) +
      icoWide(29.2, 21.8, 5.4, 4, 36, a.leaf, a.dark) +
      icoLeaf(24, 24, 5.8, 2.4, -92, a.leaf, a.dark);
    if (stage === 2) {
      out += icoStar(17.4, 20.2, 4.4, a.flower, '#e8c95a', 6) +
        icoStar(30, 17.6, 4, a.flower, '#e8c95a', 6) +
        icoOval(33.4, 32.2, 3.2, 5.6, 10, '#7a4a8f', '#5f3572') +
        icoStar(32.8, 27, 2.5, '#6f9e4f', '#4e7336', 5);
    }
    return out;
  }

  /* ---------- 11 南瓜：苗 → 爬藤 → 开花 ---------- */
  function icoPumpkinVine(a) {
    var out = icoStroke('M11,41.4C17,35.6 23,39.6 29,37.8C33,36.6 36,34 38,31', a.stem, 2);
    out += icoPalm(16.4, 35, 7.4, -26, a.leaf, a.dark) +
      icoPalm(27.2, 36.4, 7, 18, a.light, a.dark) +
      icoPalm(36.4, 32.2, 5.4, -14, a.leaf, a.dark);
    out += icoTendril(22, 38.4, 1, 'rgba(86,120,56,.75)') +
      icoTendril(33, 34.4, -1, 'rgba(86,120,56,.75)');
    return out;
  }
  function drawNangua(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,35', a.stem, 2) +
        icoOval(19.6, 33.4, 4.8, 4.2, -18, a.light, a.dark) +
        icoOval(28.4, 33.4, 4.8, 4.2, 18, a.light, a.dark) +
        icoLeaf(24, 35, 4.6, 2, -90, a.leaf, a.dark);
    }
    var out = icoPumpkinVine(a);
    if (stage === 2) {
      out += icoTrumpet(18.4, 29.2, 1.25, a.flower, '#f7d878') +
        icoTrumpet(31.4, 27.2, 0.95, a.flower, '#f7d878');
      out += '<ellipse cx="36.2" cy="38.4" rx="4.5" ry="3.4" fill="' + a.fruit + '" stroke="#4f7f33" stroke-width=".7"/>' +
        icoStroke('M34.2,35.6C34.6,38 34.6,40 34.4,41.2M36.2,35.2L36.2,41.6M38.2,35.8C37.8,38 37.8,40 38,41.2', '#4f7f33', 0.65);
    }
    return out;
  }

  /* ---------- 12 香菇：菌丝菇蕾 → 菌盖展开 → 开伞 ---------- */
  function drawXianggu(stage, a) {
    if (stage === 0) {
      var out = '<ellipse cx="24" cy="41" rx="10.2" ry="2.9" fill="' + a.log + '" opacity=".85"/>' +
        '<ellipse cx="24" cy="40.4" rx="8.4" ry="2" fill="#b08a5e" opacity=".6"/>';
      out += icoStroke('M17,40C19,37.6 21,38.8 22,40M31,40C29,37.4 27,38.8 26,40M20,42C22,40.6 24,41.6 25,42.4', 'rgba(255,248,232,.8)', 0.8);
      out += '<circle cx="19.6" cy="38.6" r="1.7" fill="' + a.cap2 + '"/><circle cx="27.4" cy="38.2" r="1.4" fill="' + a.cap2 + '"/>' +
        icoStroke('M19.6,40L19.6,39.4M27.4,39.4L27.4,38.8', a.stem, 1);
      return out;
    }
    var out = '<ellipse cx="24" cy="41.2" rx="10" ry="2.2" fill="' + a.log + '" opacity=".55"/>';
    if (stage === 1) {
      out += icoShroom(20.6, 40.6, 1.05, a.cap, a.stem, false) +
        icoShroom(28.4, 40.8, 0.85, a.cap2, a.stem, false);
    } else {
      out += icoShroom(19.4, 40.6, 1.12, a.cap, a.stem, true) +
        icoShroom(26.6, 40.8, 0.95, a.cap2, a.stem, true) +
        icoShroom(31.6, 41, 0.68, a.cap, a.stem, false);
    }
    return out;
  }

  /* ---------- 13 草莓：苗 → 三出叶 → 开花 ---------- */
  function drawCaomei(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,35', a.stem, 1.6) +
        icoSerrated(23.3, 34, 8, 3, -148, a.light, a.dark) +
        icoSerrated(24.7, 34, 8, 3, -32, a.light, a.dark);
    }
    var out = icoTrifoliate(24, 41, 0, 15, a.leaf, a.stem) +
      icoTrifoliate(24, 41, -54, 13, a.light, a.stem) +
      icoTrifoliate(24, 41, 54, 13, a.light, a.stem);
    if (stage === 2) {
      out += icoStroke('M22,34C20.6,31.4 20,29.2 20,27.4M26,34C27.4,31.8 28,30 28,28.4', a.stem, 0.9);
      out += icoFlower5(19.6, 26.4, 4.4, a.flower, '#f2cc55') +
        icoFlower5(28.8, 27.4, 4, a.flower, '#f2cc55');
      out += icoShape('M21.4,34.4C21.4,37.8 22.6,40.4 24,41.8C25.4,40.4 26.6,37.8 26.6,34.4C25,33.8 23,33.8 21.4,34.4Z', a.berry, '#8fae63', 0.6) +
        icoShape('M22.2,38.8C22.8,40.2 23.4,41.2 24,41.8C24.6,41.2 25.2,40.2 25.8,38.8C24.6,38.4 23.4,38.4 22.2,38.8Z', '#f6c9c2', null, 0) +
        icoStar(24, 34.4, 2, a.leaf, a.dark, 5) +
        '<circle cx="23" cy="36.6" r=".5" fill="#fffdf4"/><circle cx="25" cy="37.4" r=".5" fill="#fffdf4"/><circle cx="23.8" cy="39.4" r=".5" fill="#fffdf4"/>';
    }
    return out;
  }

  /* ---------- 14 西瓜：苗 → 爬藤 → 开花 ---------- */
  function icoWatermelonVine(a) {
    var out = icoStroke('M10.6,41.4C16,35.8 22,39.8 27.6,38.2C32.4,36.8 35.6,33.6 38,30.6', a.stem, 2);
    out += icoPalm(15.6, 35.2, 7, -30, a.leaf, a.dark, 7) +
      icoPalm(26.4, 36.6, 7, 16, a.light, a.dark, 7) +
      icoPalm(35.6, 31.6, 5.4, -18, a.leaf, a.dark, 7);
    out += icoTendril(21, 38.2, 1, 'rgba(86,120,56,.75)') +
      icoTendril(32, 34, -1, 'rgba(86,120,56,.75)');
    return out;
  }
  function drawXigua(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,35', a.stem, 1.8) +
        icoOval(20.8, 33.2, 4.8, 3.8, -22, a.light, a.dark) +
        icoOval(27.2, 33.2, 4.8, 3.8, 22, a.light, a.dark);
    }
    var out = icoWatermelonVine(a);
    if (stage === 2) {
      out += icoFlower5(24.2, 29, 4.4, a.flower, '#e8a83c') +
        icoFlower5(33, 27.4, 3.6, a.flower, '#e8a83c');
      out += '<circle cx="35.4" cy="38" r="4.4" fill="' + a.fruit + '" stroke="#2f7a3f" stroke-width=".7"/>' +
        icoStroke('M32.2,35.6C34.4,37 36.8,39 37.8,41M31.6,38.8C33.6,39.4 35.6,40.8 36.6,42.2', '#2f7a3f', 0.8);
    }
    return out;
  }

  /* ---------- 15 葡萄：扦插苗 → 攀架藤 → 花序 ---------- */
  function drawPutao(stage, a) {
    if (stage === 0) {
      return icoStroke('M18.6,42.4L26.2,30.8', a.wood, 2.6) +
        '<circle cx="26.2" cy="30.8" r="1.1" fill="#6f5334"/>' +
        icoStroke('M26.2,30.8C27.6,28.4 28.8,26.6 30.4,24.8', a.stem, 1.4) +
        icoPalm(30.4, 24.8, 6.2, -40, a.leaf, a.dark, 5) +
        icoTendril(28.4, 27.6, 1, 'rgba(86,120,56,.75)');
    }
    var out = icoStroke('M16,42L16,10', a.wood, 1.8) +
      icoStroke('M34,42L34,10', a.wood, 1.8) +
      icoStroke('M14,16.4L36,16.4', a.wood, 1.1) +
      icoStroke('M16.4,42C21.4,38 18.4,33.6 23.6,30.6C28.8,27.6 25.6,22.6 30.4,20.4C33.2,19 34,17.8 34,16.2', a.stem, 1.6);
    out += icoPalm(18.8, 27.6, 6.8, -66, a.leaf, a.dark, 5) +
      icoPalm(27.4, 24.4, 6.6, 28, a.light, a.dark, 5) +
      icoPalm(33, 19.8, 5.2, -30, a.leaf, a.dark, 5);
    out += icoTendril(22.8, 30.2, 1, 'rgba(86,120,56,.75)') +
      icoTendril(30.6, 23.2, -1, 'rgba(86,120,56,.75)');
    if (stage === 2) {
      out += icoStroke('M24.6,29.6C25,27.2 24.6,25.6 24,24', a.stem, 0.9) +
        icoStroke('M31.2,22.4C30.8,20.8 30.4,19.6 30,18.8', a.stem, 0.9);
      out += '<circle cx="24" cy="23.4" r="1.2" fill="' + a.flower + '"/><circle cx="22.4" cy="24.4" r="1.1" fill="#d8e2a0"/><circle cx="25.4" cy="24.6" r="1.1" fill="#d8e2a0"/>' +
        '<circle cx="30" cy="18" r="1.1" fill="' + a.flower + '"/><circle cx="28.6" cy="19.2" r="1" fill="#d8e2a0"/><circle cx="31.2" cy="19.4" r="1" fill="#d8e2a0"/>';
    }
    return out;
  }

  /* ---------- 16 芒果：苗 → 新叶 → 花序 ---------- */
  function drawMangguo(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,34', a.stem, 1.8) +
        icoLeaf(23.2, 34, 11, 2.7, -138, a.light, a.dark) +
        icoLeaf(24.8, 34, 11, 2.7, -42, a.light, a.dark);
    }
    var out = icoStroke('M24,42L24,23', a.wood, 2.4) +
      icoStroke('M24,29C20.8,26.4 18.8,24.4 17.4,21.8M24,26.4C27,24.4 29,22.6 30.6,20.4', a.wood, 1.3);
    out += icoLeaf(17.4, 21.8, 11, 3, -142, a.leaf, a.dark) +
      icoLeaf(18.4, 24, 10, 2.8, -188, a.light, a.dark) +
      icoLeaf(30.6, 20.4, 11, 3, -38, a.leaf, a.dark) +
      icoLeaf(29.4, 23, 9.4, 2.6, 8, a.light, a.dark) +
      icoLeaf(24, 23, 9, 2.7, -92, a.leaf, a.dark) +
      icoLeaf(21, 28.6, 7.6, 2.4, -148, a.light, a.dark) +
      icoLeaf(27.4, 28.2, 7.2, 2.3, -28, a.leaf, a.dark);
    if (stage === 2) {
      out += icoStroke('M24,23C22.6,19.8 21.2,17.4 19.4,15.4M24,23L24,14.4M24,23C25.6,19.8 27,17.6 28.8,15.8', a.stem, 0.85);
      out += '<circle cx="19.2" cy="15.2" r="1.4" fill="' + a.flower + '"/><circle cx="21.4" cy="17.2" r="1.25" fill="#f2e6b8"/><circle cx="24" cy="14.2" r="1.45" fill="' + a.flower + '"/>' +
        '<circle cx="24" cy="17" r="1.25" fill="#f2e6b8"/><circle cx="26.6" cy="17.2" r="1.25" fill="#f2e6b8"/><circle cx="29" cy="15.6" r="1.4" fill="' + a.flower + '"/><circle cx="28.8" cy="18.4" r="1.2" fill="#f2e6b8"/>' +
        '<circle cx="21.6" cy="19.4" r="1.15" fill="#f2e6b8"/><circle cx="26.8" cy="19.4" r="1.15" fill="#f2e6b8"/>';
    }
    return out;
  }

  /* ---------- 17 菠萝：冠芽 → 冠叶展开 → 花序（无树干） ---------- */
  function drawBoluo(stage, a) {
    if (stage === 0) {
      var out = icoStroke('M24,42L24,36.4', a.stem, 1.8);
      var spec = [[-7, 10, 0], [-3, 12, 1], [3, 12, 0], [7, 10, 1]];
      for (var i = 0; i < spec.length; i++) {
        out += icoSword(24, 41, spec[i][0], spec[i][1], spec[i][2] ? a.light : a.leaf);
      }
      out += icoSword(24, 40.6, 0, 9, '#c96f7a');
      return out;
    }
    var out = icoStroke('M24,42L24,38', a.stem, 1.8);
    var fan = [[-15, 16], [-11, 18], [-6, 17], [0, 19], [6, 17], [11, 18], [15, 16]];
    for (var k = 0; k < fan.length; k++) {
      out += icoSword(24, 41.6, fan[k][0], fan[k][1], k % 2 ? a.light : a.leaf);
    }
    out += icoSword(24, 41.2, -5, 13, a.leaf) +
      icoSword(24, 41.2, 0, 14.4, a.light) +
      icoSword(24, 41.2, 5, 13, a.leaf);
    if (stage === 2) {
      out += icoStroke('M24,37.8L24,25', a.stem, 1.6) +
        icoShape('M24,27.6C20.6,25.6 19.4,22 20.8,18.8C22.4,20.2 23.4,21.6 24,23.2C24.6,21.6 25.6,20.2 27.2,18.8C28.6,22 27.4,25.6 24,27.6Z', a.flower, '#9a4f59', 0.6) +
        '<circle cx="21.8" cy="20.8" r="1.1" fill="#8a5fa8"/><circle cx="26.2" cy="20.8" r="1.1" fill="#8a5fa8"/>' +
        '<circle cx="24" cy="18.4" r="1.2" fill="#8a5fa8"/>';
    }
    return out;
  }

  /* ---------- 18 车厘子：苗 → 新叶 → 开花 ---------- */
  function drawChelizi(stage, a) {
    if (stage === 0) {
      return icoStroke('M24,42L24,35', a.stem, 1.7) +
        icoOval(21.8, 33.8, 4.4, 3.2, -26, a.light, a.dark) +
        icoOval(26.2, 33.8, 4.4, 3.2, 26, a.light, a.dark);
    }
    var out = icoStroke('M24,42L24,25', a.wood, 2.1) +
      icoStroke('M24,32C21,29.4 19,27.4 17.6,25M24,28.4C27,26 29,24.2 30.8,22.2', a.wood, 1.2);
    out += icoSerrated(17.6, 25, 8.6, 3.2, -138, a.leaf, a.dark) +
      icoSerrated(18.8, 27.4, 7.4, 2.8, -182, a.light, a.dark) +
      icoSerrated(30.8, 22.2, 8.4, 3.1, -44, a.leaf, a.dark) +
      icoSerrated(29.6, 24.8, 7.2, 2.7, 4, a.light, a.dark) +
      icoSerrated(24, 25, 7.4, 2.8, -92, a.leaf, a.dark);
    if (stage === 2) {
      out += icoFlower5(18.2, 21.2, 4.8, '#f9dfe6', '#c94f63') +
        icoFlower5(24.6, 19.2, 4.6, '#fbe8ec', '#c94f63') +
        icoFlower5(30.6, 18, 4.2, '#f9dfe6', '#c94f63') +
        '<circle cx="27.4" cy="21.8" r="1.3" fill="#e8b7c2"/>';
    }
    return out;
  }
  /* @crop-icons:end */

  function tierName(tier) {
    return LOCALE.indexOf('zh') === 0 ? tier.nick : tier.en;
  }

  /* ----------------------------------------------------------
   * 2. 工具函数
   * -------------------------------------------------------- */

  function $(id) {
    return document.getElementById(id);
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function todayIso() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function formatNum(n) {
    var v = Math.round(Number(n) || 0);
    return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function clamp(n, lo, hi) {
    return Math.min(hi, Math.max(lo, n));
  }

  /* SVG 元素没有 hidden 这个 DOM 属性，统一用 attribute 控制显隐 */
  function setHidden(el, shouldHide) {
    if (!el) return;
    if (shouldHide) el.setAttribute('hidden', '');
    else el.removeAttribute('hidden');
  }

  function needOf(crop) {
    var mul = state.paceMul || 1;
    return Math.max(60, Math.round(crop.need * mul));
  }

  function sellValue(crop) {
    return Math.round(crop.lb * crop.price);
  }

  function toast(msg) {
    var el = $('toast');
    if (!el) return;
    el.textContent = msg;
    setHidden(el, false);
    el.classList.remove('is-out');
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      el.classList.add('is-out');
      setTimeout(function () {
        if (el.classList.contains('is-out')) setHidden(el, true);
      }, 220);
    }, 2100);
  }

  function flyCoins(x, y, value) {
    var layer = $('fly-layer');
    if (!layer) return;
    var el = document.createElement('span');
    el.className = 'coin-fly';
    el.textContent = '+' + value + ' G';
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    layer.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 1100);
  }

  /* ----------------------------------------------------------
   * 3. 状态与持久化
   * -------------------------------------------------------- */

  function emptyField() {
    return { cropId: null, g: 0, w: 0, pest: false, t: 0 };
  }

  function emptyFields(count) {
    var list = [];
    for (var i = 0; i < count; i++) list.push(emptyField());
    return list;
  }

  function freshState() {
    return {
      v: 1,
      gold: 20,
      paceMul: 1,
      lang: 'auto',
      plotsUnlocked: FREE_PLOTS,
      page: 0,
      bag: { baicai: 3, tudou: 2, xiaomai: 1 },
      stock: {},
      autoSell: false,
      fields: emptyFields(FIELD_COUNT),
      harvested: 0,
      earned: 0,
      lastKeys: 0,
      lastDate: '',
      startedAt: Date.now()
    };
  }

  var state = freshState();
  state.todayKeys = 0;
  state.sheet = '';
  state.plantIndex = -1;
  state.bagTab = 'seeds';
  state.toastTimer = null;
  state.saveTimer = null;
  state.resetArm = 0;
  state.catTimer = null;
  state.catSayTimer = null;
  state.busy = false;

  var storageApi = null;
  var HOST_LOCALE = '';

  function getStorage() {
    var ks = window.KuroSkill;
    if (!ks || !ks.storage || typeof ks.storage.get !== 'function') return null;
    return ks.storage;
  }

  function sanitizeBag(raw) {
    var out = {};
    if (!raw || typeof raw !== 'object') return out;
    Object.keys(raw).forEach(function (k) {
      if (!CROP_MAP[k]) return;
      var n = Math.floor(Number(raw[k]) || 0);
      if (n > 0 && n < 9999) out[k] = n;
    });
    return out;
  }

  function sanitizeFields(raw) {
    var out = [];
    for (var i = 0; i < FIELD_COUNT; i++) {
      var src = raw && raw[i] ? raw[i] : null;
      var f = emptyField();
      if (src && CROP_MAP[src.cropId]) {
        f.cropId = src.cropId;
        f.g = Math.max(0, Number(src.g) || 0);
        f.w = clamp(Math.floor(Number(src.w) || 0), 0, WATER_LIMIT);
        f.pest = !!src.pest;
        f.t = Math.floor(Number(src.t) || 0);
      }
      out.push(f);
    }
    return out;
  }

  function normalizeState(raw) {
    var s = freshState();
    if (!raw || typeof raw !== 'object') return s;
    if (typeof raw.gold === 'number') s.gold = clamp(Math.floor(raw.gold), 0, 99999999);
    if (typeof raw.paceMul === 'number') {
      s.paceMul = clamp(Math.round(raw.paceMul * 100) / 100, PACE_MIN, PACE_MAX);
    } else if (raw.pace === 'chill') {
      s.paceMul = 0.6;
    } else if (raw.pace === 'grind') {
      s.paceMul = 1.45;
    }
    if (raw.lang === 'auto' || raw.lang === 'zh-CN' || raw.lang === 'zh-TW' || raw.lang === 'en-US') s.lang = raw.lang;
    if (typeof raw.plotsUnlocked === 'number') {
      s.plotsUnlocked = clamp(Math.floor(raw.plotsUnlocked), FREE_PLOTS, FIELD_COUNT);
    }
    if (typeof raw.page === 'number') s.page = clamp(Math.floor(raw.page), 0, Math.ceil(FIELD_COUNT / PAGE_SIZE) - 1);
    if (s.page > 0 && s.plotsUnlocked < s.page * PAGE_SIZE) s.page = 0;
    s.bag = sanitizeBag(raw.bag);
    s.stock = sanitizeBag(raw.stock);
    s.autoSell = !!raw.autoSell;
    s.fields = sanitizeFields(raw.fields);
    /* 未解锁的地块不允许带作物（旧存档/异常数据兜底） */
    for (var i = s.plotsUnlocked; i < FIELD_COUNT; i++) s.fields[i] = emptyField();
    if (typeof raw.harvested === 'number') s.harvested = clamp(Math.floor(raw.harvested), 0, 9999999);
    if (typeof raw.earned === 'number') s.earned = clamp(Math.floor(raw.earned), 0, 999999999);
    if (typeof raw.lastKeys === 'number') s.lastKeys = Math.max(0, Math.floor(raw.lastKeys));
    if (typeof raw.lastDate === 'string') s.lastDate = raw.lastDate;
    if (typeof raw.startedAt === 'number' && raw.startedAt > 0) s.startedAt = raw.startedAt;
    return s;
  }

  function serialize() {
    return {
      v: 1,
      gold: state.gold,
      paceMul: state.paceMul,
      lang: state.lang,
      plotsUnlocked: state.plotsUnlocked,
      page: state.page,
      bag: state.bag,
      stock: state.stock,
      autoSell: !!state.autoSell,
      fields: state.fields.map(function (f) {
        return {
          cropId: f.cropId,
          g: Math.round(f.g * 10) / 10,
          w: f.w,
          pest: f.pest,
          t: f.t
        };
      }),
      harvested: state.harvested,
      earned: state.earned,
      lastKeys: state.lastKeys,
      lastDate: state.lastDate,
      startedAt: state.startedAt
    };
  }

  function saveSoon() {
    if (!storageApi) return;
    if (state.saveTimer) clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(function () {
      persist();
    }, 600);
  }

  function persist() {
    if (!storageApi) return;
    var payload = serialize();
    try {
      if (JSON.stringify(payload).length > SAVE_BUDGET) return;
    } catch (err) {
      return;
    }
    try {
      var p = storageApi.set(SAVE_KEY, payload);
      if (p && typeof p.catch === 'function') p.catch(function () {});
    } catch (err2) {
      /* 存储失败不阻断游戏 */
    }
  }

  function loadState() {
    if (!storageApi || typeof storageApi.get !== 'function') return Promise.resolve();
    return Promise.resolve(storageApi.get(SAVE_KEY)).then(function (raw) {
      if (!raw) return;
      state = normalizeState(raw);
      state.todayKeys = 0;
      state.sheet = '';
      state.plantIndex = -1;
      state.bagTab = 'seeds';
      state.toastTimer = null;
      state.saveTimer = null;
      state.resetArm = 0;
      state.busy = false;
    }).catch(function () {});
  }

  /* ----------------------------------------------------------
   * 4. 生长引擎
   * -------------------------------------------------------- */

  function isGrowing(f) {
    if (!f || !f.cropId) return false;
    return f.g < needOf(CROP_MAP[f.cropId]);
  }

  function countGrowing() {
    var n = 0;
    for (var i = 0; i < state.fields.length; i++) {
      if (isGrowing(state.fields[i])) n++;
    }
    return n;
  }

  function countMature() {
    var n = 0;
    for (var i = 0; i < state.fields.length; i++) {
      var f = state.fields[i];
      if (f.cropId && f.g >= needOf(CROP_MAP[f.cropId])) n++;
    }
    return n;
  }

  /* 把 n 次键入按剩余容量比例灌给所有生长中的田 */
  function feedFarm(delta) {
    if (!delta || delta <= 0) return false;
    var active = [];
    var capTotal = 0;
    for (var i = 0; i < state.fields.length; i++) {
      var f = state.fields[i];
      if (!f.cropId || f.pest) continue;
      var crop = CROP_MAP[f.cropId];
      var need = needOf(crop);
      if (f.g >= need) continue;
      var cap = need - f.g;
      active.push({ f: f, cap: cap, need: need });
      capTotal += cap;
    }
    if (!active.length) return false;

    var newlyRipe = [];
    if (delta >= capTotal) {
      for (var a = 0; a < active.length; a++) {
        active[a].f.g = active[a].need;
        newlyRipe.push(active[a].f);
      }
    } else {
      for (var b = 0; b < active.length; b++) {
        var item = active[b];
        var add = (delta * item.cap) / capTotal;
        item.f.g = Math.min(item.need, item.f.g + add);
        if (item.f.g >= item.need) newlyRipe.push(item.f);
      }
    }

    if (newlyRipe.length) {
      var first = newlyRipe[0];
      toast(pack('matureTip', { name: cropName(CROP_MAP[first.cropId]) }));
      catSay(pack('catTalk')[2] || '');
    }
    return true;
  }

  function maybeSpawnPest() {
    var hasPest = false;
    for (var i = 0; i < state.fields.length; i++) {
      if (state.fields[i].pest) hasPest = true;
    }
    if (hasPest) return;
    if (Math.random() > 0.006) return;
    var candidates = [];
    for (var j = 0; j < state.fields.length; j++) {
      var f = state.fields[j];
      if (!f.cropId || f.pest) continue;
      var need = needOf(CROP_MAP[f.cropId]);
      if (f.g < need * 0.08 || f.g >= need) continue;
      candidates.push(f);
    }
    if (!candidates.length) return;
    var pick = candidates[Math.floor(Math.random() * candidates.length)];
    pick.pest = true;
    toast(pack('pestSpawn'));
    saveSoon();
  }

  /* 把宿主给的今日总数换算成增量 */
  function applyDay(day) {
    if (!day || state.busy) return false;
    var total = Math.max(0, Math.floor(Number(day.totalKeys) || 0));
    state.todayKeys = total;
    var today = typeof day.date === 'string' && day.date ? day.date : todayIso();

    /* 首次使用只记录基准，不把「安装前」的历史键入一次性灌进田里 */
    if (!state.lastDate) {
      state.lastDate = today;
      state.lastKeys = total;
      return false;
    }

    if (state.lastDate !== today) {
      state.lastDate = today;
      state.lastKeys = 0;
    }
    if (total < state.lastKeys) state.lastKeys = total;

    var delta = total - state.lastKeys;
    if (delta <= 0) {
      state.lastKeys = total;
      return false;
    }
    state.lastKeys = total;

    var grew = feedFarm(delta);
    if (grew) maybeSpawnPest();
    saveSoon();
    return grew;
  }

  function refreshDay() {
    var ks = window.KuroSkill;
    if (!ks || !ks.activity || typeof ks.activity.getDay !== 'function') return Promise.resolve(false);
    state.busy = true;
    return Promise.resolve(ks.activity.getDay(todayIso()))
      .then(function (day) {
        state.busy = false;
        var grew = applyDay(day);
        render();
        return grew;
      })
      .catch(function () {
        state.busy = false;
        return false;
      });
  }

  /* ----------------------------------------------------------
   * 5. 农事操作
   * -------------------------------------------------------- */

  function tierUnlocked(tier) {
    return state.harvested >= tier.unlock;
  }

  function tierOf(crop) {
    return TIERS[crop.tier - 1];
  }

  function bagCount() {
    var n = 0;
    Object.keys(state.bag).forEach(function (k) {
      n += state.bag[k] || 0;
    });
    return n;
  }

  function stockCount() {
    var n = 0;
    Object.keys(state.stock).forEach(function (k) {
      n += state.stock[k] || 0;
    });
    return n;
  }

  function stockValue() {
    var n = 0;
    Object.keys(state.stock).forEach(function (k) {
      var crop = CROP_MAP[k];
      if (crop) n += sellValue(crop) * (state.stock[k] || 0);
    });
    return n;
  }

  function addStock(cropId, n) {
    if (!CROP_MAP[cropId]) return;
    state.stock[cropId] = (state.stock[cropId] || 0) + (n || 1);
  }

  function sellStock(cropId) {
    var crop = CROP_MAP[cropId];
    var n = state.stock[cropId] || 0;
    if (!crop || n <= 0) return 0;
    var value = sellValue(crop);
    state.stock[cropId] = n - 1;
    if (state.stock[cropId] <= 0) delete state.stock[cropId];
    state.gold += value;
    state.earned += value;
    toast(pack('soldToast', { name: cropName(crop), n: 1, gold: value }));
    saveSoon();
    render();
    return value;
  }

  function sellAllStock() {
    var total = 0;
    var count = 0;
    Object.keys(state.stock).forEach(function (id) {
      var crop = CROP_MAP[id];
      var n = state.stock[id] || 0;
      if (!crop || n <= 0) return;
      total += sellValue(crop) * n;
      count += n;
      delete state.stock[id];
    });
    if (!count) {
      toast(pack('stockEmpty'));
      return;
    }
    state.gold += total;
    state.earned += total;
    toast(pack('soldAllToast', { n: total }));
    saveSoon();
    render();
  }

  function setSellMode(auto) {
    auto = !!auto;
    if (state.autoSell === auto) return;
    state.autoSell = auto;
    toast(pack(auto ? 'autoSellOn' : 'autoSellOff'));
    saveSoon();
    render();
  }

  function buySeed(cropId) {
    var crop = CROP_MAP[cropId];
    if (!crop) return;
    if (!tierUnlocked(tierOf(crop))) {
      toast(pack('lockedHint', { n: tierOf(crop).unlock, tier: tierName(tierOf(crop)) }));
      return;
    }
    if (state.gold < crop.seed) {
      toast(pack('notEnoughGold'));
      return;
    }
    state.gold -= crop.seed;
    state.bag[cropId] = (state.bag[cropId] || 0) + 1;
    toast(pack('bought', { name: cropName(crop) }));
    saveSoon();
    render();
  }

  function plantSeed(index, cropId) {
    var crop = CROP_MAP[cropId];
    var f = state.fields[index];
    if (!crop || !f || f.cropId) return;
    if (!state.bag[cropId] || state.bag[cropId] <= 0) return;
    state.bag[cropId] -= 1;
    if (state.bag[cropId] <= 0) delete state.bag[cropId];
    state.fields[index] = { cropId: cropId, g: 0, w: 0, pest: false, t: Date.now() };
    closeSheet();
    toast(pack('planted', { name: cropName(crop) }));
    catSay(pack('catTalk')[1] || '');
    saveSoon();
    render();
  }

  function spawnWaterFx(index) {
    var layer = $('fly-layer');
    var app = $('app');
    var plot = document.querySelector('.plot[data-index="' + index + '"]');
    if (!layer || !app || !plot) return;
    var pr = plot.getBoundingClientRect();
    var ar = app.getBoundingClientRect();
    var wrap = document.createElement('div');
    wrap.className = 'fx-water';
    wrap.style.left = Math.round(pr.left - ar.left + pr.width / 2) + 'px';
    wrap.style.top = Math.round(pr.top - ar.top + 16) + 'px';
    var html = '';
    for (var i = 0; i < 5; i++) {
      html += '<i class="fx-drop" style="--dx:' + ((i - 2) * 13) + 'px;animation-delay:' + (i * 0.055).toFixed(2) + 's"></i>';
    }
    html += '<i class="fx-ring" style="animation-delay:.12s"></i>' +
      '<i class="fx-ring fx-ring-b" style="animation-delay:.27s"></i>';
    wrap.innerHTML = html;
    layer.appendChild(wrap);
    setTimeout(function () {
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
    }, 1050);
  }

  function spawnPestFx(index) {
    var layer = $('fly-layer');
    var app = $('app');
    var plot = document.querySelector('.plot[data-index="' + index + '"]');
    if (!layer || !app || !plot) return;
    var btn = plot.querySelector('.pest-btn');
    var r = btn ? btn.getBoundingClientRect() : plot.getBoundingClientRect();
    var ar = app.getBoundingClientRect();
    var el = document.createElement('span');
    el.className = 'fx-bug';
    el.textContent = '🐛';
    el.style.left = Math.round(r.left - ar.left + r.width / 2 - 13) + 'px';
    el.style.top = Math.round(r.top - ar.top - 8) + 'px';
    layer.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 1150);
  }

  function waterField(index) {
    var f = state.fields[index];
    if (!f || !f.cropId) return;
    var crop = CROP_MAP[f.cropId];
    var need = needOf(crop);
    if (f.g >= need) {
      toast(pack('matureTip', { name: cropName(crop) }));
      return;
    }
    if (f.pest) {
      toast(pack('pestFirst'));
      return;
    }
    if (f.w >= WATER_LIMIT) {
      toast(pack('waterFull'));
      return;
    }
    /* 浇水免费，每茬最多 3 次，只作为「照顾作物」的轻互动，避免出现花钱买亏的陷阱 */
    f.w += 1;
    f.g = Math.min(need, f.g + need * WATER_RATIO);
    spawnWaterFx(index);
    if (f.g >= need) {
      toast(pack('matureTip', { name: cropName(crop) }));
    } else {
      toast(pack('waterDone', { name: cropName(crop) }));
    }
    saveSoon();
    render();
  }

  function catchPest(index) {
    var f = state.fields[index];
    if (!f || !f.pest) return;
    spawnPestFx(index);
    f.pest = false;
    toast(pack('pestCaught'));
    saveSoon();
    render();
  }

  function harvest(index, fromBatch) {
    var f = state.fields[index];
    if (!f || !f.cropId) return 0;
    var crop = CROP_MAP[f.cropId];
    var need = needOf(crop);
    if (f.g < need) {
      toast(pack('growingTip', { n: formatNum(Math.ceil(need - f.g)) }));
      return 0;
    }
    var value = sellValue(crop);
    state.harvested += 1;
    state.fields[index] = emptyField();

    if (state.autoSell) {
      state.gold += value;
      state.earned += value;
      if (!fromBatch) {
        var el = document.querySelector('.plot[data-index="' + index + '"]');
        if (el) {
          var appEl = $('app');
          var ar = appEl ? appEl.getBoundingClientRect() : null;
          var r = el.getBoundingClientRect();
          if (ar) flyCoins(r.left - ar.left + r.width / 2 - 18, r.top - ar.top + 10, value);
        }
        toast(pack('harvestedToast', { name: cropName(crop), lb: crop.lb, n: value }));
        catSay(pack('catTalk')[4] || '');
      }
      saveSoon();
      return value;
    }

    addStock(crop.id, 1);
    if (!fromBatch) {
      toast(pack('storedToast', { name: cropName(crop), lb: crop.lb }));
      catSay(pack('catTalk')[2] || '');
    }
    saveSoon();
    return 0;
  }

  function harvestAll() {
    var total = 0;
    var count = 0;
    for (var i = 0; i < state.fields.length; i++) {
      if (!state.fields[i].cropId) continue;
      var crop = CROP_MAP[state.fields[i].cropId];
      if (state.fields[i].g >= needOf(crop)) {
        total += harvest(i, true);
        count++;
      }
    }
    if (!count) return;
    toast(state.autoSell
      ? pack('harvestedAll', { n: total })
      : pack('harvestedAllStock', { n: count }));
    render();
  }

  /* 用金币解锁下一块地：必须按顺序，第 4 块起收费 */
  function unlockPlot(index) {
    if (index !== state.plotsUnlocked) {
      toast(pack('unlockOrder', { n: state.plotsUnlocked + 1 }));
      return;
    }
    var cost = PLOT_COSTS[index] || 0;
    if (state.gold < cost) {
      toast(pack('unlockNeedGold', { n: formatNum(cost - state.gold) }));
      return;
    }
    state.gold -= cost;
    state.plotsUnlocked = Math.min(FIELD_COUNT, index + 1);
    /* 解锁的是下一页第一块时自动翻页，省得再点一次 */
    var nextPage = Math.floor(index / PAGE_SIZE);
    if (nextPage !== state.page) state.page = nextPage;
    toast(pack('unlockDone', { n: index + 1 }));
    catSay(pack('catTalk')[1] || '');
    saveSoon();
    render();
  }

  /* 滑块换档：按「当前进度百分比」等比换算已投入键数。
   * 50% 的番茄拖到任何倍率都还是 50%，既不会被瞬间催熟，也不会倒退。 */
  function scaleFieldProgress(nextMul) {
    var prev = state.paceMul || 1;
    if (nextMul === prev) return;
    var ratio = nextMul / prev;
    for (var i = 0; i < state.fields.length; i++) {
      var f = state.fields[i];
      if (!f.cropId) continue;
      f.g = Math.round(f.g * ratio * 10) / 10;
    }
    state.paceMul = nextMul;
  }

  /* 拖动中：只刷新数值与田地，不重建设置面板（否则滑块会丢焦点） */
  function setPacePreview(mul) {
    var next = clamp(Math.round(mul / PACE_STEP) * PACE_STEP, PACE_MIN, PACE_MAX);
    next = Math.round(next * 100) / 100;
    if (next === state.paceMul) return;
    scaleFieldProgress(next);
    var now = $('pace-value');
    if (now) now.textContent = next.toFixed(2) + '×';
    var sliderVal = $('pace-now');
    if (sliderVal) sliderVal.textContent = next.toFixed(2) + '×';
    renderFields();
    renderHud();
  }

  /* 松手后：落盘并整体刷新（含动态生成的设置面板） */
  function commitPace(mul) {
    setPacePreview(mul);
    saveSoon();
    render();
  }

  /* 语言切换：宿主给的是系统语言，若与客户端界面不一致，用户可在这里强制指定 */
  function setLang(lang) {
    var allowed = { 'auto': 1, 'zh-CN': 1, 'zh-TW': 1, 'en-US': 1 };
    if (!allowed[lang] || state.lang === lang) return;
    state.lang = lang;
    LOCALE = pickLocale(HOST_LOCALE);
    IS_EN = LOCALE === 'en-US';
    applyLocale();
    render();
    saveSoon();
    toast(pack('language') + ' · ' +
      pack(lang === 'auto' ? 'langAuto' : lang === 'zh-CN' ? 'langZh' : lang === 'zh-TW' ? 'langZhTw' : 'langEn'));
  }

  function resetFarm() {
    var now = Date.now();
    if (now - state.resetArm > 3200) {
      state.resetArm = now;
      toast(pack('resetConfirm'));
      return;
    }
    state.resetArm = 0;
    var keepKeys = state.lastKeys;
    var keepDate = state.lastDate;
    var keepPetName = state.petName;
    var keepPetBreed = state.petBreed;
    var keepPetImg = state.petImg;
    state = freshState();
    state.lastKeys = keepKeys;
    state.lastDate = keepDate;
    state.todayKeys = keepKeys;
    state.petName = keepPetName;
    state.petBreed = keepPetBreed;
    state.petImg = keepPetImg;
    state.sheet = '';
    state.plantIndex = -1;
    state.bagTab = 'seeds';
    state.resetArm = 0;
    state.busy = false;
    persist();
    closeSheet();
    render();
    toast(pack('resetDone'));
  }

  /* ----------------------------------------------------------
   * 6. 渲染
   * -------------------------------------------------------- */

  function levelOf() {
    return clamp(1 + Math.floor(state.harvested / 5), 1, 99);
  }

  function plotStatus(f) {
    if (!f.cropId) return '';
    var crop = CROP_MAP[f.cropId];
    var need = needOf(crop);
    if (f.pest) return 'pest';
    if (f.g >= need) return 'mature';
    return 'growing';
  }

  function lockedPlotHtml(i) {
    var cost = PLOT_COSTS[i] || 0;
    var isNext = i === state.plotsUnlocked;
    var affordable = state.gold >= cost;
    var html = '<div class="plot is-locked" data-lock="' + i + '">';
    html += '<div class="plot-head"><span class="plot-no">' + pack('plotNo', { n: i + 1 }) + '</span>';
    html += '<span class="plot-badge badge-locked">' + pack('lockedPlot') + '</span></div>';
    html += '<div class="plot-locked"><span class="lock-icon" aria-hidden="true">🔒</span>';
    if (isNext) {
      html += '<button type="button" class="unlock-btn' + (affordable ? '' : ' is-disabled') + '" data-unlock="' + i + '">' +
        pack('unlock') + ' ' + formatNum(cost) + ' G</button>';
    } else {
      html += '<span class="unlock-hint">' + pack('unlockOrder', { n: state.plotsUnlocked + 1 }) + '</span>';
    }
    html += '</div></div>';
    return html;
  }

  function renderPageTabs() {
    var box = $('page-tabs');
    if (!box) return;
    var pages = Math.ceil(FIELD_COUNT / PAGE_SIZE);
    var html = '';
    for (var p = 0; p < pages; p++) {
      var firstIndex = p * PAGE_SIZE;
      var reachable = p === 0 || state.plotsUnlocked >= firstIndex;
      html += '<button type="button" class="page-tab' + (state.page === p ? ' is-active' : '') +
        (reachable ? '' : ' is-locked') +
        '" data-page="' + p + '" title="' + pack('pageLabel', { n: p + 1 }) + '">' +
        (reachable ? '' : '🔒 ') + pack('pageLabel', { n: p + 1 }) + '</button>';
    }
    box.innerHTML = html;
  }

  function renderFields() {
    var grid = $('field-grid');
    if (!grid) return;
    renderPageTabs();
    var html = '';
    var start = state.page * PAGE_SIZE;
    var end = Math.min(start + PAGE_SIZE, FIELD_COUNT);
    for (var i = start; i < end; i++) {
      if (i >= state.plotsUnlocked) {
        html += lockedPlotHtml(i);
        continue;
      }
      var f = state.fields[i] || emptyField();
      var status = plotStatus(f);
      var cls = 'plot';
      var crop = f.cropId ? CROP_MAP[f.cropId] : null;
      if (!crop) cls += ' is-empty';
      if (status === 'growing') cls += ' is-growing';
      if (status === 'mature') cls += ' is-mature';
      if (status === 'pest') cls += ' is-pest';

      html += '<div class="' + cls + '" data-index="' + i + '" role="button" tabindex="0">';
      html += '<div class="plot-head"><span class="plot-no">' + pack('plotNo', { n: i + 1 }) + '</span>';
      if (crop) {
        var badge = pack('statusSprout');
        if (status === 'mature') badge = pack('statusMature');
        else if (status === 'pest') badge = pack('statusPest');
        else if (f.g > needOf(crop) * 0.35) badge = pack('statusGrowing');
        html += '<span class="plot-badge">' + badge + '</span>';
      } else {
        html += '<span class="plot-badge badge-empty">' + pack('empty') + '</span>';
      }
      html += '</div>';

      if (!crop) {
        html += '<div class="plot-empty"><span class="plot-plus">＋</span><small>' + pack('emptyHint') + '</small></div>';
      } else {
        var need = needOf(crop);
        var pct = clamp(Math.round((f.g / need) * 100), 0, 100);
        html += '<div class="plot-body">';
        html += '<div class="plot-crop">' + cropIconHtml(crop, f.g / need, status === 'mature') + '</div>';
        html += '<div class="plot-info">';
        html += '<div class="plot-name">' + cropName(crop) + '<small>' + crop.lb + (LOCALE.indexOf('zh') === 0 ? ' 斤' : ' lb') + '</small></div>';
        html += '<span class="plot-bar"><i style="width:' + pct + '%"></i></span>';
        html += '<div class="plot-meta">';
        if (status === 'mature') {
          var unit = LOCALE.indexOf('zh') === 0 ? '斤' : 'lb';
          html += '<span>' + crop.lb + ' ' + unit + ' × ' + crop.price + ' G</span>';
        } else if (status === 'pest') {
          html += '<b>' + pack('paused') + '</b>';
          html += '<span>' + pct + '%</span>';
        } else {
          html += '<span>' + pct + '%</span>';
          html += '<span>' + pack('keysLeft', { n: formatNum(Math.ceil(need - f.g)) }) + '</span>';
        }
        html += '</div></div></div>';
        if (status === 'mature') {
          html += '<button type="button" class="harvest-btn" data-harvest="' + i + '">' +
            (state.autoSell ? pack('harvestSell', { n: sellValue(crop) }) : pack('harvestStore')) + '</button>';
        } else if (status === 'pest') {
          html += '<button type="button" class="pest-btn" data-pest="' + i + '" title="catch">🐛</button>';
        } else {
          var disabled = f.w >= WATER_LIMIT;
          html += '<button type="button" class="water-btn' + (disabled ? ' is-disabled' : '') + '" data-water="' + i + '">💧 ' + pack('water') + '</button>';
        }
      }
      html += '</div>';
    }
    grid.innerHTML = html;
  }

  function renderHud() {
    var goldEl = $('gold-val');
    if (goldEl) goldEl.textContent = formatNum(state.gold);
    var today = $('today-keys');
    if (today) today.textContent = formatNum(state.todayKeys);
    var growing = $('growing-count');
    if (growing) growing.textContent = String(countGrowing());
    var hc = $('harvest-count');
    if (hc) hc.textContent = String(state.harvested);
    var earned = $('gold-earned');
    if (earned) earned.textContent = formatNum(state.earned);
    var lvl = $('farm-level');
    if (lvl) lvl.textContent = 'Lv.' + levelOf();
    var bag = $('bag-count');
    if (bag) bag.textContent = String(bagCount() + stockCount());

    var all = $('btn-harvest-all');
    if (all) {
      var ripe = countMature();
      setHidden(all, false);
      all.disabled = ripe === 0;
      all.classList.toggle('is-disabled', ripe === 0);
    }

    var paceVal = $('pace-value');
    if (paceVal) paceVal.textContent = state.paceMul.toFixed(2) + '×';
  }

  var BREED_NAMES = {
    black: ['小黑猫', 'Black cat'],
    white: ['白猫', 'White cat'],
    orange: ['橘猫', 'Ginger cat'],
    ginger: ['橘猫', 'Ginger cat'],
    gray: ['灰猫', 'Gray cat'],
    grey: ['灰猫', 'Gray cat'],
    calico: ['三花', 'Calico'],
    tuxedo: ['奶牛猫', 'Tuxedo'],
    siamese: ['暹罗', 'Siamese'],
    cream: ['奶油猫', 'Cream cat'],
    brown: ['棕猫', 'Brown cat']
  };

  function breedLabel() {
    var raw = String(state.petBreed || '').toLowerCase();
    var hit = BREED_NAMES[raw];
    if (hit) return LOCALE.indexOf('zh') === 0 ? hit[0] : hit[1];
    if (!raw) return IS_EN ? 'KuroCat' : '小黑猫';
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }

  function renderPet() {
    var img = $('pet-img');
    var fb = $('pet-fallback');
    var nameEl = $('pet-name');
    var breedEl = $('pet-breed');
    if (nameEl) nameEl.textContent = state.petName || 'KuroCat';
    if (breedEl) breedEl.textContent = breedLabel();

    var walkImg = $('cat-walk-img');
    var walkSvg = $('cat-walk-svg');

    if (img && state.petImg) {
      img.src = state.petImg;
      setHidden(img, false);
      setHidden(fb, true);
      if (walkImg) {
        walkImg.src = state.petImg;
        setHidden(walkImg, false);
      }
      setHidden(walkSvg, true);
    } else {
      setHidden(img, true);
      setHidden(fb, false);
      setHidden(walkImg, true);
      setHidden(walkSvg, false);
    }
  }

  function render() {
    renderHud();
    renderFields();
    renderPet();
    if (state.sheet) renderSheet();
  }

  /* ----------------------------------------------------------
   * 7. 抽屉：商店 / 背包 / 种植 / 设置 / 收成卡
   * -------------------------------------------------------- */

  function openSheet(mode, index) {
    state.sheet = mode;
    state.plantIndex = typeof index === 'number' ? index : -1;
    var sheet = $('sheet');
    if (!sheet) return;
    setHidden(sheet, false);
    renderSheet();
  }

  function closeSheet() {
    var sheet = $('sheet');
    if (sheet) setHidden(sheet, true);
    state.sheet = '';
    state.plantIndex = -1;
    state.cardDataUrl = '';
  }

  function setSheetTitle(text) {
    var el = $('sheet-title');
    if (el) el.textContent = text;
    var gold = $('sheet-gold');
    if (gold) gold.textContent = '🪙 ' + formatNum(state.gold);
  }

  function renderSheet() {
    var body = $('sheet-body');
    var tabs = $('tier-tabs');
    if (!body || !tabs) return;
    if (state.sheet === 'shop') {
      setSheetTitle(pack('shopTitle'));
      renderShopTabs(tabs);
      renderShop(body);
    } else if (state.sheet === 'bag') {
      setSheetTitle(pack('bagTitle'));
      tabs.innerHTML = '';
      renderBag(body);
    } else if (state.sheet === 'plant') {
      setSheetTitle(pack('plantTitle', { n: state.plantIndex + 1 }));
      tabs.innerHTML = '';
      renderPlantList(body);
    } else if (state.sheet === 'settings') {
      setSheetTitle(pack('settingsTitle'));
      tabs.innerHTML = '';
      renderSettings(body);
    } else if (state.sheet === 'card') {
      setSheetTitle(pack('cardTitle'));
      tabs.innerHTML = '';
      renderCard(body);
    }
  }

  function renderShopTabs(tabs) {
    var html = '';
    for (var i = 0; i < TIERS.length; i++) {
      var tier = TIERS[i];
      var locked = !tierUnlocked(tier);
      var label = locked
        ? tierName(tier) + ' ' + Math.min(state.harvested, tier.unlock) + '/' + tier.unlock
        : tierName(tier);
      html += '<button type="button" class="tier-tab' +
        (state.shopTier === tier.id ? ' is-active' : '') +
        (locked ? ' is-locked' : '') +
        '" data-tier="' + tier.id + '"' +
        (locked ? ' title="' + pack('lockedHint', { n: tier.unlock, tier: tierName(tier) }) + '"' : '') +
        '>' + label + '</button>';
    }
    tabs.innerHTML = html;
  }

  function renderShop(body) {
    var tier = TIERS[(state.shopTier || 1) - 1] || TIERS[0];
    if (!tierUnlocked(tier)) {
      body.innerHTML = '<div class="empty-hint">' + pack('lockedHint', { n: tier.unlock, tier: tierName(tier) }) + '</div>';
      return;
    }
    var html = '';
    for (var i = 0; i < CROPS.length; i++) {
      var c = CROPS[i];
      if (c.tier !== tier.id) continue;
      var disabled = state.gold < c.seed;
      var net = sellValue(c) - c.seed;
      html += '<div class="shop-row">';
      html += '<span class="shop-emoji">' + c.emoji + '</span>';
      html += '<div class="shop-info">';
      html += '<div class="shop-name">' + cropName(c) + '<small>' + tierName(tier) + '</small></div>';
      html += '<div class="shop-meta">' +
        '🌱 ' + c.seed + ' G · ' + c.lb + (LOCALE.indexOf('zh') === 0 ? ' 斤' : ' lb') +
        ' · ' + c.price + ' G/' + (LOCALE.indexOf('zh') === 0 ? '斤' : 'lb') +
        ' · <span class="net">' + pack('net', { n: net }) + '</span><br>' +
        pack('needKeys', { n: needOf(c) }) +
        '</div>';
      html += '</div>';
      html += '<button type="button" class="buy-btn' + (disabled ? ' is-disabled' : '') + '" data-buy="' + c.id + '">' + pack('buy') + '</button>';
      html += '</div>';
    }
    body.innerHTML = html || '<div class="empty-hint">' + pack('empty') + '</div>';
  }

  function sellModeButtons() {
    return '<div class="sell-mode">' +
      '<button type="button" class="sell-mode-btn' + (state.autoSell ? '' : ' is-active') + '" data-sellmode="manual">' + pack('manualSell') + '</button>' +
      '<button type="button" class="sell-mode-btn' + (state.autoSell ? ' is-active' : '') + '" data-sellmode="auto">' + pack('autoSell') + '</button>' +
      '</div>';
  }

  function renderStock() {
    var ids = [];
    for (var i = 0; i < CROPS.length; i++) {
      if (state.stock[CROPS[i].id] > 0) ids.push(CROPS[i].id);
    }
    var html = '<div class="stock-head">' + sellModeButtons() + '</div>';
    html += '<div class="stock-hint">' + pack('stockHint') + '</div>';
    if (!ids.length) {
      return html + '<div class="empty-hint">' + pack('stockEmpty') + '</div>';
    }
    html += '<div class="stock-list">';
    for (var k = 0; k < ids.length; k++) {
      var c = CROP_MAP[ids[k]];
      var n = state.stock[c.id];
      var unit = sellValue(c);
      html += '<div class="stock-row">';
      html += '<span class="shop-emoji">' + c.emoji + '</span>';
      html += '<div class="stock-info">';
      html += '<div class="stock-name">' + cropName(c) + '<small>' + pack('stockUnit', { lb: c.lb }) + '</small></div>';
      html += '<div class="stock-meta">' + pack('stockMeta', { n: formatNum(n), gold: formatNum(unit * n) }) + '</div>';
      html += '</div>';
      html += '<button type="button" class="sell-btn" data-sell="' + c.id + '">' +
        pack('sellOne') + ' +' + formatNum(unit) + ' G</button>';
      html += '</div>';
    }
    html += '</div>';
    html += '<button type="button" class="sell-all-btn" data-sellall="1">' +
      pack('sellAllValue', { n: formatNum(stockValue()) }) + '</button>';
    return html;
  }

  function renderBag(body) {
    if (state.bagTab !== 'stock') state.bagTab = 'seeds';
    var seedTotal = bagCount();
    var inStock = stockCount();
    var html = '<div class="bag-tabs">' +
      '<button type="button" class="bag-tab' + (state.bagTab === 'seeds' ? ' is-active' : '') + '" data-bagtab="seeds">🌱 ' +
      pack('seedsTab') + ' <b>' + seedTotal + '</b></button>' +
      '<button type="button" class="bag-tab' + (state.bagTab === 'stock' ? ' is-active' : '') + '" data-bagtab="stock">📦 ' +
      pack('stockTab') + ' <b>' + inStock + '</b></button>' +
      '</div>';

    if (state.bagTab === 'stock') {
      body.innerHTML = html + renderStock();
      return;
    }

    var ids = Object.keys(state.bag).filter(function (id) {
      return CROP_MAP[id] && state.bag[id] > 0;
    });
    if (!ids.length) {
      body.innerHTML = html + '<div class="empty-hint">' + pack('bagEmpty') + '</div>';
      return;
    }
    html += '<div class="bag-grid">';
    for (var i = 0; i < ids.length; i++) {
      var c = CROP_MAP[ids[i]];
      html += '<div class="bag-chip"><span class="bag-emoji">' + c.emoji + '</span>' +
        '<span>' + cropName(c) + '</span><b>×' + state.bag[ids[i]] + '</b></div>';
    }
    html += '</div>';
    html += '<div class="empty-hint">' + pack('emptyHint') + '</div>';
    body.innerHTML = html;
  }

  function renderPlantList(body) {
    var index = state.plantIndex;
    var f = state.fields[index];
    if (!f || f.cropId) {
      body.innerHTML = '<div class="empty-hint">' + pack('emptyHint') + '</div>';
      return;
    }
    var ids = Object.keys(state.bag).filter(function (id) {
      return CROP_MAP[id] && state.bag[id] > 0 && tierUnlocked(tierOf(CROP_MAP[id]));
    });
    if (!ids.length) {
      body.innerHTML = '<div class="empty-hint">' + pack('noSeeds') + '</div>';
      return;
    }
    var html = '';
    for (var i = 0; i < ids.length; i++) {
      var c = CROP_MAP[ids[i]];
      html += '<button type="button" class="plant-row" data-plant="' + c.id + '">';
      html += '<span class="shop-emoji">' + c.emoji + '</span>';
      html += '<span class="plant-main">';
      html += '<span class="plant-title">' + cropName(c) + ' ×' + state.bag[ids[i]] + '</span>';
      html += '<span class="plant-sub">' + pack('needKeys', { n: needOf(c) }) + ' · ' + pack('sellFor', { n: sellValue(c) }) + '</span>';
      html += '</span>';
      html += '<span class="plant-go">' + pack('plant') + '</span>';
      html += '</button>';
    }
    body.innerHTML = html;
  }

  function renderSettings(body) {
    var langHtml = '';
    [['auto', 'langAuto'], ['zh-CN', 'langZh'], ['zh-TW', 'langZhTw'], ['en-US', 'langEn']].forEach(function (pair) {
      langHtml += '<button type="button" class="tier-tab' + (state.lang === pair[0] ? ' is-active' : '') +
        '" data-lang="' + pair[0] + '">' + pack(pair[1]) + '</button>';
    });
    var paceNow = state.paceMul.toFixed(2) + '×';
    var html = '';

    html += '<div class="setting-block">';
    html += '<div class="setting-title">🌏 ' + pack('language') + '</div>';
    html += '<div class="setting-actions" style="margin-top:0">' + langHtml + '</div>';
    html += '</div>';

    html += '<div class="setting-block">';
    html += '<div class="setting-title">📦 ' + pack('stockTitle') + '</div>';
    html += sellModeButtons();
    html += '<div class="setting-desc" style="margin-top:6px">' + pack('sellModeHint') + '</div>';
    html += '</div>';

    html += '<div class="setting-block">';
    html += '<div class="setting-title">🌾 ' + pack('paceTitle') +
      '<span class="pace-now" id="pace-now">' + paceNow + '</span></div>';
    html += '<input class="pace-slider" id="pace-slider" type="range" min="' + PACE_MIN + '" max="' + PACE_MAX +
      '" step="' + PACE_STEP + '" value="' + state.paceMul + '" aria-label="' + pack('paceTitle') + '">';
    html += '<div class="pace-scale"><span>' + pack('paceFast') + ' ' + PACE_MIN + '×</span>' +
      '<span>' + pack('paceStd') + ' 1×</span>' +
      '<span>' + pack('paceSlow') + ' ' + PACE_MAX + '×</span></div>';
    html += '<div class="setting-desc" style="margin-top:6px">' + pack('paceNote') + '</div>';
    html += '</div>';

    html += '<div class="setting-block">';
    html += '<div class="setting-title">⏰ ' + pack('reminderTitle') + '</div>';
    html += '<div class="setting-desc">' + pack('reminderDesc') + '</div>';
    html += '</div>';

    html += '<div class="setting-block">';
    html += '<div class="setting-title">🖼️ ' + pack('card') + '</div>';
    html += '<div class="setting-desc">' + pack('cardHint') + '</div>';
    html += '</div>';

    html += '<div class="setting-block">';
    html += '<div class="setting-actions" style="margin-top:0">';
    html += '<button type="button" class="setting-btn" data-source="1">' + pack('source') + '</button>';
    html += '<button type="button" class="setting-btn danger" data-reset="1">' + pack('reset') + '</button>';
    html += '</div>';
    html += '<div class="privacy-line"><span aria-hidden="true">🔒</span><span>' + pack('privacy') + '</span></div>';
    html += '<div class="privacy-line"><span aria-hidden="true">🐾</span><span>KCS-CAT-FARM · v' + VERSION + ' · MIT</span></div>';
    html += '</div>';
    body.innerHTML = html;
  }

  function renderCard(body) {
    var url = state.cardDataUrl || '';
    var html = '';
    html += '<div class="card-preview-wrap">';
    if (url) {
      html += '<img class="card-preview" src="' + url + '" alt="harvest card" />';
    } else {
      html += '<div class="empty-hint">' + pack('cardTitle') + '…</div>';
    }
    html += '</div>';
    html += '<div class="setting-actions">';
    html += '<button type="button" class="setting-btn" data-card-save="1">' + pack('save') + '</button>';
    html += '<button type="button" class="setting-btn" data-card-copy="1">' + pack('copy') + '</button>';
    html += '</div>';
    html += '<div class="privacy-line"><span aria-hidden="true">🔒</span><span>' + pack('privacy') + '</span></div>';
    body.innerHTML = html;
  }

  /* ----------------------------------------------------------
   * 8. 收成卡（Canvas 900×1200）
   * -------------------------------------------------------- */

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function () {
        reject(new Error('image'));
      };
      img.src = src;
    });
  }

  function buildCard() {
    var W = 900;
    var H = 1200;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    if (!ctx) return Promise.resolve('');

    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fdf7ea');
    bg.addColorStop(0.55, '#f7efdc');
    bg.addColorStop(1, '#e9f3d6');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(240, 181, 82, 0.16)';
    ctx.beginPath();
    ctx.arc(820, 120, 150, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3f3428';
    ctx.textAlign = 'center';
    ctx.font = '900 56px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(pack('title'), W / 2, 100);

    ctx.fillStyle = '#83705b';
    ctx.font = '700 26px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText((state.petName || 'KuroCat') + pack('farmSuffix') + ' · ' + todayIso(), W / 2, 146);

    ctx.fillStyle = '#b97a22';
    ctx.font = '900 72px "Segoe UI", "PingFang SC", sans-serif';
    ctx.fillText('🪙 ' + formatNum(state.gold) + ' G', W / 2, 262);

    ctx.fillStyle = '#5c4b39';
    ctx.font = '700 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(pack('statLine', {
      n: state.harvested,
      keys: formatNum(state.todayKeys),
      lv: levelOf()
    }), W / 2, 310);

    var cols = 4;
    var cardW = 196;
    var cardH = 136;
    var gap = 14;
    var gridX = Math.round((W - (cols * cardW + (cols - 1) * gap)) / 2);
    var gridY = 640;
    for (var i = 0; i < FIELD_COUNT; i++) {
      var f = state.fields[i];
      var col = i % cols;
      var row = Math.floor(i / cols);
      var x = gridX + col * (cardW + gap);
      var y = gridY + row * (cardH + gap);
      var locked = i >= state.plotsUnlocked;
      ctx.fillStyle = locked ? 'rgba(250, 244, 232, 0.9)' : 'rgba(255, 253, 247, 0.94)';
      ctx.strokeStyle = locked ? 'rgba(212, 189, 157, 0.55)' : 'rgba(212, 189, 157, 0.9)';
      ctx.lineWidth = 3;
      roundRect(ctx, x, y, cardW, cardH, 22);
      ctx.fill();
      ctx.stroke();

      var crop = f.cropId ? CROP_MAP[f.cropId] : null;
      ctx.textAlign = 'center';
      if (locked) {
        ctx.fillStyle = '#cbb79b';
        ctx.font = '600 46px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
        ctx.fillText('🔒', x + cardW / 2, y + 70);
        ctx.fillStyle = '#a99680';
        ctx.font = '700 20px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText(pack('lockedPlot'), x + cardW / 2, y + 112);
      } else if (crop) {
        ctx.font = '54px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
        ctx.fillText(crop.emoji, x + cardW / 2, y + 66);
        ctx.fillStyle = '#3f3428';
        ctx.font = '800 22px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText(cropName(crop), x + cardW / 2, y + 100);
        var need = needOf(crop);
        var pct = clamp(f.g / need, 0, 1);
        ctx.fillStyle = '#ece0ca';
        roundRect(ctx, x + 26, y + 114, cardW - 52, 12, 6);
        ctx.fill();
        ctx.fillStyle = pct >= 1 ? '#e9a83c' : '#5c9a4e';
        roundRect(ctx, x + 26, y + 114, Math.max(12, (cardW - 52) * pct), 12, 6);
        ctx.fill();
      } else {
        ctx.fillStyle = '#cbb79b';
        ctx.font = '600 40px "Segoe UI", sans-serif';
        ctx.fillText('＋', x + cardW / 2, y + 70);
        ctx.fillStyle = '#a99680';
        ctx.font = '700 20px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText(pack('empty'), x + cardW / 2, y + 106);
      }
    }

    function drawFooter() {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#83705b';
      ctx.font = '700 22px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(pack('totalEarned', { n: formatNum(state.earned) }), W / 2, 1112);
      ctx.fillStyle = '#a99680';
      ctx.font = '600 20px "Segoe UI", "PingFang SC", sans-serif';
      ctx.fillText('KuroCat · KCS-CAT-FARM · ' + VERSION, W / 2, 1150);
    }

    if (!state.petImg) {
      drawFooter();
      return Promise.resolve(canvas.toDataURL('image/png'));
    }
    return loadImage(state.petImg).then(function (img) {
      var boxW = 320;
      var boxH = 320;
      var bx = W / 2 - boxW / 2;
      var by = 312;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(W / 2, by + boxH - 14, 130, 22, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(90, 66, 40, 0.13)';
      ctx.fill();
      var ratio = Math.min(boxW / img.width, boxH / img.height);
      var dw = img.width * ratio;
      var dh = img.height * ratio;
      ctx.drawImage(img, W / 2 - dw / 2, by + boxH - dh - 10, dw, dh);
      ctx.restore();
      drawFooter();
      return canvas.toDataURL('image/png');
    }).catch(function () {
      drawFooter();
      return canvas.toDataURL('image/png');
    });
  }

  function openCardSheet() {
    openSheet('card');
    var body = $('sheet-body');
    if (body) body.innerHTML = '<div class="empty-hint">' + pack('cardTitle') + '…</div>';
    buildCard().then(function (url) {
      state.cardDataUrl = url;
      if (state.sheet === 'card') renderSheet();
    }).catch(function () {
      toast(pack('cardFailed'));
    });
  }

  function exportCard(kind) {
    var ks = window.KuroSkill;
    if (!ks || !ks.image) {
      toast(pack('noExport'));
      return;
    }
    var url = state.cardDataUrl;
    var work = url ? Promise.resolve(url) : buildCard();
    Promise.resolve(work).then(function (dataUrl) {
      state.cardDataUrl = dataUrl;
      if (kind === 'copy') {
        if (typeof ks.image.copyPng !== 'function') {
          toast(pack('noExport'));
          return null;
        }
        return Promise.resolve(ks.image.copyPng(dataUrl)).then(function () {
          toast(pack('cardCopied'));
        });
      }
      if (typeof ks.image.savePng !== 'function') {
        toast(pack('noExport'));
        return null;
      }
      var fname = 'KuroCat-Farm-' + todayIso() + '.png';
      return Promise.resolve(ks.image.savePng(dataUrl, fname)).then(function () {
        toast(pack('cardSaved'));
      });
    }).catch(function () {
      toast(pack('cardFailed'));
    });
  }

  /* ----------------------------------------------------------
   * 9. 猫咪演员（纯 CSS/JS 动画，无额外权限）
   * -------------------------------------------------------- */

  function catSay(text) {
    if (!text) return;
    var bubble = $('cat-bubble');
    if (!bubble) return;
    bubble.textContent = text;
    setHidden(bubble, false);
    if (state.catSayTimer) clearTimeout(state.catSayTimer);
    state.catSayTimer = setTimeout(function () {
      setHidden(bubble, true);
    }, 2600);
  }

  function catMoveTo(x, y, mode, duration) {
    var el = $('cat-actor');
    if (!el) return;
    el.style.transitionDuration = (duration || 2.6) + 's';
    el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
    el.classList.remove('is-sitting', 'is-sleeping');
    if (mode === 'sit') el.classList.add('is-sitting');
    if (mode === 'sleep') el.classList.add('is-sleeping');
  }

  function stageMetrics() {
    var stage = $('farm-stage');
    var grid = $('field-grid');
    if (!stage || !grid) return null;
    var sr = stage.getBoundingClientRect();
    var gr = grid.getBoundingClientRect();
    return {
      stage: sr,
      grid: gr,
      width: sr.width,
      height: sr.height,
      laneTop: gr.bottom - sr.top
    };
  }

  function catPatrol() {
    var m = stageMetrics();
    if (!m) return;
    var plots = document.querySelectorAll('.plot:not(.is-locked)');
    var actor = $('cat-actor');
    if (!actor) return;
    var catW = actor.offsetWidth || 72;
    var catH = actor.offsetHeight || 72;

    /* 猫只待在田埂下方的草地上，不遮挡作物信息 */
    var laneTop = m.laneTop + 4;
    var laneBottom = m.height - catH - 14;
    if (laneBottom < laneTop) laneBottom = laneTop;

    var r = Math.random();
    var targetX;
    var targetY;
    var mode = 'walk';

    if (r < 0.5 && plots.length) {
      var idx = Math.floor(Math.random() * plots.length);
      var pr = plots[idx].getBoundingClientRect();
      targetX = pr.left - m.stage.left + pr.width * (0.35 + Math.random() * 0.3) - catW / 2;
      targetY = laneTop + Math.random() * Math.min(12, Math.max(0, laneBottom - laneTop));
      mode = 'sit';
    } else {
      targetX = 24 + Math.random() * Math.max(24, m.width - catW - 48);
      targetY = laneTop + Math.random() * Math.max(0, laneBottom - laneTop);
      if (countGrowing() === 0 && Math.random() < 0.7) mode = 'sleep';
    }

    targetX = clamp(targetX, 12, m.width - catW - 12);
    targetY = clamp(targetY, laneTop, Math.max(laneTop, laneBottom));
    catMoveTo(targetX, targetY, mode, 2.4 + Math.random() * 0.8);

    if (mode === 'sit' && Math.random() < 0.5) {
      var phrases = pack('catTalk');
      if (Array.isArray(phrases)) catSay(phrases[Math.floor(Math.random() * phrases.length)]);
    }
  }

  function startCat() {
    if (state.catTimer) clearInterval(state.catTimer);
    catPatrol();
    state.catTimer = setInterval(function () {
      if (!state.sheet) catPatrol();
    }, 6800);
  }

  /* ----------------------------------------------------------
   * 10. 事件绑定
   * -------------------------------------------------------- */

  function plotIndexOf(el) {
    var plot = el.closest ? el.closest('.plot') : null;
    if (!plot) return -1;
    var idx = Number(plot.getAttribute('data-index'));
    return isNaN(idx) ? -1 : idx;
  }

  function bindEvents() {
    var grid = $('field-grid');
    if (grid) {
      grid.addEventListener('click', function (ev) {
        var target = ev.target;
        var harvestBtn = target.closest ? target.closest('[data-harvest]') : null;
        if (harvestBtn) {
          ev.stopPropagation();
          harvest(Number(harvestBtn.getAttribute('data-harvest')), false);
          render();
          return;
        }
        var waterBtn = target.closest ? target.closest('[data-water]') : null;
        if (waterBtn) {
          ev.stopPropagation();
          waterField(Number(waterBtn.getAttribute('data-water')));
          return;
        }
        var pestBtn = target.closest ? target.closest('[data-pest]') : null;
        if (pestBtn) {
          ev.stopPropagation();
          catchPest(Number(pestBtn.getAttribute('data-pest')));
          return;
        }
        var unlockBtn = target.closest ? target.closest('[data-unlock]') : null;
        if (unlockBtn) {
          ev.stopPropagation();
          unlockPlot(Number(unlockBtn.getAttribute('data-unlock')));
          return;
        }
        var idx = plotIndexOf(target);
        if (idx < 0) return;
        if (idx >= state.plotsUnlocked) {
          unlockPlot(idx);
          return;
        }
        var f = state.fields[idx];
        if (!f || !f.cropId) {
          openSheet('plant', idx);
        } else if (f.g >= needOf(CROP_MAP[f.cropId])) {
          harvest(idx, false);
          render();
        } else if (f.pest) {
          catchPest(idx);
        } else {
          var need = needOf(CROP_MAP[f.cropId]);
          toast(pack('growingTip', { n: formatNum(Math.ceil(need - f.g)) }));
        }
      });
    }

    var pageTabs = $('page-tabs');
    if (pageTabs) {
      pageTabs.addEventListener('click', function (ev) {
        var btn = ev.target.closest ? ev.target.closest('[data-page]') : null;
        if (!btn) return;
        var p = Number(btn.getAttribute('data-page'));
        if (isNaN(p) || p === state.page) return;
        if (p > 0 && state.plotsUnlocked < p * PAGE_SIZE) {
          toast(pack('unlockOrder', { n: state.plotsUnlocked + 1 }));
          return;
        }
        state.page = p;
        saveSoon();
        renderFields();
        renderHud();
        catPatrol();
        toast(pack('pageLabel', { n: p + 1 }));
      });
    }

    var pacePill = $('pace-pill');
    if (pacePill) pacePill.addEventListener('click', function () {
      openSheet('settings');
    });

    /* 滑块是动态渲染的，用事件委托：拖动实时预览，松手落盘 */
    document.addEventListener('input', function (ev) {
      var t = ev.target;
      if (!t || t.id !== 'pace-slider') return;
      setPacePreview(parseFloat(t.value));
    });
    document.addEventListener('change', function (ev) {
      var t = ev.target;
      if (!t || t.id !== 'pace-slider') return;
      commitPace(parseFloat(t.value));
    });

    var all = $('btn-harvest-all');
    if (all) all.addEventListener('click', harvestAll);

    var shopBtn = $('btn-shop');
    if (shopBtn) shopBtn.addEventListener('click', function () {
      state.shopTier = state.shopTier || 1;
      openSheet('shop');
    });
    var bagBtn = $('btn-bag');
    if (bagBtn) bagBtn.addEventListener('click', function () {
      openSheet('bag');
    });
    var cardBtn = $('btn-card');
    if (cardBtn) cardBtn.addEventListener('click', openCardSheet);
    var setBtn = $('btn-settings');
    if (setBtn) setBtn.addEventListener('click', function () {
      openSheet('settings');
    });

    var close = $('sheet-close');
    if (close) close.addEventListener('click', closeSheet);
    var mask = $('sheet-mask');
    if (mask) mask.addEventListener('click', closeSheet);

    var sheet = $('sheet');
    if (sheet) {
      sheet.addEventListener('click', function (ev) {
        var t = ev.target;
        var bagTab = t.closest ? t.closest('[data-bagtab]') : null;
        if (bagTab) {
          state.bagTab = bagTab.getAttribute('data-bagtab') === 'stock' ? 'stock' : 'seeds';
          renderBag($('sheet-body'));
          return;
        }
        var sellMode = t.closest ? t.closest('[data-sellmode]') : null;
        if (sellMode) {
          setSellMode(sellMode.getAttribute('data-sellmode') === 'auto');
          return;
        }
        var sellBtn = t.closest ? t.closest('[data-sell]') : null;
        if (sellBtn) {
          sellStock(sellBtn.getAttribute('data-sell'));
          return;
        }
        if (t.closest && t.closest('[data-sellall]')) {
          sellAllStock();
          return;
        }
        var tierBtn = t.closest ? t.closest('[data-tier]') : null;
        if (tierBtn) {
          var id = Number(tierBtn.getAttribute('data-tier'));
          var tierDef = TIERS[id - 1];
          if (tierDef && tierUnlocked(tierDef)) {
            state.shopTier = id;
            renderSheet();
          } else if (tierDef) {
            /* 锁着的档位点一下也要有反馈，不能像死按钮 */
            toast(pack('lockedHint', { n: tierDef.unlock, tier: tierName(tierDef) }));
          }
          return;
        }
        var buyBtn = t.closest ? t.closest('[data-buy]') : null;
        if (buyBtn) {
          buySeed(buyBtn.getAttribute('data-buy'));
          return;
        }
        var plantBtn = t.closest ? t.closest('[data-plant]') : null;
        if (plantBtn) {
          plantSeed(state.plantIndex, plantBtn.getAttribute('data-plant'));
          return;
        }
        var langBtn = t.closest ? t.closest('[data-lang]') : null;
        if (langBtn) {
          setLang(langBtn.getAttribute('data-lang'));
          renderSheet();
          return;
        }
        if (t.closest && t.closest('[data-reset]')) {
          resetFarm();
          return;
        }
        if (t.closest && t.closest('[data-source]')) {
          var ks = window.KuroSkill;
          if (ks && ks.window && typeof ks.window.openSource === 'function') {
            Promise.resolve(ks.window.openSource()).then(function () {
              toast(pack('source'));
            }).catch(function () {
              toast(pack('onlyInClient'));
            });
          } else {
            toast(pack('onlyInClient'));
          }
          return;
        }
        if (t.closest && t.closest('[data-card-save]')) {
          exportCard('save');
          return;
        }
        if (t.closest && t.closest('[data-card-copy]')) {
          exportCard('copy');
        }
      });
    }

    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      if (state.sheet) closeSheet();
    });
  }

  /* ----------------------------------------------------------
   * 11. 启动
   * -------------------------------------------------------- */

  function applyLocale() {
    document.documentElement.lang = LOCALE;
    document.title = pack('title') + ' · KuroCat';

    var owner = $('pet-owner');
    if (owner) owner.textContent = pack('farmSuffix');

    var map = {
      'lbl-today': 'todayKeys',
      'lbl-growing': 'growing',
      'lbl-harvest': 'harvested',
      'lbl-gold-earned': 'income'
    };
    Object.keys(map).forEach(function (id) {
      var el = $(id);
      if (el) el.textContent = pack(map[id]);
    });

    var buttons = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < buttons.length; i++) {
      var key = buttons[i].getAttribute('data-i18n');
      var text = pack(key);
      if (text) buttons[i].textContent = text;
    }

    var paceValue = $('pace-value');
    if (paceValue) paceValue.textContent = state.paceMul.toFixed(2) + '×';

    var all = $('btn-harvest-all');
    if (all) all.textContent = pack('harvestAll');

    var settingsBtn = $('btn-settings');
    if (settingsBtn) settingsBtn.setAttribute('aria-label', pack('settings'));
    var closeBtn = $('sheet-close');
    if (closeBtn) closeBtn.setAttribute('aria-label', pack('close'));
  }

  function refreshPet() {
    var ks = window.KuroSkill;
    if (!ks || !ks.pet) return Promise.resolve();
    var tasks = [];
    if (typeof ks.pet.getMeta === 'function') {
      tasks.push(Promise.resolve(ks.pet.getMeta()).then(function (meta) {
        if (!meta) return;
        if (typeof meta.name === 'string' && meta.name) state.petName = meta.name;
        if (typeof meta.breed === 'string' && meta.breed) state.petBreed = meta.breed;
      }).catch(function () {}));
    }
    if (typeof ks.pet.captureSnapshot === 'function') {
      tasks.push(Promise.resolve(ks.pet.captureSnapshot({ pose: 'current', width: 640, height: 640 })).then(function (snap) {
        if (snap && typeof snap.dataUrl === 'string' && snap.dataUrl) {
          state.petImg = snap.dataUrl;
          renderPet();
        }
      }).catch(function () {}));
    }
    return Promise.all(tasks);
  }

  function mountFallbackCat() {
    var slots = ['pet-fallback', 'cat-walk-svg'];
    for (var i = 0; i < slots.length; i++) {
      var el = $(slots[i]);
      if (el && !el.firstChild) el.innerHTML = FALLBACK_CAT_SVG;
    }
  }

  function boot() {
    mountFallbackCat();
    applyLocale();

    storageApi = getStorage();

    var readyTask = Promise.resolve({});
    var ks = window.KuroSkill;
    if (ks && typeof ks.ready === 'function') {
      readyTask = Promise.resolve(ks.ready()).catch(function () {
        return {};
      });
    }

    readyTask.then(function (init) {
      var loc = (init && init.locale) || (init && init.petMeta && init.petMeta.locale) || '';
      HOST_LOCALE = loc;
      LOCALE = pickLocale(loc);
      IS_EN = LOCALE === 'en-US';
      applyLocale();
      if (init && init.petMeta) {
        if (typeof init.petMeta.name === 'string' && init.petMeta.name) state.petName = init.petMeta.name;
        if (typeof init.petMeta.breed === 'string' && init.petMeta.breed) state.petBreed = init.petMeta.breed;
      }
      return loadState();
    }).then(function () {
      LOCALE = pickLocale(HOST_LOCALE);
      IS_EN = LOCALE === 'en-US';
      applyLocale();
      render();
      startCat();
      return refreshPet();
    }).then(function () {
      return refreshDay();
    }).then(function () {
      setInterval(refreshDay, POLL_MS);

      if (window.KuroSkill && typeof window.KuroSkill.on === 'function') {
        window.KuroSkill.on('activity-tick', function (day) {
          var grew = applyDay(day);
          if (grew) render();
          else renderHud();
        });
        window.KuroSkill.on('pet-changed', function () {
          refreshPet();
        });
      }

      window.addEventListener('resize', function () {
        catPatrol();
      });

      document.addEventListener('visibilitychange', function () {
        if (!document.hidden) refreshDay();
      });
    }).catch(function () {
      render();
    });

    bindEvents();
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
