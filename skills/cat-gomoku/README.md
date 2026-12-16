# 猫咪五子棋 · cat-gomoku

> `KCS-CAT-GOMOKU` · MIT · 100% 本地离线 · KuroCat 桌宠技能

你执黑先手，**对面就是你在养的那只猫**——不是跳到另一个窗口、不是新开一个游戏页，整盘棋就在技能卡片里下完。猫执白，落子时会说话，赢了夸你，输了嘴硬。

## 玩法

1. 点棋盘交叉点落黑子，猫自动回白子
2. 五子连成一线即胜，棋盘下满为和棋
3. 右上角切档位：**陪玩** / **认真** / **不让棋**（切档对当前这盘无效，下一盘生效）
4. 下完一盘点「导出战报」，生成 960×1280 的 PNG：猫咪实拍 + 胜负 + 总手数 + 今日战绩 + 整盘棋谱缩略图

## 三档难度

| 档位 | 行为 |
| --- | --- |
| 陪玩 | 会堵你的冲四，但常常看不到双三，还留了随机失误 |
| 认真 | 四方向棋型打分，优先做大自己的活三、封你的双三 |
| 不让棋 | 在前几手里做一步预判，用你下一手的最强威胁反向扣分 |

棋型评分覆盖连五、活四、冲四、活三、眠三、活二，并对双四、四三、双活三额外加权；候选点限制在已有棋子两格范围内，空盘落天元。

## 权限（4 项，按需最小化）

| 权限 | 用途 | 必须 |
| --- | --- | --- |
| `pet.snapshot` | 猫头像与战报卡里的猫咪实拍 | 是 |
| `pet.meta` | 猫名与品种，显示在头像下方与战报卡上 | 是 |
| `storage.local` | 存今日胜 / 负 / 和、连胜、历史最佳连胜 | 是 |
| `image.export` | 战报 PNG 保存或复制 | 是 |

**未申请** `activity.daily_stats`：本技能不统计键鼠、不读任何输入聚合；**未申请** `pet.reminder`：全程无系统级提醒，不打扰。

## 隐私

- 纯离线：`connect-src 'none'`，零网络请求，无外链脚本 / 样式 / 字体
- 无 `fetch` / `XMLHttpRequest` / `WebSocket` / `EventSource` / `sendBeacon`
- 无 `eval` / `new Function` / `__TAURI__` / `document.cookie` / `localStorage` / `sessionStorage`
- 不记录按键内容，不读窗口标题与剪贴板，无广告、无付费、无打赏
- 只写一条 JSON 到隔离存储，字段：日期、胜、负、和、连胜、最佳连胜；跨天自动归零

## 文件结构

```
skills/cat-gomoku/
├── manifest.json   技能元信息（9 语言名称 / 简介 / 隐私说明）+ 权限声明
├── icon.svg        内联图标：斜向五连 + 猫耳
├── index.html      页面骨架，显式引入 ./style.css 与 ./skill.js
├── style.css       浅色纸感卡片 + 木纹棋盘
├── skill.js        棋盘 / 棋型评分 / 对局流程 / 渲染 / 战报卡
└── README.md       本文件
```

全部为可读明文，无混淆、无压缩、无加密。

## 本地校验

```bash
node scripts/build-skills.mjs --check
npm run build
```

两条命令均应零报错，产物为 `dist/packs/cat-gomoku@1.0.0.kcskill.json` 与更新后的 `dist/registry.json`。

## 授权

MIT License