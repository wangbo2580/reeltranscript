# 关键事件埋点诊断与修复记录 — events-diagnosis（2026-12）

- 任务：task_653e34a305e749129e99「修复关键事件埋点并记录统计差异诊断」
- 基线：pinned base `7fabc7995564`（当前 main head；线上 a6fb7e167de9 落后 head 1 个提交，即 head 上有一个尚未部署的提交）
- 交付：埋点修复（转录成功/失败、免费导出成功、升级点击的上报时机、有界重试、幂等去重、失败不报成功、不采集转录内容）+ 本诊断文档。
- 边界：不改价格与支付配置；不新增页面；不建并行统计管道；`wrangler.jsonc`、D1 迁移、`/api/_site/events` 路由与服务端写路径、`Analytics.tsx`/`AnalyticsTracker.tsx` 均未改动。

## 1. 事件链路现状（复核结论）

站点事件有三条独立通道。任何「统计下降」必须先分清是哪条通道、哪一类差异：

| 通道 | 实现 | 加载条件 | 定位 |
| --- | --- | --- | --- |
| 第一方事件记录 | `src/lib/site-events.ts` → POST `/api/_site/events` → D1 `shipsite_events`（`src/server/site-events.ts`） | 所有构建（含预览） | 漏斗与关键事件的**基准账本** |
| Plausible + GA4 | `src/lib/analytics.ts` `trackEvent`（GA4 走 gtag；标签未加载且已同意时进 pending 队列，上限 50 条） | 标签仅在 `NEXT_PUBLIC_BUILD_ENV=production` 构建注入 | 方向性流量与渠道 |
| Clarity | `reportSiteEvent` 内字面调用 `window.clarity("event"...)` + `funnel_step` | 仅生产构建注入 tag | 单步录像定位 |

复核得出的事实：

1. vendor 标签的键名必须出现在 `lib/site-config.json` 的 `analyticsTags`（`ga4`/`clarity`/`cloudflare`/`plausible`），读取点在 `src/components/Analytics.tsx`；该文件由平台按主人设置维护，不在本任务可读/可写范围。
2. 第一方记录不依赖 vendor 标签、不依赖 cookie 同意状态、预览与生产都写 —— **跨源对账的第一 truth 是 `shipsite_events`**，GA4/Plausible/Clarity 只做方向与渠道解释。
3. 现行 `page_view` 语义：`AnalyticsTracker` 对每次导航（含首次加载 —— 该行即 visit 行）经 `reportPageView()` 上报一次，用 per-path ref 防重渲染与 StrictMode 双跑。这与计划中「page_view 报告每次页面浏览并带 entrance 标记」一致；任务/点击类事件从不在页面加载时触发。

## 2. 已证实的问题证据（仓库快照内可复现）

| 编号 | 证据 | 影响 | 分类 |
| --- | --- | --- | --- |
| E1 | `upload-transcribe.ts` 的 `downloadSubtitleExport` 在发起 `/api/export/*` 请求**之前**就触发 `result_download outcome=succeeded`；免费档命中 402（`upgrade_required`）或网络失败时成功事件已发出 | 免费导出成功被高估、导出失败完全不可见 —— 「失败算成功」 | 真实错报 |
| E2 | 同文件 `uploadAndTranscribe`：`/api/upload` 非 2xx 直接 throw、upload/transcribe 响应体非法 JSON 时静默 throw，全程无失败事件 | 上传链路失败在事件记录中缺失（漏报失败原因），质量基准看不到失败构成 | 真实漏报 |
| E3 | `upgrade_cta_click`（额度行、免费限额提示、锁定导出提示、结果升级卡共 4 处入口）不在 `KEY_SITE_EVENTS` 内，桥接不转发 | 升级点击只进 GA4/Plausible，第一方账本缺失，付费漏斗中段在 D1 断链 | 真实漏报 |
| E4 | `reportSiteEvent` 单次 fetch、失败即静默丢弃；Worker 端写库失败被应答 202 `success:false` 时客户端也不重试 | 瞬时网络抖动永久丢失成功事件 | 真实漏报（有限） |
| E5 | 无重复防护：同一逻辑事件被双触发（处理器重入、双桥接）会写入两行 | 成功事件可能重复计数 | 真实多报（有限） |
| E6 | `tests/site-events.test.ts` 基线断言互相矛盾：`checkout_start` 用例要求 tag props 恰为 `{tag_campaign,tag_variant,tag_enabled,...}`，`result_copy` 用例要求恰为 `{tag_campaign,...}`，两者对同一份静态 `lib/site-config.json` 做 deepEqual，任何单一配置都无法同时满足；另一处 tracker 测试锚定旧版「仅客户端导航才报 page_view」的实现，与现行 `reportPageView()` 契约不符 | 基线 node 套件不可能全绿 —— 测试把**平台托管配置的内容**钉死，配置一变即失效。属测试债/CI 假信号，不是生产数据问题 | 测试窗口问题 |
| E7（历史，已闭环） | `operations/execution/2026-10-25-site-events-install.md`：安装前线上 `POST /api/_site/events` 404；`docs/shipsite/changes/fix-prod-stats-qa/qa-evidence.md`：曾因生产构建缺 `NEXT_PUBLIC_BUILD_ENV=production` 导致所有 vendor 标签不加载、事件路由 404 | 整段窗口**零数据**。这类「全空窗口」必须与「部分漏报」分开解读，且不得进入转化率分母 | 真实漏报（整窗，历史） |

## 3. 统计窗口 vs 真实漏报（判别规则）

**窗口/口径差异（不是漏报）**：

- GA4 标准报告滞后，DebugView/Realtime 先行；不得用滞后报告否定实时通道。
- vendor 标签只在生产构建注入 —— 预览/本地构建按设计无 GA4/Clarity/Plausible，第一方记录不受影响；在预览里「看不到 GA4 事件」是构建口径，不是站点漏报。
- Plausible 队列 stub 在脚本就绪前排队补发；Clarity 录像有处理延迟。
- `operational_funnel` 为 UTC 日粒度聚合，当日数据不完整；周报模板明令不得混用 rolling 与 completed 窗口（`operations/analytics/weekly-operations-template.md` 的 `waiting_platform_refresh` 状态）。
- GA4 pending 队列仅在 `rt_cookie_consent=accepted` 后启用且上限 50 条：未同意或溢出时 GA4 少收，第一方记录照常 —— 跨源差值先核对这一条（模式差异，隐私设计，不是缺陷）。

**真实漏报/错报（本次修复）**：E1–E5。**整窗零数据（历史 E7）**按窗口标注，不得当作「0 使用量」解读。

对账规则：`transcription_completed`（第一方）≥ GA4 `transcribe_success` 是常态；差值按事件逐个排查，不能直接推断产品变化。

## 4. 未证实假设（证实前不得作为结论）

| 编号 | 假设 | 为什么未证实 | 验证途径 |
| --- | --- | --- | --- |
| H0 | 生产构建所用的 `lib/site-config.json` 的 `analyticsTags` 可能缺少 `ga4`/`clarity`/`cloudflare`/`plausible` 键。快照内的测试契约显示该文件（平台托管）的标量键为 campaign/variant/enabled 类；平台是否在构建时注入真实 id 无法从仓库证实。若为真且未注入，四个 vendor 标签全部不加载 —— 可完整解释「访问统计与关键事件差异」（GA4 近乎无数据而第一方记录正常），并将在下一次部署成为新的整窗漏报 | 该文件不在本任务可读范围；注入行为发生在仓库之外 | **已请求 scope（scopeRequests：`lib/site-config.json`）**；运行时核对四个键，缺失则按平台记录 ids 回填：ga4 `G-GKT8HWPBPM`、clarity `zl2ai7td6i`、cloudflare `4d70057e86ff4f38978fd9f5c19049bb`、plausible `{src: https://plausible.shipsolo.io/js/script.js, domain: reeltranscript.com}` |
| H1 | GA4 与第一方记录差值中广告拦截/插件拦截 gtag、plausible 脚本的占比 | 需生产端按网络层采样 | 部署后同窗口对比 `shipsite_events` 与 GA4 DebugView |
| H2 | Worker 端「写库失败应答 202」（日志 `site event insert failed`）是否发生过及频率 | 需 Cloudflare 日志 | 日志采样；修复后客户端会自动重试该类应答 |
| H3 | 限流（120 事件/分/访客）是否丢弃过合法事件 | 正常页面每访客每分钟事件量远低于阈值，无迹象 | 日志 + D1 速率抽查 |
| H4 | 页面卸载时 keepalive 上报的丢失率 | 重试只能覆盖未卸载场景 | 生产采样对比 |

## 5. 修复方案与实现

1. **导出成功只在成功后报告**（E1）：`downloadSubtitleExport` 把 `result_download outcome=succeeded` 移到 blob 落地并触发下载之后；`/api/export/*` 非 2xx 触发新事件 `export_failed`（props：`format`、`http_status`、`outcome:"failed"`）。`TranscribeTool.handleDownloadSubtitle` 的 catch 同步补 `export_failed`（`failure_reason:"export_failed"`）。
2. **上传链路失败可见**（E2）：upload 非 2xx → `transcription_failed`（`failure_reason:"upload_failed"` + `http_status`）；upload/transcribe 响应体非法 → `failure_reason:"upload_response_invalid"` / `"invalid_response"`。失败路径零成功事件。
3. **升级点击入账**（E3）：`KEY_SITE_EVENTS` 增加 `upgrade_cta_click` 与 `export_failed`（并导出该集合供契约测试钉住）。
4. **有界重试**（E4）：`reportSiteEvent` 最多 3 次尝试、退避 250ms/500ms；仅对网络失败、5xx、Worker 应答 `success:false`（未落库，重试不可能重复）重试；4xx（校验/保留名/限流/跨源）不重试；耗尽后静默丢弃，绝不影响产品。
5. **幂等去重**（E5）：内存内 1 秒窗口按 `name|props` 签名去重，覆盖同页加载内的双触发；跨页加载重复不可能发生（所有事件由用户动作触发，从不在加载时触发）。服务端行 id 契约不变（仍由 Worker 生成 `evt_`+16hex）。跨重启的强幂等需 schema 增加 client event id 唯一索引 —— 超出本次范围，已记录。
6. **测试修复**（E6）：报告器期望改为从 `lib/site-config.json` 用同一映射推导（不再钉死平台托管配置内容）；tracker 测试按现行 `reportPageView()` 契约重写；新增单测见 §6。
7. **隐私核对**：事件 props 经 `scalarProps` 只保留 string/number/boolean；`page_view` 只保留 hostname/utm_source/entrance；失败事件只带短代码与 http_status。新增单测断言：非标量 props（如 segments 数组、注入的转录文本）永不出网；源码级扫描两份工具源文件的全部 `trackEvent(...)` 参数，不存在 `transcript/timestamps/segments` 等内容键。

## 6. 前后验证

**修复前（快照源码即可证明）**：E1 触发点位于 fetch 之前（源码顺序）；E2 两条 throw 无事件；E3 `upgrade_cta_click` 不在桥接集合；E4 单次 fetch 无重试；E5 无去重状态；E6 三处断言矛盾使基线 node 套件必红（逻辑证明见 §2）。

**修复后（本补丁内的单测，由运行时执行 `npm run test:node` 裁定，本文档不代报）**：

- 桥接转发 `export_failed` → 第一方记录恰 1 行、props 正确；`KEY_SITE_EVENTS` 覆盖成功与失败及 `upgrade_cta_click`。
- 去重：同签名 1 秒窗口内两次调用 → 恰 1 次 POST；不同 props → 2 次。
- 重试：网络失败 1 次 → 第 2 次落库（恰 2 次请求）；Worker `success:false` → 重试至成功；4xx → 只请求 1 次；持续失败 → 3 次后放弃且调用方永不 reject。
- 载荷隐私：非标量 props 被丢弃、请求体不含注入的转录文本；源码级扫描无内容键。
- 失败路径：upload 工具与 `TranscribeTool` 受控导出的源码钉 —— `export_failed` 先于 blob、`result_download` 成功事件只在 blob 之后且各恰 1 处、`transcription_completed` 恰 1 处且位于 `!res.ok` 门后。
- 旧断言修复：期望从 site-config.json 推导；tracker 锚点对齐 `reportPageView()`。

**生产/预览侧验证（归属运行时与部署侧，本文档不代报）**：

1. `npm run check`（typecheck/lint/test/build）在集成分支执行并留档。
2. 部署后探针（带 probe 标记，Shipsite 不计数），预期 201 且 id 形如 `evt_`+16hex：

```bash
curl -i -X POST https://reeltranscript.com/api/_site/events -H 'content-type: application/json' -H 'x-shipsite-qa-visit: events-diagnosis-2026-12' -d '{"name":"page_view","path":"/","props":{"probe":1,"source":"events_diagnosis"}}'
```

3. D1 对账（部署时间点之后；预期：失败事件只带 `outcome="failed"`，`result_download`/`transcription_completed` 只带 `outcome="succeeded"`，不存在同一次任务既报成功又报失败的混淆）：

```sql
SELECT name,
       json_extract(props, '$.outcome') AS outcome,
       COUNT(*) AS rows
  FROM shipsite_events
 WHERE occurred_at >= '部署完成时间(ISO)'
 GROUP BY name, outcome
 ORDER BY rows DESC;
```

4. GA4 侧（生产环境 + `?rt_traffic=release_qa`）核对 DebugView 中 `transcribe_success` 与第一方记录方向一致。

## 7. 边界、残余风险与遗留

- 未改：价格/支付配置、`wrangler.jsonc`、迁移、`/api/_site/events` 路由与服务端写路径、`Analytics.tsx`/`AnalyticsTracker.tsx`（可读不可写；tracker 现行行为符合契约，仅其过期测试被修正）。
- 重试为 at-least-once：若首次请求已被服务端落库但响应丢失，重试会多写一行。该残余风险需服务端 client-event-id 唯一索引（schema 变更）才能彻底消除；已知重复面（同页双触发）已被窗口去重覆盖。
- 另一项现状观察（不在本次范围，`src/lib/analytics.ts` 不可写）：GA pending 队列受同意门控，但 gtag 已加载后的直接派发不受 —— 是否需要门控由平台决定。
- `lib/site-config.json` 的四个 vendor id 核对/回填在 scopeRequests 中请求（H0）；平台核实前，「vendor 标签是否在加载」应视为未证实。
- 不重复建设：无新页面、无并行统计管道、无 GA4/Clarity 配置改动。