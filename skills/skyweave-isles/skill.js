(function () {
  'use strict';

  /* ---- Constants & Grid Geometry ---- */
  var SKILL_ID = 'skyweave-isles';
  var GRID_RADIUS = 3;
  var ISO_Y = 0.60;
  var KEYS_PER_CRAFT = 85;
  var FOCUS_SECS_PER_ASTRAL = 900; // 15 min real active session -> 1 Astral tile
  var BREAK_IDLE_SECS = 180; // >= 3 min rest after work -> 1 Verdant Dew tile
  var DROUGHT_WORK_SECS = 3600; // > 60 min continuous work highlights amber drought reminder
  var MOUSE_CLICK_WEIGHT = 2.5;
  var MAX_ISLANDS = 12;

  // Pointy-top hex vertices: v(k) at 30° + k*60°. Edge k connects v(k) to v(k+1), facing HEX_DIRS[k].
  var HEX_DIRS = [
    [0, 1],   // 0: bottom-right (60°)
    [-1, 1],  // 1: bottom-left (120°)
    [-1, 0],  // 2: left (180°)
    [0, -1],  // 3: top-left (240°)
    [1, -1],  // 4: top-right (300°)
    [1, 0],   // 5: right (0°)
  ];

  var ELEMENTS = {
    craft: { id: 'craft', icon: '🔨', color: '#fbbf24', edgeColor: '#f59e0b', topA: '#785a28', topB: '#b4832c', side: '#5c4119' },
    astral: { id: 'astral', icon: '💎', color: '#38bdf8', edgeColor: '#60a5fa', topA: '#1e3a5f', topB: '#2563eb', side: '#172554' },
    verdant: { id: 'verdant', icon: '🌿', color: '#34d399', edgeColor: '#10b981', topA: '#164e3f', topB: '#059669', side: '#064e3b' },
  };

  var ARCHETYPES = {
    craft: ['cottage', 'windmill', 'sky_forge'],
    astral: ['crystal_spire', 'observatory', 'aether_obelisk'],
    verdant: ['sakura_grove', 'cat_tree', 'cloud_cascade'],
  };

  var WONDERS = [
    { id: 'sky_sanctuary', icon: '🏯', elemBias: 'verdant', color: '#34d399', accent: 'lime' },
    { id: 'astral_athenaeum', icon: '🔭', elemBias: 'astral', color: '#38bdf8', accent: 'sky' },
    { id: 'dawn_beacon', icon: '🗼', elemBias: 'craft', color: '#fbbf24', accent: 'amber' },
    { id: 'prism_pavilion', icon: '🏮', elemBias: 'craft', color: '#f472b6', accent: 'rose' },
    { id: 'cat_belltower', icon: '🔔', elemBias: 'astral', color: '#c4b5fd', accent: 'violet' },
    { id: 'sky_conservatory', icon: '🏡', elemBias: 'verdant', color: '#2dd4bf', accent: 'lime' },
  ];

  /* ---- 9-Locale Dictionary (strictly validated against KuroSkill host limits) ---- */
  var I18N = {
    'zh-CN': {
      title: '浮空筑梦岛',
      subFlow: '心流',
      subSandbox: '沙盒 · 无限构筑',
      tabletTag: '数位板+25%',
      droughtTag: '琥珀微旱·宜小憩',
      nightTag: '星夜灯火',
      flow: '🌿 心流',
      sandbox: '🎨 沙盒',
      condenseIdle: '💎 凝晶 {mins}m',
      condenseRun: '💎 {time}',
      atlas: '🗺️ 星图',
      dewBtn: '💧 降甘霖',
      rotateBtn: '↻ 旋转 60° [R]',
      inscribeBtn: '🏷️ 铭牌',
      newIslandBtn: '✨ 新建岛',
      prosperity: '繁荣度',
      bestIsland: '最高岛',
      wondersLabel: '奇观',
      plaques: '铭牌',
      today: '今日键鼠',
      rhythm: '专注/露',
      hint: '左键筑岛 · 右键/R 旋转 · 点击建筑刻铭牌 · 点击元素换砖',
      elems: { craft: '匠心', astral: '星晶', verdant: '甘霖' },
      archs: {
        cottage: '云端小屋',
        windmill: '微风磨坊',
        sky_forge: '琥珀工坊',
        crystal_spire: '星晶尖塔',
        observatory: '观星秘阁',
        aether_obelisk: '以太方碑',
        sakura_grove: '樱花林屿',
        cat_tree: '栖猫古树',
        cloud_cascade: '云崖飞瀑',
      },
      wonders: {
        sky_sanctuary: '云隐听瀑山庄',
        astral_athenaeum: '星穹哲人学院',
        dawn_beacon: '破晓领航圣塔',
        prism_pavilion: '琉璃画舫水榭',
        cat_belltower: '猫神祈愿钟楼',
        sky_conservatory: '浮空温室花园',
      },
      wonderDescs: {
        sky_sanctuary: '飞瀑绕林，喧嚣代码化作溪畔清风',
        astral_athenaeum: '星辉与思维共振的知识穹顶',
        dawn_beacon: '守望每次攻坚交付的领航光塔',
        prism_pavilion: '捕捉手绘与灵光折射的琉璃水亭',
        cat_belltower: '陪伴每一次小憩与欢呼的守护钟楼',
        sky_conservatory: '打字与休息平衡盛放的四时花房',
      },
      presets: ['架构里程碑', '棘手 Bug 杀青', '顺滑发版上线', '画完一套立绘', '按时早下班', '深度专注 1h'],
      queueEmpty: '当前砖块已筑完',
      queueEmptySub: '敲键/凝晶/小憩得新砖 · 或切沙盒',
      nextTileSub: '契合 +{pts}/边 · {remaining} 砖待筑',
      sandboxSub: '沙盒无限构筑 · 点击空六角格',
      hoverPreview: '✨ {edges}边契合 +{pts}{wonder}',
      hoverWonderTag: ' · 🌟 合成奇观！',
      hoverRingTag: ' · 💫 完美六合！',
      hoverInscribed: '点击查看/刻写里程碑铭牌',
      toastWonder: '🌟 合成奇观「{name}」+{pts}！',
      toastLandmark: '🏛️ 聚落升阶：{name} +{pts}',
      toastRing: '💫 完美六边契合！+1 砖 +{pts}',
      toastDew: '💧 甘霖降落，获得 +{n} 枚生态砖！',
      toastDroughtHeal: '🌿 一场甘霖滋润了整座浮空岛！',
      toastPlaqueSaved: '🏷️ 里程碑铭牌已镌刻',
      toastNewIsland: '🏝️ 已开启新浮空岛：{name}',
      toastExportMd: '📝 Markdown 编年史已导出',
      toastSavedPng: '📷 建筑师海报已保存',
      toastCopiedPng: '📋 海报已复制到剪贴板',
      toastExportFail: '导出未完成或已取消',
      toastCondenseStart: '💎 专注凝晶 {mins} 分钟已启动（关窗照常倒数）',
      toastCondenseDone: '💎 凝晶圆满！+2 星晶砖 · +1 甘霖砖',
      toastCondenseCancel: '已收起本次凝晶',
      condenseConfirmCancel: '再次点击可取消当前凝晶',
      plaqueTitle: '🏷️ 建筑详情与里程碑铭牌',
      plaquePlaceholder: '记下此刻成就（最多 24 字）…',
      plaqueMeta: '{elem} · {date} · 当日 {keys} 键',
      plaqueSave: '保存铭牌',
      plaqueClear: '清空',
      atlasTitle: '🗺️ 浮空群岛星图 & 奇观图鉴',
      atlasSub: '每座浮空岛都是一段心流档案；匠心+星晶+甘霖三元砖相邻且契合≥2边即可解锁心流奇观。',
      atlasNew: '新建心流岛',
      atlasImport: '导入 JSON 备份',
      atlasExport: '导出 JSON 备份',
      maxIslandsWarn: '最多保留 12 座岛屿，请先在星图删除旧岛',
      sandboxEraseBtn: '🧹 擦除',
      sandboxEraseSub: '点击岛上已有建筑即可清除（保留中央广场）',
      sandboxErased: '🧹 已擦除地块',
      atlasRecipeHint: '需匠心+星晶+甘霖三元真实地块相邻且契合 ≥2 边（心流模式）',
      dockCooldownMsg: '💧 甘霖正在凝结，请小憩或稍后再收露',
      renamePlaceholder: '输入新岛屿名称…',
      renameSaved: '🏝️ 岛屿名称已更新',
      isleDeleted: '🗑️ 已移除该浮空岛',
      centerTitle: '🐾 中央岛心广场',
      islandPrefix: '第 {n} 号云岛',
      sandboxIslandName: '自由沙盒微景',
      hud: {
        quickLabel: '💧收露',
        quickTip: '领取小憩甘霖砖并逗猫伸懒腰',
        dockUnit: '分',
        dockCondense: '💎 {n}砖',
        dockBadgeTiles: '🧱 {n}待筑',
        dockBadgeWonders: '🌟 {w}/6',
        dockTip: '浮空筑梦岛 · 繁荣 {p} · 奇观 {w}/6 · 待筑 {q} 砖',
        hudOn: '📌 贴猫 Dock 与冒泡已开启',
        hudOff: '📌 贴猫 Dock 与冒泡已暂停',
        reactOn: '🐾 桌宠互动与休息提醒已开启',
        reactOff: '🐾 桌宠互动与休息提醒已关闭',
        bWonderTitle: '🌟 奇观诞生：{name}！',
        bWonderSub: '{pet} 为你欢呼 · 繁荣度 {p}',
        bCondenseTitle: '💎 专注凝晶圆满完成！',
        bCondenseSub: '获得 +2 星晶砖与 +1 甘霖砖，歇一会吧',
        bDewTitle: '💧 获赠 {n} 枚甘霖绿意砖',
        bDewSub: '劳逸结合让浮空岛生机勃勃',
        bRestTitle: '🌿 连续专注 45 分钟啦',
        bRestSub: '停手休息 3 分钟，为浮空岛降场甘霖吧',
        bRestAction: '去降甘霖',
        actionOpen: '去筑岛',
      },
    },
    'zh-TW': {
      title: '浮空築夢島',
      subFlow: '心流',
      subSandbox: '自由沙盒 · 無限靈感',
      tabletTag: '數位板+25%',
      droughtTag: '琥珀微旱·宜小憩',
      nightTag: '星夜燈火',
      flow: '🌿 心流',
      sandbox: '🎨 沙盒',
      condenseIdle: '💎 凝晶 {mins}m',
      condenseRun: '💎 {time}',
      atlas: '🗺️ 星圖',
      dewBtn: '💧 降甘霖',
      rotateBtn: '↻ 旋轉 60° [R]',
      inscribeBtn: '🏷️ 銘牌',
      newIslandBtn: '✨ 新建島',
      prosperity: '繁榮度',
      bestIsland: '最高島',
      wondersLabel: '奇觀',
      plaques: '銘牌',
      today: '今日鍵鼠',
      rhythm: '專注/露',
      hint: '左鍵築島 · 右鍵/R 旋轉 · 點擊建築刻銘牌 · 點擊元素換磚',
      elems: { craft: '匠心', astral: '星晶', verdant: '甘霖' },
      archs: {
        cottage: '雲端小屋',
        windmill: '微風磨坊',
        sky_forge: '琥珀工坊',
        crystal_spire: '星晶尖塔',
        observatory: '觀星秘閣',
        aether_obelisk: '乙太方碑',
        sakura_grove: '櫻花林嶼',
        cat_tree: '棲貓古樹',
        cloud_cascade: '雲崖飛瀑',
      },
      wonders: {
        sky_sanctuary: '雲隱聽瀑山莊',
        astral_athenaeum: '星穹哲人學院',
        dawn_beacon: '破曉領航聖塔',
        prism_pavilion: '琉璃畫舫水榭',
        cat_belltower: '貓神祈願鐘樓',
        sky_conservatory: '浮空溫室花園',
      },
      wonderDescs: {
        sky_sanctuary: '飛瀑繞林，喧囂化作溪畔清風',
        astral_athenaeum: '星輝與思維共振的知識穹頂',
        dawn_beacon: '守望每次攻堅交付的領航光塔',
        prism_pavilion: '捕捉手繪與靈光折射的琉璃水亭',
        cat_belltower: '陪伴每次小憩與歡呼的守護鐘樓',
        sky_conservatory: '打字與休息平衡盛放的四時花房',
      },
      presets: ['架構里程碑', '棘手 Bug 殺青', '順滑發版上線', '完成一張插畫', '準時收工休息', '深度專注 1h'],
      queueEmpty: '目前磚塊已築完',
      queueEmptySub: '敲鍵/凝晶/小憩得新磚 · 或切沙盒',
      nextTileSub: '契合 +{pts}/邊 · {remaining} 磚待築',
      sandboxSub: '沙盒無限構築 · 點擊空六角格',
      hoverPreview: '✨ {edges}邊契合 +{pts}{wonder}',
      hoverWonderTag: ' · 🌟 合成奇觀！',
      hoverRingTag: ' · 💫 完美六合！',
      hoverInscribed: '點擊查看/刻寫里程碑銘牌',
      toastWonder: '🌟 合成奇觀「{name}」+{pts}！',
      toastLandmark: '🏛️ 聚落升階：{name} +{pts}',
      toastRing: '💫 完美六邊契合！+1 磚 +{pts}',
      toastDew: '💧 甘霖降落，獲得 +{n} 枚生態磚！',
      toastDroughtHeal: '🌿 一場甘霖滋潤了整座浮空島！',
      toastPlaqueSaved: '🏷️ 里程碑銘牌已鐫刻',
      toastNewIsland: '🏝️ 已開啟新浮空島：{name}',
      toastExportMd: '📝 Markdown 編年史已匯出',
      toastSavedPng: '📷 建築師海報已儲存',
      toastCopiedPng: '📋 海報已複製到剪貼簿',
      toastExportFail: '匯出未完成或已取消',
      toastCondenseStart: '💎 專注凝晶 {mins} 分鐘已啟動',
      toastCondenseDone: '💎 凝晶圓滿！+2 星晶磚 · +1 甘霖磚',
      toastCondenseCancel: '已收起本次凝晶',
      condenseConfirmCancel: '再次點擊即可取消目前凝晶',
      plaqueTitle: '🏷️ 建築詳情與里程碑銘牌',
      plaquePlaceholder: '記下此刻成就（最多 24 字）…',
      plaqueMeta: '{elem} · {date} · 當日 {keys} 鍵',
      plaqueSave: '儲存銘牌',
      plaqueClear: '清空',
      atlasTitle: '🗺️ 浮空群島星圖 & 奇觀圖鑑',
      atlasSub: '每段心流都能沉澱為獨立島嶼；三元真實地塊相鄰且契合 ≥2 邊即可解鎖奇觀。',
      atlasNew: '新建心流島',
      atlasImport: '匯入 JSON 備份',
      atlasExport: '匯出 JSON 備份',
      maxIslandsWarn: '最多保留 12 座島嶼，請先於星圖刪除舊島',
      sandboxEraseBtn: '🧹 擦除',
      sandboxEraseSub: '點擊島上已有建築即可清除（保留中央廣場）',
      sandboxErased: '🧹 已擦除地塊',
      atlasRecipeHint: '需匠心+星晶+甘霖三元真實地塊相鄰且契合 ≥2 邊（心流模式）',
      dockCooldownMsg: '💧 甘霖冷卻中，小憩後或稍候再收露',
      renamePlaceholder: '輸入新島嶼名稱…',
      renameSaved: '🏝️ 島嶼名稱已更新',
      isleDeleted: '🗑️ 已移除該浮空島',
      centerTitle: '🐾 中央島心廣場',
      islandPrefix: '第 {n} 號雲島',
      sandboxIslandName: '自由沙盒微景',
      hud: {
        quickLabel: '💧收露',
        quickTip: '領取小憩甘霖磚並逗貓伸懶腰',
        dockUnit: '分',
        dockCondense: '💎 {n}磚',
        dockBadgeTiles: '🧱 {n}待築',
        dockBadgeWonders: '🌟 {w}/6',
        dockTip: '浮空築夢島 · 繁榮 {p} · 奇觀 {w}/6 · 待築 {q} 磚',
        hudOn: '📌 貼貓 Dock 與冒泡已開啟',
        hudOff: '📌 貼貓 Dock 與冒泡已暫停',
        reactOn: '🐾 桌寵互動與休息提醒已開啟',
        reactOff: '🐾 桌寵互動與休息提醒已關閉',
        bWonderTitle: '🌟 奇觀誕生：{name}！',
        bWonderSub: '{pet} 為你歡呼 · 繁榮度 {p}',
        bCondenseTitle: '💎 專注凝晶圓滿完成！',
        bCondenseSub: '獲得 +2 星晶磚與 +1 甘霖磚，歇一會吧',
        bDewTitle: '💧 獲贈 {n} 枚甘霖綠意磚',
        bDewSub: '勞逸結合讓浮空島生機勃勃',
        bRestTitle: '🌿 連續專注 45 分鐘啦',
        bRestSub: '停手休息 3 分鐘，為浮空島降場甘霖吧',
        bRestAction: '去降甘霖',
        actionOpen: '去築島',
      },
    },
    'en-US': {
      title: 'Skyweave Isles',
      subFlow: 'Flow · 0-FPS',
      subSandbox: 'Sandbox · Unlimited Tiles',
      tabletTag: 'Pen +25%',
      droughtTag: 'Dry · Rest Helps',
      nightTag: 'Starry Lights',
      flow: '🌿 Flow',
      sandbox: '🎨 Sandbox',
      condenseIdle: '💎 Focus {mins}m',
      condenseRun: '💎 {time}',
      atlas: '🗺️ Atlas',
      dewBtn: '💧 Rain Dew',
      rotateBtn: '↻ Rotate 60° [R]',
      inscribeBtn: '🏷️ Plaque',
      newIslandBtn: '✨ New Isle',
      prosperity: 'Prosperity',
      bestIsland: 'Best Isle',
      wondersLabel: 'Wonders',
      plaques: 'Plaques',
      today: 'Today K/C',
      rhythm: 'Focus/Dew',
      hint: 'Click build · Right-click/R rotate · Click tile plaque · Bar swaps',
      elems: { craft: 'Craft', astral: 'Astral', verdant: 'Verdant' },
      archs: {
        cottage: 'Sky Cottage',
        windmill: 'Breeze Mill',
        sky_forge: 'Amber Forge',
        crystal_spire: 'Star Spire',
        observatory: 'Astral Dome',
        aether_obelisk: 'Aether Obelisk',
        sakura_grove: 'Sakura Grove',
        cat_tree: 'Ancient Cat-Tree',
        cloud_cascade: 'Cloud Cascade',
      },
      wonders: {
        sky_sanctuary: 'Cloudveil Sanctuary',
        astral_athenaeum: 'Astral Athenaeum',
        dawn_beacon: 'Dawnbreak Beacon',
        prism_pavilion: 'Prism Water Pavilion',
        cat_belltower: 'Cat-Deity Belltower',
        sky_conservatory: 'Skyglass Conservatory',
      },
      wonderDescs: {
        sky_sanctuary: 'Cascading mists calm busy code days',
        astral_athenaeum: 'Where deep focus crystallizes into wisdom',
        dawn_beacon: 'Lighthouse guiding every shipped milestone',
        prism_pavilion: 'Luminous pavilion catching pen & creative sparks',
        cat_belltower: 'Rings softly for healthy breaks & celebrations',
        sky_conservatory: 'Blooms brightest when work and rest stay balanced',
      },
      presets: ['Arch Milestone', 'Squashed Tough Bug', 'Clean Release!', 'Artwork Finished', 'Logged Off On Time', 'Deep Focus 1h'],
      queueEmpty: 'Tile Queue Empty',
      queueEmptySub: 'Type, Focus or Rest for tiles · or try Sandbox',
      nextTileSub: '+{pts}/edge match · {remaining} queued',
      sandboxSub: 'Unlimited building · Click any open hex',
      hoverPreview: '✨ {edges} match +{pts}{wonder}',
      hoverWonderTag: ' · 🌟 Mythic Wonder!',
      hoverRingTag: ' · 💫 Perfect 6-Ring!',
      hoverInscribed: 'Click tile to view or edit plaque',
      toastWonder: '🌟 Wonder Built: {name} +{pts}!',
      toastLandmark: '🏛️ Landmark Evolved: {name} +{pts}',
      toastRing: '💫 Perfect 6-Edge Harmony! +1 Tile +{pts}',
      toastDew: '💧 Gentle dew showered: +{n} Verdant tile!',
      toastDroughtHeal: '🌿 Fresh rain restored your island!',
      toastPlaqueSaved: '🏷️ Milestone plaque inscribed',
      toastNewIsland: '🏝️ Charted new island: {name}',
      toastExportMd: '📝 Markdown Chronicle exported',
      toastSavedPng: '📷 Architect Poster saved',
      toastCopiedPng: '📋 Poster copied to clipboard',
      toastExportFail: 'Export cancelled or failed',
      toastCondenseStart: '💎 {mins}m Focus Condenser started on Cat Dock',
      toastCondenseDone: '💎 Condenser complete! +2 Astral · +1 Dew',
      toastCondenseCancel: 'Focus Condenser stopped',
      condenseConfirmCancel: 'Click again to cancel Focus Condenser',
      plaqueTitle: '🏷️ Tile Details & Milestone Plaque',
      plaquePlaceholder: 'Inscribe achievement (max 24 chars)…',
      plaqueMeta: '{elem} · {date} · {keys} keys',
      plaqueSave: 'Save Plaque',
      plaqueClear: 'Clear',
      atlasTitle: '🗺️ Archipelago Atlas & Wonder Codex',
      atlasSub: 'Each island preserves a flow chapter. Adjacent Craft + Astral + Dew tiles with >=2 matched edges awaken Wonders.',
      atlasNew: 'New Flow Isle',
      atlasImport: 'Import JSON Backup',
      atlasExport: 'Export JSON',
      maxIslandsWarn: 'Max 12 islands reached — delete an old island in Atlas first',
      sandboxEraseBtn: '🧹 Erase',
      sandboxEraseSub: 'Click any placed building on island to remove it',
      sandboxErased: '🧹 Tile cleared',
      atlasRecipeHint: 'Requires Craft + Astral + Dew tiles adjacent with >=2 matched edges (Flow)',
      dockCooldownMsg: '💧 Dew condenser cooling down — take a real break first',
      renamePlaceholder: 'New island name…',
      renameSaved: '🏝️ Island renamed',
      isleDeleted: '🗑️ Island removed',
      centerTitle: '🐾 Heartstone Plaza',
      islandPrefix: 'Sky Isle #{n}',
      sandboxIslandName: 'Sandbox Diorama',
      hud: {
        quickLabel: '💧 Dew',
        quickTip: 'Claim break dew tiles & stretch with your cat',
        dockUnit: 'pts',
        dockCondense: '💎 {n}',
        dockBadgeTiles: '🧱 {n} left',
        dockBadgeWonders: '🌟 {w}/6',
        dockTip: 'Skyweave Isles · {p} pts · {w}/6 Wonders · {q} tiles',
        hudOn: '📌 Cat Dock & Bubbles enabled',
        hudOff: '📌 Cat Dock & Bubbles paused',
        reactOn: '🐾 Pet reactions & break nudges enabled',
        reactOff: '🐾 Pet reactions & break nudges paused',
        bWonderTitle: '🌟 Wonder Built: {name}!',
        bWonderSub: '{pet} cheers · Prosperity {p}',
        bCondenseTitle: '💎 Focus Crystal Condensed!',
        bCondenseSub: '+2 Astral & +1 Verdant Dew · take a breather',
        bDewTitle: '💧 +{n} Verdant Dew Tile(s)',
        bDewSub: 'Balanced rests make your sky-island bloom',
        bRestTitle: '🌿 45m Focus Streak Reached',
        bRestSub: 'Take a 3-min breather to rain Dew on your isle',
        bRestAction: 'Claim Dew',
        actionOpen: 'Open Isle',
      },
    },
    'ja-JP': {
      title: 'スカイウィーブ浮島',
      subFlow: 'フロー · 0-FPS',
      subSandbox: 'サンドボックス · 無限タイル',
      tabletTag: 'ペン +25%',
      droughtTag: '乾燥ぎみ·一休み',
      nightTag: '星夜の灯り',
      flow: '🌿 フロー',
      sandbox: '🎨 自由',
      condenseIdle: '💎 凝晶 {mins}m',
      condenseRun: '💎 {time}',
      atlas: '🗺️ 星図',
      dewBtn: '💧 恵みの雨',
      rotateBtn: '↻ 60°回転 [R]',
      inscribeBtn: '🏷️ 銘板',
      newIslandBtn: '✨ 新しい島',
      prosperity: '繁栄度',
      bestIsland: '最高島',
      wondersLabel: '奇観',
      plaques: '銘板',
      today: '今日 K/C',
      rhythm: '集中/露',
      hint: 'クリック建築 · 右クリック/R回転 · 建物で銘板 · バーで元素切替',
      elems: { craft: '匠心', astral: '星晶', verdant: '甘霖' },
      archs: {
        cottage: '雲の小屋',
        windmill: 'そよ風車',
        sky_forge: '琥珀工房',
        crystal_spire: '星晶尖塔',
        observatory: '天文秘閣',
        aether_obelisk: 'エーテル碑',
        sakura_grove: '桜の森',
        cat_tree: '猫棲む大樹',
        cloud_cascade: '雲崖の滝',
      },
      wonders: {
        sky_sanctuary: '雲隠れ滝山荘',
        astral_athenaeum: '星穹学院',
        dawn_beacon: '夜明け灯台',
        prism_pavilion: '琉璃水亭',
        cat_belltower: '猫神の鐘楼',
        sky_conservatory: '空中温室園',
      },
      wonderDescs: {
        sky_sanctuary: '滝の涼風が開発の疲れを癒やす',
        astral_athenaeum: '深い集中が知恵の結晶となる学舎',
        dawn_beacon: 'リリースや達成を照らす導きの光塔',
        prism_pavilion: 'ひらめきと描画の輝きを映す水亭',
        cat_belltower: '休憩とお祝いに鳴り響く守護の鐘',
        sky_conservatory: '作業と休息の調和で咲く天空花壇',
      },
      presets: ['設計完了', '難関バグ修正', '無事リリース', 'イラスト完成', '定時で一休み', '1時間集中'],
      queueEmpty: '手持ちタイルなし',
      queueEmptySub: '入力·集中·休憩で獲得 / サンドボックスも可',
      nextTileSub: '一致 +{pts}/辺 · 残り {remaining}',
      sandboxSub: '無限建築モード · 空き六角をクリック',
      hoverPreview: '✨ {edges}辺一致 +{pts}{wonder}',
      hoverWonderTag: ' · 🌟 奇観合成！',
      hoverRingTag: ' · 💫 完全六合！',
      hoverInscribed: 'クリックで銘板を編集',
      toastWonder: '🌟 奇観「{name}」誕生 +{pts}！',
      toastLandmark: '🏛️ ランドマーク進化：{name} +{pts}',
      toastRing: '💫 六辺完全一致！+1 タイル +{pts}',
      toastDew: '💧 恵みの露 +{n} タイル獲得！',
      toastDroughtHeal: '🌿 優しい雨で浮島が潤いました！',
      toastPlaqueSaved: '🏷️ マイルストーン銘板を刻印',
      toastNewIsland: '🏝️ 新しい島を開拓：{name}',
      toastExportMd: '📝 Markdown 日誌を書き出しました',
      toastSavedPng: '📷 ポスターPNGを保存しました',
      toastCopiedPng: '📋 クリップボードにコピーしました',
      toastExportFail: '書き出しに失敗またはキャンセルされました',
      toastCondenseStart: '💎 {mins}分 集中凝晶を開始（閉窓も継続）',
      toastCondenseDone: '💎 凝晶完了！+2 星晶 · +1 甘霖',
      toastCondenseCancel: '凝晶タイマーを終了',
      condenseConfirmCancel: 'もう一度押すと集中凝晶をキャンセルします',
      plaqueTitle: '🏷️ 建築詳細とマイルストーン銘板',
      plaquePlaceholder: '達成メモを刻印（24文字まで）…',
      plaqueMeta: '{elem} · {date} · {keys} 打鍵',
      plaqueSave: '刻印',
      plaqueClear: '消去',
      atlasTitle: '🗺️ 群島アトラス＆奇観図鑑',
      atlasSub: '各島が作業記録に。三元素タイル隣接＆2辺以上一致で奇観が生まれます。',
      atlasNew: '新しいフロー島',
      atlasImport: 'JSON復元',
      atlasExport: 'JSON保存',
      maxIslandsWarn: '最大12島です。先に星図から古い島を削除してください',
      sandboxEraseBtn: '🧹 消去',
      sandboxEraseSub: '配置済みタイルをクリックすると消去します',
      sandboxErased: '🧹 タイルを消去しました',
      atlasRecipeHint: 'フロー時、匠心+星晶+甘霖の3タイル隣接＆2辺一致で解放',
      dockCooldownMsg: '💧 甘露のクールダウン中です。少し休憩してから受取れます',
      renamePlaceholder: '新しい島の名前…',
      renameSaved: '🏝️ 島名を変更しました',
      isleDeleted: '🗑️ 島を削除しました',
      centerTitle: '🐾 ハートストーン広場',
      islandPrefix: '第 {n} 雲島',
      sandboxIslandName: '自由ジオラマ',
      hud: {
        quickLabel: '💧露',
        quickTip: '休憩の露を受け取り猫と背伸びする',
        dockUnit: '点',
        dockCondense: '💎 {n}',
        dockBadgeTiles: '🧱 残{n}',
        dockBadgeWonders: '🌟 {w}/6',
        dockTip: 'スカイウィーブ浮島 · 繁栄 {p} · 奇観 {w}/6 · 残{q}',
        hudOn: '📌 猫Dockとバブルを有効化',
        hudOff: '📌 猫Dockとバブルを停止',
        reactOn: '🐾 実猫リアクション・休憩通知ON',
        reactOff: '🐾 実猫リアクション・休憩通知OFF',
        bWonderTitle: '🌟 奇観誕生：{name}！',
        bWonderSub: '{pet} が祝福 · 繁栄度 {p}',
        bCondenseTitle: '💎 集中結晶が完成！',
        bCondenseSub: '星晶+2・甘霖+1獲得、少し休みましょう',
        bDewTitle: '💧 甘霖タイル +{n} 獲得',
        bDewSub: 'ほどよい休憩で島がいきいき育ちます',
        bRestTitle: '🌿 45分連続で集中しました',
        bRestSub: '3分休んで浮島に恵みの雨を降らせよう',
        bRestAction: '露を受け取る',
        actionOpen: '島を開く',
      },
    },
    'ko-KR': {
      title: '스카이위브 하늘섬',
      subFlow: '플로우 · 0-FPS',
      subSandbox: '샌드박스 · 무한 타일',
      tabletTag: '펜 +25%',
      droughtTag: '건조 주의·휴식',
      nightTag: '별밤 불빛',
      flow: '🌿 플로우',
      sandbox: '🎨 샌드박스',
      condenseIdle: '💎 응축 {mins}m',
      condenseRun: '💎 {time}',
      atlas: '🗺️ 성도',
      dewBtn: '💧 단비',
      rotateBtn: '↻ 60° 회전 [R]',
      inscribeBtn: '🏷️ 명판',
      newIslandBtn: '✨ 새 섬',
      prosperity: '번영도',
      bestIsland: '최고 섬',
      wondersLabel: '경이',
      plaques: '명판',
      today: '오늘 K/C',
      rhythm: '집중/이슬',
      hint: '클릭 건축 · 우클릭/R 회전 · 타일 클릭 명판 · 상단 바 전환',
      elems: { craft: '장인', astral: '별수정', verdant: '단비' },
      archs: {
        cottage: '구름 오두막',
        windmill: '산들 풍차',
        sky_forge: '호박 공방',
        crystal_spire: '별수정 첨탑',
        observatory: '천문 비각',
        aether_obelisk: '에테르 비석',
        sakura_grove: '벚꽃 숲',
        cat_tree: '고양이 고목',
        cloud_cascade: '구름 폭포',
      },
      wonders: {
        sky_sanctuary: '운은 폭포 산장',
        astral_athenaeum: '성궁 철학 아카데미',
        dawn_beacon: '여명 항해 등대',
        prism_pavilion: '유리 화방 누각',
        cat_belltower: '고양이 수호 종루',
        sky_conservatory: '천공 유리 온실',
      },
      wonderDescs: {
        sky_sanctuary: '폭포 안개가 고된 코딩의 열기를 식혀 줍니다',
        astral_athenaeum: '깊은 몰입이 지혜의 결정으로 맺히는 전당',
        dawn_beacon: '모든 배포와 완수를 비추는 등대',
        prism_pavilion: '펜 터치와 영감이 빛나는 누각',
        cat_belltower: '달콤한 휴식과 성취를 알리는 종루',
        sky_conservatory: '일과 쉼이 조화롭게 피어나는 꽃밭',
      },
      presets: ['아키텍처 완수', '난제 버그 해결', '무사히 배포!', '일러스트 완성', '정시 퇴근', '딥 포커스 1시간'],
      queueEmpty: '남은 타일이 없습니다',
      queueEmptySub: '입력·집중·휴식으로 획득하거나 샌드박스 전환',
      nextTileSub: '일치 +{pts}/변 · 대기 {remaining}',
      sandboxSub: '무한 건축 · 빈 육각 칸을 클릭하세요',
      hoverPreview: '✨ {edges}변 일치 +{pts}{wonder}',
      hoverWonderTag: ' · 🌟 경이 탄생!',
      hoverRingTag: ' · 💫 완벽한 육각!',
      hoverInscribed: '클릭하여 명판 보기/수정',
      toastWonder: '🌟 경이 탄생: {name} +{pts}!',
      toastLandmark: '🏛️ 랜드마크 진화: {name} +{pts}',
      toastRing: '💫 6변 완벽 조화! +1 타일 +{pts}',
      toastDew: '💧 단비 내림: +{n} 생태 타일!',
      toastDroughtHeal: '🌿 촉촉한 단비가 섬을 되살렸습니다!',
      toastPlaqueSaved: '🏷️ 기념 명판이 새겨졌습니다',
      toastNewIsland: '🏝️ 새 하늘섬 개척: {name}',
      toastExportMd: '📝 Markdown 연대기 저장됨',
      toastSavedPng: '📷 건축가 포스터 저장됨',
      toastCopiedPng: '📋 포스터가 복사되었습니다',
      toastExportFail: '내보내기 취소 또는 실패',
      toastCondenseStart: '💎 {mins}분 집중 응축 시작 (창 닫아도 유지)',
      toastCondenseDone: '💎 집중 응축 완료! +2 별수정 · +1 단비',
      toastCondenseCancel: '응축 타이머 중지됨',
      condenseConfirmCancel: '한 번 더 누르면 집중 응축을 취소합니다',
      plaqueTitle: '🏷️ 건축 정보 & 마일스톤 명판',
      plaquePlaceholder: '오늘의 성취를 기록 (최대 24자)…',
      plaqueMeta: '{elem} · {date} · {keys} 키',
      plaqueSave: '각인 저장',
      plaqueClear: '지우기',
      atlasTitle: '🗺️ 하늘섬 연대기 & 경이 도감',
      atlasSub: '섬마다 작업의 기록이 남습니다. 3원소 타일 인접 및 2변 이상 일치 시 경이 해금!',
      atlasNew: '새 플로우 섬',
      atlasImport: 'JSON 복원',
      atlasExport: 'JSON 내보내기',
      maxIslandsWarn: '최대 12개 섬 제한입니다. 먼저 성도에서 섬을 삭제하세요',
      sandboxEraseBtn: '🧹 지우기',
      sandboxEraseSub: '배치된 타일을 클릭하면 즉시 삭제됩니다',
      sandboxErased: '🧹 타일이 지워졌습니다',
      atlasRecipeHint: '장인+별수정+단비 3원소 타일 인접 & 2변 이상 일치 (플로우)',
      dockCooldownMsg: '💧 이슬 재사용 대기 중 — 잠시 휴식 후 다시 누르세요',
      renamePlaceholder: '새 섬 이름 입력…',
      renameSaved: '🏝️ 섬 이름이 변경되었습니다',
      isleDeleted: '🗑️ 섬이 삭제되었습니다',
      centerTitle: '🐾 하트스톤 광장',
      islandPrefix: '제 {n} 구름섬',
      sandboxIslandName: '자유 디오라마',
      hud: {
        quickLabel: '💧이슬',
        quickTip: '휴식 이슬 타일 수령 & 고양이 스트레칭',
        dockUnit: '점',
        dockCondense: '💎 {n}',
        dockBadgeTiles: '🧱 {n}개',
        dockBadgeWonders: '🌟 {w}/6',
        dockTip: '스카이위브 하늘섬 · 번영 {p} · 경이 {w}/6 · {q}개',
        hudOn: '📌 펫 Dock 및 말풍선 켜짐',
        hudOff: '📌 펫 Dock 및 말풍선 꺼짐',
        reactOn: '🐾 펫 모션·휴식 알림 켜짐',
        reactOff: '🐾 펫 모션·휴식 알림 꺼짐',
        bWonderTitle: '🌟 경이 탄생: {name}!',
        bWonderSub: '{pet} 응원 중 · 번영도 {p}',
        bCondenseTitle: '💎 집중 수정 응축 완료!',
        bCondenseSub: '+2 별수정 & +1 단비 획득 · 잠시 쉬어가요',
        bDewTitle: '💧 단비 타일 +{n} 획득',
        bDewSub: '균형 잡힌 휴식이 섬을 꽃피웁니다',
        bRestTitle: '🌿 45분 연속 집중 달성',
        bRestSub: '3분간 손목을 쉬고 섬에 단비를 내려보세요',
        bRestAction: '단비 받기',
        actionOpen: '섬 열기',
      },
    },
    'es-ES': {
      title: 'Islas CelestiTejidas',
      subFlow: 'Flujo · 0-FPS',
      subSandbox: 'Sandbox · Infinito',
      tabletTag: 'Lápiz +25%',
      droughtTag: 'Seco · Pausa ayuda',
      nightTag: 'Luces nocturnas',
      flow: '🌿 Flujo',
      sandbox: '🎨 Libre',
      condenseIdle: '💎 Foco {mins}m',
      condenseRun: '💎 {time}',
      atlas: '🗺️ Atlas',
      dewBtn: '💧 Rocío',
      rotateBtn: '↻ Girar 60° [R]',
      inscribeBtn: '🏷️ Placa',
      newIslandBtn: '✨ Nueva Isla',
      prosperity: 'Prosper.',
      bestIsland: 'Mejor Isla',
      wondersLabel: 'Maravillas',
      plaques: 'Placas',
      today: 'Hoy T/C',
      rhythm: 'Foco/Rocío',
      hint: 'Clic construir · Clic der./R girar · Clic placa · Barra cambia elemento',
      elems: { craft: 'Oficio', astral: 'Astral', verdant: 'Verdor' },
      archs: {
        cottage: 'Cabaña Nube',
        windmill: 'Molino Brisa',
        sky_forge: 'Forja Ámbar',
        crystal_spire: 'Aguja Estelar',
        observatory: 'Domo Astral',
        aether_obelisk: 'Obelisco Éter',
        sakura_grove: 'Bosque Sakura',
        cat_tree: 'Árbol Felino',
        cloud_cascade: 'Cascada Nube',
      },
      wonders: {
        sky_sanctuary: 'Santuario VeloNube',
        astral_athenaeum: 'Ateneo Astral',
        dawn_beacon: 'Faro del Alba',
        prism_pavilion: 'Pabellón Prisma',
        cat_belltower: 'Campanario Felino',
        sky_conservatory: 'Invernadero Celeste',
      },
      wonderDescs: {
        sky_sanctuary: 'Cascadas que serenan jornadas intensas',
        astral_athenaeum: 'Donde el enfoque profundo cristaliza en saber',
        dawn_beacon: 'Faro guía para cada entrega lograda',
        prism_pavilion: 'Refleja chispas de dibujo y creatividad',
        cat_belltower: 'Repica en pausas sanas y grandes triunfos',
        sky_conservatory: 'Florece al equilibrar trabajo y descanso',
      },
      presets: ['Hito técnico', 'Bug complejo resuelto', 'Lanzamiento limpio', 'Ilustración lista', 'Salida a tiempo', '1h enfoque'],
      queueEmpty: 'Cola de losetas vacía',
      queueEmptySub: 'Escribe, enfoca o descansa · o usa Libre',
      nextTileSub: '+{pts}/borde · {remaining} en cola',
      sandboxSub: 'Construcción libre · Clic en hex vacío',
      hoverPreview: '✨ {edges} bordes +{pts}{wonder}',
      hoverWonderTag: ' · 🌟 ¡Maravilla!',
      hoverRingTag: ' · 💫 ¡Anillo perfecto!',
      hoverInscribed: 'Clic para ver o grabar placa',
      toastWonder: '🌟 ¡Maravilla: {name} +{pts}!',
      toastLandmark: '🏛️ Hito evolucionado: {name} +{pts}',
      toastRing: '💫 ¡6 bordes perfectos! +1 loseta +{pts}',
      toastDew: '💧 Lluvia suave: +{n} loseta Verde!',
      toastDroughtHeal: '🌿 ¡La lluvia devolvió la vida a la isla!',
      toastPlaqueSaved: '🏷️ Placa grabada',
      toastNewIsland: '🏝️ Nueva isla: {name}',
      toastExportMd: '📝 Crónica Markdown exportada',
      toastSavedPng: '📷 Póster guardado en PNG',
      toastCopiedPng: '📋 Póster copiado',
      toastExportFail: 'Exportación cancelada o fallida',
      toastCondenseStart: '💎 Condensador {mins}m activo en el Dock',
      toastCondenseDone: '💎 ¡Foco completo! +2 Astral · +1 Rocío',
      toastCondenseCancel: 'Condensador detenido',
      condenseConfirmCancel: 'Haz clic otra vez para cancelar el Condensador',
      plaqueTitle: '🏷️ Detalles y Placa de Hito',
      plaquePlaceholder: 'Graba tu logro (máx. 24 car.)…',
      plaqueMeta: '{elem} · {date} · {keys} teclas',
      plaqueSave: 'Grabar',
      plaqueClear: 'Limpiar',
      atlasTitle: '🗺️ Atlas del Archipiélago y Maravillas',
      atlasSub: 'Cada isla guarda una etapa. Loseta de 3 elementos vecinos con >=2 bordes despierta Maravillas.',
      atlasNew: 'Nueva Isla Flujo',
      atlasImport: 'Importar JSON',
      atlasExport: 'Exportar JSON',
      maxIslandsWarn: 'Máximo 12 islas: borra una isla antigua en el Atlas primero',
      sandboxEraseBtn: '🧹 Borrar',
      sandboxEraseSub: 'Haz clic en una loseta colocada para eliminarla',
      sandboxErased: '🧹 Loseta borrada',
      atlasRecipeHint: 'Requiere losetas Oficio+Astral+Rocío adyacentes con >=2 bordes (Flujo)',
      dockCooldownMsg: '💧 Rocío en enfriamiento — descansa un momento primero',
      renamePlaceholder: 'Nuevo nombre de isla…',
      renameSaved: '🏝️ Isla renombrada',
      isleDeleted: '🗑️ Isla eliminada',
      centerTitle: '🐾 Plaza Corazón',
      islandPrefix: 'Isla Celeste #{n}',
      sandboxIslandName: 'Diorama Libre',
      hud: {
        quickLabel: '💧Rocío',
        quickTip: 'Recoger rocío de pausa y estirar con tu gato',
        dockUnit: 'pts',
        dockCondense: '💎 {n}',
        dockBadgeTiles: '🧱 {n}',
        dockBadgeWonders: '🌟 {w}/6',
        dockTip: 'Islas CelestiTejidas · {p} pts · {w}/6 Maravillas · {q} col.',
        hudOn: '📌 Dock y burbujas activados',
        hudOff: '📌 Dock y burbujas pausados',
        reactOn: '🐾 Reacciones y avisos de pausa activos',
        reactOff: '🐾 Reacciones y avisos de pausa pausados',
        bWonderTitle: '🌟 ¡Maravilla: {name}!',
        bWonderSub: '{pet} celebra · {p} pts',
        bCondenseTitle: '💎 ¡Cristal de Foco Completo!',
        bCondenseSub: '+2 Astral y +1 Rocío Verde · descansa un momento',
        bDewTitle: '💧 +{n} Loseta(s) de Rocío',
        bDewSub: 'Pausar con equilibrio hace florecer la isla',
        bRestTitle: '🌿 45m seguidos de enfoque',
        bRestSub: 'Descansa 3 min para regar tu isla celeste',
        bRestAction: 'Regar Rocío',
        actionOpen: 'Abrir Isla',
      },
    },
    'pt-BR': {
      title: 'Ilhas Tecelãs',
      subFlow: 'Fluxo · 0-FPS',
      subSandbox: 'Sandbox · Ilimitado',
      tabletTag: 'Caneta +25%',
      droughtTag: 'Seca · Pausa ajuda',
      nightTag: 'Luzes da Noite',
      flow: '🌿 Fluxo',
      sandbox: '🎨 Livre',
      condenseIdle: '💎 Foco {mins}m',
      condenseRun: '💎 {time}',
      atlas: '🗺️ Atlas',
      dewBtn: '💧 Orvalho',
      rotateBtn: '↻ Girar 60° [R]',
      inscribeBtn: '🏷️ Placa',
      newIslandBtn: '✨ Nova Ilha',
      prosperity: 'Prosper.',
      bestIsland: 'Melhor Ilha',
      wondersLabel: 'Maravilhas',
      plaques: 'Placas',
      today: 'Hoje T/C',
      rhythm: 'Foco/Orv.',
      hint: 'Clique construir · Dir./R girar · Clique placa · Barra troca elemento',
      elems: { craft: 'Ofício', astral: 'Astral', verdant: 'Orvalho' },
      archs: {
        cottage: 'Chalé Nuvem',
        windmill: 'Moinho Brisa',
        sky_forge: 'Forja Âmbar',
        crystal_spire: 'Pináculo Estelar',
        observatory: 'Cúpula Astral',
        aether_obelisk: 'Obelisco Éter',
        sakura_grove: 'Bosque Sakura',
        cat_tree: 'Árvore dos Gatos',
        cloud_cascade: 'Cascata Nuvem',
      },
      wonders: {
        sky_sanctuary: 'Santuário Véu-Nuvem',
        astral_athenaeum: 'Ateneu Astral',
        dawn_beacon: 'Farol da Aurora',
        prism_pavilion: 'Pavilhão Prisma',
        cat_belltower: 'Campanário Felino',
        sky_conservatory: 'Estufa Celeste',
      },
      wonderDescs: {
        sky_sanctuary: 'Quedas d’água que acalmam dias intensos',
        astral_athenaeum: 'Onde o foco profundo vira sabedoria',
        dawn_beacon: 'Farol guia de cada entrega importante',
        prism_pavilion: 'Reflete traços de arte e inspiração',
        cat_belltower: 'Toca em pausas saudáveis e conquistas',
        sky_conservatory: 'Floresce quando trabalho e pausa se equilibram',
      },
      presets: ['Marco técnico', 'Bug difícil resolvido', 'Release no ar!', 'Arte finalizada', 'Fim no horário', 'Foco 1h'],
      queueEmpty: 'Fila de blocos vazia',
      queueEmptySub: 'Digite, foque ou descanse · ou use Livre',
      nextTileSub: '+{pts}/borda · {remaining} na fila',
      sandboxSub: 'Construção livre · Clique num hex vazio',
      hoverPreview: '✨ {edges} bordas +{pts}{wonder}',
      hoverWonderTag: ' · 🌟 Maravilha!',
      hoverRingTag: ' · 💫 Anel Perfeito!',
      hoverInscribed: 'Clique para gravar/ver placa',
      toastWonder: '🌟 Maravilha: {name} +{pts}!',
      toastLandmark: '🏛️ Marco evoluído: {name} +{pts}',
      toastRing: '💫 6 bordas perfeitas! +1 bloco +{pts}',
      toastDew: '💧 Chuva mansa: +{n} bloco Orvalho!',
      toastDroughtHeal: '🌿 A chuva renovou sua ilha celeste!',
      toastPlaqueSaved: '🏷️ Placa gravada',
      toastNewIsland: '🏝️ Nova ilha: {name}',
      toastExportMd: '📝 Crônica Markdown exportada',
      toastSavedPng: '📷 Pôster salvo em PNG',
      toastCopiedPng: '📋 Pôster copiado',
      toastExportFail: 'Exportação cancelada ou falhou',
      toastCondenseStart: '💎 Condensador {mins}m ativo no Dock',
      toastCondenseDone: '💎 Foco concluído! +2 Astral · +1 Orvalho',
      toastCondenseCancel: 'Condensador parado',
      condenseConfirmCancel: 'Clique novamente para cancelar o Condensador',
      plaqueTitle: '🏷️ Detalhes e Placa de Marco',
      plaquePlaceholder: 'Registre sua conquista (máx. 24)…',
      plaqueMeta: '{elem} · {date} · {keys} teclas',
      plaqueSave: 'Salvar',
      plaqueClear: 'Limpar',
      atlasTitle: '🗺️ Atlas do Arquipélago e Maravilhas',
      atlasSub: 'Cada ilha guarda um capítulo. 3 elementos vizinhos com >=2 encaixes despertam Maravilhas.',
      atlasNew: 'Nova Ilha Fluxo',
      atlasImport: 'Importar JSON',
      atlasExport: 'Exportar JSON',
      maxIslandsWarn: 'Limite de 12 ilhas — exclua uma ilha antiga no Atlas',
      sandboxEraseBtn: '🧹 Apagar',
      sandboxEraseSub: 'Clique em um bloco colocado para removê-lo',
      sandboxErased: '🧹 Bloco removido',
      atlasRecipeHint: 'Requer blocos Ofício+Astral+Orvalho vizinhos com >=2 encaixes (Fluxo)',
      dockCooldownMsg: '💧 Orvalho em recarga — faça uma breve pausa antes',
      renamePlaceholder: 'Novo nome da ilha…',
      renameSaved: '🏝️ Ilha renomeada',
      isleDeleted: '🗑️ Ilha removida',
      centerTitle: '🐾 Praça Coração',
      islandPrefix: 'Ilha Celeste #{n}',
      sandboxIslandName: 'Diorama Livre',
      hud: {
        quickLabel: '💧Orv.',
        quickTip: 'Colher orvalho da pausa e alongar com seu gato',
        dockUnit: 'pts',
        dockCondense: '💎 {n}',
        dockBadgeTiles: '🧱 {n}',
        dockBadgeWonders: '🌟 {w}/6',
        dockTip: 'Ilhas Tecelãs · {p} pts · {w}/6 Maravilhas · {q} blocos',
        hudOn: '📌 Dock e bolhas ativados',
        hudOff: '📌 Dock e bolhas pausados',
        reactOn: '🐾 Reações do pet e pausas ativos',
        reactOff: '🐾 Reações do pet e pausas inativos',
        bWonderTitle: '🌟 Maravilha: {name}!',
        bWonderSub: '{pet} comemora · {p} pts',
        bCondenseTitle: '💎 Cristal de Foco Pronto!',
        bCondenseSub: '+2 Astral e +1 Orvalho · faça uma pausa',
        bDewTitle: '💧 +{n} Bloco(s) de Orvalho',
        bDewSub: 'Pausas equilibradas fazem a ilha florescer',
        bRestTitle: '🌿 45m seguidos de foco',
        bRestSub: 'Descanse 3 min para chover orvalho na ilha',
        bRestAction: 'Colher Orv.',
        actionOpen: 'Abrir Ilha',
      },
    },
    'ru-RU': {
      title: 'Небесные Острова',
      subFlow: 'Поток · 0-FPS',
      subSandbox: 'Песочница · Безлимит',
      tabletTag: 'Перо +25%',
      droughtTag: 'Сухо·Пора отдохнуть',
      nightTag: 'Огни ночи',
      flow: '🌿 Поток',
      sandbox: '🎨 Песочн.',
      condenseIdle: '💎 Фокус {mins}м',
      condenseRun: '💎 {time}',
      atlas: '🗺️ Атлас',
      dewBtn: '💧 Роса',
      rotateBtn: '↻ Повернуть 60° [R]',
      inscribeBtn: '🏷️ Табличка',
      newIslandBtn: '✨ Новый о-в',
      prosperity: 'Расцвет',
      bestIsland: 'Рекорд',
      wondersLabel: 'Чудеса',
      plaques: 'Таблички',
      today: 'Сегодня K/C',
      rhythm: 'Фокус/Роса',
      hint: 'Клик строить · ПКМ/R вращать · Клик табличка · Полоса смена',
      elems: { craft: 'Ремесло', astral: 'Астрал', verdant: 'Роса' },
      archs: {
        cottage: 'Облачный дом',
        windmill: 'Мельница ветра',
        sky_forge: 'Янтар. кузня',
        crystal_spire: 'Шпиль звёзд',
        observatory: 'Обсерватория',
        aether_obelisk: 'Обелиск эфира',
        sakura_grove: 'Сакура-роща',
        cat_tree: 'Древо котов',
        cloud_cascade: 'Водопад туч',
      },
      wonders: {
        sky_sanctuary: 'Приют водопада',
        astral_athenaeum: 'Астральный лицей',
        dawn_beacon: 'Маяк рассвета',
        prism_pavilion: 'Призм-павильон',
        cat_belltower: 'Кото-колокольня',
        sky_conservatory: 'Небесная оранжерея',
      },
      wonderDescs: {
        sky_sanctuary: 'Водопады остужают жар напряжённого дня',
        astral_athenaeum: 'Где глубокий фокус становится мудростью',
        dawn_beacon: 'Путеводный огонь каждого релиза',
        prism_pavilion: 'Хранит искры рисунка и вдохновения',
        cat_belltower: 'Звонит в честь перерывов и побед',
        sky_conservatory: 'Цветёт в балансе труда и отдыха',
      },
      presets: ['Этап архитектуры', 'Сложный баг побеждён', 'Удачный релиз!', 'Арт завершён', 'Вовремя закончил', 'Фокус 1ч'],
      queueEmpty: 'Очередь гексов пуста',
      queueEmptySub: 'Печатайте, фокусируйтесь или отдохните',
      nextTileSub: '+{pts}/грань · в запасе {remaining}',
      sandboxSub: 'Свободный режим · Кликните пустой гекс',
      hoverPreview: '✨ {edges} грани +{pts}{wonder}',
      hoverWonderTag: ' · 🌟 Чудо!',
      hoverRingTag: ' · 💫 Идеальное кольцо!',
      hoverInscribed: 'Клик — табличка вехи',
      toastWonder: '🌟 Чудо: {name} +{pts}!',
      toastLandmark: '🏛️ Эволюция: {name} +{pts}',
      toastRing: '💫 6 идеальных граней! +1 гекс +{pts}',
      toastDew: '💧 Дождь росы: +{n} гекс Зелени!',
      toastDroughtHeal: '🌿 Тёплый дождь оживил ваш остров!',
      toastPlaqueSaved: '🏷️ Памятная табличка сохранена',
      toastNewIsland: '🏝️ Открыт остров: {name}',
      toastExportMd: '📝 Хроника Markdown сохранена',
      toastSavedPng: '📷 Постер PNG сохранён',
      toastCopiedPng: '📋 Постер скопирован',
      toastExportFail: 'Экспорт отменён или не удался',
      toastCondenseStart: '💎 Фокус {mins}м запущен в доке у кота',
      toastCondenseDone: '💎 Кристалл готов! +2 Астрал · +1 Роса',
      toastCondenseCancel: 'Конденсатор остановлен',
      condenseConfirmCancel: 'Нажмите ещё раз для отмены Фокуса',
      plaqueTitle: '🏷️ Здание и памятная табличка',
      plaquePlaceholder: 'Запишите достижение (до 24 симв.)…',
      plaqueMeta: '{elem} · {date} · {keys} кл.',
      plaqueSave: 'Сохранить',
      plaqueClear: 'Очистить',
      atlasTitle: '🗺️ Атлас архипелага и чудес',
      atlasSub: 'Каждый остров хранит главу. 3 стихии рядом с >=2 гранями рождают Чудеса.',
      atlasNew: 'Новый о-в потока',
      atlasImport: 'Импорт JSON',
      atlasExport: 'Экспорт JSON',
      maxIslandsWarn: 'Лимит 12 островов — удалите старый в Атласе',
      sandboxEraseBtn: '🧹 Стереть',
      sandboxEraseSub: 'Нажмите на размещённый гекс для удаления',
      sandboxErased: '🧹 Гекс очищен',
      atlasRecipeHint: 'Нужны гексы Ремесло+Астрал+Роса рядом и >=2 грани (Поток)',
      dockCooldownMsg: '💧 Перезарядка росы — передохните немного',
      renamePlaceholder: 'Новое имя острова…',
      renameSaved: '🏝️ Остров переименован',
      isleDeleted: '🗑️ Остров удалён',
      centerTitle: '🐾 Площадь Сердца',
      islandPrefix: 'Небесный о-в #{n}',
      sandboxIslandName: 'Диорама песочницы',
      hud: {
        quickLabel: '💧Роса',
        quickTip: 'Собрать росу перерыва и потянуться с котом',
        dockUnit: 'очк',
        dockCondense: '💎 {n}',
        dockBadgeTiles: '🧱 {n}',
        dockBadgeWonders: '🌟 {w}/6',
        dockTip: 'Небесные Острова · {p} очк · {w}/6 Чудес · {q} гекс.',
        hudOn: '📌 Док и облачка у кота включены',
        hudOff: '📌 Док и облачка у кота скрыты',
        reactOn: '🐾 Реакции кота и напоминания вкл',
        reactOff: '🐾 Реакции кота и напоминания выкл',
        bWonderTitle: '🌟 Чудо: {name}!',
        bWonderSub: '{pet} радуется · {p} очк',
        bCondenseTitle: '💎 Кристалл фокуса готов!',
        bCondenseSub: '+2 Астрал и +1 Роса · сделайте паузу',
        bDewTitle: '💧 +{n} гекс(ов) Росы',
        bDewSub: 'Отдых дарит силу вашему острову',
        bRestTitle: '🌿 45 минут непрерывного фокуса',
        bRestSub: 'Отдохните 3 мин, чтобы пролить росу на остров',
        bRestAction: 'К росе',
        actionOpen: 'На остров',
      },
    },
    'de-DE': {
      title: 'Wolkenweb-Inseln',
      subFlow: 'Flow · 0-FPS',
      subSandbox: 'Sandbox · Unbegrenzt',
      tabletTag: 'Stift +25%',
      droughtTag: 'Trocken·Pause hilft',
      nightTag: 'Nachtlichter',
      flow: '🌿 Flow',
      sandbox: '🎨 Frei',
      condenseIdle: '💎 Fokus {mins}m',
      condenseRun: '💎 {time}',
      atlas: '🗺️ Atlas',
      dewBtn: '💧 Tauregen',
      rotateBtn: '↻ Drehen 60° [R]',
      inscribeBtn: '🏷️ Tafel',
      newIslandBtn: '✨ Neue Insel',
      prosperity: 'Blüte',
      bestIsland: 'Bestwert',
      wondersLabel: 'Wunder',
      plaques: 'Tafeln',
      today: 'Heute T/K',
      rhythm: 'Fokus/Tau',
      hint: 'Klick bauen · Rechtsklick/R drehen · Tafel klicken · Leiste wählt',
      elems: { craft: 'Handwerk', astral: 'Astral', verdant: 'Taugrün' },
      archs: {
        cottage: 'Wolkenhütte',
        windmill: 'Brisenmühle',
        sky_forge: 'Bernsteinschmiede',
        crystal_spire: 'Sternenspitze',
        observatory: 'Astralkuppel',
        aether_obelisk: 'Äther-Obelisk',
        sakura_grove: 'Sakurahain',
        cat_tree: 'Katzenbaum',
        cloud_cascade: 'Wolkenfall',
      },
      wonders: {
        sky_sanctuary: 'Nebelfall-Refugium',
        astral_athenaeum: 'Astral-Athenäum',
        dawn_beacon: 'Morgenrot-Leuchtturm',
        prism_pavilion: 'Prisma-Wasserpavillon',
        cat_belltower: 'Katzen-Glockenturm',
        sky_conservatory: 'Himmels-Wintergarten',
      },
      wonderDescs: {
        sky_sanctuary: 'Kühle Kaskaden beruhigen lange Code-Tage',
        astral_athenaeum: 'Wo tiefer Fokus zu Kristall-Weisheit wird',
        dawn_beacon: 'Leuchtfeuer für jeden erfolgreichen Release',
        prism_pavilion: 'Fängt Stiftstriche & kreative Funken ein',
        cat_belltower: 'Läutet sanft bei Pausen & Meilensteinen',
        sky_conservatory: 'Blüht bei Balance von Arbeit & Pause auf',
      },
      presets: ['Architektur-Meilenstein', 'Harten Bug gelöst', 'Sauberes Release!', 'Artwork fertig', 'Pünktlich Feierabend', '1h Fokus'],
      queueEmpty: 'Kachel-Vorrat leer',
      queueEmptySub: 'Tippen, fokussieren oder pausieren · o. Frei',
      nextTileSub: '+{pts}/Kante · {remaining} bereit',
      sandboxSub: 'Freies Bauen · Leeres Hex anklicken',
      hoverPreview: '✨ {edges} Kanten +{pts}{wonder}',
      hoverWonderTag: ' · 🌟 Weltwunder!',
      hoverRingTag: ' · 💫 Perfekter Ring!',
      hoverInscribed: 'Klick für Tafel & Details',
      toastWonder: '🌟 Weltwunder: {name} +{pts}!',
      toastLandmark: '🏛️ Wahrzeichen: {name} +{pts}',
      toastRing: '💫 6 Kanten perfekt! +1 Kachel +{pts}',
      toastDew: '💧 Sanfter Tau: +{n} Taugrün-Kachel!',
      toastDroughtHeal: '🌿 Frischer Regen belebt deine Insel!',
      toastPlaqueSaved: '🏷️ Meilenstein-Tafel eingraviert',
      toastNewIsland: '🏝️ Neue Insel: {name}',
      toastExportMd: '📝 Markdown-Chronik exportiert',
      toastSavedPng: '📷 Poster als PNG gespeichert',
      toastCopiedPng: '📋 Poster kopiert',
      toastExportFail: 'Export abgebrochen oder fehlgeschlagen',
      toastCondenseStart: '💎 {mins}-Min. Fokus läuft am Katzen-Dock',
      toastCondenseDone: '💎 Fokus fertig! +2 Astral · +1 Tau',
      toastCondenseCancel: 'Fokus-Kondensator gestoppt',
      condenseConfirmCancel: 'Erneut klicken, um Fokus abzubrechen',
      plaqueTitle: '🏷️ Kachel-Details & Meilenstein-Tafel',
      plaquePlaceholder: 'Erfolg eingravieren (max. 24)…',
      plaqueMeta: '{elem} · {date} · {keys} Tasten',
      plaqueSave: 'Speichern',
      plaqueClear: 'Leeren',
      atlasTitle: '🗺️ Insel-Atlas & Wunder-Kodex',
      atlasSub: 'Jede Insel bewahrt ein Flow-Kapitel. 3 benachbarte Elemente mit >=2 Kanten wecken Weltwunder.',
      atlasNew: 'Neue Flow-Insel',
      atlasImport: 'JSON importieren',
      atlasExport: 'JSON exportieren',
      maxIslandsWarn: 'Maximal 12 Inseln — lösche zuerst eine alte im Atlas',
      sandboxEraseBtn: '🧹 Radieren',
      sandboxEraseSub: 'Klicke auf ein gesetztes Hex zum Entfernen',
      sandboxErased: '🧹 Kachel entfernt',
      atlasRecipeHint: 'Erfordert Handwerk+Astral+Tau nebeneinander & >=2 Kanten (Flow)',
      dockCooldownMsg: '💧 Tau-Abkühlung aktiv — gönn dir erst eine kurze Pause',
      renamePlaceholder: 'Neuer Inselname…',
      renameSaved: '🏝️ Insel umbenannt',
      isleDeleted: '🗑️ Insel entfernt',
      centerTitle: '🐾 Herzstein-Platz',
      islandPrefix: 'Wolkeninsel #{n}',
      sandboxIslandName: 'Sandbox-Diorama',
      hud: {
        quickLabel: '💧 Tau',
        quickTip: 'Pausen-Tau einsammeln & mit Katze strecken',
        dockUnit: 'Pkt',
        dockCondense: '💎 {n}',
        dockBadgeTiles: '🧱 {n}',
        dockBadgeWonders: '🌟 {w}/6',
        dockTip: 'Wolkenweb-Inseln · {p} Pkt · {w}/6 Wunder · {q} Kacheln',
        hudOn: '📌 Katzen-Dock & Blasen aktiv',
        hudOff: '📌 Katzen-Dock & Blasen pausiert',
        reactOn: '🐾 Haustier-Reaktion & Pause aktiv',
        reactOff: '🐾 Haustier-Reaktion & Pause aus',
        bWonderTitle: '🌟 Wunder gebaut: {name}!',
        bWonderSub: '{pet} jubelt · Blüte {p}',
        bCondenseTitle: '💎 Fokus-Kristall fertig!',
        bCondenseSub: '+2 Astral & +1 Tau · gönn dir kurz Luft',
        bDewTitle: '💧 +{n} Taugrün-Kachel(n)',
        bDewSub: 'Ausgewogene Pausen lassen die Insel blühen',
        bRestTitle: '🌿 45 Min. Fokus am Stück',
        bRestSub: '3 Min. Pause schenkt deiner Insel Tauregen',
        bRestAction: 'Tau holen',
        actionOpen: 'Insel öffnen',
      },
    },
  };

  function resolveLocaleKey(raw) {
    if (!raw || typeof raw !== 'string') return 'zh-CN';
    var low = raw.toLowerCase();
    if (low === 'zh-tw' || low === 'zh-hk' || low === 'zh-mo') return 'zh-TW';
    if (low.indexOf('zh') === 0) return 'zh-CN';
    if (low.indexOf('ja') === 0) return 'ja-JP';
    if (low.indexOf('ko') === 0) return 'ko-KR';
    if (low.indexOf('es') === 0) return 'es-ES';
    if (low.indexOf('pt') === 0) return 'pt-BR';
    if (low.indexOf('ru') === 0) return 'ru-RU';
    if (low.indexOf('de') === 0) return 'de-DE';
    return 'en-US';
  }

  function formatCompact(num, loc) {
    var n = Math.max(0, Math.floor(Number(num) || 0));
    var isCjk = loc === 'zh-CN' || loc === 'zh-TW' || loc === 'ja-JP';
    if (isCjk) {
      if (n >= 100000000) return (n / 100000000).toFixed(2).replace(/\.?0+$/, '') + '亿';
      if (n >= 10000) return (n / 10000).toFixed(2).replace(/\.?0+$/, '') + (loc === 'zh-TW' ? '萬' : '万');
      return String(n);
    }
    if (loc === 'ko-KR') {
      if (n >= 100000000) return (n / 100000000).toFixed(2).replace(/\.?0+$/, '') + '억';
      if (n >= 10000) return (n / 10000).toFixed(2).replace(/\.?0+$/, '') + '만';
      return String(n);
    }
    if (n >= 1000000) return (n / 1000000).toFixed(2).replace(/\.?0+$/, '') + 'M';
    if (n >= 10000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    return String(n);
  }

  function fmtTpl(tpl, vars) {
    var out = String(tpl || '');
    for (var k in vars) {
      if (Object.prototype.hasOwnProperty.call(vars, k)) {
        out = out.split('{' + k + '}').join(String(vars[k]));
      }
    }
    return out;
  }

  function rgbToHsl(r, g, b) {
    var rn = r / 255;
    var gn = g / 255;
    var bn = b / 255;
    var max = Math.max(rn, gn, bn);
    var min = Math.min(rn, gn, bn);
    var h = 0;
    var s = 0;
    var l = (max + min) / 2;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
      else if (max === gn) h = (bn - rn) / d + 2;
      else h = (rn - gn) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }

  function hslToHex(h, s, l) {
    function hue2rgb(p, q, t) {
      var tt = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
      if (tt < 1 / 6) return p + (q - p) * 6 * tt;
      if (tt < 1 / 2) return q;
      if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
      return p;
    }
    var r;
    var g;
    var b;
    if (s === 0) {
      r = g = b = l;
    } else {
      var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      var p = 2 * l - q;
      r = hue2rgb(p, q, h + 1 / 3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1 / 3);
    }
    var hex = function (x) {
      var v = Math.max(0, Math.min(255, Math.round(x * 255)));
      return (v < 16 ? '0' : '') + v.toString(16);
    };
    return '#' + hex(r) + hex(g) + hex(b);
  }

  function ensureLuminousHex(r, g, b, fallback) {
    if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return fallback;
    var hsl = rgbToHsl(r, g, b);
    var h = hsl[0];
    var s = Math.max(0.55, Math.min(0.88, hsl[1] < 0.12 ? 0.68 : hsl[1]));
    var l = Math.max(0.60, Math.min(0.78, hsl[2] < 0.45 ? 0.68 : hsl[2]));
    return hslToHex(h, s, l);
  }

  function todayDateStr() {
    var d = new Date();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  }

  function formatMmSs(ms) {
    var total = Math.max(0, Math.ceil(ms / 1000));
    var m = Math.floor(total / 60);
    var s = total % 60;
    return (m < 10 ? '0' + m : m) + ':' + (s < 10 ? '0' + s : s);
  }

  /* ---- Hex Helpers ---- */
  function hexKey(q, r) {
    return q + ',' + r;
  }

  function buildAllHexCoords() {
    var coords = [];
    for (var r = -GRID_RADIUS; r <= GRID_RADIUS; r++) {
      for (var q = -GRID_RADIUS; q <= GRID_RADIUS; q++) {
        if (Math.abs(q + r) <= GRID_RADIUS) coords.push([q, r]);
      }
    }
    return coords;
  }

  var ALL_HEXES = buildAllHexCoords();

  function inHexBounds(q, r) {
    return Math.abs(q) <= GRID_RADIUS && Math.abs(r) <= GRID_RADIUS && Math.abs(q + r) <= GRID_RADIUS;
  }

  /* ---- Tile Blueprint Generation ---- */
  function createTileSpec(elem, idxSeed) {
    var e = ELEMENTS[elem] ? elem : 'craft';
    var archList = ARCHETYPES[e];
    var arch = archList[Math.abs(idxSeed) % archList.length];
    var others = e === 'craft' ? ['astral', 'verdant'] : e === 'astral' ? ['craft', 'verdant'] : ['craft', 'astral'];
    var sec = others[Math.abs(idxSeed >> 1) % 2];
    var rotSeed = Math.abs(idxSeed) % 6;
    // Construct 4 primary edges + 2 secondary complementary edges for rich rotation tactics
    var baseEdges = [e, e, e, sec, e, sec];
    var edges = [];
    for (var i = 0; i < 6; i++) {
      edges.push(baseEdges[(i + rotSeed) % 6]);
    }
    return {
      elem: e,
      arch: arch,
      edges: edges,
      rot: 0,
    };
  }

  function getRotatedEdge(tile, dir) {
    if (!tile) return null;
    if (tile.kind === 'center') return 'wild';
    var edges = tile.edges;
    if (!edges || edges.length !== 6) return tile.elem || 'craft';
    var rot = ((tile.rot || 0) % 6 + 6) % 6;
    return edges[(dir - rot + 6) % 6];
  }

  function createSeedIsland(id, name, isSandbox, localeKey) {
    var tiles = {};
    tiles[hexKey(0, 0)] = {
      q: 0,
      r: 0,
      kind: 'center',
      elem: 'wild',
      tier: 3,
      date: todayDateStr(),
      keysAtPlace: 0,
    };
    if (!isSandbox) {
      var seeds = [
        { q: 1, r: -1, elem: 'craft', arch: 'cottage' },
        { q: -1, r: 0, elem: 'astral', arch: 'crystal_spire' },
        { q: 0, r: 1, elem: 'verdant', arch: 'sakura_grove' },
      ];
      for (var i = 0; i < seeds.length; i++) {
        var sd = seeds[i];
        var sp = createTileSpec(sd.elem, i + 1);
        tiles[hexKey(sd.q, sd.r)] = {
          q: sd.q,
          r: sd.r,
          kind: 'tile',
          elem: sp.elem,
          arch: sd.arch,
          edges: sp.edges,
          rot: 0,
          tier: 1,
          plaque: '',
          date: todayDateStr(),
          keysAtPlace: 0,
        };
      }
    }
    var queue = buildStarterQueue(6);
    return {
      id: id,
      name: name || (isSandbox ? I18N[localeKey].sandboxIslandName : fmtTpl(I18N[localeKey].islandPrefix, { n: 1 })),
      isSandbox: Boolean(isSandbox),
      tiles: tiles,
      prosperity: isSandbox ? 0 : 90,
      queue: queue,
      sandboxElem: 'craft',
      lastPlacedKey: '',
      createdDate: todayDateStr(),
    };
  }

  function buildStarterQueue(count) {
    var order = ['craft', 'astral', 'verdant'];
    var out = [];
    for (var i = 0; i < count; i++) {
      var el = order[i % 3];
      out.push(createTileSpec(el, i * 5 + 3));
    }
    return out;
  }

  /* ---- Audio Synthesizer (Zero External Assets, 100% WebAudio) ---- */
  function createAudio() {
    var ctx = null;
    var muted = false;

    function ensureCtx() {
      if (muted) return null;
      if (!ctx && typeof AudioContext !== 'undefined') {
        try {
          ctx = new AudioContext();
        } catch (e) {
          ctx = null;
        }
      }
      if (ctx && ctx.state === 'suspended') {
        try {
          void ctx.resume();
        } catch (e) {}
      }
      return ctx;
    }

    function tone(freq, dur, type, vol, delay) {
      var ac = ensureCtx();
      if (!ac) return;
      try {
        var t0 = ac.currentTime + (delay || 0);
        var osc = ac.createOscillator();
        var gain = ac.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(vol || 0.08, t0 + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.03);
      } catch (e) {}
    }

    return {
      setMuted: function (m) {
        muted = Boolean(m);
        if (muted && ctx && ctx.state === 'running') {
          try { void ctx.suspend(); } catch (e) {}
        }
      },
      suspend: function () {
        if (ctx && ctx.state === 'running') {
          try { void ctx.suspend(); } catch (e) {}
        }
      },
      place: function (matches) {
        var scale = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3];
        var baseIdx = Math.min(scale.length - 1, Math.max(0, matches));
        tone(scale[baseIdx], 0.14, 'triangle', 0.09, 0);
        if (matches >= 2) tone(scale[Math.min(scale.length - 1, baseIdx + 2)], 0.16, 'sine', 0.07, 0.05);
      },
      wonder: function () {
        var notes = [392.0, 440.0, 523.3, 659.3, 784.0];
        for (var i = 0; i < notes.length; i++) {
          tone(notes[i], 0.24, 'triangle', 0.08, i * 0.055);
        }
      },
      dew: function () {
        tone(587.3, 0.12, 'sine', 0.07, 0);
        tone(880.0, 0.2, 'sine', 0.06, 0.07);
      },
      rotate: function () {
        tone(440, 0.05, 'sine', 0.04, 0);
      },
    };
  }

  /* ---- Runtime State ---- */
  var localeKey = resolveLocaleKey(typeof navigator !== 'undefined' ? navigator.language : 'zh-CN');
  var petMeta = { name: 'KuroCat', breed: 'black', renderMode: '3d', locale: localeKey };
  var skinPalette = { primary: '#7dd3fc', secondary: '#c4b5fd', glow: '#38bdf8' };
  var petImgIdle = null;
  var petImgHappy = null;

  var sysStatus = {
    gameActive: false,
    heavyGpuActive: false,
    tabletActive: false,
    gamepadActive: false,
    idleSecs: 0,
    localHour: new Date().getHours(),
    localMinute: new Date().getMinutes(),
    charging: false,
  };

  var REDUCED_MOTION =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function defaultPersisted() {
    var flowIsle = createSeedIsland('isle_1', null, false, localeKey);
    var sandboxIsle = createSeedIsland('sandbox', null, true, localeKey);
    return {
      schemaVersion: 1,
      playMode: 'flow',
      activeFlowIslandId: flowIsle.id,
      islands: [flowIsle],
      sandboxIsland: sandboxIsle,
      craftProgress: 0,
      astralFocusSecs: 0,
      lastSessionSecsObserved: 0,
      droughtHealedAtSessionSecs: 0,
      droughtCooldownUntil: 0,
      lastDockDewTs: 0,
      breakDewClaimedInPause: false,
      streakDewClaimedInSession: false,
      totalFocusTiles: 0,
      totalDewTiles: 0,
      totalCraftTiles: 0,
      bestProsperity: 90,
      unlockedWonders: [],
      condenserMins: 25,
      condenserEndAt: 0,
      condenserDurationMs: 25 * 60 * 1000,
      lastActivityDate: '',
      lastActivityKeys: 0,
      lastActivityClicks: 0,
      lastHistorySeedDate: '',
      muted: false,
      desktopHud: true,
      reactEnabled: true,
      nextIslandNum: 2,
      tileCounter: 10,
      lastOpenTs: Date.now(),
    };
  }

  var persisted = defaultPersisted();
  var todayKeys = 0;
  var todayClicks = 0;
  var saveTimer = null;
  var toastTimer = null;
  var hasBootstrapped = false;

  // Interactive hover & selection
  var hoverHex = null;
  var selectedHex = null;
  var lastMetrics = { size: 32, cx: 240, cy: 200 };
  var sandboxEraseMode = false;
  var condenseCancelUntil = 0;
  var reconcilingDockDew = false;
  var lastPollUiSig = '';
  var lastStripSig = '';
  var editingIslandId = null;

  function rRect(g, x, y, w, h, rad) {
    var r = Math.min(rad || 0, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
    g.beginPath();
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y);
    g.arcTo(x + w, y, x + w, y + r, r);
    g.lineTo(x + w, y + h - r);
    g.arcTo(x + w, y + h, x + w - r, y + h, r);
    g.lineTo(x + r, y + h);
    g.arcTo(x, y + h, x, y + h - r, r);
    g.lineTo(x, y + r);
    g.arcTo(x, y, x + r, y, r);
    g.closePath();
  }

  function isDroughtActive() {
    var now = Date.now();
    if (sysStatus.idleSecs >= BREAK_IDLE_SECS) return false;
    if ((persisted.lastSessionSecsObserved || 0) <= DROUGHT_WORK_SECS) return false;
    if (now < (persisted.droughtCooldownUntil || 0)) return false;
    var healedAt = persisted.droughtHealedAtSessionSecs || 0;
    if (healedAt > 0 && persisted.lastSessionSecsObserved - healedAt < DROUGHT_WORK_SECS) return false;
    return true;
  }

  // Strict 0-FPS animation engine: rAF runs ONLY while active
  var anim = {
    rafId: null,
    untilMs: 0,
    particles: [],
    floats: [],
    shockwaves: [],
    drops: [], // { key, startMs, durMs }
  };

  // Host integration caches
  var lastDockSig = '';
  var lastCondenserDockBucket = -1;
  var dockPublished = false;
  var dockSyncTimer = null;
  var lastBubbleAt = 0;
  var lastBubblePriority = 0;
  var lastReminderSig = '';
  var condenserDomTimer = null;
  var modalState = null; // null | { kind: 'plaque', q, r } | { kind: 'atlas' }

  var canvas = document.getElementById('island-canvas');
  var ctx = canvas ? canvas.getContext('2d') : null;
  var wrapEl = document.getElementById('island-wrap');
  var previewCanvas = document.getElementById('preview-hex-canvas');
  var previewCtx = previewCanvas ? previewCanvas.getContext('2d') : null;
  var modalEl = document.getElementById('island-modal');
  var hoverPillEl = document.getElementById('hover-pill');
  var toastEl = document.getElementById('toast');
  var audio = createAudio();

  function tObj() {
    return I18N[localeKey] || I18N['zh-CN'];
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    if (toastTimer !== null) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.add('hidden');
      toastTimer = null;
    }, 2600);
  }

  function normalizeIsland(raw, isSandbox) {
    var fallback = createSeedIsland(isSandbox ? 'sandbox' : 'isle_1', null, isSandbox, localeKey);
    if (!raw || typeof raw !== 'object') return fallback;
    var tiles = {};
    if (raw.tiles && typeof raw.tiles === 'object') {
      for (var k in raw.tiles) {
        if (!Object.prototype.hasOwnProperty.call(raw.tiles, k)) continue;
        var t = raw.tiles[k];
        if (t && typeof t === 'object' && inHexBounds(t.q, t.r)) {
          tiles[hexKey(t.q, t.r)] = {
            q: Number(t.q),
            r: Number(t.r),
            kind: t.kind === 'center' ? 'center' : 'tile',
            elem: t.kind === 'center' ? 'wild' : ELEMENTS[t.elem] ? t.elem : 'craft',
            arch: String(t.arch || 'cottage'),
            edges: Array.isArray(t.edges) && t.edges.length === 6 ? t.edges.slice(0, 6) : ['craft', 'craft', 'craft', 'astral', 'craft', 'astral'],
            rot: Math.max(0, Math.min(5, Math.floor(Number(t.rot) || 0))),
            tier: Math.max(1, Math.min(3, Math.floor(Number(t.tier) || 1))),
            wonderId: t.wonderId ? String(t.wonderId) : undefined,
            plaque: typeof t.plaque === 'string' ? t.plaque.slice(0, 24) : '',
            date: String(t.date || todayDateStr()),
            keysAtPlace: Math.max(0, Math.floor(Number(t.keysAtPlace) || 0)),
            pts: Math.max(0, Math.floor(Number(t.pts) || 0)),
          };
        }
      }
    }
    if (!tiles[hexKey(0, 0)]) tiles[hexKey(0, 0)] = fallback.tiles[hexKey(0, 0)];
    var queue = [];
    if (Array.isArray(raw.queue)) {
      for (var i = 0; i < Math.min(48, raw.queue.length); i++) {
        var qItem = raw.queue[i];
        if (qItem && typeof qItem === 'object' && ELEMENTS[qItem.elem]) {
          queue.push({
            elem: qItem.elem,
            arch: String(qItem.arch || ARCHETYPES[qItem.elem][0]),
            edges: Array.isArray(qItem.edges) && qItem.edges.length === 6 ? qItem.edges.slice(0, 6) : createTileSpec(qItem.elem, i).edges,
            rot: Math.max(0, Math.min(5, Math.floor(Number(qItem.rot) || 0))),
          });
        }
      }
    }
    if (isSandbox && queue.length === 0) queue = buildStarterQueue(6);
    return {
      id: String(raw.id || fallback.id),
      name: String(raw.name || fallback.name).slice(0, 20),
      isSandbox: Boolean(isSandbox),
      tiles: tiles,
      prosperity: Math.max(0, Math.floor(Number(raw.prosperity) || 0)),
      queue: queue,
      sandboxElem: ELEMENTS[raw.sandboxElem] || raw.sandboxElem === 'random' ? raw.sandboxElem : 'craft',
      lastPlacedKey: String(raw.lastPlacedKey || ''),
      createdDate: String(raw.createdDate || todayDateStr()),
    };
  }

  function normalizePersisted(raw) {
    var d = defaultPersisted();
    if (!raw || typeof raw !== 'object') return d;
    var islands = [];
    if (Array.isArray(raw.islands)) {
      for (var i = 0; i < Math.min(MAX_ISLANDS, raw.islands.length); i++) {
        islands.push(normalizeIsland(raw.islands[i], false));
      }
    }
    if (islands.length === 0) islands = d.islands;
    var activeId = String(raw.activeFlowIslandId || islands[0].id);
    if (!islands.some(function (is) { return is.id === activeId; })) activeId = islands[0].id;
    var unlocked = [];
    if (Array.isArray(raw.unlockedWonders)) {
      for (var wi = 0; wi < raw.unlockedWonders.length; wi++) {
        var wid = String(raw.unlockedWonders[wi]);
        if (WONDERS.some(function (w) { return w.id === wid; }) && unlocked.indexOf(wid) < 0) unlocked.push(wid);
      }
    }
    var cMins = raw.condenserMins === 15 || raw.condenserMins === 45 ? raw.condenserMins : 25;
    return {
      schemaVersion: 1,
      playMode: raw.playMode === 'sandbox' ? 'sandbox' : 'flow',
      activeFlowIslandId: activeId,
      islands: islands,
      sandboxIsland: normalizeIsland(raw.sandboxIsland, true),
      craftProgress: Math.max(0, Number(raw.craftProgress) || 0),
      astralFocusSecs: Math.max(0, Number(raw.astralFocusSecs) || 0),
      lastSessionSecsObserved: Math.max(0, Number(raw.lastSessionSecsObserved) || 0),
      droughtHealedAtSessionSecs: Math.max(0, Number(raw.droughtHealedAtSessionSecs) || 0),
      droughtCooldownUntil: Math.max(0, Math.floor(Number(raw.droughtCooldownUntil) || 0)),
      lastDockDewTs: Math.max(0, Math.floor(Number(raw.lastDockDewTs) || 0)),
      breakDewClaimedInPause: Boolean(raw.breakDewClaimedInPause),
      streakDewClaimedInSession: Boolean(raw.streakDewClaimedInSession),
      totalFocusTiles: Math.max(0, Math.floor(Number(raw.totalFocusTiles) || 0)),
      totalDewTiles: Math.max(0, Math.floor(Number(raw.totalDewTiles) || 0)),
      totalCraftTiles: Math.max(0, Math.floor(Number(raw.totalCraftTiles) || 0)),
      bestProsperity: Math.max(0, Math.floor(Number(raw.bestProsperity) || 0)),
      unlockedWonders: unlocked,
      condenserMins: cMins,
      condenserEndAt: Math.max(0, Math.floor(Number(raw.condenserEndAt) || 0)),
      condenserDurationMs: Math.max(15 * 60 * 1000, Math.floor(Number(raw.condenserDurationMs) || cMins * 60 * 1000)),
      lastActivityDate: String(raw.lastActivityDate || ''),
      lastActivityKeys: Math.max(0, Math.floor(Number(raw.lastActivityKeys) || 0)),
      lastActivityClicks: Math.max(0, Math.floor(Number(raw.lastActivityClicks) || 0)),
      lastHistorySeedDate: String(raw.lastHistorySeedDate || ''),
      muted: Boolean(raw.muted),
      desktopHud: raw.desktopHud !== false,
      reactEnabled: raw.reactEnabled !== false,
      nextIslandNum: Math.max(2, Math.floor(Number(raw.nextIslandNum) || islands.length + 1)),
      tileCounter: Math.max(10, Math.floor(Number(raw.tileCounter) || 10)),
      lastOpenTs: Math.max(0, Math.floor(Number(raw.lastOpenTs) || Date.now())),
    };
  }

  function currentIsland() {
    if (persisted.playMode === 'sandbox') return persisted.sandboxIsland;
    for (var i = 0; i < persisted.islands.length; i++) {
      if (persisted.islands[i].id === persisted.activeFlowIslandId) return persisted.islands[i];
    }
    return persisted.islands[0];
  }

  function islandStats(isle) {
    var tilesCount = 0;
    var wonderCount = 0;
    var plaqueCount = 0;
    for (var k in isle.tiles) {
      if (!Object.prototype.hasOwnProperty.call(isle.tiles, k)) continue;
      var t = isle.tiles[k];
      if (t.kind === 'center') continue;
      tilesCount += 1;
      if (t.tier >= 3 && t.wonderId) wonderCount += 1;
      if (t.plaque && t.plaque.trim()) plaqueCount += 1;
    }
    return { tilesCount: tilesCount, wonderCount: wonderCount, plaqueCount: plaqueCount };
  }

  function persistNow() {
    if (saveTimer !== null) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    persisted.lastOpenTs = Date.now();
    var api = window.KuroSkill;
    if (api && api.storage && typeof api.storage.set === 'function') {
      try {
        var res = api.storage.set('state', persisted);
        if (res && typeof res.catch === 'function') res.catch(function () {});
      } catch (e) {}
    }
  }

  function schedulePersist() {
    if (saveTimer !== null) return;
    saveTimer = setTimeout(function () {
      saveTimer = null;
      persistNow();
    }, 650);
  }

  /* ---- KuroSkill API v2 Bridge Helpers ---- */
  function callPetReact(action, durationMs) {
    if (!persisted.reactEnabled || sysStatus.gameActive) return;
    var api = window.KuroSkill;
    if (api && api.pet && typeof api.pet.react === 'function') {
      try {
        var r = api.pet.react(action, durationMs ? { durationMs: durationMs } : {});
        if (r && typeof r.catch === 'function') r.catch(function () {});
      } catch (e) {}
    }
  }

  function callPetSfx(sound) {
    if (!persisted.reactEnabled || persisted.muted || sysStatus.gameActive) return;
    var api = window.KuroSkill;
    if (api && api.pet && typeof api.pet.playSfx === 'function') {
      try {
        var r = api.pet.playSfx(sound);
        if (r && typeof r.catch === 'function') r.catch(function () {});
      } catch (e) {}
    }
  }

  function emitBubble(priority, opt) {
    if (!hasBootstrapped || !persisted.desktopHud || sysStatus.gameActive) return;
    var api = window.KuroSkill;
    if (!api || !api.bubble || typeof api.bubble.show !== 'function') return;
    var now = Date.now();
    if (now - lastBubbleAt < 3200 && priority <= lastBubblePriority) return;
    var hud = tObj().hud;
    var title = String(opt.title || '').replace(/\s+/g, ' ').trim().slice(0, 72);
    if (!title) return;
    var sub = String(opt.sub || '').replace(/\s+/g, ' ').trim().slice(0, 84);
    var icon = String(opt.icon || '✨').trim().slice(0, 6);
    var actionLabel = String(opt.actionLabel || hud.actionOpen || '').trim().slice(0, 18);
    var ttlMs = Math.max(2500, Math.min(60000, Math.round(opt.ttlMs || 9000)));
    lastBubbleAt = now;
    lastBubblePriority = priority;
    try {
      var res = api.bubble.show({
        title: title,
        sub: sub,
        icon: icon,
        actionLabel: actionLabel,
        accent: opt.accent || 'sky',
        ttlMs: ttlMs,
      });
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (e) {}
  }

  function syncReminderRule() {
    var api = window.KuroSkill;
    if (!api || !api.reminder || typeof api.reminder.set !== 'function') return;
    var hud = tObj().hud;
    var sig = persisted.reactEnabled ? (localeKey + '|' + (persisted.muted ? '1' : '0')) : 'off';
    if (sig === lastReminderSig) return;
    lastReminderSig = sig;
    try {
      if (!persisted.reactEnabled) {
        if (typeof api.reminder.remove === 'function') {
          var rm = api.reminder.remove('skyweave-rest');
          if (rm && typeof rm.catch === 'function') rm.catch(function () {});
        }
        return;
      }
      var rule = {
        id: 'skyweave-rest',
        kind: 'focus_streak',
        enabled: true,
        thresholdMinutes: 45,
        quietStart: '23:00',
        quietEnd: '08:30',
        title: String(hud.bRestTitle || '').slice(0, 72),
        sub: String(hud.bRestSub || '').slice(0, 84),
        icon: '🌿',
        accent: 'lime',
        actionLabel: String(hud.bRestAction || '').slice(0, 18),
        ttlMs: 14000,
        reaction: 'stretch',
      };
      if (!persisted.muted) rule.sfx = 'notice';
      var res = api.reminder.set(rule);
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (e) {}
  }

  function clearDock() {
    if (dockSyncTimer !== null) {
      clearTimeout(dockSyncTimer);
      dockSyncTimer = null;
    }
    lastDockSig = '';
    lastCondenserDockBucket = -1;
    if (!dockPublished) return;
    dockPublished = false;
    var api = window.KuroSkill;
    if (api && api.dock && typeof api.dock.clear === 'function') {
      try {
        var res = api.dock.clear();
        if (res && typeof res.catch === 'function') res.catch(function () {});
      } catch (e) {}
    }
  }

  function dismissBubble() {
    var api = window.KuroSkill;
    if (api && api.bubble && typeof api.bubble.dismiss === 'function') {
      try {
        var res = api.bubble.dismiss();
        if (res && typeof res.catch === 'function') res.catch(function () {});
      } catch (e) {}
    }
  }

  function flushDockNow() {
    if (dockSyncTimer !== null) {
      clearTimeout(dockSyncTimer);
      dockSyncTimer = null;
    }
    var api = window.KuroSkill;
    if (!api || !api.dock || typeof api.dock.set !== 'function') return;
    if (!persisted.desktopHud) {
      clearDock();
      return;
    }
    var isle = currentIsland();
    var st = islandStats(isle);
    var hud = tObj().hud;
    var now = Date.now();
    var condensing = persisted.condenserEndAt > now;
    var flowIsle = persisted.islands.find(function (x) { return x.id === persisted.activeFlowIslandId; }) || persisted.islands[0];
    var qCount = flowIsle.queue.length;
    var badge = condensing
      ? fmtTpl(hud.dockCondense, { n: qCount }).slice(0, 12)
      : qCount > 0
        ? fmtTpl(hud.dockBadgeTiles, { n: qCount }).slice(0, 12)
        : fmtTpl(hud.dockBadgeWonders, { w: persisted.unlockedWonders.length }).slice(0, 12);

    var quickAction = {
      id: 'claim_dew',
      label: String(hud.quickLabel || '💧 Dew').slice(0, 8),
      tooltip: String(hud.quickTip || '').slice(0, 72),
      counter: {
        storageKey: 'dockDewClaims',
        delta: 1,
        min: 0,
        max: 99,
      },
    };
    if (persisted.reactEnabled) quickAction.reaction = 'stretch';
    if (!persisted.muted) quickAction.sfx = 'chime';

    var payload = {
      value: formatCompact(isle.prosperity, localeKey).slice(0, 24),
      unit: String(hud.dockUnit || 'pts').slice(0, 10),
      badge: badge,
      tooltip: fmtTpl(hud.dockTip, {
        p: formatCompact(isle.prosperity, localeKey),
        w: persisted.unlockedWonders.length,
        q: qCount,
      }).slice(0, 96),
      accent: condensing ? 'violet' : st.wonderCount > 0 ? 'amber' : 'lime',
    };
    var progressBucket = -1;
    if (api.dock.supportsProgress !== false) {
      payload.progress = condensing
        ? Math.max(0, Math.min(1, 1 - (persisted.condenserEndAt - now) / (persisted.condenserDurationMs || 1500000)))
        : Math.max(0, Math.min(1, st.tilesCount / 36));
      progressBucket = Math.round(payload.progress * 100);
    }
    if (api.dock.supportsQuickAction !== false) {
      payload.quickAction = quickAction;
    }
    if (condensing && api.dock.supportsCountdown !== false) {
      payload.countdownTo = persisted.condenserEndAt;
      payload.onFinish = 'keep';
      payload.onFinishBubble = {
        icon: '💎',
        title: String(hud.bCondenseTitle || '').slice(0, 72),
        sub: String(hud.bCondenseSub || '').slice(0, 84),
        actionLabel: String(hud.actionOpen || '').slice(0, 18),
        accent: 'sky',
        ttlMs: 12000,
      };
    }

    var sig = isle.id + '|' + payload.value + '|' + payload.badge + '|' + st.tilesCount + '|' + st.wonderCount + '|' + (condensing ? persisted.condenserEndAt : 0) + '|' + progressBucket + '|' + (persisted.reactEnabled ? 1 : 0) + '|' + (persisted.muted ? 1 : 0) + '|' + localeKey;
    if (dockPublished && sig === lastDockSig) return;
    lastDockSig = sig;
    dockPublished = true;
    lastCondenserDockBucket = condensing ? progressBucket : -1;
    try {
      var res = api.dock.set(payload);
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (e) {}
  }

  function scheduleDockSync(immediate) {
    if (immediate) {
      flushDockNow();
      return;
    }
    if (dockSyncTimer !== null) return;
    dockSyncTimer = setTimeout(function () {
      dockSyncTimer = null;
      flushDockNow();
    }, 600);
  }

  /* ---- Core Hex Placement & Wonder Evaluation ---- */
  function isPlaceableHex(isle, q, r) {
    if (!inHexBounds(q, r)) return false;
    var k = hexKey(q, r);
    if (isle.tiles[k]) return false;
    for (var d = 0; d < 6; d++) {
      var nq = q + HEX_DIRS[d][0];
      var nr = r + HEX_DIRS[d][1];
      if (isle.tiles[hexKey(nq, nr)]) return true;
    }
    return false;
  }

  function getConnectedSize(isle, startQ, startR, elem) {
    var visited = {};
    var stack = [[startQ, startR]];
    visited[hexKey(startQ, startR)] = true;
    var count = 0;
    while (stack.length > 0) {
      var cur = stack.pop();
      count += 1;
      for (var d = 0; d < 6; d++) {
        var nq = cur[0] + HEX_DIRS[d][0];
        var nr = cur[1] + HEX_DIRS[d][1];
        var nk = hexKey(nq, nr);
        if (visited[nk]) continue;
        var nt = isle.tiles[nk];
        if (nt && nt.kind === 'tile' && nt.elem === elem) {
          visited[nk] = true;
          stack.push([nq, nr]);
        }
      }
    }
    return count;
  }

  function pickWonderId(elem, q, r, isle) {
    var idx = Math.abs(q * 7 + r * 13 + Object.keys(isle.tiles).length) % WONDERS.length;
    // Prefer matching bias not yet on this island
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < WONDERS.length; i++) {
        var w = WONDERS[(idx + i) % WONDERS.length];
        if (pass === 0 && w.elemBias !== elem) continue;
        var exists = false;
        for (var k in isle.tiles) {
          if (Object.prototype.hasOwnProperty.call(isle.tiles, k) && isle.tiles[k].wonderId === w.id) {
            exists = true;
            break;
          }
        }
        if (!exists) return w.id;
      }
    }
    return WONDERS[idx].id;
  }

  function evaluatePlacement(isle, tileSpec, q, r) {
    var edgeMatches = 0;
    var matchedDirs = [];
    var neighborTileElems = {};
    neighborTileElems[tileSpec.elem] = true;
    for (var d = 0; d < 6; d++) {
      var nq = q + HEX_DIRS[d][0];
      var nr = r + HEX_DIRS[d][1];
      var nt = isle.tiles[hexKey(nq, nr)];
      if (!nt) continue;
      if (nt.kind === 'tile' && nt.elem) {
        neighborTileElems[nt.elem] = true;
      }
      var myEdge = getRotatedEdge(tileSpec, d);
      var oppEdge = getRotatedEdge(nt, (d + 3) % 6);
      if (oppEdge === 'wild' || myEdge === oppEdge) {
        edgeMatches += 1;
        matchedDirs.push(d);
      }
    }

    var triCount = (neighborTileElems.craft ? 1 : 0) + (neighborTileElems.astral ? 1 : 0) + (neighborTileElems.verdant ? 1 : 0);
    // Simulate connected component size including (q, r)
    var tempKey = hexKey(q, r);
    var prevTemp = isle.tiles[tempKey];
    isle.tiles[tempKey] = { q: q, r: r, kind: 'tile', elem: tileSpec.elem };
    var compSize = getConnectedSize(isle, q, r, tileSpec.elem);
    if (prevTemp) isle.tiles[tempKey] = prevTemp;
    else delete isle.tiles[tempKey];

    var isWonder = triCount === 3 && edgeMatches >= 2;
    var isLandmark = !isWonder && compSize >= 3;
    var neighborCount = 0;
    for (var d2 = 0; d2 < 6; d2++) {
      if (isle.tiles[hexKey(q + HEX_DIRS[d2][0], r + HEX_DIRS[d2][1])]) neighborCount += 1;
    }
    var isPerfectRing = neighborCount === 6 && edgeMatches === 6;

    var pts = 30 + edgeMatches * 20 + (isLandmark ? 80 : 0) + (isWonder ? 260 : 0) + (isPerfectRing ? 200 : 0);
    return {
      edgeMatches: edgeMatches,
      matchedDirs: matchedDirs,
      isWonder: isWonder,
      isLandmark: isLandmark,
      isPerfectRing: isPerfectRing,
      pts: pts,
    };
  }

  function hexToPixel(q, r, m) {
    var x = m.cx + m.size * Math.sqrt(3) * (q + r * 0.5);
    var y = m.cy + m.size * 1.5 * r * ISO_Y;
    return { x: x, y: y };
  }

  function pixelToHex(px, py, m) {
    var ux = px - m.cx;
    var uy = (py - m.cy) / ISO_Y;
    var fq = ((Math.sqrt(3) / 3) * ux - uy / 3) / m.size;
    var fr = ((2 / 3) * uy) / m.size;
    var fs = -fq - fr;
    var rq = Math.round(fq);
    var rr = Math.round(fr);
    var rs = Math.round(fs);
    var dq = Math.abs(rq - fq);
    var dr = Math.abs(rr - fr);
    var ds = Math.abs(rs - fs);
    if (dq > dr && dq > ds) rq = -rr - rs;
    else if (dr > ds) rr = -rq - rs;
    return { q: rq, r: rr };
  }

  /* ---- 0-FPS On-Demand Animation Scheduler ---- */
  function clearTransientAnim() {
    anim.untilMs = 0;
    anim.particles.length = 0;
    anim.floats.length = 0;
    anim.shockwaves.length = 0;
    anim.drops.length = 0;
  }

  function wakeAnim(durationMs) {
    if (document.hidden) return;
    var now = performance.now();
    var target = now + (REDUCED_MOTION ? Math.min(220, durationMs) : durationMs);
    if (target > anim.untilMs) anim.untilMs = target;
    if (anim.rafId !== null) return;

    var lastMs = now;
    function stepFrame(ts) {
      var dt = Math.min(0.05, Math.max(0.004, (ts - lastMs) / 1000));
      lastMs = ts;

      for (var pi = anim.particles.length - 1; pi >= 0; pi--) {
        var pt = anim.particles[pi];
        pt.vy += 120 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) anim.particles.splice(pi, 1);
      }
      for (var fi = anim.floats.length - 1; fi >= 0; fi--) {
        var fl = anim.floats[fi];
        fl.y -= 26 * dt;
        fl.life -= dt;
        if (fl.life <= 0) anim.floats.splice(fi, 1);
      }
      for (var si = anim.shockwaves.length - 1; si >= 0; si--) {
        var sw = anim.shockwaves[si];
        sw.life -= dt;
        sw.r = 10 + (sw.maxR - 10) * (1 - Math.max(0, sw.life / sw.maxLife));
        if (sw.life <= 0) anim.shockwaves.splice(si, 1);
      }
      for (var di = anim.drops.length - 1; di >= 0; di--) {
        if (ts - anim.drops[di].startMs >= anim.drops[di].durMs) {
          anim.drops.splice(di, 1);
        }
      }

      drawFrame(ts);

      var stillBusy =
        ts < anim.untilMs ||
        anim.particles.length > 0 ||
        anim.floats.length > 0 ||
        anim.shockwaves.length > 0 ||
        anim.drops.length > 0;
      if (stillBusy && !document.hidden) {
        anim.rafId = requestAnimationFrame(stepFrame);
      } else {
        anim.rafId = null;
        if (document.hidden) clearTransientAnim();
        drawFrame(ts);
      }
    }
    anim.rafId = requestAnimationFrame(stepFrame);
  }

  function addParticles(x, y, color, count) {
    if (document.hidden) return;
    var n = REDUCED_MOTION ? Math.min(4, count) : count;
    for (var i = 0; i < n; i++) {
      var a = (Math.PI * 2 * i) / n + Math.random() * 0.4;
      var spd = 38 + Math.random() * 75;
      anim.particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.65 - 32,
        r: 2 + Math.random() * 2.2,
        color: color,
        life: 0.45 + Math.random() * 0.35,
      });
    }
  }

  function addFloat(x, y, text, color) {
    if (document.hidden) return;
    anim.floats.push({ x: x, y: y, text: text, color: color, life: 1.05, maxLife: 1.05 });
  }

  function addShockwave(x, y, maxR, color) {
    if (document.hidden) return;
    anim.shockwaves.push({ x: x, y: y, r: 10, maxR: maxR, color: color, life: 0.48, maxLife: 0.48 });
  }

  function activeTileInHand(isle) {
    if (isle.isSandbox) {
      if (!isle.queue.length) isle.queue = buildStarterQueue(6);
      return isle.queue[0];
    }
    return isle.queue[0] || null;
  }

  function placeAt(q, r, overrideRot) {
    var isle = currentIsland();
    if (!isPlaceableHex(isle, q, r)) return false;
    var spec = activeTileInHand(isle);
    if (!spec) {
      showToast(tObj().queueEmptySub);
      return false;
    }
    if (typeof overrideRot === 'number') spec.rot = ((overrideRot % 6) + 6) % 6;

    var ev = evaluatePlacement(isle, spec, q, r);
    var tier = ev.isWonder ? 3 : ev.isLandmark ? 2 : 1;
    var wonderId = ev.isWonder ? pickWonderId(spec.elem, q, r, isle) : undefined;
    var k = hexKey(q, r);
    isle.tiles[k] = {
      q: q,
      r: r,
      kind: 'tile',
      elem: spec.elem,
      arch: spec.arch,
      edges: spec.edges.slice(),
      rot: spec.rot || 0,
      tier: tier,
      wonderId: wonderId,
      plaque: '',
      date: todayDateStr(),
      keysAtPlace: todayKeys,
      pts: ev.pts,
    };
    isle.lastPlacedKey = k;
    isle.prosperity += ev.pts;
    if (!isle.isSandbox && isle.prosperity > persisted.bestProsperity) {
      persisted.bestProsperity = isle.prosperity;
    }

    // Consume active tile; replenish Sandbox queue directly matching selected palette element
    isle.queue.shift();
    if (isle.isSandbox) {
      var nextElem = isle.sandboxElem === 'random'
        ? ['craft', 'astral', 'verdant'][Math.floor(Math.random() * 3)]
        : isle.sandboxElem;
      persisted.tileCounter += 1;
      isle.queue = [createTileSpec(nextElem, persisted.tileCounter)];
    } else if (ev.isPerfectRing) {
      persisted.tileCounter += 1;
      isle.queue.unshift(createTileSpec(spec.elem, persisted.tileCounter));
    }

    var p = hexToPixel(q, r, lastMetrics);
    anim.drops.push({ key: k, startMs: performance.now(), durMs: 420 });
    addParticles(p.x, p.y - 6, ELEMENTS[spec.elem].color, ev.isWonder ? 18 : 9);
    addFloat(p.x, p.y - 18, '+' + ev.pts, ev.isWonder ? '#fde047' : ELEMENTS[spec.elem].color);
    if (ev.edgeMatches >= 2 || ev.isWonder) {
      addShockwave(p.x, p.y, ev.isWonder ? 78 : 42, ev.isWonder ? '#fde047' : ELEMENTS[spec.elem].color);
    }

    var txt = tObj();
    if (ev.isWonder && wonderId) {
      if (!isle.isSandbox && persisted.unlockedWonders.indexOf(wonderId) < 0) {
        persisted.unlockedWonders.push(wonderId);
      }
      var wName = txt.wonders[wonderId] || wonderId;
      audio.wonder();
      showToast(fmtTpl(txt.toastWonder, { name: wName, pts: ev.pts }));
      callPetReact('cheer', 2600);
      callPetSfx('chime');
      emitBubble(5, {
        icon: '🌟',
        title: fmtTpl(txt.hud.bWonderTitle, { name: wName }),
        sub: fmtTpl(txt.hud.bWonderSub, { pet: petMeta.name, p: formatCompact(isle.prosperity, localeKey) }),
        accent: 'amber',
        ttlMs: 9500,
      });
    } else {
      audio.place(ev.edgeMatches);
      if (ev.isPerfectRing) {
        showToast(fmtTpl(txt.toastRing, { pts: ev.pts }));
        callPetReact('happy', 1800);
      } else if (ev.isLandmark) {
        showToast(fmtTpl(txt.toastLandmark, { name: txt.archs[spec.arch] || spec.arch, pts: ev.pts }));
        callPetReact('curious', 1500);
      }
    }

    selectedHex = { q: q, r: r };
    hoverHex = null;
    schedulePersist();
    syncUi();
    wakeAnim(ev.isWonder ? 920 : 520);
    return true;
  }

  function rotateActiveTile(step) {
    var isle = currentIsland();
    var spec = activeTileInHand(isle);
    if (!spec) return;
    spec.rot = ((spec.rot || 0) + (step || 1) + 6) % 6;
    audio.rotate();
    schedulePersist();
    syncUi();
    drawFrame(performance.now());
  }

  function countQueueElem(isle, elem) {
    var c = 0;
    for (var i = 0; i < isle.queue.length; i++) {
      if (isle.queue[i].elem === elem) c += 1;
    }
    return c;
  }

  function bringElementToHand(elem) {
    var isle = currentIsland();
    if (!isle || isle.isSandbox) return false;
    for (var i = 0; i < isle.queue.length; i++) {
      if (isle.queue[i].elem === elem) {
        if (i === 0) return false;
        var picked = isle.queue.splice(i, 1)[0];
        isle.queue.unshift(picked);
        schedulePersist();
        syncUi();
        return true;
      }
    }
    return false;
  }

  function bringQueueIndexToHand(idx) {
    var isle = currentIsland();
    if (!isle || isle.isSandbox || idx <= 0 || idx >= isle.queue.length) return false;
    var picked = isle.queue.splice(idx, 1)[0];
    isle.queue.unshift(picked);
    schedulePersist();
    syncUi();
    return true;
  }

  function sandboxEraseAt(q, r) {
    var isle = currentIsland();
    if (!isle || !isle.isSandbox) return false;
    var k = hexKey(q, r);
    var t = isle.tiles[k];
    if (!t || t.kind === 'center') return false;
    delete isle.tiles[k];
    isle.prosperity = Math.max(0, isle.prosperity - (t.pts || (t.tier === 3 ? 320 : t.tier === 2 ? 120 : 50)));
    if (selectedHex && selectedHex.q === q && selectedHex.r === r) selectedHex = null;
    if (isle.lastPlacedKey === k) isle.lastPlacedKey = '';
    showToast(tObj().sandboxErased);
    schedulePersist();
    syncUi();
    return true;
  }

  function enqueueForgedTile(elem, count, silent) {
    var flowIsle = persisted.islands.find(function (x) { return x.id === persisted.activeFlowIslandId; }) || persisted.islands[0];
    var added = 0;
    for (var i = 0; i < count; i++) {
      if (countQueueElem(flowIsle, elem) >= 16) break;
      persisted.tileCounter += 1;
      flowIsle.queue.push(createTileSpec(elem, persisted.tileCounter));
      added += 1;
    }
    if (elem === 'craft') persisted.totalCraftTiles += added;
    if (elem === 'astral') persisted.totalFocusTiles += added;
    if (elem === 'verdant') persisted.totalDewTiles += added;
    if (!silent && added > 0) {
      schedulePersist();
      syncUi();
    }
    return added;
  }

  function showerDewBlessing(n, reasonBubble) {
    var wasDrought = isDroughtActive();
    var gained = enqueueForgedTile('verdant', n, true);
    if (wasDrought) {
      persisted.droughtHealedAtSessionSecs = persisted.lastSessionSecsObserved || 0;
      persisted.droughtCooldownUntil = Date.now() + 20 * 60 * 1000;
    }
    if (wasDrought || (persisted.lastSessionSecsObserved || 0) >= 2700) {
      persisted.streakDewClaimedInSession = true;
    }
    var p = hexToPixel(0, 0, lastMetrics);
    addParticles(p.x, p.y - 24, '#34d399', 16);
    addShockwave(p.x, p.y, 88, '#34d399');
    audio.dew();
    showToast(wasDrought ? tObj().toastDroughtHeal : fmtTpl(tObj().toastDew, { n: Math.max(1, gained) }));
    callPetReact('stretch', 2200);
    callPetSfx('chime');
    if (reasonBubble && gained > 0) {
      emitBubble(2, {
        icon: '💧',
        title: fmtTpl(tObj().hud.bDewTitle, { n: gained }),
        sub: tObj().hud.bDewSub,
        accent: 'lime',
        ttlMs: 7500,
      });
    }
    schedulePersist();
    syncUi();
    wakeAnim(760);
  }

  /* ---- Sky & Isometric Renderer ---- */
  function skyThemeForStatus() {
    var h = sysStatus.localHour;
    var night = h >= 20 || h < 6;
    var dusk = h >= 17 && h < 20;
    var dawn = h >= 6 && h < 9;
    var drought = isDroughtActive();
    if (night) {
      return { top: '#0c1836', bot: '#060a18', stars: true, clouds: false, sun: false, sunCol: '', warmWindows: true, drought: drought };
    }
    if (dusk) {
      return { top: '#4a2b5e', bot: '#1b1d42', stars: true, clouds: true, sun: true, sunCol: '#fb923c', warmWindows: true, drought: drought };
    }
    if (dawn) {
      return { top: '#315892', bot: '#1a2d52', stars: false, clouds: true, sun: true, sunCol: '#fcd34d', warmWindows: false, drought: drought };
    }
    return { top: '#2466a8', bot: '#122c52', stars: false, clouds: true, sun: true, sunCol: '#fef08a', warmWindows: false, drought: drought };
  }

  function hexVertices(cx, cy, radius, yScale) {
    var pts = [];
    for (var i = 0; i < 6; i++) {
      var a = Math.PI / 6 + (i * Math.PI) / 3;
      pts.push({
        x: cx + radius * Math.cos(a),
        y: cy + radius * Math.sin(a) * yScale,
      });
    }
    return pts;
  }

  function drawIsoHexPrism(g, cx, cy, r, depth, topFill, topHilite, sideL, sideR, strokeCol, lw) {
    var v = hexVertices(cx, cy, r, ISO_Y);
    // Extruded southern rock cliffs: sunlit left cliff (v1->v2) and shadowed right cliffs (v0->v1, v5->v0)
    g.fillStyle = sideL;
    g.beginPath();
    g.moveTo(v[1].x, v[1].y);
    g.lineTo(v[2].x, v[2].y);
    g.lineTo(v[2].x, v[2].y + depth);
    g.lineTo(v[1].x, v[1].y + depth);
    g.closePath();
    g.fill();

    g.fillStyle = sideR;
    g.beginPath();
    g.moveTo(v[0].x, v[0].y);
    g.lineTo(v[1].x, v[1].y);
    g.lineTo(v[1].x, v[1].y + depth);
    g.lineTo(v[0].x, v[0].y + depth);
    g.closePath();
    g.fill();

    g.fillStyle = sideR;
    g.beginPath();
    g.moveTo(v[5].x, v[5].y);
    g.lineTo(v[0].x, v[0].y);
    g.lineTo(v[0].x, v[0].y + depth);
    g.lineTo(v[5].x, v[5].y + depth);
    g.closePath();
    g.fill();

    // Subtle cliff crease highlight along central vertex v1
    g.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(v[1].x, v[1].y);
    g.lineTo(v[1].x, v[1].y + depth);
    g.stroke();

    // Top face with isometric surface gradient highlight
    if (topHilite) {
      var tg = g.createLinearGradient(cx - r * 0.7, cy - r * 0.5, cx + r * 0.7, cy + r * 0.5);
      tg.addColorStop(0, topHilite);
      tg.addColorStop(1, topFill);
      g.fillStyle = tg;
    } else {
      g.fillStyle = topFill;
    }
    g.beginPath();
    g.moveTo(v[0].x, v[0].y);
    for (var i = 1; i < 6; i++) g.lineTo(v[i].x, v[i].y);
    g.closePath();
    g.fill();

    if (strokeCol) {
      g.strokeStyle = strokeCol;
      g.lineWidth = lw || 1.2;
      g.stroke();
    }
    return v;
  }

  function drawTileEdgeMarkers(g, cx, cy, r, tile, highlightDirs) {
    if (!tile) return;
    var v = hexVertices(cx, cy, r * 0.89, ISO_Y);
    if (tile.kind === 'center') {
      var wildCols = ['#fbbf24', '#38bdf8', '#34d399'];
      for (var wd = 0; wd < 6; wd++) {
        var wa = v[wd];
        var wb = v[(wd + 1) % 6];
        var wx = (wa.x + wb.x) * 0.5;
        var wy = (wa.y + wb.y) * 0.5;
        var wmatch = highlightDirs && highlightDirs.indexOf(wd) >= 0;
        g.fillStyle = wmatch ? '#fef08a' : wildCols[wd % 3];
        g.beginPath();
        g.arc(wx, wy, wmatch ? 3.3 : 2.1, 0, Math.PI * 2);
        g.fill();
        if (wmatch) {
          g.strokeStyle = '#ffffff';
          g.lineWidth = 1;
          g.stroke();
        }
      }
      return;
    }
    for (var d = 0; d < 6; d++) {
      var e = getRotatedEdge(tile, d);
      var spec = ELEMENTS[e] || ELEMENTS.craft;
      var a = v[d];
      var b = v[(d + 1) % 6];
      var t1x = a.x + (b.x - a.x) * 0.28;
      var t1y = a.y + (b.y - a.y) * 0.28;
      var t2x = a.x + (b.x - a.x) * 0.72;
      var t2y = a.y + (b.y - a.y) * 0.72;
      var matched = highlightDirs && highlightDirs.indexOf(d) >= 0;
      g.save();
      g.lineCap = 'round';
      g.strokeStyle = matched ? '#fef08a' : spec.edgeColor;
      g.lineWidth = matched ? Math.max(3.0, r * 0.12) : Math.max(2.0, r * 0.08);
      if (matched) {
        g.shadowColor = '#fde047';
        g.shadowBlur = 7;
      }
      g.beginPath();
      g.moveTo(t1x, t1y);
      g.lineTo(t2x, t2y);
      g.stroke();
      g.restore();
    }
  }

  function drawWonderById(g, cx, cy, u, tile, sky) {
    var win = sky.warmWindows ? '#fde047' : '#e0f2fe';
    // Stepped sacred platform shadow & base
    g.fillStyle = 'rgba(7, 11, 24, 0.35)';
    g.beginPath();
    g.ellipse(cx, cy + u * 0.08, u * 1.15, u * 0.52, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#334155';
    rRect(g, cx - u * 0.92, cy - u * 0.34, u * 1.84, u * 0.42, 3);
    g.fill();

    switch (tile.wonderId) {
      case 'sky_sanctuary': {
        // Tiered eastern pagoda + emerald roofs + twin flowing sky waterfalls
        g.fillStyle = '#0ea5e9';
        g.fillRect(cx - u * 0.56, cy - u * 0.32, u * 0.2, u * 0.75);
        g.fillRect(cx + u * 0.36, cy - u * 0.32, u * 0.2, u * 0.75);
        g.fillStyle = '#e2e8f0';
        g.fillRect(cx - u * 0.48, cy - u * 1.48, u * 0.96, u * 1.18);
        g.fillStyle = '#10b981';
        g.beginPath();
        g.moveTo(cx, cy - u * 1.75);
        g.lineTo(cx + u * 1.15, cy - u * 0.88);
        g.lineTo(cx - u * 1.15, cy - u * 0.88);
        g.closePath();
        g.fill();
        g.fillStyle = '#059669';
        g.beginPath();
        g.moveTo(cx, cy - u * 2.48);
        g.lineTo(cx + u * 0.82, cy - u * 1.56);
        g.lineTo(cx - u * 0.82, cy - u * 1.56);
        g.closePath();
        g.fill();
        g.fillStyle = '#fde047';
        g.fillRect(cx - u * 0.07, cy - u * 2.75, u * 0.14, u * 0.3);
        g.fillStyle = win;
        g.fillRect(cx - u * 0.18, cy - u * 0.76, u * 0.36, u * 0.38);
        break;
      }
      case 'astral_athenaeum': {
        // Marble colonnade + sapphire observatory dome + brass telescope barrel
        g.fillStyle = '#e2e8f0';
        g.fillRect(cx - u * 0.78, cy - u * 1.0, u * 1.56, u * 0.7);
        g.fillStyle = '#94a3b8';
        for (var col = -2; col <= 2; col++) {
          g.fillRect(cx + col * u * 0.32 - u * 0.06, cy - u * 0.96, u * 0.12, u * 0.64);
        }
        var domeG = g.createLinearGradient(cx, cy - u * 2.15, cx, cy - u * 0.95);
        domeG.addColorStop(0, '#bae6fd');
        domeG.addColorStop(1, '#2563eb');
        g.fillStyle = domeG;
        g.beginPath();
        g.arc(cx, cy - u * 1.0, u * 0.76, Math.PI, 0);
        g.closePath();
        g.fill();
        g.strokeStyle = '#fbbf24';
        g.lineWidth = Math.max(2.2, u * 0.2);
        g.beginPath();
        g.moveTo(cx + u * 0.18, cy - u * 1.48);
        g.lineTo(cx + u * 0.96, cy - u * 2.18);
        g.stroke();
        g.fillStyle = '#fde047';
        g.beginPath();
        g.arc(cx + u * 0.98, cy - u * 2.2, Math.max(2, u * 0.16), 0, Math.PI * 2);
        g.fill();
        break;
      }
      case 'dawn_beacon': {
        // Tall banded lighthouse tower + sunlit starburst beacon crown
        g.fillStyle = '#fef3c7';
        g.beginPath();
        g.moveTo(cx - u * 0.56, cy - u * 0.3);
        g.lineTo(cx - u * 0.34, cy - u * 1.85);
        g.lineTo(cx + u * 0.34, cy - u * 1.85);
        g.lineTo(cx + u * 0.56, cy - u * 0.3);
        g.closePath();
        g.fill();
        g.fillStyle = '#f59e0b';
        g.fillRect(cx - u * 0.45, cy - u * 1.1, u * 0.9, u * 0.34);
        g.fillStyle = '#fef08a';
        g.beginPath();
        g.arc(cx, cy - u * 2.1, u * 0.36, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = 'rgba(254, 240, 138, 0.72)';
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(cx - u * 1.05, cy - u * 2.1);
        g.lineTo(cx + u * 1.05, cy - u * 2.1);
        g.moveTo(cx, cy - u * 2.7);
        g.lineTo(cx, cy - u * 1.55);
        g.stroke();
        break;
      }
      case 'prism_pavilion': {
        // Crystal lotus pool + arched rose-gold water pavilion + hanging ruby lantern
        g.fillStyle = 'rgba(56, 189, 248, 0.42)';
        g.beginPath();
        g.ellipse(cx, cy - u * 0.28, u * 0.96, u * 0.32, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#fb7185';
        g.fillRect(cx - u * 0.62, cy - u * 1.15, u * 0.16, u * 0.85);
        g.fillRect(cx + u * 0.46, cy - u * 1.15, u * 0.16, u * 0.85);
        g.fillStyle = '#f472b6';
        g.beginPath();
        g.moveTo(cx - u * 1.02, cy - u * 1.15);
        g.quadraticCurveTo(cx, cy - u * 2.08, cx + u * 1.02, cy - u * 1.15);
        g.closePath();
        g.fill();
        g.fillStyle = '#fef08a';
        g.beginPath();
        g.arc(cx, cy - u * 0.92, u * 0.24, 0, Math.PI * 2);
        g.fill();
        break;
      }
      case 'cat_belltower': {
        // Lavender shrine belfry with cat-ear gables + hanging golden bell
        g.fillStyle = '#7c3aed';
        g.fillRect(cx - u * 0.6, cy - u * 1.48, u * 1.2, u * 1.18);
        // Inner arch housing the bell
        g.fillStyle = '#1e1b4b';
        g.beginPath();
        g.arc(cx, cy - u * 0.82, u * 0.36, Math.PI, 0);
        g.lineTo(cx + u * 0.36, cy - u * 0.3);
        g.lineTo(cx - u * 0.36, cy - u * 0.3);
        g.closePath();
        g.fill();
        // Golden bell
        g.fillStyle = '#fbbf24';
        g.beginPath();
        g.arc(cx, cy - u * 0.78, u * 0.22, Math.PI, 0);
        g.lineTo(cx + u * 0.28, cy - u * 0.48);
        g.lineTo(cx - u * 0.28, cy - u * 0.48);
        g.closePath();
        g.fill();
        // Cat-ear peaked roof
        g.fillStyle = '#c4b5fd';
        g.beginPath();
        g.moveTo(cx - u * 0.86, cy - u * 1.44);
        g.lineTo(cx - u * 0.56, cy - u * 2.18);
        g.lineTo(cx - u * 0.16, cy - u * 1.66);
        g.lineTo(cx + u * 0.16, cy - u * 1.66);
        g.lineTo(cx + u * 0.56, cy - u * 2.18);
        g.lineTo(cx + u * 0.86, cy - u * 1.44);
        g.closePath();
        g.fill();
        break;
      }
      default: {
        // sky_conservatory: emerald ribbed glasshouse + blooming sakura crown inside
        g.fillStyle = 'rgba(45, 212, 191, 0.32)';
        g.strokeStyle = '#5eead4';
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(cx, cy - u * 0.36, u * 0.82, Math.PI, 0);
        g.closePath();
        g.fill();
        g.stroke();
        g.fillStyle = '#059669';
        g.beginPath();
        g.arc(cx, cy - u * 0.82, u * 0.48, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#f9a8d4';
        g.beginPath();
        g.arc(cx - u * 0.22, cy - u * 0.96, u * 0.22, 0, Math.PI * 2);
        g.arc(cx + u * 0.22, cy - u * 0.9, u * 0.2, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#fef08a';
        g.beginPath();
        g.arc(cx, cy - u * 1.26, u * 0.16, 0, Math.PI * 2);
        g.fill();
        break;
      }
    }
  }

  function drawBuildingByArch(g, cx, cy, u, tile, sky) {
    var win = sky.warmWindows ? '#fef08a' : '#e0f2fe';
    // Tier-2 Landmark aureole plinth & crown indicator
    if (tile.tier === 2) {
      g.strokeStyle = 'rgba(253, 224, 71, 0.78)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.ellipse(cx, cy - u * 0.04, u * 0.96, u * 0.42, 0, 0, Math.PI * 2);
      g.stroke();
    }
    var arch = tile.arch;
    if (tile.elem === 'craft') {
      if (arch === 'windmill') {
        g.fillStyle = '#b45309';
        g.beginPath();
        g.moveTo(cx - u * 0.5, cy);
        g.lineTo(cx - u * 0.34, cy - u * 1.18);
        g.lineTo(cx + u * 0.34, cy - u * 1.18);
        g.lineTo(cx + u * 0.5, cy);
        g.closePath();
        g.fill();
        g.fillStyle = skinPalette.primary;
        g.beginPath();
        g.moveTo(cx, cy - u * 1.62);
        g.lineTo(cx + u * 0.52, cy - u * 1.16);
        g.lineTo(cx - u * 0.52, cy - u * 1.16);
        g.closePath();
        g.fill();
        g.strokeStyle = '#fef3c7';
        g.lineWidth = 1.7;
        g.beginPath();
        g.moveTo(cx - u * 0.88, cy - u * 1.45);
        g.lineTo(cx + u * 0.88, cy - u * 0.65);
        g.moveTo(cx + u * 0.68, cy - u * 1.68);
        g.lineTo(cx - u * 0.68, cy - u * 0.42);
        g.stroke();
      } else if (arch === 'sky_forge') {
        g.fillStyle = '#78350f';
        rRect(g, cx - u * 0.72, cy - u * 0.75, u * 1.44, u * 0.8, 4);
        g.fill();
        g.fillStyle = '#92400e';
        g.fillRect(cx + u * 0.2, cy - u * 1.45, u * 0.32, u * 0.74);
        g.fillStyle = '#fb923c';
        g.beginPath();
        g.arc(cx - u * 0.14, cy - u * 0.05, u * 0.34, Math.PI, 0);
        g.closePath();
        g.fill();
        g.fillStyle = '#fde047';
        g.beginPath();
        g.arc(cx + u * 0.36, cy - u * 1.58, u * 0.14, 0, Math.PI * 2);
        g.fill();
      } else {
        // cottage (angled 2.5D roof & chimney)
        g.fillStyle = '#b45309';
        g.fillRect(cx - u * 0.68, cy - u * 0.7, u * 0.68, u * 0.74);
        g.fillStyle = '#d97706';
        g.fillRect(cx, cy - u * 0.7, u * 0.68, u * 0.74);
        g.fillStyle = skinPalette.primary;
        g.beginPath();
        g.moveTo(cx, cy - u * 1.38);
        g.lineTo(cx + u * 0.86, cy - u * 0.68);
        g.lineTo(cx - u * 0.86, cy - u * 0.68);
        g.closePath();
        g.fill();
        g.fillStyle = win;
        g.fillRect(cx - u * 0.36, cy - u * 0.5, u * 0.24, u * 0.26);
        g.fillRect(cx + u * 0.14, cy - u * 0.5, u * 0.24, u * 0.26);
      }
      if (tile.tier >= 2) {
        g.fillStyle = '#fde047';
        g.beginPath();
        g.arc(cx, cy - u * 1.66, u * 0.16, 0, Math.PI * 2);
        g.fill();
      }
      return;
    }

    if (tile.elem === 'astral') {
      if (arch === 'observatory') {
        g.fillStyle = '#334155';
        g.fillRect(cx - u * 0.66, cy - u * 0.66, u * 1.32, u * 0.72);
        var og = g.createLinearGradient(cx, cy - u * 1.5, cx, cy - u * 0.6);
        og.addColorStop(0, '#bae6fd');
        og.addColorStop(1, '#3b82f6');
        g.fillStyle = og;
        g.beginPath();
        g.arc(cx, cy - u * 0.66, u * 0.64, Math.PI, 0);
        g.closePath();
        g.fill();
        g.strokeStyle = '#fde047';
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(cx + u * 0.12, cy - u * 1.05);
        g.lineTo(cx + u * 0.72, cy - u * 1.54);
        g.stroke();
      } else if (arch === 'aether_obelisk') {
        var floatY = -u * 0.25;
        g.fillStyle = '#38bdf8';
        g.beginPath();
        g.moveTo(cx, cy - u * 1.85);
        g.lineTo(cx + u * 0.42, cy + floatY - u * 0.45);
        g.lineTo(cx, cy + floatY);
        g.lineTo(cx - u * 0.42, cy + floatY - u * 0.45);
        g.closePath();
        g.fill();
        g.strokeStyle = '#fde047';
        g.lineWidth = 1.3;
        g.beginPath();
        g.ellipse(cx, cy - u * 0.9, u * 0.78, u * 0.24, -0.25, 0, Math.PI * 2);
        g.stroke();
      } else {
        // crystal_spire (triple faceted shards)
        var hMain = tile.tier >= 2 ? u * 1.82 : u * 1.48;
        var cg = g.createLinearGradient(cx, cy - hMain, cx, cy);
        cg.addColorStop(0, '#e0f2fe');
        cg.addColorStop(0.5, '#38bdf8');
        cg.addColorStop(1, '#4f46e5');
        g.fillStyle = cg;
        g.beginPath();
        g.moveTo(cx, cy - hMain);
        g.lineTo(cx + u * 0.44, cy - u * 0.1);
        g.lineTo(cx, cy + u * 0.14);
        g.lineTo(cx - u * 0.44, cy - u * 0.1);
        g.closePath();
        g.fill();
        g.fillStyle = '#7dd3fc';
        g.beginPath();
        g.moveTo(cx - u * 0.42, cy - u * 0.92);
        g.lineTo(cx - u * 0.15, cy - u * 0.05);
        g.lineTo(cx - u * 0.66, cy - u * 0.05);
        g.closePath();
        g.fill();
      }
      if (tile.tier >= 2) {
        g.strokeStyle = '#fde047';
        g.lineWidth = 1.3;
        g.beginPath();
        g.ellipse(cx, cy - u * 1.15, u * 0.85, u * 0.28, -0.28, 0, Math.PI * 2);
        g.stroke();
      }
      return;
    }

    // Verdant archetypes: sakura_grove, cat_tree, cloud_cascade
    if (arch === 'cloud_cascade') {
      g.fillStyle = '#065f46';
      rRect(g, cx - u * 0.72, cy - u * 0.82, u * 1.44, u * 0.84, 5);
      g.fill();
      g.fillStyle = '#38bdf8';
      g.fillRect(cx - u * 0.24, cy - u * 0.78, u * 0.48, u * 0.86);
      g.fillStyle = '#bae6fd';
      g.beginPath();
      g.ellipse(cx, cy + u * 0.06, u * 0.54, u * 0.18, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#34d399';
      g.beginPath();
      g.arc(cx - u * 0.44, cy - u * 0.88, u * 0.36, 0, Math.PI * 2);
      g.arc(cx + u * 0.44, cy - u * 0.88, u * 0.36, 0, Math.PI * 2);
      g.fill();
    } else if (arch === 'cat_tree') {
      var ts2 = tile.tier >= 2 ? 1.2 : 1.0;
      g.fillStyle = '#78350f';
      g.fillRect(cx - u * 0.2, cy - u * 0.85 * ts2, u * 0.4, u * 0.9 * ts2);
      g.fillStyle = '#10b981';
      g.beginPath();
      g.arc(cx, cy - u * 1.05 * ts2, u * 0.62 * ts2, 0, Math.PI * 2);
      g.fill();
      // Little wooden cat-ear perch inside canopy
      g.fillStyle = '#fbbf24';
      g.beginPath();
      g.moveTo(cx - u * 0.3, cy - u * 0.95 * ts2);
      g.lineTo(cx - u * 0.18, cy - u * 1.22 * ts2);
      g.lineTo(cx, cy - u * 1.0 * ts2);
      g.lineTo(cx + u * 0.18, cy - u * 1.22 * ts2);
      g.lineTo(cx + u * 0.3, cy - u * 0.95 * ts2);
      g.closePath();
      g.fill();
    } else {
      // sakura_grove
      var sc3 = tile.tier >= 2 ? 1.2 : 1.0;
      g.fillStyle = '#78350f';
      g.fillRect(cx - u * 0.14, cy - u * 0.62 * sc3, u * 0.28, u * 0.66 * sc3);
      g.fillStyle = '#f472b6';
      g.beginPath();
      g.arc(cx - u * 0.32, cy - u * 0.72 * sc3, u * 0.42 * sc3, 0, Math.PI * 2);
      g.arc(cx + u * 0.32, cy - u * 0.72 * sc3, u * 0.42 * sc3, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fbcfe8';
      g.beginPath();
      g.arc(cx, cy - u * 1.06 * sc3, u * 0.48 * sc3, 0, Math.PI * 2);
      g.fill();
    }
  }

  function drawTileArchitecture(g, cx, cy, size, tile, sky) {
    if (tile.kind === 'center') {
      var halo = g.createRadialGradient(cx, cy - size * 0.18, 2, cx, cy - size * 0.18, size * 0.98);
      halo.addColorStop(0, skinPalette.primary);
      halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
      g.save();
      g.globalAlpha = 0.34;
      g.fillStyle = halo;
      g.beginPath();
      g.arc(cx, cy - size * 0.18, size * 0.98, 0, Math.PI * 2);
      g.fill();
      g.restore();

      // Stepped Heartstone pedestal
      g.fillStyle = '#334155';
      g.beginPath();
      g.ellipse(cx, cy + 2, size * 0.64, size * 0.34, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = skinPalette.primary;
      g.lineWidth = 1.6;
      g.beginPath();
      g.ellipse(cx, cy - 2, size * 0.56, size * 0.3, 0, 0, Math.PI * 2);
      g.stroke();

      var pImg = anim.drops.length > 0 ? petImgHappy || petImgIdle : petImgIdle || petImgHappy;
      if (pImg) {
        var rad = size * 0.54;
        var pyCenter = cy - size * 0.36;
        g.save();
        g.beginPath();
        g.arc(cx, pyCenter, rad, 0, Math.PI * 2);
        g.clip();
        g.fillStyle = 'rgba(15, 23, 42, 0.85)';
        g.fillRect(cx - rad, pyCenter - rad, rad * 2, rad * 2);
        var sc = Math.max((rad * 2.1) / pImg.width, (rad * 2.1) / pImg.height);
        var pw = pImg.width * sc;
        var ph = pImg.height * sc;
        g.drawImage(pImg, cx - pw * 0.5, pyCenter - ph * 0.5, pw, ph);
        g.restore();
        g.strokeStyle = '#fef08a';
        g.lineWidth = 1.4;
        g.beginPath();
        g.arc(cx, pyCenter, rad, 0, Math.PI * 2);
        g.stroke();
      } else {
        g.fillStyle = '#1e293b';
        g.beginPath();
        g.arc(cx, cy - size * 0.34, size * 0.42, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = skinPalette.primary;
        g.lineWidth = 1.6;
        g.stroke();
        g.fillStyle = '#fde047';
        g.beginPath();
        g.arc(cx - size * 0.13, cy - size * 0.36, 2.3, 0, Math.PI * 2);
        g.arc(cx + size * 0.13, cy - size * 0.36, 2.3, 0, Math.PI * 2);
        g.fill();
      }
      return;
    }

    var u = size * 0.34;
    if (tile.tier === 3 && tile.wonderId) {
      drawWonderById(g, cx, cy, u, tile, sky);
    } else {
      drawBuildingByArch(g, cx, cy, u, tile, sky);
    }

    // Relocate milestone plaque badge cleanly to top-left roof crest (never colliding with edge markers)
    if (tile.plaque && tile.plaque.trim()) {
      g.fillStyle = '#fde047';
      g.strokeStyle = '#090e1c';
      g.lineWidth = 1.2;
      g.beginPath();
      g.arc(cx - size * 0.42, cy - size * 0.56, 4.1, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
  }

  function renderIslandToContext(g, w, h, isle, ts, interactiveOverlay) {
    var sky = skyThemeForStatus();
    var bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, sky.top);
    bg.addColorStop(1, sky.bot);
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    if (sky.drought) {
      var dg = g.createRadialGradient(w * 0.5, h * 0.25, 10, w * 0.5, h * 0.5, w * 0.78);
      dg.addColorStop(0, 'rgba(251, 146, 60, 0.24)');
      dg.addColorStop(1, 'rgba(251, 191, 36, 0.04)');
      g.fillStyle = dg;
      g.fillRect(0, 0, w, h);
    }

    if (sky.sun) {
      var sg = g.createRadialGradient(w * 0.82, h * 0.14, 4, w * 0.82, h * 0.14, h * 0.22);
      sg.addColorStop(0, sky.sunCol);
      sg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      g.fillStyle = sg;
      g.fillRect(0, 0, w, h * 0.45);
    }

    if (sky.clouds) {
      g.fillStyle = 'rgba(241, 245, 249, 0.14)';
      for (var ci0 = 0; ci0 < 4; ci0++) {
        var cx0 = ((ci0 * 147 + 45) % 420) / 420 * w;
        var cy0 = h * (0.09 + (ci0 % 2) * 0.08);
        g.beginPath();
        g.ellipse(cx0, cy0, w * 0.11, 10, 0, 0, Math.PI * 2);
        g.fill();
      }
    }

    if (sky.stars) {
      g.fillStyle = 'rgba(226, 232, 240, 0.78)';
      for (var si = 0; si < 24; si++) {
        var sx = ((si * 97 + 31) % 997) / 997 * w;
        var sy = ((si * 53 + 17) % 503) / 503 * (h * 0.52);
        g.beginPath();
        g.arc(sx, sy, (si % 3 === 0 ? 1.45 : 0.9), 0, Math.PI * 2);
        g.fill();
      }
    }

    var size = Math.max(17, Math.min((w - 26) / 12.6, (h - 28) / 7.2));
    var cx = w * 0.5;
    var cy = h * 0.51;
    var m = { size: size, cx: cx, cy: cy };
    if (interactiveOverlay) lastMetrics = m;

    // Soft floating cloud bed under the archipelago
    g.save();
    g.fillStyle = sky.drought ? 'rgba(251, 191, 36, 0.12)' : 'rgba(186, 230, 253, 0.1)';
    for (var ci = 0; ci < 5; ci++) {
      var cw = size * (2.6 + (ci % 2) * 0.8);
      var pxCloud = cx + (ci - 2) * size * 1.9;
      var pyCloud = cy + size * 2.55 + Math.sin(ci * 1.7) * size * 0.25;
      g.beginPath();
      g.ellipse(pxCloud, pyCloud, cw, size * 0.58, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();

    // Sort all coords back-to-front by r then q for clean 2.5D painter occlusion
    var sorted = ALL_HEXES.slice().sort(function (a, b) {
      if (a[1] !== b[1]) return a[1] - b[1];
      return a[0] - b[0];
    });

    var preview = null;
    var neighborHighlights = {};
    var isErasing = Boolean(isle.isSandbox && sandboxEraseMode);
    if (interactiveOverlay && !isErasing && hoverHex && isPlaceableHex(isle, hoverHex.q, hoverHex.r)) {
      var activeSpec = activeTileInHand(isle);
      if (activeSpec) {
        preview = { q: hoverHex.q, r: hoverHex.r, spec: activeSpec, eval: evaluatePlacement(isle, activeSpec, hoverHex.q, hoverHex.r) };
        for (var hd = 0; hd < preview.eval.matchedDirs.length; hd++) {
          var md = preview.eval.matchedDirs[hd];
          var nk = hexKey(preview.q + HEX_DIRS[md][0], preview.r + HEX_DIRS[md][1]);
          if (!neighborHighlights[nk]) neighborHighlights[nk] = [];
          neighborHighlights[nk].push((md + 3) % 6);
        }
      }
    }

    var depth = size * 0.44;
    for (var i = 0; i < sorted.length; i++) {
      var q = sorted[i][0];
      var r = sorted[i][1];
      var k = hexKey(q, r);
      var tile = isle.tiles[k];
      var pt = hexToPixel(q, r, m);

      if (tile) {
        var dropLift = 0;
        for (var di = 0; di < anim.drops.length; di++) {
          if (anim.drops[di].key === k) {
            var pNorm = Math.min(1, Math.max(0, (ts - anim.drops[di].startMs) / anim.drops[di].durMs));
            dropLift = (1 - pNorm) * (1 - pNorm) * size * 0.9;
          }
        }
        var isSel = interactiveOverlay && selectedHex && selectedHex.q === q && selectedHex.r === r;
        var isEraseHover = interactiveOverlay && sandboxEraseMode && isle.isSandbox && tile.kind !== 'center' && hoverHex && hoverHex.q === q && hoverHex.r === r;
        var el = tile.kind === 'center' ? null : ELEMENTS[tile.elem] || ELEMENTS.craft;
        var topFill = tile.kind === 'center' ? '#1e293b' : tile.tier === 3 ? '#312e81' : el.topA;
        var topHilite = tile.kind === 'center' ? '#334155' : tile.tier === 3 ? '#4c1d95' : el.topB;
        var sideL = tile.kind === 'center' ? '#334155' : el.side;
        var sideR = tile.kind === 'center' ? '#0f172a' : '#0f172a';
        var strokeCol = isEraseHover ? '#fb7185' : isSel ? '#fde047' : tile.kind === 'center' ? skinPalette.primary : el.color;
        drawIsoHexPrism(
          g,
          pt.x,
          pt.y - dropLift,
          size * 0.95,
          depth,
          topFill,
          topHilite,
          sideL,
          sideR,
          strokeCol,
          isEraseHover || isSel ? 2.3 : 1.15
        );
        drawTileEdgeMarkers(
          g,
          pt.x,
          pt.y - dropLift,
          size * 0.95,
          tile,
          neighborHighlights[k] || null
        );
        drawTileArchitecture(g, pt.x, pt.y - dropLift, size, tile, sky);
      } else if (interactiveOverlay && !isErasing && isPlaceableHex(isle, q, r)) {
        var isHover = preview && preview.q === q && preview.r === r;
        var verts = hexVertices(pt.x, pt.y, size * 0.91, ISO_Y);
        g.save();
        g.beginPath();
        g.moveTo(verts[0].x, verts[0].y);
        for (var vi = 1; vi < 6; vi++) g.lineTo(verts[vi].x, verts[vi].y);
        g.closePath();
        if (isHover && preview) {
          var pEl = ELEMENTS[preview.spec.elem];
          g.fillStyle = pEl.topA;
          g.globalAlpha = 0.78;
          g.fill();
          g.globalAlpha = 1;
          g.strokeStyle = preview.eval.isWonder ? '#fde047' : pEl.color;
          g.lineWidth = 2;
          g.stroke();
          drawTileEdgeMarkers(g, pt.x, pt.y, size * 0.92, preview.spec, preview.eval.matchedDirs);
          drawTileArchitecture(g, pt.x, pt.y, size, {
            kind: 'tile',
            elem: preview.spec.elem,
            arch: preview.spec.arch,
            tier: preview.eval.isWonder ? 3 : preview.eval.isLandmark ? 2 : 1,
            wonderId: preview.eval.isWonder ? pickWonderId(preview.spec.elem, preview.q, preview.r, isle) : undefined,
          }, sky);
        } else {
          g.fillStyle = 'rgba(125, 211, 252, 0.08)';
          g.fill();
          g.setLineDash([3, 3]);
          g.strokeStyle = 'rgba(186, 230, 253, 0.36)';
          g.lineWidth = 1;
          g.stroke();
        }
        g.restore();
      }
    }

    if (interactiveOverlay) {
      // Shockwaves
      for (var si2 = 0; si2 < anim.shockwaves.length; si2++) {
        var sw = anim.shockwaves[si2];
        g.save();
        g.globalAlpha = Math.max(0, sw.life / sw.maxLife);
        g.strokeStyle = sw.color;
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(sw.x, sw.y, sw.r, sw.r * ISO_Y, 0, 0, Math.PI * 2);
        g.stroke();
        g.restore();
      }
      // Particles
      for (var pi2 = 0; pi2 < anim.particles.length; pi2++) {
        var pt2 = anim.particles[pi2];
        g.save();
        g.globalAlpha = Math.max(0, pt2.life * 1.4);
        g.fillStyle = pt2.color;
        g.beginPath();
        g.arc(pt2.x, pt2.y, pt2.r, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      // Floating score popups
      for (var fi2 = 0; fi2 < anim.floats.length; fi2++) {
        var fl2 = anim.floats[fi2];
        g.save();
        g.globalAlpha = Math.max(0, fl2.life / fl2.maxLife);
        g.font = '800 13px sans-serif';
        g.textAlign = 'center';
        g.fillStyle = '#090e1c';
        g.fillText(fl2.text, fl2.x + 1, fl2.y + 1);
        g.fillStyle = fl2.color;
        g.fillText(fl2.text, fl2.x, fl2.y);
        g.restore();
      }
    }

    // Selected plaque ribbon along bottom of island canvas
    if (interactiveOverlay && selectedHex) {
      var stTile = isle.tiles[hexKey(selectedHex.q, selectedHex.r)];
      if (stTile && stTile.plaque && stTile.plaque.trim()) {
        g.save();
        g.fillStyle = 'rgba(15, 23, 42, 0.88)';
        g.strokeStyle = 'rgba(253, 224, 71, 0.58)';
        g.lineWidth = 1;
        rRect(g, w * 0.5 - 125, h - 30, 250, 22, 11);
        g.fill();
        g.stroke();
        g.fillStyle = '#fef08a';
        g.font = '700 11px sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('🏷️ ' + stTile.plaque, w * 0.5, h - 19, 234);
        g.restore();
      }
    }
  }

  function drawFrame(ts) {
    if (!ctx || !canvas) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = canvas.width / dpr;
    var h = canvas.height / dpr;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderIslandToContext(ctx, w, h, currentIsland(), ts || performance.now(), true);
    ctx.restore();
  }

  function drawPreviewHex() {
    if (!previewCtx || !previewCanvas) return;
    var w = previewCanvas.width;
    var h = previewCanvas.height;
    previewCtx.clearRect(0, 0, w, h);
    if (sandboxEraseMode && currentIsland().isSandbox) {
      previewCtx.fillStyle = '#fda4af';
      previewCtx.font = '700 20px sans-serif';
      previewCtx.textAlign = 'center';
      previewCtx.textBaseline = 'middle';
      previewCtx.fillText('🧹', w * 0.5, h * 0.5);
      return;
    }
    var spec = activeTileInHand(currentIsland());
    if (!spec) {
      previewCtx.fillStyle = '#475569';
      previewCtx.font = '700 18px sans-serif';
      previewCtx.textAlign = 'center';
      previewCtx.textBaseline = 'middle';
      previewCtx.fillText('∅', w * 0.5, h * 0.5);
      return;
    }
    var el = ELEMENTS[spec.elem] || ELEMENTS.craft;
    drawIsoHexPrism(previewCtx, w * 0.5, h * 0.54, 20, 6, el.topA, el.topB, el.side, '#0f172a', el.color, 1.5);
    drawTileEdgeMarkers(previewCtx, w * 0.5, h * 0.54, 19.5, spec, null);
    drawTileArchitecture(previewCtx, w * 0.5, h * 0.54, 20, { kind: 'tile', elem: spec.elem, arch: spec.arch, tier: 1 }, skyThemeForStatus());
  }

  /* ---- UI Sync ---- */
  function syncUi() {
    var txt = tObj();
    var isle = currentIsland();
    var st = islandStats(isle);
    var flowIsle = persisted.islands.find(function (x) { return x.id === persisted.activeFlowIslandId; }) || persisted.islands[0];
    var byId = function (id) { return document.getElementById(id); };

    var lv = Math.max(1, 1 + Math.floor(isle.prosperity / 450));
    if (byId('level-badge')) byId('level-badge').textContent = '🏝️ Lv.' + lv;
    if (byId('skill-title')) byId('skill-title').textContent = txt.title;

    var flags = [];
    flags.push(petMeta.name);
    flags.push(persisted.playMode === 'sandbox' ? txt.subSandbox : txt.subFlow);
    if (sysStatus.tabletActive) flags.push(txt.tabletTag);
    if (isDroughtActive()) flags.push(txt.droughtTag);
    else if (!sysStatus.tabletActive && (sysStatus.localHour >= 20 || sysStatus.localHour < 6)) flags.push(txt.nightTag);
    if (byId('pet-subtitle')) byId('pet-subtitle').textContent = flags.join(' · ');

    if (byId('btn-mode-flow')) {
      byId('btn-mode-flow').textContent = txt.flow;
      byId('btn-mode-flow').classList.toggle('active', persisted.playMode === 'flow');
    }
    if (byId('btn-mode-sandbox')) {
      byId('btn-mode-sandbox').textContent = txt.sandbox;
      byId('btn-mode-sandbox').classList.toggle('active', persisted.playMode === 'sandbox');
    }

    var presetBtn = byId('btn-condense-preset');
    var cMins = persisted.condenserMins || 25;
    if (presetBtn) {
      presetBtn.textContent = cMins + 'm';
      presetBtn.disabled = persisted.condenserEndAt > Date.now();
    }
    var condBtn = byId('btn-condenser');
    if (condBtn) {
      var leftMs = persisted.condenserEndAt - Date.now();
      if (leftMs > 0) {
        condBtn.textContent = fmtTpl(txt.condenseRun, { time: formatMmSs(leftMs) });
        condBtn.classList.add('running');
      } else {
        condBtn.textContent = fmtTpl(txt.condenseIdle, { mins: cMins });
        condBtn.classList.remove('running');
      }
    }
    if (byId('btn-atlas')) byId('btn-atlas').textContent = txt.atlas;

    // Rhythm progress bars + active element indicator
    var qCraft = countQueueElem(flowIsle, 'craft');
    var qAstral = countQueueElem(flowIsle, 'astral');
    var qVerdant = countQueueElem(flowIsle, 'verdant');
    var activeHand = activeTileInHand(isle);
    var activeElem = activeHand ? activeHand.elem : '';
    if (byId('chip-craft')) byId('chip-craft').classList.toggle('is-selected', !isle.isSandbox && activeElem === 'craft');
    if (byId('chip-astral')) byId('chip-astral').classList.toggle('is-selected', !isle.isSandbox && activeElem === 'astral');
    if (byId('chip-verdant')) byId('chip-verdant').classList.toggle('is-selected', !isle.isSandbox && activeElem === 'verdant');

    var cProg = Math.min(KEYS_PER_CRAFT, Math.floor(persisted.craftProgress));
    if (byId('lbl-craft')) byId('lbl-craft').textContent = '🔨 ' + cProg + '/' + KEYS_PER_CRAFT + (qCraft ? ' · ×' + qCraft : '');
    if (byId('bar-craft')) byId('bar-craft').style.width = Math.min(100, Math.round((cProg / KEYS_PER_CRAFT) * 100)) + '%';

    var aMins = Math.floor((persisted.astralFocusSecs % FOCUS_SECS_PER_ASTRAL) / 60);
    var passiveAstralPct = Math.min(100, Math.round(((persisted.astralFocusSecs % FOCUS_SECS_PER_ASTRAL) / FOCUS_SECS_PER_ASTRAL) * 100));
    var condLeftMs = persisted.condenserEndAt - Date.now();
    var condPct = condLeftMs > 0
      ? Math.max(0, Math.min(100, Math.round((1 - condLeftMs / (persisted.condenserDurationMs || 1500000)) * 100)))
      : 0;
    if (byId('lbl-astral')) {
      byId('lbl-astral').textContent = '💎 ' + aMins + '/15m' + (qAstral ? ' · ×' + qAstral : '');
    }
    if (byId('bar-astral')) byId('bar-astral').style.width = Math.max(passiveAstralPct, condPct) + '%';

    if (byId('lbl-verdant')) byId('lbl-verdant').textContent = '🌿 ×' + qVerdant;

    var dewBtn = byId('btn-shower-dew');
    if (dewBtn) {
      var canFreeDew = (sysStatus.idleSecs >= BREAK_IDLE_SECS && !persisted.breakDewClaimedInPause)
        || isDroughtActive()
        || ((persisted.lastSessionSecsObserved || 0) >= 2700 && !persisted.streakDewClaimedInSession && Date.now() >= (persisted.droughtCooldownUntil || 0));
      dewBtn.textContent = txt.dewBtn;
      dewBtn.classList.toggle('hidden', !canFreeDew);
    }

    // Header toggles
    var hudBtn = byId('btn-hud-toggle');
    if (hudBtn) {
      var api = window.KuroSkill;
      var supportsHud = Boolean(api && (api.dock || api.bubble));
      hudBtn.classList.toggle('hidden', !supportsHud);
      hudBtn.classList.toggle('is-on', persisted.desktopHud);
      hudBtn.classList.toggle('is-off', !persisted.desktopHud);
      hudBtn.setAttribute('aria-pressed', persisted.desktopHud ? 'true' : 'false');
    }
    var reactBtn = byId('btn-react-toggle');
    if (reactBtn) {
      var api2 = window.KuroSkill;
      var supportsReact = Boolean(api2 && ((api2.pet && typeof api2.pet.react === 'function') || (api2.reminder && typeof api2.reminder.set === 'function')));
      reactBtn.classList.toggle('hidden', !supportsReact);
      reactBtn.classList.toggle('is-on', persisted.reactEnabled);
      reactBtn.classList.toggle('is-off', !persisted.reactEnabled);
      reactBtn.setAttribute('aria-pressed', persisted.reactEnabled ? 'true' : 'false');
    }
    if (byId('btn-mute')) {
      byId('btn-mute').textContent = persisted.muted ? '🔇' : '🔊';
      byId('btn-mute').setAttribute('aria-pressed', persisted.muted ? 'true' : 'false');
    }

    // Active tile & upcoming queue
    var activeSpec = activeTileInHand(isle);
    if (byId('active-tile-name')) {
      byId('active-tile-name').textContent = isle.isSandbox && sandboxEraseMode
        ? txt.sandboxEraseBtn
        : activeSpec
          ? (ELEMENTS[activeSpec.elem].icon + ' ' + (txt.archs[activeSpec.arch] || activeSpec.arch))
          : txt.queueEmpty;
    }
    if (byId('active-tile-sub')) {
      byId('active-tile-sub').textContent = isle.isSandbox && sandboxEraseMode
        ? txt.sandboxEraseSub
        : isle.isSandbox
          ? txt.sandboxSub
          : activeSpec
            ? fmtTpl(txt.nextTileSub, { pts: 20, remaining: isle.queue.length })
            : txt.queueEmptySub;
    }

    var strip = byId('upcoming-strip');
    if (strip) {
      var pickIndices = [];
      if (!isle.isSandbox && isle.queue.length > 1) {
        var seenElems = {};
        for (var q1 = 1; q1 < isle.queue.length && pickIndices.length < 3; q1++) {
          var el1 = isle.queue[q1].elem;
          if (!seenElems[el1]) {
            seenElems[el1] = true;
            pickIndices.push(q1);
          }
        }
        for (var q2 = 1; q2 < isle.queue.length && pickIndices.length < 3; q2++) {
          if (pickIndices.indexOf(q2) < 0) pickIndices.push(q2);
        }
        pickIndices.sort(function (a, b) { return a - b; });
      }
      var stripElems = pickIndices.map(function (ix) { return ix + ':' + isle.queue[ix].elem + ':' + isle.queue[ix].arch; });
      var stripSig = (isle.isSandbox ? 'sb:' + isle.sandboxElem + ':' + (sandboxEraseMode ? 1 : 0) : 'fl:' + isle.id + ':' + isle.queue.length + ':' + stripElems.join(',')) + ':' + localeKey;
      if (stripSig !== lastStripSig) {
        lastStripSig = stripSig;
        strip.textContent = '';
        if (isle.isSandbox) {
          var sModes = [
            ['random', '🎲'],
            ['craft', '🔨'],
            ['astral', '💎'],
            ['verdant', '🌿'],
          ];
          for (var sm = 0; sm < sModes.length; sm++) {
            (function (modeId, ico) {
              var b = document.createElement('button');
              b.type = 'button';
              b.className = 'q-chip' + (!sandboxEraseMode && isle.sandboxElem === modeId ? ' active' : '');
              b.textContent = ico;
              b.addEventListener('click', function () {
                var curSb = persisted.sandboxIsland;
                sandboxEraseMode = false;
                curSb.sandboxElem = modeId;
                persisted.tileCounter += 1;
                var nextTileElem = modeId === 'random'
                  ? ['craft', 'astral', 'verdant'][Math.floor(Math.random() * 3)]
                  : modeId;
                curSb.queue = [createTileSpec(nextTileElem, persisted.tileCounter)];
                schedulePersist();
                syncUi();
              });
              strip.appendChild(b);
            })(sModes[sm][0], sModes[sm][1]);
          }
          var eraseBtn = document.createElement('button');
          eraseBtn.type = 'button';
          eraseBtn.id = 'btn-sandbox-erase';
          eraseBtn.className = 'q-chip' + (sandboxEraseMode ? ' erase-active' : '');
          eraseBtn.title = txt.sandboxEraseBtn;
          eraseBtn.textContent = '🧹';
          eraseBtn.addEventListener('click', function () {
            sandboxEraseMode = !sandboxEraseMode;
            syncUi();
          });
          strip.appendChild(eraseBtn);
        } else {
          for (var ui = 0; ui < pickIndices.length; ui++) {
            (function (idx, qEl) {
              var chip = document.createElement('button');
              chip.type = 'button';
              chip.className = 'q-chip';
              chip.title = (txt.elems[qEl.elem] || qEl.elem) + ' · ' + (txt.archs[qEl.arch] || qEl.arch);
              chip.textContent = ELEMENTS[qEl.elem].icon;
              chip.addEventListener('click', function () {
                bringQueueIndexToHand(idx);
              });
              strip.appendChild(chip);
            })(pickIndices[ui], isle.queue[pickIndices[ui]]);
          }
          var remCount = Math.max(0, isle.queue.length - 1 - pickIndices.length);
          if (remCount > 0) {
            var rem = document.createElement('span');
            rem.className = 'q-count-pill';
            rem.textContent = '+' + remCount;
            strip.appendChild(rem);
          }
        }
      }
    }

    if (byId('btn-rotate')) byId('btn-rotate').textContent = txt.rotateBtn;
    if (byId('btn-inscribe')) byId('btn-inscribe').textContent = txt.inscribeBtn;
    if (byId('btn-new-island')) byId('btn-new-island').textContent = txt.newIslandBtn;

    if (byId('lbl-prosperity')) byId('lbl-prosperity').textContent = txt.prosperity;
    if (byId('lbl-best-island')) byId('lbl-best-island').textContent = txt.bestIsland;
    if (byId('lbl-wonders')) byId('lbl-wonders').textContent = txt.wondersLabel;
    if (byId('lbl-plaques')) byId('lbl-plaques').textContent = txt.plaques;
    if (byId('lbl-today')) byId('lbl-today').textContent = txt.today;
    if (byId('lbl-rhythm')) byId('lbl-rhythm').textContent = txt.rhythm;

    if (byId('val-prosperity')) byId('val-prosperity').textContent = formatCompact(isle.prosperity, localeKey);
    if (byId('val-best-island')) byId('val-best-island').textContent = formatCompact(persisted.bestProsperity, localeKey);
    if (byId('val-wonders')) byId('val-wonders').textContent = persisted.unlockedWonders.length + '/' + WONDERS.length;
    if (byId('val-plaques')) byId('val-plaques').textContent = String(st.plaqueCount);
    if (byId('val-today')) byId('val-today').textContent = formatCompact(todayKeys, localeKey) + '/' + formatCompact(todayClicks, localeKey);
    if (byId('val-rhythm')) byId('val-rhythm').textContent = persisted.totalFocusTiles + '/' + persisted.totalDewTiles;
    if (byId('hint-line')) byId('hint-line').textContent = txt.hint;

    drawPreviewHex();
    if (hasBootstrapped) {
      drawFrame(performance.now());
      scheduleDockSync(false);
    }
  }

  /* ---- Hover Pill Sync ---- */
  function syncHoverPill() {
    if (!hoverPillEl) return;
    var isle = currentIsland();
    var txt = tObj();
    if (!hoverHex) {
      hoverPillEl.classList.add('hidden');
      return;
    }
    var existing = isle.tiles[hexKey(hoverHex.q, hoverHex.r)];
    if (existing && existing.kind === 'tile') {
      var title = existing.tier === 3 && existing.wonderId ? (txt.wonders[existing.wonderId] || existing.wonderId) : (txt.archs[existing.arch] || existing.arch);
      if (isle.isSandbox && sandboxEraseMode) {
        hoverPillEl.textContent = '🧹 ' + title + ' · ' + txt.sandboxEraseBtn;
      } else {
        hoverPillEl.textContent = title + (existing.plaque ? ' · 🏷️ ' + existing.plaque : ' · ' + txt.hoverInscribed);
      }
      hoverPillEl.classList.remove('hidden');
      return;
    }
    if (isle.isSandbox && sandboxEraseMode) {
      hoverPillEl.classList.add('hidden');
      return;
    }
    if (isPlaceableHex(isle, hoverHex.q, hoverHex.r)) {
      var spec = activeTileInHand(isle);
      if (spec) {
        var ev = evaluatePlacement(isle, spec, hoverHex.q, hoverHex.r);
        var extra = ev.isWonder ? txt.hoverWonderTag : ev.isPerfectRing ? txt.hoverRingTag : '';
        hoverPillEl.textContent = fmtTpl(txt.hoverPreview, { edges: ev.edgeMatches, pts: ev.pts, wonder: extra });
        hoverPillEl.classList.remove('hidden');
        return;
      }
    }
    hoverPillEl.classList.add('hidden');
  }

  /* ---- Modals: Milestone Plaque & Archipelago Atlas ---- */
  function closeModal() {
    modalState = null;
    if (modalEl) {
      modalEl.classList.add('hidden');
      modalEl.textContent = '';
    }
  }

  function openPlaqueModal(q, r) {
    var isle = currentIsland();
    var tile = isle.tiles[hexKey(q, r)];
    if (!tile || tile.kind === 'center') return false;
    selectedHex = { q: q, r: r };
    modalState = { kind: 'plaque', q: q, r: r };
    renderModal();
    drawFrame(performance.now());
    return true;
  }

  function openAtlasModal() {
    editingIslandId = null;
    modalState = { kind: 'atlas' };
    renderModal();
  }

  function renderModal() {
    if (!modalEl) return;
    if (!modalState) {
      editingIslandId = null;
      modalEl.classList.add('hidden');
      modalEl.textContent = '';
      return;
    }
    var txt = tObj();
    var isle = currentIsland();
    modalEl.classList.remove('hidden');
    modalEl.textContent = '';
    var card = document.createElement('div');
    card.className = 'modal-card';

    var head = document.createElement('div');
    head.className = 'modal-head';
    var titleEl = document.createElement('div');
    titleEl.className = 'modal-title';
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'modal-close';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', closeModal);
    head.append(titleEl, closeBtn);
    card.appendChild(head);

    if (modalState.kind === 'plaque') {
      var t = isle.tiles[hexKey(modalState.q, modalState.r)];
      if (!t || t.kind === 'center') { closeModal(); return; }
      titleEl.textContent = txt.plaqueTitle;
      var sub = document.createElement('div');
      sub.className = 'modal-sub';
      var archTitle = t.tier === 3 && t.wonderId ? (txt.wonders[t.wonderId] || t.wonderId) : (txt.archs[t.arch] || t.arch);
      sub.textContent = archTitle + ' · ' + fmtTpl(txt.plaqueMeta, {
        elem: txt.elems[t.elem] || t.elem,
        date: t.date || todayDateStr(),
        keys: formatCompact(t.keysAtPlace || 0, localeKey),
      });
      var inp = document.createElement('input');
      inp.type = 'text';
      inp.maxLength = 24;
      inp.className = 'plaque-input';
      inp.placeholder = txt.plaquePlaceholder;
      inp.value = t.plaque || '';
      inp.addEventListener('keydown', function (ev) {
        ev.stopPropagation();
        if (ev.key === 'Enter' || ev.code === 'Enter') {
          ev.preventDefault();
          saveBtn.click();
        } else if (ev.key === 'Escape' || ev.code === 'Escape') {
          ev.preventDefault();
          closeModal();
        }
      });

      var presets = document.createElement('div');
      presets.className = 'preset-row';
      for (var pi = 0; pi < txt.presets.length; pi++) {
        (function (label) {
          var pBtn = document.createElement('button');
          pBtn.type = 'button';
          pBtn.className = 'preset-chip';
          pBtn.textContent = label;
          pBtn.addEventListener('click', function () { inp.value = label.slice(0, 24); });
          presets.appendChild(pBtn);
        })(txt.presets[pi]);
      }

      var acts = document.createElement('div');
      acts.className = 'modal-actions';
      var clrBtn = document.createElement('button');
      clrBtn.type = 'button';
      clrBtn.className = 'modal-btn';
      clrBtn.textContent = txt.plaqueClear;
      clrBtn.addEventListener('click', function () {
        t.plaque = '';
        schedulePersist();
        syncUi();
        closeModal();
      });
      var saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'modal-btn primary';
      saveBtn.textContent = txt.plaqueSave;
      saveBtn.addEventListener('click', function () {
        t.plaque = String(inp.value || '').trim().slice(0, 24);
        schedulePersist();
        syncUi();
        showToast(txt.toastPlaqueSaved);
        closeModal();
      });
      acts.append(clrBtn, saveBtn);
      card.append(sub, inp, presets, acts);
      modalEl.appendChild(card);
      inp.focus();
      return;
    }

    // Archipelago Atlas & Wonder Codex
    titleEl.textContent = txt.atlasTitle;
    var atlasSub = document.createElement('div');
    atlasSub.className = 'modal-sub';
    atlasSub.textContent = txt.atlasSub;
    card.appendChild(atlasSub);

    var list = document.createElement('div');
    list.className = 'atlas-list';
    for (var ii = 0; ii < persisted.islands.length; ii++) {
      (function (item, idx) {
        var ist = islandStats(item);
        var wrapRow = document.createElement('div');
        wrapRow.className = 'atlas-row';
        if (editingIslandId === item.id) {
          var rInput = document.createElement('input');
          rInput.type = 'text';
          rInput.maxLength = 20;
          rInput.className = 'plaque-input';
          rInput.placeholder = txt.renamePlaceholder;
          rInput.value = item.name;
          var rSave = document.createElement('button');
          rSave.type = 'button';
          rSave.className = 'atlas-mini-btn';
          rSave.textContent = '✓';
          rSave.addEventListener('click', function () {
            var nextName = String(rInput.value || '').trim().slice(0, 20);
            if (nextName) item.name = nextName;
            editingIslandId = null;
            schedulePersist();
            showToast(txt.renameSaved);
            syncUi();
            renderModal();
          });
          rInput.addEventListener('keydown', function (ev) {
            ev.stopPropagation();
            if (ev.key === 'Enter' || ev.code === 'Enter') {
              ev.preventDefault();
              rSave.click();
            } else if (ev.key === 'Escape' || ev.code === 'Escape') {
              ev.preventDefault();
              editingIslandId = null;
              renderModal();
            }
          });
          wrapRow.append(rInput, rSave);
          list.appendChild(wrapRow);
          setTimeout(function () { rInput.focus(); }, 10);
          return;
        }

        var row = document.createElement('button');
        row.type = 'button';
        row.className = 'atlas-item' + (persisted.playMode === 'flow' && persisted.activeFlowIslandId === item.id ? ' active' : '');
        var left = document.createElement('strong');
        left.textContent = '🏝️ ' + item.name;
        var right = document.createElement('small');
        right.textContent = formatCompact(item.prosperity, localeKey) + ' · ' + ist.tilesCount + '/36 · 🌟' + ist.wonderCount;
        row.append(left, right);
        row.addEventListener('click', function () {
          sandboxEraseMode = false;
          persisted.playMode = 'flow';
          persisted.activeFlowIslandId = item.id;
          selectedHex = null;
          schedulePersist();
          syncUi();
          closeModal();
        });
        wrapRow.appendChild(row);

        var renBtn = document.createElement('button');
        renBtn.type = 'button';
        renBtn.className = 'atlas-mini-btn';
        renBtn.textContent = '✏️';
        renBtn.addEventListener('click', function () {
          editingIslandId = item.id;
          renderModal();
        });
        wrapRow.appendChild(renBtn);

        if (persisted.islands.length > 1) {
          var delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'atlas-mini-btn danger';
          delBtn.textContent = '🗑️';
          delBtn.addEventListener('click', function () {
            persisted.islands.splice(idx, 1);
            if (persisted.activeFlowIslandId === item.id) {
              persisted.activeFlowIslandId = persisted.islands[0].id;
              selectedHex = null;
            }
            schedulePersist();
            showToast(txt.isleDeleted);
            syncUi();
            renderModal();
          });
          wrapRow.appendChild(delBtn);
        }
        list.appendChild(wrapRow);
      })(persisted.islands[ii], ii);
    }
    card.appendChild(list);

    var codex = document.createElement('div');
    codex.className = 'codex-grid';
    for (var wi = 0; wi < WONDERS.length; wi++) {
      var wItem = WONDERS[wi];
      var unlocked = persisted.unlockedWonders.indexOf(wItem.id) >= 0;
      var box = document.createElement('div');
      box.className = 'codex-card' + (unlocked ? ' unlocked' : '');
      var ct = document.createElement('div');
      ct.className = 'c-title';
      ct.textContent = (unlocked ? wItem.icon : '🔒') + ' ' + (txt.wonders[wItem.id] || wItem.id);
      var cs = document.createElement('div');
      cs.className = 'c-sub';
      cs.textContent = unlocked ? (txt.wonderDescs[wItem.id] || '') : txt.atlasRecipeHint;
      box.append(ct, cs);
      codex.appendChild(box);
    }
    card.appendChild(codex);

    var acts2 = document.createElement('div');
    acts2.className = 'modal-actions';
    var expBtn = document.createElement('button');
    expBtn.type = 'button';
    expBtn.className = 'modal-btn';
    expBtn.textContent = txt.atlasExport;
    expBtn.addEventListener('click', function () { void exportJsonBackup(); });
    acts2.appendChild(expBtn);
    if (window.KuroSkill && window.KuroSkill.file && typeof window.KuroSkill.file.pickText === 'function') {
      var impBtn = document.createElement('button');
      impBtn.type = 'button';
      impBtn.className = 'modal-btn';
      impBtn.textContent = txt.atlasImport;
      impBtn.addEventListener('click', function () { void importJsonBackup(); });
      acts2.appendChild(impBtn);
    }
    var newBtn = document.createElement('button');
    newBtn.type = 'button';
    newBtn.className = 'modal-btn primary';
    newBtn.textContent = txt.atlasNew;
    newBtn.addEventListener('click', function () {
      if (createNewFlowIsland(true)) closeModal();
    });
    acts2.appendChild(newBtn);
    card.appendChild(acts2);

    var creds = document.createElement('div');
    creds.className = 'atlas-credits';
    creds.textContent = 'MIT · NanamiAshimato (@nix18) · KCS-SKYWEAVE-ISLES';
    card.appendChild(creds);
    modalEl.appendChild(card);
  }

  function createNewFlowIsland(forceFlow) {
    var txt = tObj();
    sandboxEraseMode = false;
    lastStripSig = '';
    if (forceFlow !== true && persisted.playMode === 'sandbox') {
      persisted.sandboxIsland = createSeedIsland('sandbox', txt.sandboxIslandName, true, localeKey);
      selectedHex = null;
      schedulePersist();
      syncUi();
      showToast(fmtTpl(txt.toastNewIsland, { name: txt.sandboxIslandName }));
      return true;
    }
    if (persisted.islands.length >= MAX_ISLANDS) {
      showToast(txt.maxIslandsWarn);
      return false;
    }
    var n = persisted.nextIslandNum;
    persisted.nextIslandNum += 1;
    var newName = fmtTpl(txt.islandPrefix, { n: n });
    var isle = createSeedIsland('isle_' + n, newName, false, localeKey);
    persisted.playMode = 'flow';
    persisted.islands.unshift(isle);
    persisted.activeFlowIslandId = isle.id;
    selectedHex = null;
    schedulePersist();
    syncUi();
    showToast(fmtTpl(txt.toastNewIsland, { name: newName }));
    wakeAnim(620);
    return true;
  }

  /* ---- 960x640 Poster PNG & Markdown Chronicle Exports ---- */
  function buildPosterDataUrl() {
    var c = document.createElement('canvas');
    c.width = 960;
    c.height = 640;
    var g = c.getContext('2d');
    var isle = currentIsland();
    var st = islandStats(isle);
    var txt = tObj();

    var bg = g.createLinearGradient(0, 0, 960, 640);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(1, '#070b18');
    g.fillStyle = bg;
    g.fillRect(0, 0, 960, 640);

    // Left frame: centered isometric island snapshot (520x490)
    g.save();
    rRect(g, 36, 44, 520, 490, 24);
    g.clip();
    g.translate(36, 44);
    renderIslandToContext(g, 520, 490, isle, performance.now(), false);
    g.restore();

    g.strokeStyle = skinPalette.primary;
    g.lineWidth = 2;
    rRect(g, 36, 44, 520, 490, 24);
    g.stroke();

    // Right column: title, pet, stats, plaques
    g.fillStyle = skinPalette.primary;
    g.font = '800 34px sans-serif';
    g.fillText(txt.title, 586, 92, 340);
    g.fillStyle = '#94a3b8';
    g.font = '600 17px sans-serif';
    g.fillText(isle.name + ' · ' + petMeta.name, 586, 126, 340);

    var cards = [
      [txt.prosperity, formatCompact(isle.prosperity, localeKey), '#fde047'],
      [txt.wondersLabel, persisted.unlockedWonders.length + ' / 6', '#38bdf8'],
      [txt.today, formatCompact(todayKeys, localeKey) + '/' + formatCompact(todayClicks, localeKey), '#34d399'],
      [txt.rhythm, persisted.totalFocusTiles + ' / ' + persisted.totalDewTiles, '#c4b5fd'],
    ];
    for (var i = 0; i < cards.length; i++) {
      var bx = 586 + (i % 2) * 172;
      var by = 158 + Math.floor(i / 2) * 96;
      g.fillStyle = 'rgba(15, 23, 42, 0.9)';
      g.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      g.lineWidth = 1.5;
      rRect(g, bx, by, 158, 82, 14);
      g.fill();
      g.stroke();
      g.fillStyle = '#94a3b8';
      g.font = '600 13px sans-serif';
      g.fillText(cards[i][0], bx + 14, by + 26, 130);
      g.fillStyle = cards[i][2];
      g.font = '800 22px sans-serif';
      g.fillText(cards[i][1], bx + 14, by + 62, 132);
    }

    // Mini Wonder Codex badge strip
    g.fillStyle = '#94a3b8';
    g.font = '700 13px sans-serif';
    g.fillText(txt.wondersLabel + ' (' + persisted.unlockedWonders.length + '/6)', 586, 376, 330);
    for (var mwi = 0; mwi < WONDERS.length; mwi++) {
      var mw = WONDERS[mwi];
      var mwUnlocked = persisted.unlockedWonders.indexOf(mw.id) >= 0;
      var mwx = 586 + mwi * 54;
      var mwy = 388;
      g.fillStyle = mwUnlocked ? 'rgba(251, 191, 36, 0.16)' : 'rgba(15, 23, 42, 0.72)';
      g.strokeStyle = mwUnlocked ? mw.color : 'rgba(148, 163, 184, 0.22)';
      g.lineWidth = 1.2;
      rRect(g, mwx, mwy, 46, 36, 9);
      g.fill();
      g.stroke();
      g.font = '700 17px sans-serif';
      g.textAlign = 'center';
      g.fillStyle = mwUnlocked ? '#fef08a' : '#475569';
      g.fillText(mwUnlocked ? mw.icon : '🔒', mwx + 23, mwy + 24);
    }
    g.textAlign = 'left';

    // Milestone plaques list
    var plaques = [];
    for (var k in isle.tiles) {
      if (Object.prototype.hasOwnProperty.call(isle.tiles, k) && isle.tiles[k].plaque) {
        plaques.push('🏷️ ' + isle.tiles[k].plaque + ' (' + isle.tiles[k].date + ')');
      }
    }
    g.fillStyle = '#cbd5e1';
    g.font = '700 14px sans-serif';
    g.fillText(txt.plaques + ' (' + plaques.length + ')', 586, 456, 330);
    g.fillStyle = '#fef08a';
    g.font = '600 13.5px sans-serif';
    for (var pi = 0; pi < Math.min(4, plaques.length); pi++) {
      g.fillText(plaques[pi], 586, 484 + pi * 24, 336);
    }

    g.fillStyle = '#64748b';
    g.font = '500 14px sans-serif';
    g.fillText('KuroCat Skill · KCS-SKYWEAVE-ISLES · Author: NanamiAshimato (@nix18) · MIT', 36, 594, 888);
    return c.toDataURL('image/png');
  }

  async function exportPosterPng(copyOnly) {
    var txt = tObj();
    var dataUrl = buildPosterDataUrl();
    var api = window.KuroSkill;
    try {
      if (api && api.image) {
        if (copyOnly && typeof api.image.copyPng === 'function') {
          await api.image.copyPng(dataUrl);
          showToast(txt.toastCopiedPng);
          return;
        }
        if (!copyOnly && typeof api.image.savePng === 'function') {
          await api.image.savePng(dataUrl, 'KuroCat-Skyweave-Isles.png');
          showToast(txt.toastSavedPng);
          return;
        }
      }
      var a = document.createElement('a');
      a.href = dataUrl;
      a.download = 'KuroCat-Skyweave-Isles.png';
      a.click();
      showToast(txt.toastSavedPng);
    } catch (e) {
      showToast(txt.toastExportFail);
    }
  }

  function buildMarkdownJournal() {
    var txt = tObj();
    var lines = [
      '# 🏝️ ' + txt.title + ' — ' + petMeta.name,
      '',
      '- Date: ' + todayDateStr(),
      '- Best Prosperity: ' + persisted.bestProsperity,
      '- Wonders Unlocked: ' + persisted.unlockedWonders.length + ' / ' + WONDERS.length,
      '- Rhythm Forged: Craft ' + persisted.totalCraftTiles + ' · Astral ' + persisted.totalFocusTiles + ' · Verdant Dew ' + persisted.totalDewTiles,
      '- Skill: KCS-SKYWEAVE-ISLES · NanamiAshimato (@nix18) · MIT',
      '',
    ];
    for (var i = 0; i < persisted.islands.length; i++) {
      var is = persisted.islands[i];
      var st = islandStats(is);
      lines.push('## ' + is.name + ' (' + is.prosperity + ' pts, ' + st.tilesCount + '/36 tiles, ' + st.wonderCount + ' Wonders)');
      for (var k in is.tiles) {
        if (!Object.prototype.hasOwnProperty.call(is.tiles, k)) continue;
        var t = is.tiles[k];
        if (t.kind === 'center') continue;
        if (t.tier >= 3 || (t.plaque && t.plaque.trim())) {
          var name = t.wonderId ? (txt.wonders[t.wonderId] || t.wonderId) : (txt.archs[t.arch] || t.arch);
          lines.push('- [' + (t.date || todayDateStr()) + '] **' + name + '**' + (t.plaque ? ' — ' + t.plaque : ''));
        }
      }
      lines.push('');
    }
    return lines.join('\n');
  }

  async function exportMarkdownJournal() {
    var txt = tObj();
    var content = buildMarkdownJournal();
    var api = window.KuroSkill;
    try {
      if (api && api.file && typeof api.file.saveText === 'function') {
        var r = await api.file.saveText({
          title: txt.title,
          defaultName: 'KuroCat-Skyweave-Chronicle.md',
          extensions: ['md', 'txt'],
          content: content,
        });
        if (r && r.cancelled) return;
        showToast(txt.toastExportMd);
        return;
      }
      var blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'KuroCat-Skyweave-Chronicle.md';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      showToast(txt.toastExportMd);
    } catch (e) {
      showToast(txt.toastExportFail);
    }
  }

  async function exportJsonBackup() {
    var txt = tObj();
    var content = JSON.stringify(persisted, null, 2);
    var api = window.KuroSkill;
    try {
      if (api && api.file && typeof api.file.saveText === 'function') {
        var r = await api.file.saveText({
          title: txt.atlasExport,
          defaultName: 'KuroCat-Skyweave-Backup.json',
          extensions: ['json'],
          content: content,
        });
        if (r && r.cancelled) return;
        showToast(txt.atlasExport);
        return;
      }
      var blob = new Blob([content], { type: 'application/json;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'KuroCat-Skyweave-Backup.json';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      showToast(txt.atlasExport);
    } catch (e) {
      showToast(txt.toastExportFail);
    }
  }

  function isValidSkyweaveBackup(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
    if (Number(obj.schemaVersion) !== 1) return false;
    if (!Array.isArray(obj.islands) || obj.islands.length === 0) return false;
    for (var i = 0; i < obj.islands.length; i++) {
      var item = obj.islands[i];
      if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
      if (!item.tiles || typeof item.tiles !== 'object' || Array.isArray(item.tiles)) return false;
    }
    if (obj.sandboxIsland !== undefined) {
      if (!obj.sandboxIsland || typeof obj.sandboxIsland !== 'object' || Array.isArray(obj.sandboxIsland)) return false;
      if (!obj.sandboxIsland.tiles || typeof obj.sandboxIsland.tiles !== 'object' || Array.isArray(obj.sandboxIsland.tiles)) return false;
    }
    return true;
  }

  async function importJsonBackup() {
    var api = window.KuroSkill;
    if (!api || !api.file || typeof api.file.pickText !== 'function') return;
    try {
      var picked = await api.file.pickText({ title: tObj().atlasImport, extensions: ['json'] });
      if (!picked || picked.cancelled || !picked.content) return;
      var parsed = JSON.parse(picked.content);
      if (!isValidSkyweaveBackup(parsed)) {
        showToast(tObj().toastExportFail);
        return;
      }
      persisted = normalizePersisted(parsed);
      sandboxEraseMode = false;
      condenseCancelUntil = 0;
      lastStripSig = '';
      selectedHex = null;
      audio.setMuted(persisted.muted);
      checkCondenserCompletion();
      if (persisted.condenserEndAt > Date.now()) startCondenserDomTick();
      else stopCondenserDomTick();
      syncReminderRule();
      schedulePersist();
      syncUi();
      scheduleDockSync(true);
      closeModal();
      wakeAnim(500);
    } catch (e) {
      showToast(tObj().toastExportFail);
    }
  }

  /* ---- Focus Crystal Condenser & Activity Ingestion ---- */
  function cycleCondenserPreset() {
    checkCondenserCompletion();
    if (persisted.condenserEndAt > Date.now()) return;
    var order = [15, 25, 45];
    var idx = order.indexOf(persisted.condenserMins || 25);
    persisted.condenserMins = order[(idx + 1) % order.length];
    persisted.condenserDurationMs = persisted.condenserMins * 60 * 1000;
    schedulePersist();
    syncUi();
  }

  function startOrToggleCondenser() {
    checkCondenserCompletion();
    var now = Date.now();
    var txt = tObj();
    if (persisted.condenserEndAt > now) {
      if (now < condenseCancelUntil) {
        condenseCancelUntil = 0;
        persisted.condenserEndAt = 0;
        stopCondenserDomTick();
        schedulePersist();
        syncUi();
        scheduleDockSync(true);
        showToast(txt.toastCondenseCancel);
      } else {
        condenseCancelUntil = now + 3500;
        showToast(txt.condenseConfirmCancel);
      }
      return;
    }
    condenseCancelUntil = 0;
    var mins = persisted.condenserMins || 25;
    persisted.condenserDurationMs = mins * 60 * 1000;
    persisted.condenserEndAt = now + persisted.condenserDurationMs;
    startCondenserDomTick();
    schedulePersist();
    syncUi();
    scheduleDockSync(true);
    showToast(fmtTpl(txt.toastCondenseStart, { mins: mins }));
    callPetReact('curious', 1600);
    callPetSfx('notice');
  }

  function checkCondenserCompletion() {
    if (persisted.condenserEndAt > 0 && Date.now() >= persisted.condenserEndAt) {
      condenseCancelUntil = 0;
      persisted.condenserEndAt = 0;
      stopCondenserDomTick();
      enqueueForgedTile('astral', 2, true);
      enqueueForgedTile('verdant', 1, true);
      audio.wonder();
      showToast(tObj().toastCondenseDone);
      callPetReact('cheer', 2400);
      callPetSfx('chime');
      emitBubble(4, {
        icon: '💎',
        title: tObj().hud.bCondenseTitle,
        sub: tObj().hud.bCondenseSub,
        accent: 'sky',
        ttlMs: 10000,
      });
      schedulePersist();
      syncUi();
      scheduleDockSync(true);
    }
  }

  function startCondenserDomTick() {
    if (condenserDomTimer !== null) return;
    condenserDomTimer = setInterval(function () {
      if (persisted.condenserEndAt <= 0) {
        stopCondenserDomTick();
        return;
      }
      if (!document.hidden) {
        checkCondenserCompletion();
        var nowVis = Date.now();
        var condBtn = document.getElementById('btn-condenser');
        if (condBtn && persisted.condenserEndAt > nowVis) {
          condBtn.textContent = fmtTpl(tObj().condenseRun, { time: formatMmSs(persisted.condenserEndAt - nowVis) });
        }
      }
      var now = Date.now();
      if (persisted.desktopHud && persisted.condenserEndAt > now) {
        var dur = persisted.condenserDurationMs || 1500000;
        var bucket = Math.round(Math.max(0, Math.min(1, 1 - (persisted.condenserEndAt - now) / dur)) * 100);
        if (bucket !== lastCondenserDockBucket) {
          scheduleDockSync(false);
        }
      }
    }, 1000);
  }

  function stopCondenserDomTick() {
    if (condenserDomTimer !== null) {
      clearInterval(condenserDomTimer);
      condenserDomTimer = null;
    }
  }

  function ingestActivitySnapshot(snap) {
    if (!snap || typeof snap !== 'object') return;
    var date = String(snap.date || todayDateStr());
    var keys = Math.max(0, Math.floor(Number(snap.totalKeys) || 0));
    var clicks = Math.max(0, Math.floor(Number(snap.totalClicks) || 0));
    todayKeys = keys;
    todayClicks = clicks;

    if (!persisted.lastActivityDate || persisted.lastActivityDate !== date) {
      var firstInstall = !persisted.lastActivityDate;
      var firstOfDay = Boolean(persisted.lastActivityDate && persisted.lastActivityDate !== date);
      persisted.lastActivityDate = date;
      persisted.lastActivityKeys = keys;
      persisted.lastActivityClicks = clicks;
      if (firstInstall && keys >= KEYS_PER_CRAFT) {
        enqueueForgedTile('craft', Math.min(2, Math.floor(keys / (KEYS_PER_CRAFT * 4)) + 1), true);
      } else if (firstOfDay) {
        enqueueForgedTile('craft', 1, true);
        enqueueForgedTile('astral', 1, true);
        enqueueForgedTile('verdant', 1, true);
      }
      schedulePersist();
      syncUi();
      return;
    }

    var dKeys = Math.max(0, keys - persisted.lastActivityKeys);
    var dClicks = Math.max(0, clicks - persisted.lastActivityClicks);
    persisted.lastActivityKeys = Math.max(persisted.lastActivityKeys, keys);
    persisted.lastActivityClicks = Math.max(persisted.lastActivityClicks, clicks);
    var mult = sysStatus.tabletActive ? 1.25 : 1.0;
    var weighted = Math.min(800, (dKeys + dClicks * MOUSE_CLICK_WEIGHT) * mult);
    if (weighted > 0) {
      var totalP = persisted.craftProgress + weighted;
      var gained = Math.floor(totalP / KEYS_PER_CRAFT);
      persisted.craftProgress = totalP % KEYS_PER_CRAFT;
      if (gained > 0) {
        enqueueForgedTile('craft', Math.min(6, gained), true);
      }
      sysStatus.idleSecs = 0;
      persisted.breakDewClaimedInPause = false;
      schedulePersist();
      syncUi();
    }
  }

  function ingestLiveAndSystem(live, sys) {
    var earnedAstralOrDew = false;
    if (live && typeof live === 'object') {
      var activeSecs = Math.max(0, Number(live.activeSessionSecs) || 0);
      var idleSecs = Math.max(0, Number(live.idleSecs) || 0);
      sysStatus.idleSecs = idleSecs;

      if (activeSecs > persisted.lastSessionSecsObserved) {
        var deltaSecs = Math.min(1800, activeSecs - persisted.lastSessionSecsObserved);
        var nextFocus = persisted.astralFocusSecs + deltaSecs;
        var astralGain = Math.floor(nextFocus / FOCUS_SECS_PER_ASTRAL) - Math.floor(persisted.astralFocusSecs / FOCUS_SECS_PER_ASTRAL);
        persisted.astralFocusSecs = nextFocus;
        persisted.lastSessionSecsObserved = activeSecs;
        if (astralGain > 0) {
          enqueueForgedTile('astral', astralGain, true);
          earnedAstralOrDew = true;
        }
      } else if (activeSecs < persisted.lastSessionSecsObserved) {
        // Session reset after a real break
        if (persisted.lastSessionSecsObserved >= 180 && !persisted.breakDewClaimedInPause) {
          persisted.breakDewClaimedInPause = true;
          showerDewBlessing(1, false);
          earnedAstralOrDew = true;
        }
        persisted.lastSessionSecsObserved = activeSecs;
        persisted.droughtHealedAtSessionSecs = 0;
        persisted.streakDewClaimedInSession = false;
      }

      if (idleSecs >= BREAK_IDLE_SECS && persisted.lastSessionSecsObserved >= 120 && !persisted.breakDewClaimedInPause) {
        persisted.breakDewClaimedInPause = true;
        showerDewBlessing(1, true);
        earnedAstralOrDew = true;
      }
    }
    if (sys && typeof sys === 'object') {
      sysStatus.gameActive = Boolean(sys.gameActive);
      sysStatus.heavyGpuActive = Boolean(sys.heavyGpuActive);
      sysStatus.tabletActive = Boolean(sys.tabletActive);
      sysStatus.gamepadActive = Boolean(sys.gamepadActive);
      if (typeof sys.idleSecs === 'number') sysStatus.idleSecs = sys.idleSecs;
      if (typeof sys.localHour === 'number') sysStatus.localHour = sys.localHour;
      if (typeof sys.localMinute === 'number') sysStatus.localMinute = sys.localMinute;
      if (sys.battery && typeof sys.battery.charging === 'boolean') sysStatus.charging = sys.battery.charging;
    }
    var uiSig = [
      Math.floor((persisted.astralFocusSecs % FOCUS_SECS_PER_ASTRAL) / 60),
      sysStatus.idleSecs >= BREAK_IDLE_SECS ? 1 : 0,
      persisted.breakDewClaimedInPause ? 1 : 0,
      persisted.streakDewClaimedInSession ? 1 : 0,
      isDroughtActive() ? 1 : 0,
      persisted.lastSessionSecsObserved >= 2700 ? 1 : 0,
      sysStatus.tabletActive ? 1 : 0,
      sysStatus.localHour,
      persisted.totalFocusTiles,
      persisted.totalDewTiles,
    ].join('|');
    if (earnedAstralOrDew || uiSig !== lastPollUiSig) {
      lastPollUiSig = uiSig;
      syncUi();
    }
  }

  async function reconcileDockDewCounter() {
    if (reconcilingDockDew) return;
    var api = window.KuroSkill;
    if (!api || !api.storage || typeof api.storage.get !== 'function') return;
    reconcilingDockDew = true;
    try {
      var raw = await api.storage.get('dockDewClaims');
      var claims = Math.max(0, Math.floor(Number(raw) || 0));
      if (claims > 0) {
        await api.storage.set('dockDewClaims', 0);
        var now = Date.now();
        var cooldownMs = 10 * 60 * 1000;
        if (now - (persisted.lastDockDewTs || 0) >= cooldownMs) {
          persisted.lastDockDewTs = now;
          persisted.breakDewClaimedInPause = true;
          showerDewBlessing(1, false);
        } else {
          showToast(tObj().dockCooldownMsg);
        }
      }
    } catch (e) {
    } finally {
      reconcilingDockDew = false;
    }
  }

  /* ---- Pet Snapshots & Skin-Sync Palette ---- */
  function sampleSkinPalette(img) {
    try {
      var c = document.createElement('canvas');
      c.width = 48;
      c.height = 48;
      var c2 = c.getContext('2d');
      c2.drawImage(img, 0, 0, 48, 48);
      var data = c2.getImageData(0, 0, 48, 48).data;
      var rSum = 0;
      var gSum = 0;
      var bSum = 0;
      var wt = 0;
      for (var i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 140) continue;
        var r = data[i];
        var g = data[i + 1];
        var b = data[i + 2];
        var mx = Math.max(r, g, b);
        var mn = Math.min(r, g, b);
        var sat = mx === 0 ? 0 : (mx - mn) / mx;
        var w = 0.25 + sat * 2.5;
        rSum += r * w;
        gSum += g * w;
        bSum += b * w;
        wt += w;
      }
      if (wt > 0) {
        var p = ensureLuminousHex(rSum / wt, gSum / wt, bSum / wt, '#7dd3fc');
        var s = ensureLuminousHex(bSum / wt, rSum / wt, gSum / wt, '#c4b5fd');
        skinPalette = { primary: p, secondary: s, glow: p };
        document.documentElement.style.setProperty('--sky-primary', p);
        document.documentElement.style.setProperty('--sky-secondary', s);
        document.documentElement.style.setProperty('--sky-glow', p);
      }
    } catch (e) {}
  }

  function loadImg(dataUrl) {
    return new Promise(function (resolve) {
      if (!dataUrl || typeof dataUrl !== 'string') { resolve(null); return; }
      var im = new Image();
      im.onload = function () { resolve(im); };
      im.onerror = function () { resolve(null); };
      im.src = dataUrl;
    });
  }

  async function refreshPetSnapshots() {
    var api = window.KuroSkill;
    if (!api || !api.pet || typeof api.pet.captureSnapshot !== 'function') return;
    try {
      var r1 = await api.pet.captureSnapshot({ pose: 'current', width: 256, height: 256 });
      if (r1 && r1.dataUrl) {
        petImgIdle = await loadImg(r1.dataUrl);
        if (petImgIdle) sampleSkinPalette(petImgIdle);
      }
    } catch (e) {}
    try {
      var r2 = await api.pet.captureSnapshot({ pose: 'happy', width: 256, height: 256 });
      if (r2 && r2.dataUrl) {
        petImgHappy = await loadImg(r2.dataUrl);
      }
    } catch (e) {}
    if (hasBootstrapped) drawFrame(performance.now());
  }

  /* ---- Resize & Event Bindings ---- */
  function resizeCanvas() {
    if (!canvas || !wrapEl) return;
    var r = wrapEl.getBoundingClientRect();
    var w = Math.max(260, Math.round(r.width || 476));
    var h = Math.max(200, Math.round(r.height || 380));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    drawFrame(performance.now());
  }

  function bindEvents() {
    var byId = function (id) { return document.getElementById(id); };
    if (byId('btn-mode-flow')) {
      byId('btn-mode-flow').addEventListener('click', function () {
        if (persisted.playMode === 'flow') return;
        persisted.playMode = 'flow';
        sandboxEraseMode = false;
        selectedHex = null;
        schedulePersist();
        syncUi();
      });
    }
    if (byId('btn-mode-sandbox')) {
      byId('btn-mode-sandbox').addEventListener('click', function () {
        if (persisted.playMode === 'sandbox') return;
        persisted.playMode = 'sandbox';
        sandboxEraseMode = false;
        selectedHex = null;
        schedulePersist();
        syncUi();
      });
    }
    if (byId('btn-condense-preset')) byId('btn-condense-preset').addEventListener('click', cycleCondenserPreset);
    if (byId('btn-condenser')) byId('btn-condenser').addEventListener('click', startOrToggleCondenser);
    if (byId('btn-atlas')) byId('btn-atlas').addEventListener('click', openAtlasModal);
    if (byId('chip-craft')) byId('chip-craft').addEventListener('click', function () { bringElementToHand('craft'); });
    if (byId('chip-astral')) byId('chip-astral').addEventListener('click', function () { bringElementToHand('astral'); });
    if (byId('chip-verdant')) byId('chip-verdant').addEventListener('click', function () { bringElementToHand('verdant'); });
    if (byId('btn-shower-dew')) {
      byId('btn-shower-dew').addEventListener('click', function () {
        persisted.breakDewClaimedInPause = true;
        if ((persisted.lastSessionSecsObserved || 0) >= 2700) {
          persisted.streakDewClaimedInSession = true;
        }
        showerDewBlessing(1, false);
      });
    }
    if (byId('btn-rotate')) byId('btn-rotate').addEventListener('click', function () { rotateActiveTile(1); });
    if (byId('btn-inscribe')) {
      byId('btn-inscribe').addEventListener('click', function () {
        var isle = currentIsland();
        if (selectedHex && isle.tiles[hexKey(selectedHex.q, selectedHex.r)] && isle.tiles[hexKey(selectedHex.q, selectedHex.r)].kind === 'tile') {
          openPlaqueModal(selectedHex.q, selectedHex.r);
          return;
        }
        if (isle.lastPlacedKey && isle.tiles[isle.lastPlacedKey] && isle.tiles[isle.lastPlacedKey].kind === 'tile') {
          var lp = isle.tiles[isle.lastPlacedKey];
          openPlaqueModal(lp.q, lp.r);
          return;
        }
        // Pick latest placed tile in reverse order if none selected
        var keys = Object.keys(isle.tiles);
        for (var ki = keys.length - 1; ki >= 0; ki--) {
          var kt = isle.tiles[keys[ki]];
          if (kt && kt.kind === 'tile') {
            openPlaqueModal(kt.q, kt.r);
            return;
          }
        }
      });
    }
    if (byId('btn-new-island')) byId('btn-new-island').addEventListener('click', function () { createNewFlowIsland(false); });
    if (byId('btn-mute')) {
      byId('btn-mute').addEventListener('click', function () {
        persisted.muted = !persisted.muted;
        audio.setMuted(persisted.muted);
        syncReminderRule();
        schedulePersist();
        syncUi();
        if (persisted.desktopHud) scheduleDockSync(true);
      });
    }
    if (byId('btn-hud-toggle')) {
      byId('btn-hud-toggle').addEventListener('click', function () {
        persisted.desktopHud = !persisted.desktopHud;
        if (persisted.desktopHud) {
          scheduleDockSync(true);
          showToast(tObj().hud.hudOn);
        } else {
          clearDock();
          dismissBubble();
          showToast(tObj().hud.hudOff);
        }
        schedulePersist();
        syncUi();
      });
    }
    if (byId('btn-react-toggle')) {
      byId('btn-react-toggle').addEventListener('click', function () {
        persisted.reactEnabled = !persisted.reactEnabled;
        syncReminderRule();
        showToast(persisted.reactEnabled ? tObj().hud.reactOn : tObj().hud.reactOff);
        schedulePersist();
        syncUi();
        if (persisted.desktopHud) scheduleDockSync(true);
      });
    }
    if (byId('btn-export-md')) byId('btn-export-md').addEventListener('click', function () { void exportMarkdownJournal(); });
    if (byId('btn-save-card')) byId('btn-save-card').addEventListener('click', function () { void exportPosterPng(false); });
    if (byId('btn-copy-card')) byId('btn-copy-card').addEventListener('click', function () { void exportPosterPng(true); });

    if (canvas) {
      function ptrHex(ev) {
        var r = canvas.getBoundingClientRect();
        return pixelToHex(ev.clientX - r.left, ev.clientY - r.top, lastMetrics);
      }
      canvas.addEventListener('pointermove', function (ev) {
        if (modalState) return;
        var h = ptrHex(ev);
        var next = inHexBounds(h.q, h.r) ? h : null;
        if (
          (hoverHex && next && hoverHex.q === next.q && hoverHex.r === next.r) ||
          (!hoverHex && !next)
        ) {
          return;
        }
        hoverHex = next;
        syncHoverPill();
        if (anim.rafId === null) drawFrame(performance.now());
      });
      canvas.addEventListener('pointerleave', function () {
        if (hoverHex) {
          hoverHex = null;
          syncHoverPill();
          if (anim.rafId === null) drawFrame(performance.now());
        }
      });
      canvas.addEventListener('click', function (ev) {
        if (modalState) return;
        var h = ptrHex(ev);
        if (!inHexBounds(h.q, h.r)) return;
        var isle = currentIsland();
        var existing = isle.tiles[hexKey(h.q, h.r)];
        if (existing) {
          if (isle.isSandbox && sandboxEraseMode && existing.kind !== 'center') {
            sandboxEraseAt(h.q, h.r);
            return;
          }
          if (existing.kind === 'center') {
            callPetReact('happy', 1800);
            callPetSfx('meow');
            return;
          }
          openPlaqueModal(h.q, h.r);
          return;
        }
        if (isle.isSandbox && sandboxEraseMode) return;
        placeAt(h.q, h.r);
      });
      canvas.addEventListener('contextmenu', function (ev) {
        ev.preventDefault();
        rotateActiveTile(1);
        syncHoverPill();
      });
      canvas.addEventListener('wheel', function (ev) {
        ev.preventDefault();
        rotateActiveTile(ev.deltaY >= 0 ? 1 : -1);
        syncHoverPill();
      }, { passive: false });
    }

    window.addEventListener('keydown', function (ev) {
      if (modalState) {
        if (ev.code === 'Escape') closeModal();
        return;
      }
      if (ev.code === 'KeyR' || ev.code === 'KeyE') {
        ev.preventDefault();
        rotateActiveTile(1);
        syncHoverPill();
      } else if (ev.code === 'KeyQ') {
        ev.preventDefault();
        rotateActiveTile(-1);
        syncHoverPill();
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (anim.rafId !== null) {
          cancelAnimationFrame(anim.rafId);
          anim.rafId = null;
        }
        clearTransientAnim();
        audio.suspend();
      } else {
        checkCondenserCompletion();
        if (persisted.desktopHud && persisted.condenserEndAt > Date.now()) {
          scheduleDockSync(true);
        }
        void reconcileDockDewCounter();
        if (anim.particles.length || anim.floats.length || anim.shockwaves.length || anim.drops.length) {
          wakeAnim(420);
        } else {
          drawFrame(performance.now());
        }
      }
    });

    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('beforeunload', function () {
      if (!hasBootstrapped) return;
      persistNow();
      flushDockNow();
    });
  }

  /* ---- Bootstrap ---- */
  async function init() {
    var api = window.KuroSkill;
    if (api && typeof api.ready === 'function') {
      try {
        var rInfo = await api.ready();
        if (rInfo && rInfo.locale) localeKey = resolveLocaleKey(rInfo.locale);
        if (rInfo && rInfo.petMeta) {
          petMeta = {
            name: String(rInfo.petMeta.name || 'KuroCat'),
            breed: String(rInfo.petMeta.breed || 'black'),
            renderMode: String(rInfo.petMeta.renderMode || '3d'),
            locale: localeKey,
          };
        }
      } catch (e) {}
    }

    if (api && api.storage && typeof api.storage.get === 'function') {
      try {
        var saved = await api.storage.get('state');
        if (saved && typeof saved === 'object') {
          persisted = normalizePersisted(saved);
        }
      } catch (e) {}
    }

    if (api && api.pet && typeof api.pet.getMeta === 'function') {
      try {
        var pm = await api.pet.getMeta();
        if (pm && typeof pm === 'object') {
          petMeta.name = String(pm.name || petMeta.name);
          petMeta.breed = String(pm.breed || petMeta.breed);
          if (pm.locale) localeKey = resolveLocaleKey(pm.locale);
        }
      } catch (e) {}
    }

    // Seed 90-day heritage bonus once on fresh install (balanced cap <= 3 starter tiles)
    if (!persisted.lastHistorySeedDate && api && api.activity && typeof api.activity.getHistory === 'function') {
      try {
        var hist = await api.activity.getHistory(90);
        if (Array.isArray(hist)) {
          var histTotal = 0;
          for (var hi = 0; hi < hist.length; hi++) {
            histTotal += (Number(hist[hi].totalKeys) || 0) + (Number(hist[hi].totalClicks) || 0);
          }
          var extra = Math.min(3, Math.floor(histTotal / 12000));
          var elems = ['craft', 'astral', 'verdant'];
          for (var ei = 0; ei < extra; ei++) enqueueForgedTile(elems[ei % 3], 1, true);
          persisted.lastHistorySeedDate = todayDateStr();
        }
      } catch (e) {}
    }

    audio.setMuted(persisted.muted);
    bindEvents();
    resizeCanvas();
    syncUi();

    await reconcileDockDewCounter();
    checkCondenserCompletion();
    if (persisted.condenserEndAt > Date.now()) startCondenserDomTick();

    void refreshPetSnapshots();

    if (api && api.activity && typeof api.activity.getDay === 'function') {
      try {
        ingestActivitySnapshot(await api.activity.getDay(todayDateStr()));
      } catch (e) {}
    }
    if (api && ((api.activity && typeof api.activity.getLiveState === 'function') || (api.system && typeof api.system.getStatus === 'function'))) {
      var pollOnce = async function () {
        if (document.hidden) return;
        var lv = null;
        var sy = null;
        try { if (api.activity && typeof api.activity.getLiveState === 'function') lv = await api.activity.getLiveState(); } catch (e) {}
        try { if (api.system && typeof api.system.getStatus === 'function') sy = await api.system.getStatus(); } catch (e) {}
        ingestLiveAndSystem(lv, sy);
        if (sysStatus.idleSecs >= BREAK_IDLE_SECS && Date.now() - persisted.lastOpenTs >= BREAK_IDLE_SECS * 1000 && !persisted.breakDewClaimedInPause && persisted.totalCraftTiles + persisted.totalFocusTiles > 0) {
          persisted.breakDewClaimedInPause = true;
          showerDewBlessing(1, false);
        }
      };
      void pollOnce();
      setInterval(pollOnce, 3000);
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden) void pollOnce();
      });
    }

    hasBootstrapped = true;
    drawFrame(performance.now());
    scheduleDockSync(true);
    syncReminderRule();

    if (api && typeof api.on === 'function') {
      api.on('activity-tick', ingestActivitySnapshot);
      api.on('dock-action', function () { void reconcileDockDewCounter(); });
      api.on('pet-changed', function (payload) {
        if (payload && typeof payload === 'object') {
          petMeta.name = String(payload.name || petMeta.name);
          petMeta.breed = String(payload.breed || petMeta.breed);
          if (payload.locale) localeKey = resolveLocaleKey(payload.locale);
          syncUi();
        }
        void refreshPetSnapshots();
      });
    }

    window.__kuroSkyweaveSkill = {
      getState: function () { return { persisted: persisted, locale: localeKey, sysStatus: sysStatus }; },
      isAnimating: function () {
        return anim.rafId !== null || anim.particles.length > 0 || anim.floats.length > 0 || anim.shockwaves.length > 0 || anim.drops.length > 0;
      },
      placeAt: placeAt,
      rotateTile: rotateActiveTile,
      triggerActivity: function (keys, clicks) {
        ingestActivitySnapshot({ date: todayDateStr(), totalKeys: todayKeys + (keys || 0), totalClicks: todayClicks + (clicks || 0) });
      },
      grantDew: function (n) { showerDewBlessing(n || 1, true); },
      openPlaqueModal: openPlaqueModal,
      renderPosterCard: buildPosterDataUrl,
      buildMarkdownJournal: buildMarkdownJournal,
      flushDockNow: flushDockNow,
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { void init(); });
  } else {
    void init();
  }
})();
