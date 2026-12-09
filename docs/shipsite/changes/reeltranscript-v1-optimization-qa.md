# ReelTranscript 第一版优化 — 验收记录：全工具回归 QA 与转化事件验证

- 变更：ReelTranscript 第一版优化（转化追踪、SEO 基础与关键页强化）
- 任务：task_b348150e78664ccc953c — 全工具回归 QA 与转化事件验证
- 基准提交：44a6e4fb2d0028054a348e459d187f03ed53918c
- 记录日期：2026-11-28
- 记录方式：源码静态核查（基于本仓库快照）+ 预览环境运行时核查清单。凡标注「⏳ 待预览实测」的条目必须在预览环境执行后回填结果；本记录不替代 CI，`typecheck` / `lint` / `test` / `build` 以运行时与仓库 CI 的实际结果为准，本文件不自带结论。

图例：✅ 通过 · ❌ 未通过 · ⏳ 待预览环境实测

任务验收映射：

| 任务验收条目 | 对应章节 |
| --- | --- |
| 四个工具各完成一次端到端操作且结果正确 | §1 |
| 三个 GA4 事件实测发出并记录证据 | §2 |
| sitemap、/admin/feedback 保护、/batch 标题逐条核查并写入本记录 | §3 |

## 1. 四个工具端到端回归

状态：⏳ 待预览环境逐项执行。以下为按源码核实的入口、步骤与通过标准。

### 1.1 转写（URL 转写）
- 入口：`/` Hero 内嵌 TranscribeTool；`/tiktok-transcript-generator` 等 landing 页同组件（`toolMode="transcript"`）
- 步骤：粘贴一条公开 TikTok 视频 URL → 提交 → 等待结果 → 复制文本
- 通过标准：
  - 返回可编辑转写文本；provider 返回时间数据时展示分段 + 时间戳
  - 免费额度 3 次/天正常扣减；超额返回结构化 `free_daily_limit`（HTTP 429，含 `upgradeUrl: /#pricing`）
  - 免费计划下超过 5 分钟的视频返回 `free_duration_limit`，且不扣当日次数
- 关联事件：`transcript_submit` → `transcription_completed`（见 §2）

### 1.2 字幕转换
- 入口：`/tools/subtitle-converter`、`/tools/srt-to-txt`、`/tools/srt-to-vtt` 等（`/tools` 页上线卡共 16 个，见 `LAUNCH_TOOL_SLUGS`）
- 组件：`SubtitleConvertTool`，浏览器本地处理，单文件 5MB 上限
- 步骤：上传/粘贴一份 SRT → 分别转换为 TXT 与 VTT → 复制并下载
- 通过标准：输出 cue 与输入一一对应；下载文件内容与页面预览一致；`/tools` 页 16 个工具卡全部可打开且可用

### 1.3 下载器
- 入口：`/tiktok-subtitle-downloader`（SeoLanding，`toolMode="subtitle"`）
- 步骤：粘贴公开 TikTok URL → 生成时间轴字幕 → 下载 TXT；再尝试 SRT / VTT
- 通过标准：
  - TXT 下载免费成功
  - 免费计划请求 SRT/VTT 时返回结构化 402 `upgrade_required`（指向 `/#pricing`），页面展示升级引导而非报错崩溃

### 1.4 翻译
- 入口：`/tiktok-translator`、`/translate-tiktok-video-to-english`（`toolMode="translator"`）
- 步骤：粘贴公开 TikTok URL → 目标语言保持 English → 生成双语分段 → 编辑一条译文 → 复制并导出双语 SRT
- 通过标准：
  - 源文与译文按同一时间戳对齐展示
  - 免费 1 次/天；超额返回 `daily_limit`（429）并提示升级
  - 导出文件包含编辑后的文本；`/api/translate` 成功路径返回 `translatedSegments`

### 1.5 执行结果回填

| 工具 | 预览入口 | 执行时间 | 结果 | 证据/备注 |
| --- | --- | --- | --- | --- |
| 转写 |  |  | ⏳ |  |
| 字幕转换 |  |  | ⏳ |  |
| 下载器 |  |  | ⏳ |  |
| 翻译 |  |  | ⏳ |  |

## 2. GA4 三个关键转化事件

### 2.1 源码接线核查 — ✅（静态）

| 事件 | 语义 | 代码触发点（本快照） |
| --- | --- | --- |
| `transcript_submit` | 提交转写 | `src/components/tools/upload-transcribe.ts`（outcome: started） |
| `transcription_completed` | 转写成功 | `src/components/tools/upload-transcribe.ts`（outcome: succeeded） |
| `result_copy` / `result_download` | 复制或下载结果 | `TranslationPanel`、`TranscriptCleanupTool`、`SubtitleShiftTool`、`SubtitleMergeTool`、`upload-transcribe.ts` |

链路说明（依据快照代码与注释）：
- `trackEvent` → `lib/analytics` 维护 gtag/dataLayer 队列；GA 就绪后 `AnalyticsTracker` 监听 `GA_READY_EVENT` 并调用 `flushPendingGaEvents()`
- GA4 加载有两条路径：(1) `Analytics.tsx` 仅在 `NEXT_PUBLIC_BUILD_ENV=production` 构建注入厂商标签（注释明确：预览/本地构建不加载）；(2) `CookieConsent.tsx` 在用户点「Accept all」后加载 `gtag/js` 并 `gtag("config", GA_MEASUREMENT_ID)`——此路径不受构建环境开关限制
- 同一事件经 site_events 桥（`installSiteEventBridge` → `POST /api/_site/events`）写入 D1，可作为 GA 之外的第一方对账记录

### 2.2 预览环境实测步骤 — ⏳

1. 打开预览站，Cookie 横幅点「Accept all」（未同意时 GA4 不产生网络请求，事件只进本地队列）
2. DevTools → Network 过滤 `googletagmanager.com/gtag/js`、`google-analytics.com/g/collect`（或使用 GA4 DebugView；测量 ID `G-GKT8HWPBPM` 见 wrangler vars）
3. 依次执行 §1.1 / §1.3 / §1.4 各一次，确认三类事件各捕获 ≥1 条且参数（platform / surface / workflow_mode / outcome）完整
4. 若预览构建下 gtag 未注入（受 `NEXT_PUBLIC_BUILD_ENV` 门控影响），改用第一方链路取证：Network 中 `POST /api/_site/events` 请求体、或 D1 `site_events` 表记录；该链路不受 GA 门控影响
5. 证据回填：请求 URL / DebugView 截图路径 / site_events 记录 id

| 事件 | 预览实测 | 证据 |
| --- | --- | --- |
| `transcript_submit` | ⏳ |  |
| `transcription_completed` | ⏳ |  |
| `result_copy` / `result_download` | ⏳ |  |

已知门控（非缺陷，影响取证方式）：预览/本地构建默认不加载厂商分析标签；`GA_MEASUREMENT_ID` 的构建期内联值取决于 `lib/analytics`（本快照未含该文件）。若预览构建取不到测量 ID、GA 网络请求不出现，则以 §2.2 第 4 步的第一方镜像为有效证据。

## 3. 逐条核查（sitemap / /admin/feedback / /batch 标题）

### 3.1 /batch 页标题 — ✅ 通过（源码核查）
- `src/app/batch/page.tsx` 导出 `BATCH_METADATA_TITLE = "Batch Transcribe TikTok & Reel Videos — Free Batch Transcript Tool"`；description、OG、Twitter 同步该文案；canonical `/batch`；`robots: index, follow`
- 占位文案「Short-Video Message Audit — Evidence Matrix」在该文件中已不存在；页面 H1 为「Batch transcribe TikTok & Reel videos」，与批量转写用途一致

### 3.2 /admin/feedback 访问保护 — ❌ 未通过（源码核查，基准 44a6e4fb2d00）
观察：
- 页面 `src/app/admin/feedback/page.tsx`：仅带 `noindex` 元数据（`robots: index:false, follow:false, noarchive, nocache`）与 `dynamic = "force-dynamic"`；无服务端访问保护，匿名 GET 仍返回 200 页面外壳
- 数据接口 `src/app/api/admin/feedback/route.ts`：按 `FEEDBACK_ADMIN_EMAILS` 白名单授权（未配置 503 / 未登录 401 / 非白名单 403），响应带 `x-robots-tag: noindex`，反馈数据本身不泄露
- `robots.ts` 仅 `disallow: ["/api/", "/files/"]`；/admin/ 依赖页面 meta noindex 做抓取控制（robots.ts 注释中的既定策略，属 SEO 控制而非访问控制）

结论：数据层有保护、SEO 层有 noindex，但按验收口径「管理类路径不再公开可访问（加访问保护或返回 404）」，页面路由本身仍公开可访问，判未通过。

修复建议（待授权后执行）：将页面改为 async server component，用与 API 相同的 `FEEDBACK_ADMIN_EMAILS` 判定；未配置或未授权时 `notFound()` 返回 404。
复查标准：匿名 GET `/admin/feedback` 返回 404 或受保护响应，而非完整页面外壳。

### 3.3 /library 定位 — ✅ 符合预期（源码核查）
- `src/app/library/page.tsx`：正常标题「Script Library」，`robots: noindex, follow`。作为登录用户工作台，保持 noindex 且不进 sitemap 是正确状态；`scripts/seo-audit.mjs` 也只对 indexable 页报告 `INDEXABLE_OUTSIDE_SITEMAP`。变更摘要中「/library 不在 sitemap」按其 noindex 定位不算问题。

### 3.4 sitemap.xml 覆盖与 lastmod — ⏳ 待实测
说明：`src/app/sitemap.ts` 未包含在本次快照可读文件中，覆盖与 lastmod 必须在预览/生产实测。核查清单：
- 覆盖全部公开 indexable 页：`/`、`/instagram-transcript-generator`、`/batch`、`/tools`、16 个上线 `/tools/*`、`/use-cases` 与全部 use-case slug、`/blog` 与全部博文、`/tiktok-*` 系列 landing、`/tiktok-script-generator`、`/guides/translate-tiktok-from-russian`、legal 六页（terms / privacy / cookie-policy / disclaimer / dmca / refund）
- 每条 `<url>` 带真实 `<lastmod>`；无失效地址（全部 HTTP 200）
- 不含 noindex 页：`/account`、`/pro/success`、`/library`、`/share/*`、`/admin/feedback`
- 预览执行：`node scripts/seo-audit.mjs <preview-origin> <out.csv>`；`issues` 应为空，且 `/instagram-transcript-generator`、`/batch` 不得再出现 `INDEXABLE_OUTSIDE_SITEMAP`

| 核查项 | 结果 | 备注 |
| --- | --- | --- |
| 公开页全部收录 | ⏳ |  |
| 每条 URL 有准确 lastmod | ⏳ |  |
| 无失效地址 / 无 noindex 页混入 | ⏳ |  |

### 3.5 枢纽互链抽查（静态）— ✅
- Footer 全站链接 `/`、`/tools`、`/use-cases`、`/blog`（`src/components/layout/Footer.tsx`「Explore ReelTranscript」区）
- 首页 Features 区互链 `/tools`、`/use-cases`、`/blog`（`src/components/sections/Features.tsx`）

## 4. 自动化检查

`typecheck` / `lint` / `test` / `build` 由运行时与仓库 CI 执行并记录，本文件不自带结论。

## 5. 结论与遗留

- 通过：/batch 标题；/library 定位；GA4 三个事件的源码接线；枢纽互链
- 未通过（遗留修复项）：/admin/feedback 页面路由缺服务端访问保护——按 §3.2 复查标准补守卫后回填本记录
- 待预览实测后回填：四个工具端到端结果（§1.5）、GA4 三事件取证（§2.2）、sitemap 覆盖与 lastmod（§3.4）
