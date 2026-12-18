# 极简账本 · 一句话记一笔的极简记账

一个不登录、不联网的极简记账应用：输入「午饭 25」这样一句话就能记一笔（自动识别类型、金额、分类和常见错别字），按日 / 周 / 月 / 年看统计，还有日历视图和搜索。

同一套源码三种用法：

- **网页版**：`npm run dev` 本地跑，浏览器打开
- **安卓 App**：Capacitor 打包（`android/` 工程已就绪）
- 数据存在浏览器本地 `localStorage`；开发模式下同时同步写到项目里的 `data/bills.json`（由 Vite 插件提供 `/api/bills` 接口）

## 功能

- 一句话记账：`早饭 8`、`打车 32.5`、`工资 6000` —— 自动解析金额、收支类型、分类，还能纠正常见错别字
- 按今天 / 本周 / 本月 / 本年统计，收支分开算
- 月历视图：哪天有账一目了然，点某天看当天明细
- 搜索 / 条件查询、批量选择、多选删除
- 计算器式连续输入、CSV 导入导出
- 支持手动编辑时间、金额、备注
- 移动端优先的界面，手机上也能顺手用

## 运行

需要 Node.js 18+：

```bash
npm install
npm run dev        # 浏览器打开 http://localhost:5173
npm run build      # 打包网页到 dist/
```

开发模式下 `data/bills.json` 用来存账目（没有这个文件就为空，首次保存自动创建）。真机 / 打包后数据只存在设备本地的 `localStorage`。

### 安卓 App（可选）

需要 JDK 21 + Android SDK：

```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```

生成的 APK 在 `android/app/build/outputs/apk/debug/`。`android/` 目录里已包含 Capacitor 工程与图标资源（`capacitor.config.ts` 里 appId 为 `com.jijizhangben.app`）。

## 目录结构

| 路径 | 内容 |
|------|------|
| `src/App.tsx` | 主界面 |
| `src/components/` | 各组件：记账栏、明细、日历、统计卡片、查询、编辑弹窗等 |
| `src/lib/bill.ts` | 核心逻辑：解析一句话、统计、日期范围、CSV、存储 |
| `vite-plugins/bills-file-storage.ts` | 开发时把账目写到 `data/bills.json` 的小插件 |
| `android/` | Capacitor 安卓工程 |
| `capacitor.config.ts` | Capacitor 配置 |
| `data/` | 本地开发时的账目文件（已加入 .gitignore，不入库） |

## 许可

MIT License
