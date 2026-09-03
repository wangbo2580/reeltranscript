# ReelTranscript 运营中心

本目录保存 ReelTranscript 上线后的运营事实、渠道状态、推广实验和复盘结论。代码与部署状态以 Git、Cloudflare 和生产环境为准；流量、转化和收入只能在对应分析平台或支付后台确认后填写。

## 两层归档边界

- 跨站编排摘要：`D:\AILHJH\ReqMiningSEO\productList\reeltranscript\00_站点控制面板.md`。
- 本站详细运营事实、原始数据、渠道动作和实验：本 `operations/` 目录。

中央 `productList` 是组合运营入口，本目录是 ReelTranscript 的详细执行记录。中央只引用摘要，不复制本目录的逐动作日志。

## 文件结构

- `status/2026-07-27-launch-baseline.md`：正式运营起点和已知待办。
- `logs/operations-log.md`：只追加、不覆盖的运营日志。
- `trackers/channel-registry.csv`：渠道、账号、验证和发布状态。
- `trackers/growth-experiments.csv`：推广实验、UTM、结果和决策。
- `plans/2026-q3-90-day-promotion-plan.md`：首个 90 天推广计划。
- `execution/2026-08-01-p0-p1-execution.md`：本轮 P0/P1 可验证清单与真实终态。
- `execution/2026-09-03-product-wedge-p0-p1-execution.md`：TikTok Subtitle Downloader 与 TikTok Translator 产品楔子的逐项实现、验证和发布边界。
- `analytics/`：指标字典、D1 核对 SQL、每周运营表和 GA4/Creem 精确配置清单。
- `seo/`：生产路由原始审计 CSV 与技术 SEO 审计结论。
- `benchmark/`：20 条固定公开视频样本、ReelTranscript 原始结果、竞品公开入口观察、方法和报告草稿。
- `distribution/`：30 个唯一引荐域目标、逐域 UTM、提交素材和社区回答草稿；不代表已经投稿。

## 运营记录规则

1. 区分事实、判断、动作和未知项。没有后台证据时写 `待验证`，不写“已完成”。
2. 每次发布内容、外链或邮件前，先在实验台账登记 `experiment_id` 和 UTM。
3. 每次改产品、价格、权限、页面索引策略或关键事件埋点，都要追加运营日志。
4. 每周一记录上周数据基线，每周五完成一次结论和下一步决策。
5. 不记录 API Key、Webhook Secret、OAuth Secret、真实银行卡或用户个人信息。

## UTM 规范

- `utm_source`：平台，例如 `reddit`、`youtube`、`x`、`linkedin`。
- `utm_medium`：流量类型，例如 `community`、`social`、`video`、`outreach`。
- `utm_campaign`：历史资产使用 `launch_2026q3`；2026-08-01 的逐域准备表使用版本化的 `launch_reeltranscript_202608`，同一批次内不得混用。
- `utm_content`：具体素材，例如 `tiktok_hook_breakdown_01`。

示例：

```text
https://reeltranscript.com/tiktok-script-extractor?utm_source=youtube&utm_medium=video&utm_campaign=launch_2026q3&utm_content=workflow_demo_01
```

## 每周最小复盘指标

- 合格访问量和来源
- `tool_submit`、`tool_result_view`、成功率和失败原因
- Google 登录完成数
- Library 保存率
- Pricing 浏览和升级点击率
- Checkout 创建数、付款数和付款转化率
- 每次成功转录的第三方成本
- TikTok/Instagram 解析成功率
- GSC 展现、点击、查询词和收录页
