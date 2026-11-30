# ZBLL 公式库

在首页 CFOP 中加入 ZBLL。前两层已还原且顶棱已定向时，可通过一条 ZBLL 公式还原顶层。T、U、L、Pi、S、AS 各有 72 个情形，H 有 40 个。另有 21 个顶角已定向的情形可从页面进入现有 PLL 组。收录口径和全站数量见 D47。

## 数据与编号

- 每个新增情形收录一条主公式。公式来自 Tao Yu 的 Alg-Trainer，来源固定到提交 `cb95945`。U 51 使用其中 Juliette 表 U 60 的逆式，并与参考起手核对。完整 MIT 许可随站点发布到 `Alg-Trainer-LICENSE.txt`。[算法原表](https://github.com/tao-yu/Alg-Trainer/blob/cb95945c3e4839ee1e4b058d4a79bc022615b220/js/alg_list.js)
- 七组均使用 SpeedCubeDB 编号。逐条比对参考起手与公式逆推的贴纸状态，比较时对齐中心，并允许在公式前后调整顶层（AUF）。测试固定每组按编号排序后的局面指纹摘要，并独立用 OLL 21–27 验证顶角朝向。[T](https://speedcubedb.com/a/3x3/ZBLLT) · [U](https://speedcubedb.com/a/3x3/ZBLLU) · [L](https://speedcubedb.com/a/3x3/ZBLLL) · [Pi](https://speedcubedb.com/a/3x3/ZBLLPi) · [S](https://speedcubedb.com/a/3x3/ZBLLS) · [AS](https://speedcubedb.com/a/3x3/ZBLLAS) · [H](https://speedcubedb.com/a/3x3/ZBLLH)

## 浏览与练习

- 可按形状、收藏或学习进度筛选，也可在首页按编号搜索。较长的列表每次显示至多 144 张卡片。从详情返回时保留已加载的卡片和滚动位置。
- 图解由公式推导，显示顶面和四侧的上排贴纸。练习可选整组、形状或单题，随机调整顶层观察方向。打乱保留该情形的顶棱排列。
- 数据测试检查 472 个起手互异、四条顶棱已定向、前两层完整，以及公式能还原整颗魔方。练习测试覆盖六种底色、四种顶层调整，并逐一比对打乱后全部 54 张贴纸。

## 本地验证

- `npm run check:data` 通过 1,779 项，完整单元测试通过 12,770 项，生产构建成功。
- 320×640 与 390×844 共 202 项浏览器测试，201 项首次通过，1 项分类弹窗动效在重试后通过。最终构建上单独禁用重试复测该动效和 ZBLL 流程，8 项均首次通过。
- 在已缓存的 PWA 中断网后重新加载，实测可搜索 ZBLL T 72、打开 3D 演示、浏览 472 个情形并生成练习打乱。
