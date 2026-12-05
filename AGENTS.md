# 魔方公式站

个人使用的中文魔方公式站，覆盖 WCA 的十一种实物器型（二至七阶、金字塔、斜转、五魔方、Square-1、魔表）。可查公式、看模型演示、自由试转和计时练习。手机优先，支持离线 PWA，推送到 `main` 会自动发布到 GitHub Pages。

新会话先读：本文件、`docs/TASKS.md`、`docs/decisions.md`。

## 常用命令

- `npm run dev`：本地开发，端口 5173
- `npm test` 运行全部 Vitest 单元测试，包含公式数据校验。
- `npm run check:data`：只校验公式数据
- `npm run build`：类型检查并打包
- `npm run test:visual` 运行 Playwright 浏览器回归。本地先运行 `npm run build`，首次使用时可用 `npx playwright install chromium` 安装浏览器。

工作流先运行单测、构建并核对本次上传的 Pages 制品 ID。发布成功后，浏览器回归使用这次构建的 `dist`。详见[部署工作流](.github/workflows/deploy.yml)。

git 报 dubious ownership 时，用 `git -c safe.directory=D:/allwork/mofang ...`，不要改全局配置。

## 硬约束

1. **不得为了通过测试而放宽 `SET_RULES`。**
2. **不得为了通过测试而删除或放宽现有测试，可以新增。** 不得 skip、todo 或放宽现有断言。确需改语义时，先在 `docs/decisions.md` 记录原因再改。
3. **不得改已录入情形的 `id`。** 用户数据以它为 key。

## 结构

- `src/lib/cube2.ts`、`src/lib/cube.ts`、`src/lib/cube4.ts` 分别实现二、三、四阶贴纸引擎。三阶转动由几何旋转生成。
- `src/lib/alg.ts`：公式解析
- `src/lib/cases.ts` 定义三阶公式组的 `SET_RULES` 和校验函数，`src/lib/cases2.ts` 定义二阶的 `SET_RULES_2`。
- `src/lib/timeline.ts`：播放时间线，任意时刻的画面都由时间算出
- `src/lib/practiceCatalog.ts` 用 `ALL_PRACTICE_CASES` 汇总全器型练习、情形 ID 与详情路由。`src/lib/practiceSession.ts` 管理计时会话。
- `src/lib/practice.ts` 与 `src/lib/practice2.ts` 分别处理三阶与二阶的练习打乱。
- `src/data/index.ts` 汇总经典二、三阶公式组。`src/data/fourByFour.ts` 收录四阶，`src/data/formulaCollections.ts` 汇总 Ortega 与 `src/data/puzzleCatalog.ts` 中的五至七阶和异形。
- `src/data/*.test.ts`：数据校验
- `src/store/userStore.ts` 将进度、收藏、自定义公式、练习用时和具名练习单存入 localStorage，可用备份跨设备迁移。
- `src/store/devicePrefs.ts`：按设备保存的显示设置，不进备份
- `src/components/CaseDiagram.tsx`：由公式推导的 SVG 图解
- `src/components/CubePlayer.tsx`：3D 播放器和控制条
- `src/components/CubeScene.ts` 是二至四阶按需加载的 Three.js 场景，只负责渲染。`src/components/PuzzleViewer.tsx` 按需加载其余器型，魔表使用 `ClockModel`，五至七阶及其余异形使用基于 cubing.js 的 `PuzzleModel`。
- `src/pages/`：路由页面，使用 HashRouter

## 约定

- 不要添加图片素材或手写魔方状态，图解和情形都由公式推导。
- 方块引擎的基准配色固定为黄顶绿前（U 黄、F 绿、R 橙、L 红）。切换浏览或练习配色时，同一情形的 2D 图解和 3D 播放器必须一致。见 D2、D4、D27。
- 公式必须通过 `npm run check:data`。
- 校验器证明公式“能解决这个情形”，但不能证明“情形编号和名字是对的”。录入时要对照公认资料核对名称。
- 所有颜色用 `styles.css` 里的 CSS 变量，同时适配浅色和深色模式。手机宽度下不能横向滚动，触控目标不小于 32px。
- 不变量的理由和历史记在 `docs/decisions.md`，任务记在 `docs/TASKS.md`。规则只写在本文件，不要在别处再存一份。

## 分工

Claude 账号目前不可用，不再担任 Lead；新会话按下面的分工执行。

- **Lead**：Gemini 4 / Antigravity。负责架构、魔方引擎、校验规则、任务拆分与规格、审查实现，维护 `docs/TASKS.md`；合并前必须经过 Auditor 的独立门禁。
- **Executor**：Codex（额度用尽期间由 Gemini 4 Hydrogen / Antigravity 代班）。按任务实现、跑门禁、写 `docs/tasks/<id>.md`；交付时不合并、不 push。
- **Auditor / Release**：独立复核实现与测试，确认没有放宽 `SET_RULES` 或测试，跑门禁；通过后合并、push。不得和 Lead 在同一轮里自写自审。
- **Router**：用户。定方向、优先级和最终发布批准。
