# 浏览器回归分片

第 133 次 GitHub Actions 从启动到结束耗时 18 分 29 秒。Pages 在第 57 秒发布，随后 Playwright 用两条 worker 跑完 318 项检查，耗时 17 分 03 秒。[第 133 次运行](https://github.com/yongc0711-eng/mofang/actions/runs/46917042952)

## 执行与报告

- `deploy` 继续完成单测、构建、Pages 制品 ID 核对及发布。发布成功后将同一份 `dist` 交给四个 Playwright 分片，每片使用两条 worker。两种手机尺寸以及离线练习、真实转动和像素检查都保留。
- 分片结束后汇总 blob 报告、截图和 trace 到 `visual-smoke`，保留七天。分片失败时其他分片继续执行，工作流会记录失败。
- 二阶列表一次读取每组 42 张卡的几何数据，逐卡检查双图尺寸、标题和公式边界。键盘滚动用例等待浏览器的向下滚动结束，再检查向上键回到页顶。

## 耗时口径

比较 Actions 从 `created_at` 到 `updated_at` 的总耗时。浏览器并行阶段从最早分片开始执行测试算至最后分片结束测试。逐片核对结果，并将最终 `visual-smoke` 的用例名和屏幕尺寸与第 133 次对照。
