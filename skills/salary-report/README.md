# KCS-SALARY · 今日工资（纯插件版 v2.0.0）

> 不改动 KuroCat 客户端本体，只作为技能安装：`KCS-SALARY`。
> 全部逻辑跑在技能自己的窗口里，通过官方技能 API（`window.KuroSkill`）读写本机数据。

## 功能

- **按秒计薪**：日薪 / 月薪，自定义上下班时间、午休不计薪、加班倍率、发薪日、工作日。
- **工资面板**：实时金额、上班进度、时薪、本月累计、距发薪日、今日日薪、心愿单提示、轮换毒鸡汤，顶部实时拍下你正在养的猫。
- **铭牌芯片**：调用官方 `dock.set` 在宠物键盘下方显示「¥ 当前金额 + 上班进度百分比」，换主题会同步换芯片颜色（10 秒节流，切主题即时刷新）。
- **主题**：lime / sunset / violet 三套配色，点面板里的色点即可切换并持久化。
- **纯离线**：不联网，配置只写在本机技能存储里。

## 安装 / 打开

1. KuroCat 里：右键小猫 → 插件中心 → 技能 → 今日工资（首次可「+ 添加技能」或粘贴技能码 `KCS-SALARY`）。
2. 面板里点「设置」改工资参数，改完立即生效。
3. 铭牌：技能运行过一次后，菜单里会出现「底部铭牌常驻」，打开即可在键盘下方常驻显示。

## 与原版客户端的能力边界

本技能**只使用**官方公开 API：`activity.*`、`pet.getMeta/captureSnapshot`、`storage.*`、`image.*`、`window.openSource`、`dock.set/clear`、`bubble.show/dismiss`。

因此：

- ✅ 工资面板、铭牌芯片（金额 + 进度百分比）、主题、参数设置、里程碑提示；
- ❌ **不能**创建独立浮窗 / 自由拖动气泡；
- ❌ **不能**往右键菜单里添加「显示工资条」这类开关；
- ❌ 铭牌上的进度条本身由宿主渲染，纯插件只能用**百分比**表达进度。

需要以上能力，必须修改 KuroCat 宿主（`src-tauri` + `src/skillHostMain.ts` 等），那就不是“纯插件”了。

## 数据

- 技能存储：`%APPDATA%\kuro-cat-pet\skills\storage\salary-report.json`
- 技能包：`skills/packs/salary-report.kcskill.json`（由 `scripts/build-skill-pack.mjs` 生成）

## 开发

```bash
node scripts/build-skill-pack.mjs     # 打包 dist/salary-report.kcskill.json
node scripts/deploy-skill.mjs         # 部署到本机 KuroCat（先退出桌宠更稳）
```
