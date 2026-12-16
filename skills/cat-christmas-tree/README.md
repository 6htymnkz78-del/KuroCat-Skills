# 猫咪圣诞树 · Cat Christmas Tree

`KCS-CAT-XMAS-TREE` · KuroCat 互动技能 · MIT · 作者 小白

## 它做什么

把一小片雪夜搬进桌宠窗口：飘落的雪花、安静的月亮、你此刻正在养的猫，还有一棵可以开灯关灯的圣诞树。

- 猫咪来自 `pet.snapshot` 的透明抓拍，名字来自 `pet.meta`，默认站在树左侧
- 圣诞树纯 CSS 绘制：三层树冠、树顶星星、16 颗彩灯、树下两只礼物盒
- **点底部按钮**或**直接点圣诞树**都能开灯 / 关灯，彩灯逐颗错峰闪烁
- 灯的状态写进技能隔离存储，下次打开还是你上次的样子
- 开灯 / 关灯时猫头顶冒一句短气泡，桌宠旁的 Skill Dock 同步显示 `ON` / `OFF`

## 权限说明

只声明 3 项最小权限，无网络、无文件、无按键记录：

| 权限 | 用途 | 是否必须 |
| --- | --- | --- |
| `pet.snapshot` | 抓拍你当前正在养的猫咪透明图，摆在树旁边 | 是 |
| `pet.meta` | 读取猫咪名称，显示在猫下方的小胶囊里 | 是 |
| `storage.local` | 记住上次是开灯还是关灯（≤ 64 KB） | 是 |

不申请 `activity.daily_stats`、`image.export`、`pet.reminder`。

## 隐私

- 100% 本地离线运行，`connect-src 'none'`，零网络请求
- 不读取任何按键内容，不统计输入
- 不使用 `localStorage` / `sessionStorage` / cookie，数据只进技能隔离存储
- 无广告、无付费、无外链脚本与样式，雪花 / 彩灯全部由 CSS 动画绘制

## 文件结构

```
cat-christmas-tree/
├── manifest.json   技能元信息与权限声明（9 语言名称 / 简介 / 隐私说明）
├── icon.svg        内联图标，无脚本、无 on* 属性
├── index.html      页面骨架，显式引入 ./style.css 与 ./skill.js
├── style.css       雪夜场景、圣诞树与彩灯动画
├── skill.js        灯态切换、存储、猫咪抓拍、气泡与 Dock 联动
└── README.md       本文件
```

## 交互细节

- 树上的灯用 `.lights-off` 类控制：灯灭时彩灯变灰、星星熄灭、树冠整体压暗，不做 DOM 重建
- 猫咪抓拍失败（未授权 / 宿主不支持）时显示兜底剪影与提示，不会让舞台空着
- 猫咪每分钟补拍一次，跟随它在桌面上换姿势；窗口隐藏时浏览器会自动降频
- `bubble.show` 与 `dock.set` 为 v5.2.4+ 桥接 API，调用前做了可选链判断，低版本静默跳过
- 存储值兼容两种历史格式：直接存布尔值，或存 `{ on: boolean }`

## 本地校验

```bash
node scripts/build-skills.mjs --check --only=cat-christmas-tree
```

## License

MIT
