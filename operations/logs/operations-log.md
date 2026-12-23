# ReelTranscript 运营日志

本文件采用追加式记录。新记录写在文件顶部，不删除旧事实；纠正历史记录时增加新的“更正”条目。

## 2026-12-06｜Instagram 页面正式放开索引 + On-page SEO 批量修正

### 决策

- 用户在核对页面功能与 SEO 后明确授权：Instagram 页解除 noindex，进入 sitemap，正式放开（`src/app/instagram-transcript-generator/page.tsx`、`src/lib/seo-pages.ts`、`src/app/sitemap.ts`）。
- 同批修正：33/46 页标题压到 ≤60 字符（关键词前置）、首页/页脚补齐 16 个 sitemap 页的站内直链、6 个核心工具页补 FAQ、IG 页补 4 条真实 FAQ、去掉 "Beta" 口径（保留限制说明）。

### 功能核对证据（生产，2026-12-06）

- D1 `operational_funnel`（instagram，2026-11-01→12-05）：`resolver_succeeded` 147；`resolver_failed` = `resolver_http_unavailable` 26 + `source_unavailable` 11。
  - 26 条 `resolver_http_unavailable` 中 23 条集中在 **11-19→11-22 RapidAPI 5xx 故障窗口**；剔除该窗口后解析成功率 147/150 = **98%**；含用户提交的私密/删除链接为 147/161 = **91%**；整月含故障窗口为 80%。
- 匿名真实探测（`traffic_class=release_qa`）：IG-01、IG-02 两条公开 Reel 均返回完整转录（32s / 18s，印尼语被识别）；IG-03（实测 336 秒）正确触发 "Over 5 min — Pro required"；`/p/` 视频帖解析成功但 ASR `provider_task_failed`（干净报错，不计额度）；非法 shortcode 返回 422 `source_unavailable`，不计额度。
- 额度：RapidAPI 本周期（11-28→12-05）仅 68 次调用 / 6000；匿名 Free 3 次/天、5 分钟内。增长到约 150 次/天时需升级 RapidAPI 套餐（$5 = 22,000/月）。
- 未跑的项：46 条受控样本 ≥90% 闸门需要隔离环境 + 付费 ASR，本轮未执行；以生产数据 + 实测探测替代，并设定回滚条件。

### 回滚条件

- 若连续 7 天 instagram `resolver_successes / (resolver_successes + resolver_http_unavailable)` < 70%，把 IG 页改回 `index:false` 并移出 sitemap，再排查解析商。

### 其他

- 未改支付、未改生产 secret、未开 `PRELAUNCH_OPEN_ACCESS`、未做外部提交。
- 待用户在 GSC 对 `/instagram-transcript-generator`、`/blog/transcribe-tiktok-video`、`/use-cases/tiktok-video-to-text` 手动 Request indexing。

### 上线前核对（构建产物，`npm run check` 全绿后扫 `.next/server/app`）

- 53 个 HTML 的 `<title>` 全部 ≤60 字符。上线前 46 个 sitemap 页中有 33 个超长（已逐页核对 HEAD 源码）；首轮替换后仍超标/漏掉的 3 个（`/tools/srt-to-word`、`/use-cases/tiktok-content-repurposing`、未渲染的 `extract-audio-from-video`）由新增的标题回归测试抓出并一并修正。
- sitemap 47 个 URL 全部可从首页 HTML 一次点击到达；IG 页脚链接出现在所有带页脚的页面。
- IG 页：`robots=index, follow`、canonical 自指、单一 H1、JSON-LD 为 SoftwareApplication + HowTo + FAQPage；`/account`、`/library`、`/batch`、`/pro/success` 仍为 `noindex, nofollow`。
- sitemap `lastmod`：本批实际改动 title/description/正文/FAQ 的 37 个 URL 统一为 2026-12-06；仅页脚模板变化、自身内容未变的页面不 bump（`/tools`、`/blog/transcribe-tiktok-video`、`/tools/vtt-to-word`、`/tools/srt-time-shifter`、法务页）。
- 新增回归测试：IG 页 robots 契约 + sitemap 条目；全站标题（工具/用例/博客/搜索意图）≤60。sitemap 既有测试的日期断言按真实改动更新，未删除或跳过。
- 博客 `/blog/instagram-reel-to-text` 中 “Instagram support is still in beta” 一句已改为中性表述；`landing_type=transcript_beta` 事件值保留，以保证 D1 漏斗时间序列连续。

### 追加（同日晚）：工具页 HowTo JSON-LD（第二个提交）

- 16 个已渲染工具页的 JSON-LD 增加 HowTo 节点，步骤与页面可见的 “How It Works” 侧栏逐条一致（抽成 `src/lib/tool-json-ld.ts`，新增契约测试覆盖全部 16 页）；构建产物核对：16/16 页均为 SoftwareApplication + BreadcrumbList + HowTo(3 步) + FAQPage。
- 如实说明：Google 自 2023-09 起不再展示 HowTo 富结果，FAQ 富结果也只对政府/健康站显示，所以这两类 schema 对 Google SERP 没有直接收益。补 HowTo 是因为此前承诺 “补 HowTo/FAQ”，且它只是可见步骤的结构化表达；真正的增量来自 IG 放开、标题与内链。
- sitemap：`/tools/vtt-to-word`、`/tools/srt-time-shifter` 因本次改动 lastmod 置为 2026-12-06（标题未变但页面变了）。
- 仍未做（下一批）：工具页 “示例输入→输出” 内容块、博客文章页 Article JSON-LD。
- 第一个提交 `ead693e` 已推送 origin，`main` 已快进并推送。

## 2026-08-04｜GA4 可读性恢复阶段 1（生产已验证，等待标准报表入账）

### 事实与判断

- Growth Console 行动 `#1` 已由 `backlog` 更新为 `in_progress`。行动基线为 GA4 `COMPLETED / DATA_INSUFFICIENT / rowsWritten=0`；阶段完成门仍是新窗口 `VERIFIED` 且 `rowsWritten>0`，没有把代码或实时事件成功冒充增长有效。
- GA4 管理后台确认唯一映射为 Property `547096987` → Web stream `15325178297` → Measurement ID `G-GKT8HWPBPM`；生产配置、部署绑定和 bundle 均使用同一 Measurement ID。
- 修复前生产会加载 `gtag/js?id=G-GKT8HWPBPM` 并排入 `page_view`，但没有 GA4 collect。代码把命令以普通数组推入 `dataLayer`，与 Google 官方 `dataLayer.push(arguments)` 初始化契约不一致，因此判断为实际发送链路缺陷，而不是 0 用户证据。

### 动作与代码证据

- `src/lib/analytics.ts` 新增单一 gtag 队列初始化器，按标准契约推入 `arguments` 对象；`src/components/CookieConsent.tsx` 在同意后复用该初始化器，保留显式同意门和 `send_page_view:false` 的 SPA 页面事件逻辑。
- `tests/analytics.test.ts` 新增回归测试，锁定命令队列必须为 `[object Arguments]`，并验证 `transcription_completed` 参数不变；`next.config.ts` 把 Next 构建 worker 限制为 1，适配本机低内存发布环境。
- 代码提交 `f309eab`（`fix: restore GA4 event dispatch`）只包含上述 4 个文件，已推送到 `origin/agent/reeltranscript-p0-p1-funnel-workflow`。用户已有 `README.md` 与 `operations/plans|status|trackers` 改动未被覆盖或纳入暂存。

### 验证与资源终态

- `npm.cmd run typecheck`、`npm.cmd run lint` 均通过；`npx.cmd tsx --test --test-concurrency=1 tests/*.test.ts` 35/35 通过；`npm.cmd run test:vitest -- --reporter=verbose --maxWorkers=1 --minWorkers=1` 37/37 通过。
- 资源释放后按单进程顺序重跑：Next production build 通过（29 routes），OpenNext/Cloudflare build 在 1 worker 下通过并生成 `.open-next/worker.js`。此前 `spawn UNKNOWN`、`failed to create new OS thread` 和并行 OpenNext 退出码 `3221226505` 均归类为低内存环境中断，不是产品断言失败。
- 使用既有 `.open-next` 产物完成范围明确的 Cloudflare 部署，生产 Worker Version ID 为 `49fd620f-2127-4e2e-8500-81d933d7fc9e`；没有修改 D1、R2 或远端 secret。apex/`www` HTTP 与 HTTPS canonical 跳转正常，首页、Extractor、robots、sitemap 均返回 200。

### 生产核心流程与 GA4 证据

- 无扩展应用内浏览器访问唯一窗口：`utm_source=codex`、`utm_medium=qa`、`utm_campaign=ga4_recovery_20260804`、`utm_content=iab_core_49fd620f`。显式 `Accept all` 后，`www.google-analytics.com/g/collect` 对 Property `G-GKT8HWPBPM` 返回 HTTP 204。
- 在同一窗口提交公开样本 `https://www.tiktok.com/@bcemercer/video/7556306061293210883`；生产 `/api/transcribe` 返回 200，并显示真实 transcript、来源链接及 Hook/Problem/Solution/Proof/CTA 结构稿。
- 两个 GA4 批量 collect 均返回 204，逐行解码确认 `transcript_submit`、`resolver_succeeded`、`transcription_started`、`transcription_completed`、`analysis_viewed` 全部发送到 `G-GKT8HWPBPM`，且每个事件携带上述唯一 UTM。
- GA4 Realtime Data API 随后对 Property `547096987` 返回 5 行：上述 5 个事件各 `eventCount=1`，确认平台实时接收与 Property 映射正确。

### 当前缺口

- 生产验证后以 `2026-08-04` 为显式起止日期两次重跑 Growth Console GA4 collector；事件、落地页和来源标准报表仍全部 0 行，结果均为 `COMPLETED / DATA_INSUFFICIENT / rowsWritten=0`。这与已出现的 Realtime 事件不矛盾，属于 GA4 标准报表尚未入账的外部时间门。
- 行动 `#1` 因未满足 `VERIFIED + rowsWritten>0` 继续保持 `in_progress`，不更新为 `completed_pending_review`。下一次复查应重采包含 `2026-08-04` 的窗口；达到门槛后再更新状态并保留 D1/D3 复查。

## 2026-09-03｜产品楔子 P0/P1 本地完成

### 事实

- P0 新增 `/tiktok-subtitle-downloader`：TikTok-only、无需登录的单条 AI 字幕工作流，可从真实 timed transcript 下载 SRT、VTT 和 TXT。
- P1 新增 `/tiktok-translator` 与 `/api/translate`：12 种目标语言、时间戳对齐、译文编辑、translated/bilingual SRT/VTT；Alibaba Model Studio 适配器使用 `qwen-mt-flash`。
- 两页均有独立 metadata、canonical、schema，已进入本地 sitemap 与全站导航；Free 每日 1 条翻译，Pro 取消日限但保留防滥用与单次大小边界。
- Cloudflare 只读检查确认生产项目有 `ALIYUN_ASR_API_KEY` 名称；没有读取或修改值，密钥对模型的实际权限仍未验证。

### 验证

- TypeScript、ESLint、Node 35/35、Vitest 46/46、Next.js production build 全部通过。
- 桌面与 390px 移动浏览器完成两页首屏、metadata、无横向溢出和错误输入检查；本地 sitemap 与 API 400 校验通过。

### 边界与下一验收

- 状态为 `LOCAL_VERIFIED / NOT_DEPLOYED`；本轮未 commit、push、deploy，也未触发真实外部翻译请求。
- 真实 Qwen 调用、生产双语导出和服务端事件必须部署后用一个获授权短视频验收；真实获客与转化继续为 `DATA_INSUFFICIENT`。
- `npm audit --omit=dev` 发现 6 个既有传递依赖告警；package/lock 本轮未变化。`audit fix --dry-run` 显示会升级 Wrangler/Miniflare 并移除大量开发依赖，因此没有把该扩域升级混入本次产品功能修改。

## 2026-08-01｜生产提交与部署更正

### 事实

- 用户在本轮后续消息中明确授权 commit 和 deploy；此前“未获部署授权”的记录因此被后续授权取代。
- `0006_operational_funnel.sql` 已在迁移前完成远端 D1 导出备份，随后成功应用；远端迁移列表为空，`operational_funnel` 表查询成功。
- 生产 Worker 已由本轮发布分支部署。Cloudflare 所需 9 个 secret 名称均仍存在，没有读取、输出或修改 secret 值。
- Post-deploy smoke：HTTP apex 和 `www` 均 308 到 canonical；首页、Extractor、robots、API 正常；17/17 sitemap URL 返回 200；Instagram 与 Batch 继续 noindex。

### 验证

- `npm run check`：TypeScript、ESLint、Node 34/34、Vitest 37/37、Next.js production build 通过。
- OpenNext/Cloudflare production deploy 通过；生产 smoke 全部通过。
- `PRELAUNCH_OPEN_ACCESS=false`；没有打开生产测试开关、没有付款、没有修改生产 secret、没有外部发布。

### 剩余缺口

- GA4 unwanted referrals 仍需后台人工配置；GA4/Plausible/GSC 数据仍需等待平台刷新。
- Instagram 46 条闸门和完整 benchmark 仍受现有额度/授权边界约束，页面保持 noindex。
- Next.js `middleware` 命名弃用与 OpenNext Windows 兼容提醒均为非阻断警告。

## 2026-08-01｜P0/P1 本地执行与只读生产核验

### 事实

- 生产 sitemap 17 条 URL；对 sitemap、关键非索引页和 10 条历史路径共审计 32 个终点，17/17 sitemap URL 均为 200、自 canonical、一个 H1。
- 生产 `http://reeltranscript.com` 当前返回 200；本地 canonical-host 修复覆盖 apex HTTP 与 alternate host，但尚未部署。
- Instagram 页面继续 noindex 且不在 sitemap；46 条成功率闸门没有获授权打开生产测试开关，因此没有解禁。
- 20 条固定 benchmark URL 已全部发起；当前匿名出口 20/20 在 resolver 前被 429 拒绝，URL 成功率分母为 0。
- 同一 TT-01 公共样本：GetTranscribe 显示结构化 overview 后要求注册才能查看完整 transcript/export；TokScript 无登录显示 transcript；VEED URL 流程未触达；Kapwing 粘贴 URL 要 Upgrade；SocialKit 要新账号/API key。
- 30 个引荐目标为 30 个不同域名；21 个提交入口本轮 HTTP 2xx，9 个为 403/429/验证码/账号/付费/互链边界。外部提交数仍为 0。

### 动作

- 完成隐私安全的浏览器 + D1 漏斗、Creem 归因代码防护、指标字典、周表、核对 SQL 与 GA4 手动清单。
- 完成 Batch 跨视频摘要、证据回跳、纠错、项目名/标签和 CSV/Markdown 导出；Library 支持 transcript 纠错和重新分析。
- 完成 sitemap/robots/canonical/redirect/title/H1/schema 审计与本地安全修复。
- 完成 benchmark 结构、原始表、竞品公开入口观察、30 域目标、逐域 UTM、素材包和 6 篇社区回答草稿。

### 验证

- `npm run check`：TypeScript、ESLint、Node 34/34、Vitest 37/37、Next.js production build 全部通过。
- `npx opennextjs-cloudflare build`：通过；只保留 Windows 兼容提醒与 Next.js middleware 命名弃用提醒。
- `npm audit --omit=dev`：0 vulnerabilities；`git diff --check`：exit 0。
- 本地浏览器核验首页、Extractor、Batch、Library；相关 localhost 控制台错误 0。

### 缺口

- 没有 commit、push、deploy、D1 migration、GA4 后台修改或外部发布；生产尚未获得本轮代码和 `0006_operational_funnel.sql`。
- GSC/GA4/Plausible/Clarity 的数据变化需等待部署和平台刷新。
- 完整 20 条 ReelTranscript 与竞品质量 benchmark 仍需要现有授权 Pro 额度或用户明确授权的一次受控测试。
- Next.js 建议把 `middleware` 迁到 `proxy`，但本轮不在构建失败路径，未为消除提醒扩大部署风险。

## 2026-07-27｜正式运营基线建立

### 事实

- `reeltranscript.com` 已绑定 Cloudflare Worker，首页、robots 和 sitemap 正常。
- Creem 审核已通过，正式产品、API Key、Webhook 和 Cloudflare Secret 已配置。
- 月付和年付按钮已开放，正式月付 checkout 可创建。
- Creem 后台模拟 `checkout.completed` 最终返回 HTTP 200。
- Google OAuth 登录会跳转到 Google，并使用正式域名回调。
- Sitemap 中 15 个索引 URL 全部返回 200 且包含 H1。
- 当前没有真实有效的付费 Pro 用户。

### 验证

- TypeScript、ESLint、Node 31/31、Vitest 21/21、Next.js、OpenNext 均通过。
- `npm audit --omit=dev`：0 vulnerabilities。
- 未登录访问 Library、账户导出、账单状态、checkout 和客户门户均被正确拒绝。
- 非法 Creem Webhook 签名返回 401。

### 待办

- [ ] 完成一次真实付款闭环。
- [ ] 确认 GSC 产权并提交 sitemap。
- [ ] 确认 Bing Webmaster 已读取 sitemap。
- [ ] 验证 GA4 实时事件、Plausible Campaign 维度和 Clarity 会话。
- [ ] 实测 `contact@reeltranscript.com` 邮件转发。
- [ ] 建立公开 URL 解析成功率样本。
- [ ] 启动首批 3 个推广实验。

### 决策

- 不立即批量创建 SEO 页面；只根据 GSC 查询词、真实用户问题和已有页面表现扩展。
- 首月重点不是购买广告，而是验证解析稳定性、用户激活、内容定位和付费闭环。
- 所有社区推广先贡献可用内容，再提供产品链接，避免无差别发帖。

## 2026-12-21 · D01 Instagram 输入恢复与字幕交付

- 按北京时间 13:14 将站点旧版与新版分开，12 月 22 日为首个完整日。两张新增页应另以实际发布时刻建批次。提交和测试不计上线。
- 以 5745536 为开发基线。生产 sitemap 60 条，已含 Shipsite 的 /real-transcript。保留已有页面。本次两项实验仅走自然和站内入口，不添加站内 UTM。
- rt-ig-recovery-20261221 在 IG 工具和文章提供手机分享重试入口。本地格式检查不计提交。按原请求去重，区分重试和不同来源，跟踪成功取稿和 24 小时取用。
- rt-ig-subtitles-20261221 核对首尾、时长与完整时间轴。无轴保留 TXT。编辑器导出被拒和失败改记 export_failed，避免误记为 result_download。成功下载事件仅表示浏览器发起下载，无法证明剪辑软件导入。
- 基线来自增长计划，IG 104/145 完成，解析失败 30/145。真实 GA4、D1 入库与自然交付待后台复核。仅按自然流量比较，过滤 QA 和合成样例，排除未成功导出。付款和付费交付独立核实。

### D01 发布后核验与统计修复

- 7ae287a 已由 Workers Builds 自动发布，版本 7b86d778。两张新页与三张旧页均返回 200，线上 sitemap 62 条，Create 404。无效输入 400，前后匿名余额相同。匿名 SRT/VTT 均返回 402。
- 隔离复测线上前端文件发现，用户同意统计后，站内事件可发出，但自动构建未内联生产标记，GA4 未初始化。本次为 Workers Builds 的 main 补齐缺省标记，限制在正式 HTTPS 域名，保留同意条件。实际生效前的 GA4 缺数不能作为零取用。

## 2026-12-22 · D02 文案与口播、Reel 双语校对（本地待发布）

- 基于 1fc67f0。生产 62 个唯一地址，D01 两页和山海司 /real-transcript 各返回 200。D02 两页仍为 404。本地新增 /tiktok-caption-extractor、/instagram-reel-translator，补四处入口。/guides/translate-tiktok-from-russian 首屏按输入分流，标题保持不变。
- 文案粘贴和手工对照不计成品取用。跟踪同意统计的自然流量，按页面区分导入口播复制、实际翻译成功后的 bilingual_pair 复制及俄语指南到工具点击。人工粘贴不计自动翻译。无后台数据不报转化。排除 QA，订单和实际付费交付需另核。
- 无效输入 400，匿名余额不变，匿名字幕导出均 402，Create 404。上游现有封装保持不变。未做真实付费调用。待确认山海司、main 和原 Worker 部署状态，再按实际发布日期更新 sitemap 日期及测试并复验。未上线不计进度。

## 2026-12-23 · D03 链接清理与字幕校验（三日复盘，发布前记录）

- 基线 8ce1ae9，Worker 51a40763 占 100%。实测 64 个站点地图地址。D02 两页均在线。D03 新增 /tiktok-link-checker 与 /subtitle-validator，入口分别来自首页及 TikTok 提取页、工具目录及 SRT 编辑器。两种检查都在浏览器内运行。真实转录仍需明确提交并按原有权限和额度处理。
- 12/21 为 GSC 最新完整日，2 展示、0 点击、均位 44。12/15–21 共 303 展示、6 点击、均位 58.5，133 条可见查询。D01 两页已发现未收录，D02 暂未知。博客教程和视频转录生成器已发现未收录，来源页 63 和 8，响应、渲染、规范地址和索引设置正常。保留教程与生成器分工。/batch 的 noindex 来自 11/23 旧抓取，现为 index, follow，继续等复抓。/real-transcript 与 /tiktok-video-to-text-converter 检查结果未知，后者按 12/24 检查点执行。
- GA4 上海时区 12/22 仅首页 1 次浏览、1 位用户。统计方式刚调整，未分清测试与自然，未见取用行，实际取用和付费交付未知。12/30、1/6 复查收录、曝光与同会话用户行为。排除 release_qa 和样例，按自然访问分别核对链接选择后的首次转录成功、字幕报错修改后复检通过。复制链接和请求 CSV 均不计转录取用或付费。样本不足保留观察。
- 类型、lint、158 项 Node 和 179 项 Vitest、生产构建、360/1366 宽度回归通过。提交失败用模拟响应，无真实付费测试。正式版本、发布和累计进度以当日日报和运营表复核为准。
