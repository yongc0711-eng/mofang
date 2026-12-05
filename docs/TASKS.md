# 任务

## 当前状态（2026-12-05）

本次交接以远端 `main` 的 `6075ab0` 为准。公式库、试转、计时练习覆盖 11 种 WCA 实物器型。首页有 5 叠卡、24 个公式组，练习目录中有 1,760 个各自拥有唯一 ID 的情形。[基线提交](https://github.com/yongc0711-eng/mofang/commit/6075ab09cecabfc5d5c53819b7328d2e72d52fd7) · [线上站点](https://yongc0711-eng.github.io/mofang/)

| 首页卡堆 | 组数 | 可练情形 | 组内分布 |
| --- | ---: | ---: | --- |
| 二阶 | 4 | 138 | CLL、EG-1、EG-2 各 42，Ortega 12 |
| 三阶 CFOP | 7 | 960 | F2L 41、OLL 57、PLL 21、COLL 40、WV 27、ZBLS 302、ZBLL 472 |
| 三阶桥式 Roux | 4 | 251 | CMLL 42、LSE 93、SBLS 65、EOLR 51 |
| 高阶 | 4 | 62 | 四阶 6、五阶 35、六阶 11、七阶 10 |
| 异形 | 5 | 349 | 金字塔 38、斜转 7、五魔方 42、Square-1 244、魔表 18 |

按练习器型统计，二阶 138、三阶 1,211、四阶 6，其余八种合计 405。查全站数量和原详情入口用 `ALL_PRACTICE_CASES`。`src/data/index.ts` 的 `ALL_CASES` 只含经典二、三阶的 1,337 项，四阶、Ortega 和其余八种器型另行汇入。[练习目录源码](../src/lib/practiceCatalog.ts) · [情形 ID 与路由校验](../src/lib/practiceCatalog.test.ts)

首页支持上下滚页、左右翻卡和文字搜索。公式详情可查看起手模型、演示与转法。试转和练习共用折叠器型菜单，可按组、按题、从收藏或练习单开练，也可自己认题、计时、刷新恢复及原题重练。三阶另有 ZB 两段连练。进度、收藏、自定义公式、练习单和成绩可随备份迁移。[全器型练习](tasks/all-puzzle-practice.md) · [分段与专项练习](tasks/practice-tools.md)

### 验证与发布

- 12 月 5 日在同一提交本地复跑，`npm test` 通过 16,648 项（89 个文件），`npm run check:data` 通过 2,523 项（23 个文件）。后者单独运行前者中的公式数据校验。全器型练习交付时记录的 52 项是该功能的手机专项回归。[全器型练习验证记录](tasks/all-puzzle-practice.md)
- **第 134 次是当前基线。** `6075ab0` 的单测、生产构建和 Pages 发布成功。Playwright 在 320×640 和 390×844 两个视口各跑 159 项，四片分别为 80、80、79、79 项。318 项均一次通过，合并报告成功，整轮用时 5 分 45 秒。[第 134 次 Actions](https://github.com/yongc0711-eng/mofang/actions/runs/47455730307)
- **第 133 次是全器型练习上线记录。** 12 月 2 日的 `576ad68` 通过了 16,648 项单测、构建和发布。完整浏览器回归共 318 项，316 项一次通过，另 2 项重试通过（320×640 首页卡堆方向键、390×844 四阶列表与逐步展开），整轮用时 18 分 29 秒。[第 133 次 Actions](https://github.com/yongc0711-eng/mofang/actions/runs/46917042952)
- 推送到 `main` 后，工作流先跑单测、构建和 Pages 制品 ID 核对，再发布。随后四个分片各用两个 worker 检查同一份已发布的 `dist`，汇总 HTML 报告、截图和 trace 到 `visual-smoke`，保留七天。[部署工作流](../.github/workflows/deploy.yml)

角色分工和硬约束见 [AGENTS.md](../AGENTS.md)。需要用户或实体设备核验的项目见[待确认](#待确认)。

## 近期交付

- [浏览器回归分片](tasks/visual-ci-shards.md) · 发布后的 318 项手机浏览器检查分四片并行执行，合并为一份 HTML 报告。

- [全器型计时练习](tasks/all-puzzle-practice.md) · 练习和试转共用折叠器型菜单，11 种器型的公式都能按组、按题或从收藏开练。

- [练习设置与计时界面](tasks/practice-layout-refresh.md) · 首屏直接开练，按需展开筛选，准备、计时和成绩各有明确的阅读顺序。

- [试转器型折叠菜单](tasks/trial-puzzle-picker.md) · 点击当前器型切换二至七阶或异形，模型与转法键盘保持原位。

- [公式库界面与阅读改版](tasks/library-interface-refresh.md) · 首页图解封面、整组搜索、放大与复制公式、统一常用操作图标。

## 历史快照

<details>
<summary>展开原交接摘要（原表标注 2026-11-12，含后续至 afe29ce 的补记）</summary>

- **分工：** Lead = Gemini 4 / Antigravity；Executor = Codex（额度用尽期间由 Gemini 4 Hydrogen 代班）；Auditor / Release = 独立复核者；Router = 用户。Claude 账号不可用，旧分工不再适用；细则见 `AGENTS.md`。
- **公式数据：** 12 个公式集、563 条已录完：F2L 41、OLL 57、PLL 21、COLL 40、WV 27、CMLL 42、LSE 93、SBLS 65、EOLR 51、CLL 42、EG-1 42、EG-2 42。来源见 `docs/decisions.md` 和各数据文件开头。
- **功能：** 列表、搜索、进度、收藏、自定义公式、备份导入导出、练习模式都已完成。
- **3D 播放器：** Three.js 版已合并并上线，cubing.js 已移除。
- **图解：** 所有 OLL 的 2D 图解固定只显示顶层的 9 张颜色（公式页、卡片、练习页、首页封面）；OLL 的 3D 和其他组一样，默认完整魔方，开“只看相关的块”后只显示顶层 21 格（T27 把两者合成一个设置，T32 修正）。外面的图解（卡片、首页封面、练习页）按主公式的起手画，和详情页一致（T33）。六色底同时作用于公式页 3D 和所有 2D 图解、练习页说明，见 T28–T30。T60a 把浏览配色按 CFOP / 桥式拆成两份设备偏好；T61 又把首页和练习的入口收成各一个，点开是带 CFOP / 桥式两个 tab 的弹窗；T62 把首页入口移到标题行右侧；T63 再把入口收成搜索框右侧的 44px 圆形按钮，搜索框缩短并改为胶囊圆角；T64 把五张方法卡改成独立卡片并加上圆形箭头，方法标题只留名称；T65 再把卡片加高到 68/78px，并把全站有框组件换成 14–24px 的大圆角；T69 全局关闭长按文字选择，只保留公式、输入框和可编辑区域；T70 加 320/390 的 Playwright 视觉冒烟并接进部署 CI；UI-polish 把公式库的分类筛选从原生 select 换成 CategoryPicker 紧凑面板，支持数量、选中、Esc/遮罩关闭和焦点返回；分类面板再加 200ms 进入 / 150ms 退出的轻浮层动效（退场前 70% 不透明、最后 30% 淡出）；UI-home-decks 把首页改为 CFOP / 桥式两叠循环横卡；T71、COLL、SBLS 新增 CFOP COLL（40）与桥式 SBLS（65）；WV 新增 CFOP Winter Variation（27），CFOP 卡堆变成五组；EOLR 新增桥式 EOLR（51），其中 20 张 BAD CASE 用虚线卡标出，桥式卡堆变成四组，详情页可把短公式接上「接续 4b」播到严格 EOLRb；2x2 新增二阶 CLL / EG-1 / EG-2（各 42），首页出现第三叠「二阶」，全站从 9 组 437 条变成 12 组 563 条；UI-lab-polish 把试转页的舞台、后缀与九键、撤销/复原重新分层，去掉满屏橙色，并新增 2 条浏览器检查；2×2 的浏览器走查按列表 / 浅色详情 / 深色详情 / 搜索与练习拆成 8 条，避免在 2 vCPU 的 CI 上撞 30s 单条上限；UI-2x2-polish 把二阶卡片改成 64px 顶/底双图（带「顶视 / 底视」caption）、卡面加一句摘要（底层已还原 / 底面完成 + bar 情况），详情页标题与收藏按钮分列、2×2 取景缩小 12–18%，公式键盘只给 `R L U D F B`；2x2-practice-colors 把二阶接进练习（顶部「三阶 / 二阶」分段、按阶过滤组、组页「练习 X」入口），二阶浏览与练习各自独立六底配色，题目用独立 24 贴纸目标与求解器，会话准备格式升到 v3（D27 取代 D24 / D26 里“二阶不做练习、固定配色”的限制）；UI-lab-2x2 让试转页也能切二阶（标题右侧「三阶 / 二阶」分段，二阶给 R/U/F/L/D/B 与 x/y/z 九键、不显示更多转法，转体后按当前持方继续转，模型与场景随阶数重建，切换即复原）；2x2-recognition 给二阶 126 个情形加「识别提示」（先看底层 → 再看顶色 → 用 1–2 个比色点排除同组相似情形），颜色随二阶六底配色，顶面已定向的 6 条邻换 / 对角换改用顶层同色边描述；practice-scope-memory 让练习页按阶数分别记住范围（公式组、分组、学习状态、手选情形、选择列表展开），切阶恢复、整页刷新重置，组页「练习 X」直达只改对应阶数（D31）；practice-repeat 在停表结果里加「再练这题」，二阶与三阶都能用原打乱、配色和公式回到零秒待开始（D32）；practice-recognition 让二阶停表后展开本题的识别提示，复用详情推导并跟随本题图解与配色（D33）；cmll-recognition 给 CMLL 42 条加「先看顶色 → 用顶角同色/对色/相邻色排除同形情形」的提示，颜色名走桥式配色（D34）；home-cube-size-order 把公式库改成二阶在前、CFOP 与桥式共用一个「三阶」小标题（宽屏二阶独占一行）；my-favorites 让「我的」的收藏数量可点进按阶数分组的收藏列表，并可直接用当前阶数的收藏开练（D35、D36）；my-case-status 把「已掌握 / 学习中 / 收藏」三个统计都变成链接，共用一个按阶与公式组展示的列表（D37）；learning-set-practice 在学习中列表里按组显示数量并给「练习本组」，开练时同时限定阶数、组与状态（D38）；home-search-size 在首页搜索结果上加「全部 / 二阶 / 三阶」阶数筛选（D39）；long-formula-layout 让长公式按括号组换行、播放器步骤区最多两行并可跟随当前转法，320 下 PLL Na 的「识别与公式」入口从被底栏盖住抬到上方 9px（D40）。
- **部署：** 推送到 `main` 自动发布，已确认可以打开：https://yongc0711-eng.github.io/mofang/
- **基线：** `npm test` 7477/74 项全过，`npm run check:data` 1294/16 项全过，`npm run build` 通过；`npm run test:visual` 166 条 Playwright 冒烟全过（main `afe29ce`）。
- **识别要点：** PLL（T13）和 OLL（T14）已重写，有非空/互异/特征测试；OLL 识别文字里的「黄」随顶色变化（T29）；F2L、COLL、WV、LSE、SBLS、EOLR 还没有 recognition；二阶 CLL / EG-1 / EG-2 用独立的 `Recognition2` 组件（D30），提示按几何推导，16 种 U/y 观察下同组任意两情形的文案互不相同；CMLL 用独立的 `cmllRecognition`（D34），先看顶色再比顶角贴纸，四角全朝上的 `O` 组改说四面 bar。

</details>

## 历次已完成任务

编号只增不复用，T1–T71 已分配或预留。T67 原为 T15 的 UL/UR 文档预留，对照表已收入 T15。T34–T55 的记录见任务目录，新记录可沿用模板。[任务目录](tasks/) · [任务模板](tasks/_template.md)

- [WCA 公式卡片与模型](tasks/wca-card-model-style.md) Ortega、高阶与异形共用首页卡堆、起手图、播放和试转样式。
- [WCA 器型公式与试转](tasks/wca-puzzles.md) 二至七阶及五种竞速异形均有公式演示和自由试转，附加器型支持从公式起手接手及离线使用。
- [首页卡堆手势](tasks/horizontal-home-decks.md) 从卡面上下滑动可滚动页面，左滑看下一张、右滑看上一张，二阶、CFOP、桥式和四阶共用这套交互。
- [T15](tasks/T15.md) LSE 的 36 条 4c 和 46 条 UL/UR 均已按置换命名。提交 `58aa5d5` 已在同一份记录中增补 UL/UR 的命名规则、46 行新旧名对照和独立核验结果。
- [T16](tasks/T16.md) 真手机验收清单：2026-11-09 用户确认六大项全部通过；具体机型、系统版本与逐项现象未逐格填写。
- [T21](tasks/T21.md) 练习会话持久化、计时持续、屏幕常亮
- [T22](tasks/T22.md) 练习打乱固定白顶绿前起手，去掉整体转体
- [T23](tasks/T23.md) 公式页图解按所选公式对齐，点公式不自动播放
- [T24](tasks/T24.md) 练习页按住准备、松手计时（按下反馈）
- [T25](tasks/T25.md) 练习页 setup 文案与朝向
- [T26](tasks/T26.md) 练习按下与计时反馈统一橙色
- [T27](tasks/T27.md) OLL 识别视图开关（默认只显示顶面 9 格，可切 21 格）。**已被 T32 修正**：2D 和 3D 的分工理解错了，这个设置已删除。
- [T28](tasks/T28.md) 六色底（公式页 3D 和 2D）
- [T29](tasks/T29.md) OLL 识别文字跟随顶色
- [T30](tasks/T30.md) 所有 2D 图解和练习页说明跟随底色
- [T32](tasks/T32.md) 修正 OLL 的 2D/3D 分工：2D 固定顶层 9 张，3D 和其他组一样（默认完整，“只看相关的块”可选）
- [T33](tasks/T33.md) 外面的图解（卡片、首页封面、练习页）跟主公式对齐；练习的 setup 同步按主公式算
- [T56](tasks/T56.md) 版本检查与强制刷新（Codex 实现，Claude 审查，合并提交 f082505，实现提交 8c78823 + 3393495）：每次构建生成 `dist/version.json`（不进 SW precache），页面可见/获得焦点时检查（30 分钟节流），有新版只提示不自动重载；「我的」里可手动检查和强制刷新，强制刷新只清本应用 scope 的 SW 和缓存，清理失败也照样带 `?v=` 导航并留下一次性提醒。合并时 `npm test` 3381 / `check:data` 393 / `build` 通过。
- [T56-fix](tasks/T56.md) 更新提示条不再出现在详情页和练习页（文档流里的提示条会改变 T48 的首屏预算）：新增 `shouldShowUpdateNotice`，版本检查仍全局运行。**已复核，已合并**（fast-forward，main `86215df`；分支 `claude/t56-notice-layout`，提交 `40c12f8`，`npm test` 3389 / `check:data` 393 / `build` 通过）。

- [UI-home](tasks/UI-home.md) 首页 UI 重做试点：用户看过方向 A 后选定方向 C（分组面板），实现提交 `a8ac4e8`，fast-forward 合并。只改首页样式，底栏和其他页没动。`npm test` 3396 / `check:data` 393 / `build` 通过。
- [T57](tasks/T57.md) 首页顶部搜索框与结果区：复用 SearchPage 的匹配逻辑抽到 `src/lib/search.ts`，首页显示结果计数、CaseCard 或无结果提示；旧 `/search` 与底栏搜索 tab 未动。收尾 rebase 到 `ae03af8`，补 320×640 无头 Edge 实测（scrollWidth 320 = clientWidth，结果卡宽 288 单列），3422/393/build 通过，合并 `c4ea962`。
- [T59](tasks/T59.md) 练习完成后的 2D 图改用主公式的 canonical view，与公式详情页同向；训练中仍显示本题实际目标，未改 `sampleTarget`/`scrambleFor`/`prepareSetup`/求解/3D。fast-forward 合并 main `830fb1c`，3409/393/build 通过。
- [T58](tasks/T58.md) 首页保留 T57 搜索；`/search` 改为纯试转页（底栏“试转”），3×3 主键 R U F / L D B / x y z，「更多」切 r l u d f b / M E S，后缀选中后锁定（点“无”或复原才清除），撤销/复原；复用 `CubeScene`、不走 Timeline，x/y/z 不 normalize，UV/普通面跟“我的 → 魔方表面”设置走。Codex 实现，Lead 复核并补 320×640 首屏遮挡修正（stage 220→180）；T58-fix 后缀锁定 + finish 同步 `e78e258`；3450/393/build 通过，fast-forward 合并 main `47fca10`、`e78e258`。
- [T60a](tasks/T60a.md) 方法独立的浏览配色：首页 CFOP / 桥式 Roux 方法标题旁各一个入口；CFOP 只六底，Roux 六底 + 两个合法无序桥对 + 持久化左右方向（交换为整体 y2）；图解、3D、卡片、首页封面、详情统一走 `colorScheme`；删除“我的”旧底色入口，T58 固定白顶绿前不再读旧 `bottomColor`。Codex 实现，Lead 核过迁移、测试与 320/390 无头布局；3479/46、393、build 通过，fast-forward 合并 main `14aa1c9`。入口后来被 T61 收成单入口弹窗。
- [T60b](tasks/T60b.md) 练习配色完整接入：CFOP 六底、Roux 六底 / 每底合法桥对 / 两个左右方向；两池独立，每题按方法均匀抽完整配色并冻结；`PreparedSetupV2` 保存完整 colors，24 个整体转体反查观察持法（不拼旧 `OBSERVATION`），`verifySetup` 做 54/54 校验；旧 v1 与计时恢复原样。Codex 实现，Lead 核过 24 配色、135×24 真实求解、迁移与 320/390 无头布局；3644/50、393、build 通过，fast-forward 合并 main `1ba3a13`。页内网格后来被 T61 收进单入口弹窗。
- [T61](tasks/T61.md) 配色单入口弹窗：首页 `FormulaColors` 与练习页顶部各只留一个入口，点开是共用 `ColorDialog` 外壳 + CFOP/Roux 两个 tab；关闭支持 ×/遮罩/Esc、焦点陷阱与回入口；320/390 不横滚、控件 44px、不占 T48 首屏。浏览写 devicePrefs，练习仍写本地 pools、刷新重置，不改 T58/T60b 的 setup/求解/计时。Codex 实现，Lead 核过焦点、tab、状态隔离与 320/390 无头布局；3654/52、393、build 通过，fast-forward 合并 main `74772fb`。
- [T62](tasks/T62.md) 首页配色入口从独立的「配色」chip 改为标题行右侧的调色盘 + 文案动作：标题/计数在左，入口 80×44px 在右，搜索仍独占下一行；header 高从 152.5 降到 120.5px（320/390），不横滚；保留唯一入口、`browse-colors` id、aria 契约、点击聚焦与 T61 弹窗/焦点返回。Codex 实现并查了 Notion/Spotify/Linear/Material 3 的官方做法，Lead 核过 320/390 浅深色与焦点；3658/53、393、build 通过，fast-forward 合并 main `eec85be`。入口后被 T63 移到搜索行右侧并改为圆形。
- [T63](tasks/T63.md) 首页配色入口改为搜索框右侧的圆形按钮：`HomePage` 去掉标题行包裹，搜索与入口同排；搜索框 44px 高、胶囊圆角、320 下 236px，入口 44×44 正圆、仅调色盘图标（`FormulaColors iconOnly`），练习页仍保留「配色」文字；placeholder 缩短。浏览器用 CDP 设备视口实测 320/390 均 `scrollWidth=clientWidth`；3658/53、393、build 通过，main `9659e05`。
- [T64](tasks/T64.md) 首页五张方法卡改成 A 独立学习卡，并并入 C 的 24px 圆形箭头：64px 高、6px 间距、细边圆角、2px 橙色侧标、40px 图解、accent 进度；方法标题只留名称。删除 `?cards`/`?tone` 预览、B/C 和雾蓝实验；`homeCards` 与旧面板断言等强改写为固定 A，记录 D16。320×640 LSE 底 552.5、底栏顶 568；3662/54、393、build 通过，main `157ed2f`。
- [T65](tasks/T65.md) 首页卡片纵向比例与全站大圆角：矮屏 68px、高屏 78px，320×640 通过收紧 header/方法间距保住五卡全在底栏上方（LSE 底 554.5、底栏顶 568）；新增 `--radius-card:20px`、`--radius-panel:24px`、`--radius-control:14px`、`--radius-small:10px`，覆盖卡片、播放器、练习面板、弹窗、输入、按钮、公式行、分段控件、统计块、键盘与更新提示，保留胶囊/圆点/进度条原形。`homeStyle` 等强更新高度与圆角断言，记录 D17；3662/54、393、build 通过，main `de6dcdb`。
- [T66](tasks/T66-alg-parens-gaps.md) OLL / PLL 主公式括号显示候选（B 表 37 条缺口补齐）：仅文档（merge `47162c2`），整理 OLL 28 条 + PLL 9 条共 37 条主公式的带括号显示候选（`filled` 37 / `uncertain` 0 / `not-found` 0），全部满足去括号与 `raw` 逐字符一致且 `parseAlg` 深度相等；尚未进入生产映射、未上线，`npm test` 3662 不变。
- [T68](tasks/T68.md) 主公式括号显示：新增 displayAlg，78 条映射（A 41 + B 37），仅 raw 全等且 algs[0] 生效；其他等价公式不套括号；oll-22 无顺手组不括。3746/55、393、build；main 76f6ba0。
- [T69](tasks/T69.md) 关闭长按文字选择：`body` 禁用 `-webkit-touch-callout` / `user-select`，只给 `input`、`textarea`、`code`、`[contenteditable="true"]` 恢复；新增两条样式契约测试。3748/56、393、build；main 850992f。
- [T70](tasks/T70.md) 视觉冒烟：Playwright 在 320×640 / 390×844 跑 5 条布局检查（首页、公式详情、练习设置、配色弹窗、试转），只做溢出/遮挡/焦点断言，不做像素快照；`test:visual` 接进部署 CI，失败时上传截图与 trace。10 条全过。
- [UI-polish](tasks/UI-polish.md) 公式列表与详情页视觉打磨：列表筛选改为 CategoryPicker 紧凑分类面板（原生 dialog、两列、数量/选中/焦点返回）、空结果、卡片 64px 图解与状态文字、详情单图 64px 与收藏上移；LSE 双图改为 132×64 并排、各 64×64，320 收藏放到返回行右侧；`peek-cue` 改为 accent-soft 按钮感，320 列表卡片 padding 12 / 间距 10；分类面板再加 200ms 进入 / 150ms 退出轻浮层动效（退场前 70% 不透明、最后 30% 淡出）。3748/56、393、build、visual 20 条通过；分类面板合并 main `c6101cb`、动效合并 `851fdaf`，GitHub Actions 部署成功。
- [UI-home-decks](tasks/UI-home-decks.md) 首页改为两叠循环横卡：公共「三阶」标题下 CFOP / 桥式各一叠，封面→分组→封面首尾循环；滑动、方向键、展开全部、减少动态效果与返回恢复位置；连续快滑改为 1:1 跟手、可接管未完成动画、70–220ms 收尾；保留五入口顺序、图解、掌握数、进度、搜索和唯一配色入口。3750/56、393、build、visual 32 条通过；合并 main `7ede31c`，手感修复 `43262cb`。
- [T71](tasks/T71.md) COLL / SBLS 的规则前提：新增 `isCollMask`、`isSblsPreserve`、`COLL_RULE`、`SBLS_RULE` 与 `lintCollState` / `lintSblsState`（COLL 要求四顶棱朝上且排除四角全朝上；SBLS 要求 FR 对未归位、公式不含整体转体）；`preUs` 从函数挪进每条规则并保留原组回退，`SetId` 增加 coll/sbls，练习配色池接入。分支 `253a790` → cherry-pick `274fb6f`。
- [COLL](tasks/COLL.md) CFOP COLL 40 情形（Antisune/Sune/L/U/T/Pi 各 6、H 4），`algs[0]` 与 J Perm + CubeSkills 逐条核对，`coll.names.test.ts` 83 条；首页 CFOP 卡堆接 COLL。分支 `bccad77` → `925bdb3`。
- [SBLS](tasks/SBLS.md) Roux SBLS 65 情形（6 组），按 DFR 角 / FR 棱物理位置命名，修正 SpeedCubeDB 7 对 UF↔UL、DB↔DF 标签互换，`sbls.names.test.ts` 68 条；首页 Roux 卡堆接 SBLS，`SBLS_RULE.display` 保持只显示桥块（列表同图现状用户已接受，不改）。分支 `1495183` → `fd4ddf1`。
- **COLL/SBLS 合并记录**：只 cherry-pick 上述三个提交（不整分支 merge，避免旧版 `.github/workflows/deploy.yml` 回退“先 deploy 后 visual”）；合并后 `npm test` 5046/58、`check:data` 653/7、`build`、`visual` 40 条通过，main `fd4ddf1`，Actions deploy → visual 均成功。
- [WV](tasks/WV.md) CFOP Winter Variation 27 情形（`3 Corners` 1 / `2 Corners` 6 / `1 Corner` 12 / `0 Corners` 8）：`cases.ts` 新增 `isWvMask`（F2L + 顶面 42 张）、`WV_RULE`（保留 FR 对以外的 F2L 块）与 `lintWvState`（中心原位、UFR 与 UR 姿态、UF/UL/UB 三顶棱朝上），公式一律不含 `x/y/z`；`wv.names.test.ts` 104 条（物理块几何 + J Perm 27 + CubeSkills 22）。独立复核：J Perm 27 条逐条一致；SpeedCubeDB 27 条 setup 有 26 条与本项目状态逐张相同，剩下 WV10 是其 PLL 变体，但 SCDB 列出的主公式与 `wv-10` 逐字相同、也能解该状态，编号与公式无误。合并前 .github 无改动，`SBLS_RULE.display` 与既有 SET_RULES 未动；fast-forward 合并 main `3114442`，`npm test` 5428/59、`check:data` 786/8、`build`、`visual` 44 条通过。Lead 复核结论见 `WV.md` 第 8 节。
- [UI-home-deck-tap](tasks/UI-home-deck-tap.md) 修复安卓翻卡后第一次轻点被吞：原来只在 `pointermove` 上 `preventDefault`，没有取消原生 `touchmove`，浏览器会把下一次轻点当成终止原生手势。现在在卡堆上注册非被动 `touchmove`，仅在已识别纵向翻卡（`|dy| > 9` 且超过横向位移 1.1 倍）时取消默认；轻点、横向循环、展开后的页面滚动和原有 PointerEvent 逻辑都不受影响。反向对照：撤掉 `src` 修复后新用例两个视口都失败，装回即通过。合并 main `422902b`，`npm test` 5428/59、`check:data` 786/8、`build`、`visual` 46 条通过；仅 Chromium 触屏模拟验证，尚未在实体安卓机上复测。
- [EOLR](tasks/EOLR.md) 桥式 EOLR 51 情形（9 个 EO 行：3/1 8、2a/2 7、4/0 4、2o/2 6、2o/0 6、0/2 4、2a/0 7、1/1 6、4/2 3），其中 20 张 BAD CASE 用虚线卡与标签标出：每条情形显式保存 `setup`、`targetTier`、接续公式和来源映射，`caseState` 从 `setup` 起手（旧 386 条仍走原路径），`algSolvesCase` 用 `eolrGoal`，`caseFingerprint` 用 `inspectEolr(...).key`；`EOLR_RULE` 保护两桥 26 张、`allowedBases: 'MU'`，只在完成 EO 的 Tier 2/3 与完整接续终点要求平面中心。短公式分层 Tier 1 50 / Tier 2 1，全部 51 条接续逐帧保护两桥并到达严格 EOLRb（最长 12 步）；4 条前缀（3/1-5、3/1-7、3/1-8、2o/0-5）明确标为计算补全，3/1-7 保留倾斜中心相位 1 不 normalize。详情页「接续 4b」开关保留当前帧与播放位置，自定义公式时禁用；练习 `/practice?set=eolr` 接 12 种 M 棱置换与 Tier 2 四种 AUF，题目目标标明化归中间态 / 底层双槽 / 归位。图解改为六槽示意（坏棱粗框、LR 可见/背向标记、DF/DB 标注），不新增图片。`eolr.names.test.ts` 134 行逐条对照 Bas 速查表，`build-cases.mjs` 重跑与 `src/data/eolr.ts` 字节一致。独立交叉：Bas 2023-08-04 速查表的 48 条加粗公式在页面文本中逐条命中，9 行分类与 20 张 BAD CASE 对齐，51 条层级用不依赖 `src/lib/eolr.ts` 的独立脚本重算为 50/1、0 问题。fast-forward 合并 main `972e1c8`，`npm test` 6198/60、`check:data` 1097/9、`build`、`visual` 54 条通过；规格见 `EOLR.md`，交付记录见 `EOLR-implementation.md`，决策见 D23。实体安卓机尚未实测。
- [2x2](tasks/2x2.md) 二阶 CLL / EG-1 / EG-2 各 42（共 126），首页第三叠「二阶」，全站 12 组 563 条：新增独立 24 贴纸引擎 `src/lib/cube2.ts`（与三阶引擎逐贴纸交叉验证，`M E S` 与宽层直接抛错）、规则 `src/lib/cases2.ts`（`caseState2` 由 `algs[0]` 逆推；CLL 底层 12 张全归位，EG-1 底面全定向且恰好 1 条 bar，EG-2 0 条 bar；24 朝向指纹在 126 条里两两不同）、图解 `CaseDiagram2` 顶/底视图、`CubeScene`/`Timeline`/`CubePlayer` 的 `size: 2` 参数化。数据来源 42 = SpeedCubeDB 40 + J Perm PBL 2（Adj/Diag、Diag/Diag），names 测试内置 J Perm / SCDB 参考逐条对账；`SET_RULES` 里 cll/eg1/eg2 是共用 `twoByTwoPlaceholder` 的抛错占位，2×2 一律走 `cases2.ts`。练习三重隔离（`PRACTICE_SETS` 过滤、会话恢复过滤、`scrambleFor`/`sampleTarget` 抛错），搜索与自定义公式也走 2×2 校验。独立复核：126 条按 24 朝向互异、每条公式只解自己那条、bar 数与 CLL/EG-1/EG-2 分类一致；CLL 的 42 条 `algs[0]` 36 条与 J Perm 线上库逐字相同、其余 5 条与 SCDB 相同、最后 1 条是 J Perm T3 的 y 共轭。四期由代班的 Gemini 4 Hydrogen 实现（分支 `hydro/2x2-p1`…`hydro/2x2-p4`），fast-forward 合并 main `3c976cb`，`npm test` 7149/70、`check:data` 1251/15、`build`、`visual` 56 条通过。决策见 D24–D26；2×2 的 3D 播放器只在 Chromium 触屏模拟里跑过，实体手机尚未实测。
- [UI-lab-polish](tasks/UI-lab-polish.md) 试转页视觉整理：原先后缀、九键、更多和撤销/复原全是同级橙色，现在强调色只留给选中的后缀，九键改中性、末行转法与更多面板用次一级灰度；后缀独立成具名分组、「更多转法」移到右侧，撤销/复原与「待转 n / 16」收成一行；魔方舞台与控制区分成两块轻边框区域，舞台 390 下 220→260px、320 仍 180px，加载/失败提示覆盖在舞台内，不再把底部控件推向导航栏。15 个按钮与读屏名称、九键顺序、后缀锁定、16 步队列、撤销/复原、初始配色与设备材质偏好都没变；`Sandbox` 模型、`CubeScene`、`Timeline`、`CubePlayer`、数据、`SET_RULES`、路由与发布工作流均未动。新增 `e2e/lab-polish.spec.ts`：320/390 × 浅深色检查控件完整与 ≥32px、后缀分组与「更多」不重叠、九键切换、连续转动后的后缀锁定、撤销不改后缀、复原清空队列。合并 main `8a6d41f`，`npm test` 7149/70、`check:data` 1251/15、`build`、`visual` 64 条通过；截图在本地忽略目录 `ui-review.local/lab-polish/`，实体手机观感仍待用户体验。
- [UI-2x2-polish](tasks/UI-2x2-polish.md) 二阶卡片的可读性与详情页排版：`CaseDiagram2` 的两个 SVG 各自包进 `<figure class="diagram-face">` 并加 `<figcaption>顶视 / 底视`，卡片按 `132px` 双图 + 正文 + 右侧箭头三列排，底视图不再被挤成竖条；首页 2×2 卡面在名称下加一句 `TWO_BY_TWO_SUMMARY`（CLL「底层已还原 · 完成顶层」、EG-1「底面完成 · 一条底层同色边」、EG-2「底面完成 · 无底层同色边」），原文案退到 `title`；详情页给 2×2 加 `data-size="2"`，标题与收藏按钮分列、速度控件不再压画布，`CubePlayer` 加 `.player-scene` 包裹层；`CubeScene.resize()` 对 size 2 设 `camera.zoom` 0.88（<800px）/ 0.82（更宽），模型更完整；`AlgKeyboard` 加 `size` 参数，2×2 只给 `R L U D F B` 六个面转并隐藏宽层说明，自定义公式被拒时提示改成「二阶不支持此转法：M」。数据、`SET_RULES`、练习、路由、发布工作流均未动；既有断言等强更新（首页卡数、图解数、标题）。我复核时把 `e2e/two-by-two-polish.spec.ts` 按浅/深色与 id 分组重排成 26 条（详情 5 条拆成两组 + 键盘单列），单条最长 7.0s，避免 2 vCPU 的 CI 撞 30s；fast-forward 合并 main `3490d7d`，`npm test` 7150/70、`check:data` 1251/15、`build`、`visual` 90 条通过；截图在 `ui-review.local/2x2-polish/`，实体手机观感待用户体验。
- [2x2-practice-colors](tasks/2x2-practice-colors.md) 二阶接入练习：顶部加「三阶 / 二阶」分段，默认三阶 9 组 437 条，二阶单独 CLL / EG-1 / EG-2 共 126 条，换阶清空组/分类/手选；`/practice?set=cll|eg1|eg2` 自动进入对应 42 条，三个组页加「练习 X」入口。二阶浏览配色与练习配色各自独立（`PracticeColors.method: '2x2'`、`twoByTwoBottoms` 六底池，设备偏好 `twoByTwo.bottomColor` 缺失或非法回落白底，不借用 CFOP / 桥式设置），首页缩略图、列表、详情和播放器共用 palette。题目用独立 24 贴纸目标（`practice2.ts`，`sampleTarget2 = caseState2`，不加 AUF，保 EG 底层同色边持方）与独立求解器（`solver2.ts`：先重定向使 DBL 归位，再在 R/U/F 上用 40320 / 2187 剪枝表做 IDA*，深度上限 11，返回前逐元素校验），`PreparedSetup` 升到 v3，恢复时会话需阶数一致、目标严格对应题目。三阶 437 条遍历、求解、计时、配色迁移等旧断言全部保留；被改写的只是「二阶不接练习 / 固定配色」这类直接冲突的旧语义（D27 记录并授权）。新增单测覆盖 126 情形 × 6 底 = 756 组求解与校验，浏览器检查 14 条（320/390 × 浅深色）。我复核时另跑 300 个随机 40 步状态的独立解检查（全部解出、只含六面转、最长 18 步）。fast-forward 合并 main `7ae9691`，`npm test` 7288/72、`check:data` 1251/15、`build`、`visual` 104 条通过；实体手机与真实离线安装未实测。
- [UI-lab-2x2](tasks/UI-lab-2x2.md) 试转页增加二阶 / 三阶切换：标题右侧「三阶 / 二阶」分段（`aria-pressed`，32px），默认三阶仍九键 + 更多转法，二阶给 `R U F L D B` 与 `x y z` 九键、隐藏「更多转法」，保留三种后缀、16 步队列、撤销与复原；`Sandbox(size)` 走 24 贴纸引擎，模型层只拒宽转、切片与未知键（`keyMove(key, suffix, 2)` 抛「二阶只支持六面转动和整体转体」），转体后继续面转按当前持方执行、不归一化（D29 取代 D28 的「仅六面转」）；`CubeSandbox` 用 `key={size}` 让模型、异步加载与场景一起重建，切换即复原并不留旧队列，重复点当前阶数不复原；`CubeScene` 新增默认 1 的取景倍率，只有试转二阶传 1.15，公式播放器与三阶不变。阶数只在本次挂载内保存，不写用户数据/设备偏好，配色沿用白顶绿前与设备材质。允许的语义更新：PlayPage SSR 总按钮 15→17，同时精确锁定三阶控制区仍 15 个（D28）；二阶 SSR 键位从 6 键 / 11 按钮改为 9 键 / 14 按钮，仍断言不含 `r l u d f b M E S` 与「切换更多转法」；新增浏览器画面对比用「同尺寸 + 每通道差 ≤1」，因最初 PNG 字节全等在 390px 只有 8 个像素差 1 级，模型逐贴纸断言仍精确。新增 13 条单测（含 `x y z` 转体后接面转、逐步撤销）与 16 条浏览器检查（浅/深色各三条：切换与首屏、后缀/撤销/转体画面、连续转体与复原；另排队中切换、1280 宽屏拖动双击）。fast-forward 合并 main `b5649c1`，`npm test` 7304/72、`check:data` 1251/15、`build`、`visual` 120 条通过；实体手机观感与真实离线安装未复测。

- [2x2-recognition](tasks/2x2-recognition.md) 二阶识别提示：CLL / EG-1 / EG-2 的 126 个情形详情页增加「识别提示」，按「先看底层 → 再看顶色 → 区分相似情形」组织；二阶时首屏入口文案改为「识别与公式」，提示不占播放器首屏高度。提示由当前图解公式的 24 贴纸逆推：底层分「已还原 / 唯一同色边在 X 侧（带颜色）/ 四侧无同色边」，顶色逐角说明朝向，再用 1–2 个同色或对色比较点排除同组相似情形（比较点优先选顶面、其次前侧）；顶面已定向的 6 条邻换 / 对角换改用「顶层唯一同色边在 X 侧 / 四侧都没有同色边」。颜色全部走当前二阶 palette，六底各验一遍。J Perm 只提供 CLL / EG 的前提口径，具体位置与比色点是本项目按几何推导的观察（D30）。三阶 `recognitionFor` 与 OLL/PLL 原文不动；练习页不显示提示、不泄题。新增单测覆盖 126 × 16 种观察的排他性、六底颜色、SSR 文本，以及用贴纸法线点积独立核对「同色 / 对色」判定；浏览器检查 18 条（`e2e/recognition-2x2.spec.ts`，按组与六底拆开，最长 11.0s）。`playerPeek.test.ts` 的唯一既有断言（首屏入口文案）等强更新并补组件接线断言。我复核时另写独立审计（按贴纸 face 自算 observation、只读渲染文本）：16 种 U/y 持法下同组任意两情形文本不重复、bar 侧与底色一致、3×3 拒绝，12/12 通过。fast-forward 合并 main `d0175eb`，`npm test` 7434/73、`check:data` 1251/15、`build`、`visual` 138 条通过；截图在 `ui-review.local/recognition-2x2/`，实体手机阅读体验待用户。
- [practice-scope-memory](tasks/practice-scope-memory.md) 练习范围按阶数分别记忆：`practice:scope` 快照从「一组筛选 + size」改成 `{ size, scopes: { 2: …, 3: … } }`，二阶与三阶各自保存公式组、分组、学习状态、手选情形与「选择情形」展开状态；切阶不再清空，切回来恢复上次选择，首次进入某阶数为全部范围。组页「练习 X」直达（`?set=`）只重设对应阶数，同一条历史记录从情形详情返回时保留之后的手动调整（用 `practice:entry:<locationKey>` 标记本次进入，避免返回时被重新套用）。旧版只记单阶的快照在读取时迁移到对应阶数；配色池字段、活动会话恢复优先级与「不写设备存储」都不变。`practiceBottoms.test.ts` 的三条精确源码断言随结构等强更新（三个配色池、依赖数组、禁止 `localStorage` / 设备偏好），新增浏览器检查 2 条（两阶组/分组/状态/手选往返、组页直达只改对应阶数、练习后详情返回保留范围），既有二阶练习 14 条全过。fast-forward 合并 main `878554a`，`npm test` 7434/73、`check:data` 1251/15、`build`、`visual` 142 条通过；分支 TASKS 里回退索引的改动未采纳（基线/条目以 main 为准）。
- [practice-repeat](tasks/practice-repeat.md) 停表后「再练这题」：结果区在「查看详情」旁加按钮，点它复用本题已冻结的打乱、准备状态、配色与公式，把计时重置回零秒待开始，上一次用时照常记进统计、本题计数加一；再停表后再点「再练这题」继续同一题。键盘（空格/点计时区）仍直接进下一题，重练后焦点回到计时区；三阶停表时 `touch-action` 也允许纵向滑动查看结果（原来只给二阶）。`e2e/practice-repeat.spec.ts` 2 条 × 2 视口覆盖零秒待开始、原题图解不变、两条用时分别保存、刷新恢复与两种进下一题方式。fast-forward 合并 main `2ade8ac`，`npm test` 7434/73、`check:data` 1251/15、`build`、`visual` 146 条通过；分支 TASKS 里回退索引的改动同样未采纳。
- [practice-recognition](tasks/practice-recognition.md) 二阶停表后展开识别提示：结果区加 `<details class="practice-recognition">`，内容复用 `Recognition2`（`showHeading={false}`，不重复 h2），只在 `prepared.version === 3` 的二阶出现；准备、运行、暂停阶段不渲染入口，每次停表默认收起，再练或切题后也收起。提示跟随本题已冻结的图解与二阶配色，不提前泄题；点提示文字或在 summary 上按空格只开合提示，不会被当成「进下一题」（`closest` 选择器扩到 `.practice-recognition`）。`.practice-result p` 收窄为直接子元素，避免提示里的段落被拉成竖排。`e2e/practice-recognition.spec.ts` 1 条 × 2 视口覆盖阶段可见性、展开文案、图解不变、空格不误触发与重练后收起；D33 记录口径。fast-forward 合并 main `c3655bc`，`npm test` 7477/74、`check:data` 1294/16、`build`、`visual` 150 条通过。
- [cmll-recognition](tasks/cmll-recognition.md) CMLL 42 条识别提示：`src/lib/cmllRecognition.ts` 取 12 张顶角贴纸（`y === 1 && x !== 0 && z !== 0`），把 42 条 × 4 个 U 持法缓存成 168 个朝向 pattern；提示先给顶色朝向，再在非 U 贴纸里按可见性代价挑 1–2 组同色 / 对色 / 相邻色比较，条件是能排除所有同 pattern 的其它情形；四角全朝上的 `O` 组改用四面 bar 描述（没有 bar 时明说「四个侧面的两枚顶角贴纸都不同色」）。颜色名走当前桥式配色，棱块与中心块不参与判断。详情页侧栏插 `<section aria-label="CMLL 识别提示">`，首屏入口文案从「公式」扩到「识别与公式」；≤360px 时收藏按钮上移避免与提示挤在一起。`cmll.recognition.test.ts` 对 42 条 × 每条公式 × 4 持法，用贴纸法向量点积独立核对同色 / 对色判定、24 种桥式配色的颜色名与 `cmll-o-1` 的 bar 数；`e2e/cmll-recognition.spec.ts` 1 条 × 2 视口覆盖配色切换、入口位置、两条文案随公式更新与 320 无横滚；D34 记录口径，`playerPeek.test.ts` 的既有文案断言等强更新。fast-forward 合并 main `c3655bc`，门禁同上。
- [home-cube-size-order](tasks/home-cube-size-order.md) 首页公式库按阶数排列：二阶卡堆移到最前，CFOP 与桥式收进「三阶」小标题下的第二个分区（`<section class="home-three-by-three">` + `<h3 id="home-three-by-three-title">三阶</h3>`），宽屏二阶独占首行、CFOP / 桥式并排；`renderDeck(method)` 复用原卡堆组件、图解、配色与路由。首页链接与封面顺序改成 `cll, eg1, eg2, f2l … eolr`，既有断言等强更新（封面顺序、h3 位置、宽屏坐标）。D35 记录排序理由。fast-forward 合并 main `935f5bb`，`npm test` 7477/74、`check:data` 1294/16、`build`、`visual` 154 条通过；320 / 390 / 1280 浅深色截图均无横滚。
- [my-favorites](tasks/my-favorites.md) 「我的收藏」按阶数浏览与练习：新增路由 `/me/favorites?size=2|3`，`SETS` 中「有收藏的组」按当前阶数过滤（`set.method === '2x2'` 对 `size === 2`），复用 `CaseCard` 的图解、主公式与学习状态，取消收藏后原地刷新并保留所选阶数，空态给 `role="status"` 文案。「我的」页收藏统计从纯文本改成链接，`favoritesSize` 在收藏全为二阶时默认 2、否则 3。`练习收藏` 指向 `/practice?favorites=2|3`，把对应阶数的范围重设为全部组 + 收藏筛选，另一阶的范围与未结束的练习会话保留；直达用 `practice:entry:<locationKey>` 只应用一次，详情返回不覆盖之后的手动选择。新增 `e2e/favorites.spec.ts` 2 条 × 2 视口（我的入口、按阶隔离、取消收藏后返回、收藏筛选的范围与两阶会话恢复）；D36 记录口径。fast-forward 合并 main `56a56f9`，门禁同基线；320 深色与 390 浅色截图无横滚。
- [my-case-status](tasks/my-case-status.md) 「我的」三个统计都变成链接：`/me/mastered`、`/me/learning`、`/me/favorites` 共用同一个 `MyCasesPage`（由 `FavoritesPage` 改名而来），`MY_CASE_FILTERS` 与 `matchesMyCase` 成为「收藏 / 学习中 / 已掌握」的唯一判定，列表按阶数与公式组展示，空态分状态与阶数给文案；在详情改学习状态或取消收藏后返回，所选阶数与计数立即同步；全部落在二阶时默认进二阶，否则三阶（D37）。`caseStatus.test.ts` 原来锁定练习页内联 `statusOf` 的源码断言，换成「练习、统计、列表三处都走 `matchesMyCase`」+ 三种状态匹配的行为断言（等强），原选项与文案断言保留。新增 `e2e/my-case-status.spec.ts` 2 条 × 2 视口。fast-forward 合并 main `143ac30`，`npm test` 7477/74、`check:data` 1294/16、`build`、`visual` 158 条通过。
- [learning-set-practice](tasks/learning-set-practice.md) 「学习中」列表按公式组显示「n 个学习中」并在组内给「练习本组：X」链接（≥32px）：`/practice?status=learning&size=2|3` 把范围限定为同阶数 + 同一组 + 学习中三项交集，仍走 `practice:entry:<locationKey>` 只应用一次，另一阶的范围与既有会话保留（D38）。`?favorites=` 旧参数与收藏列表行为不变。新增 `e2e/learning-set-practice.spec.ts` 1 条 × 2 视口，覆盖两组切换后范围与三阶 PLL 的保留。fast-forward 合并 main `7bc6f81`。
- [home-search-size](tasks/home-search-size.md) 首页搜索结果加「全部 / 二阶 / 三阶」阶数筛选：只在有关键词时出现，chip 32px，作用于已有匹配结果、数量随筛选更新；继续输入沿用所选阶数，清空关键词回到「全部」并隐藏筛选（D39）。`e2e/home-search-size.spec.ts` 1 条 × 2 视口覆盖数量、空结果、清空恢复与 320 无横滚。fast-forward 合并 main `5fd41bf`。
- [long-formula-layout](tasks/long-formula-layout.md) 长公式排版：新增 `AlgText`，按现有括号组切分展示（括号组不拆、放不下时在完整转法之间换行，保留原显示文本、复制内容、步数与存储），详情公式行改用它；`CubePlayer` 的三阶步骤区最多两行、超出可纵向滚动（`tabIndex=0`），播放 / 单步 / 拖进度时跟随当前转法、回到开头复位，画布与控制条尺寸不变。320×640 的 PLL Na 步骤区 77→53px，「识别与公式」入口从被底栏盖住约 15px 变为高出 9px（实测 559 < 568）；画布仍 164px（D40）。`algDisplay.test.ts` 的公式标记断言等强更新为「展示组件接收原 `displayAlg` 文本」，78 条映射、解析等价与原始入参断言保留。新增 `e2e/long-formulas.spec.ts` 2 条 × 2 视口。fast-forward 合并 main `afe29ce`。

## 待确认

以下沿用原待确认清单，尚未排期为开发任务。

- **T30 非白底练习说明。** 现版三阶先提示白色中心朝上、绿色中心朝前，再按本题配色提示观察持法。非白底时这段文字是否还需调整，留给用户确认。[T30](tasks/T30.md) · [现行练习文案](../src/lib/practiceInstructions.ts)
- **实体手机复测。** 2026-11-09 用户已确认 T16 的六项验收通过，机型、系统版本和逐项现象未逐格记录。后续待复核项仍有 T21、T22、T24、T26–T30、T32、T56、T58、T60a/b、T61–T65、T68、T69，以及 UI-home、UI-polish、UI-home-decks。窄屏复核包括 OLL 4/13/55、PLL Z、OLL 50 的括号和长公式换行，oll-22 预期无括号。EOLR 的 51 项和接续规则已按 D23 实现，实体安卓上的卡片、接续与手感仍待实测。[T16 验收](tasks/T16.md) · [EOLR 实现与模拟器验证](tasks/EOLR-implementation.md)
- **T56 强制刷新。** 浏览器回归已覆盖真实 Service Worker 注册后断网冷启动五魔模型。仍需在真实浏览器及微信/X5 真机上验证点击「强制刷新」后，本应用的 Worker 注销、缓存名及清理范围、带版本参数的导航与实际加载版本。自动检查在页面重新可见或获得焦点时触发，按 30 分钟节流。持续前台时可手动检查，每次构建都会生成新的版本号。[离线回归](../e2e/wca-puzzles.spec.ts) · [T56 验证记录](tasks/T56.md)

旧清单里的 320×640 PLL Ga 遮挡保留在 T56 的历史测量中。后续长公式走查已记录 Ga 入口在底栏上方，并复测了 Na 的修复。[长公式走查](tasks/long-formula-layout.md)
