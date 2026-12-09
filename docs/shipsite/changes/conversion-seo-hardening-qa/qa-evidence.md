# QA 证据 — conversion-seo-hardening（转化追踪、SEO 基础与关键页强化）

- 变更：`chg-80d528f8fed24237a25a-v1` — ReelTranscript 第一版优化：GA4 工具关键事件、站点地图补全、/admin/feedback 收保护、/batch 标题、首页主打词内容与互链。只修不删、不改现有功能。
- 任务：`task_ab523164d08a46dabe97` — 四工具回归与验收证据。
- 核验基线：pinned base `ecf838179ebf`（change 分支 `shipsite/change-chg-80d528f8fed24237a25a-v1`；前序实现任务已集成：`d21b5abc` / `3a9f004f` / `7db8988d` / `2d877b2e` / `1618e9c3`）。
- 本任务写入范围：仅 `docs/shipsite/changes/conversion-seo-hardening-qa/**`。docs-only，不改任何源码。

## 0. 方法与诚实性声明

执行本任务的代理没有浏览器、预览环境或网络访问工具。本目录因此分两层：

1. **静态源码核验**（本文件 §1–§8，已完成）：基于 pinned base 快照，逐项核对四工具组件、`src/lib/analytics.ts` 事件上报、`src/app/sitemap.ts`、`src/middleware.ts`、`src/app/batch/page.tsx` 与 `src/app/page.tsx`。
2. **预览环境实测**（同目录 `preview-runbook.md`，待执行）：四工具全流程、GA4 三事件观察、sitemap / admin / batch / 互链的渲染级核验，由具备预览环境访问权的运行时/部署侧执行并回填。

本文件不伪造截图、不代填实测结论、不自报 CI 结果；凡需真实执行的项目状态一律为「静态核对 ✓ · 实测 待执行」。自动化检查由流水线执行并留档。

## 1. 结论总览

| # | Change 验收项 | 静态核对 | 预览实测 | 留证位置 |
| --- | --- | --- | --- | --- |
| 1 | GA4 三事件：提交转写 / 转写成功 / 复制或下载 | ✓ | 待执行 | §2 · runbook §2 |
| 2 | 公开内容页（/instagram-transcript-generator、/library 等）在站点地图且有正常标题 | ✓（成员与日期）· 渲染标题待执行 | 待执行 | §3 · runbook §3 |
| 3 | /admin/feedback 不再公开可访问 | ✓ | 待执行 | §4 · runbook §4 |
| 4 | /batch 标题与用途一致、非占位 | ✓ | 待执行 | §5 · runbook §5 |
| 5 | 站点地图全覆盖、每条 URL 有准确更新时间、无失效地址 | ✓（含 1 项 finding） | 待执行 | §3 · runbook §3 |
| 6 | 首页、/tools、/use-cases、/blog 互链完整 | 首页侧 ✓；对侧页不在快照 | 待执行 | §6 · runbook §5 |
| 7 | 首页内容与 FAQ 强化 tiktok transcript generator，不新建重复页 | ✓ | 待执行 | §6 · runbook §5 |
| 8 | 转写、字幕转换、下载器、翻译四工具可用 | ✓（静态链路在位） | 待执行 | §7 · runbook §1 |
| 9 | repository CI（typecheck、lint、unit tests、build） | 由流水线判定 | — | 流水线留档 |

## 2. GA4 三个关键事件（静态核验）

事件命名与 `operations/analytics/metric-dictionary.md` 的 canonical funnel 一致，GA4 经 gtag 收到同名字自定义事件；props 全部为有界标量（platform / surface / workflow_mode / outcome / provider / format / elapsed_ms 等），符合字典的隐私规则（不含 URL、转写文本、文件名、邮箱）。

| 动作 | 事件 | 上报点（pinned base 实读在位） |
| --- | --- | --- |
| 提交转写 | `transcript_submit` | `src/components/TranscribeTool.tsx` `handleSubmit`（`outcome: started`）；`src/components/tools/AudioExtractTool.tsx` `startTranscribe` |
| 转写成功 | `transcription_completed` | `TranscribeTool.tsx` 成功分支（含 `elapsed_ms`、`duration_sec`）；`AudioExtractTool.tsx` 上传转写成功分支 |
| 复制结果 | `result_copy` | `TranscribeTool.tsx` `handleCopy` / `handleCopySubtitle`；`SubtitleConvertTool.tsx` `handleCopy`；`TranscriptCleanupTool.tsx` `copy`；`AudioExtractTool.tsx` `copyTranscript` |
| 下载结果 | `result_download` | `TranscribeTool.tsx` `handleDownloadTxt` / `handleDownloadSubtitle`；`SubtitleConvertTool.tsx` `handleDownload`；`TranscriptCleanupTool.tsx` `download`；`AudioExtractTool.tsx` TXT / SRT / VTT / 音频下载 |

GA4 传输链路（`src/lib/analytics.ts`）：

- `trackEvent` 同时投递 Plausible 队列与 `window.gtag` 事件；gtag 未就绪且 cookie 同意（`localStorage.rt_cookie_consent === accepted`）时进入最多 50 条的 `pendingGaEvents` 队列，`flushPendingGaEvents` 配合 `GA_READY_EVENT` 补发。
- `ensureGoogleTagQueue` 保证 gtag.js 要求的 arguments 队列形状（rest 参数数组会导致标签加载但事件不分发——该修复在位）。
- 失败路径同样有界上报：`resolver_failed` / `transcription_failed` / `translation_failed`，`failure_reason` 经 `failureCategory` 归为封闭代码。

预览实测前提（如实说明）：analytics 标签仅在 `NEXT_PUBLIC_BUILD_ENV=production` 构建中注入（`package.json` 的 deploy/upload 导出该变量，`preview` 有意不导出；`wrangler.jsonc` 注释同口径）。因此「GA4 网络层收到」需要在加载了标签的构建上观察（生产变量构建的预览，或上线后生产环境），方式与回填表见 runbook §0 / §2；任何构建下都可在客户端边界观察事件发出（`window.plausible.q` 队列含对应事件元组）。

**结论：三个动作的上报点位与 GA4 传输链路静态核验通过；GA4 实测收到按 runbook §2 执行后回填。**

## 3. 站点地图（静态核验）

`src/app/sitemap.ts`（产物 `/sitemap.xml`）覆盖清单：

| 条目组 | 来源 | lastModified |
| --- | --- | --- |
| 静态路由：`/`、全部 SEO 落地页（含 `/instagram-transcript-generator`，HIGH_PRIORITY 0.9）、博客与博文、use-cases、法律页 | `STATIC_ROUTES`（`@/lib/seo-pages`） | `LAST_MODIFIED` 明细（on-page 批量 2026-12-06 / 博文 2026-10-20 / 法律 `LEGAL_LAUNCH_DATE` 2026-06-16），缺项回退 `TRACEABLE_FALLBACK_DATE` |
| 公开应用页 `/batch`、`/library` | `PUBLIC_APP_ROUTES` | `TRACEABLE_FALLBACK_DATE`（2026-12-15） |
| Guides：`/reeltranscript`、`/guides/translate-tiktok-from-russian`（translator 门控，noindex 时永不出条目） | `guideEntries` | 2026-12-01 / `GUIDE_LAUNCH_DATE` 2026-12-15 |
| `/tools` + 16 个工具页（`LAUNCH_TOOLS`，含 mp3-to-text、audio-extractor、subtitle-converter 等） | `toolEntries` | `/tools` 2026-10-11；工具页 `TOOL_LAST_MODIFIED`（2026-12-06 批量），缺项回退 |

- **每条 URL 有更新时间**：staticEntries 与 toolEntries 走 `?? TRACEABLE_FALLBACK_DATE`，appEntries / guideEntries 显式日期，无空 lastmod；文件注释明确绝不用构建/请求时间，避免每次抓取都像一次更新。
- **无失效地址**：可见条目全部对应仓库在位路由（`/batch`、`/library`、`/tools`、guides、法律与落地页均有文件索引与前序 QA 佐证）；`STATIC_ROUTES` 的完整性由既有 sitemap 路由钉住测试在 `check` 中把关。
- **`/admin/feedback` 不是条目**：文件注释明确 protected management path, never a sitemap entry，且不在任何条目数组。
- `SITEMAP_EXCLUDE` 当前为空集（Instagram 已于 2026-12-06 摘除排除并进入 sitemap）。
- 落地页标题：sitemap 注释记录 2026-12-06 on-page 批量为各页重写 title/description/FAQ；渲染级抽查入 runbook §3.6。

⚠️ **Finding（需源码级跟进，超出本 QA 可写范围，未改动）**：`/batch` 经 `PUBLIC_APP_ROUTES` 列入站点地图，但 `src/app/batch/page.tsx` metadata 声明 `robots: { index: false, follow: false }`。这与 sitemap 文件自身规则（`a noindex URL must never be sitemap-listed`）矛盾，上线后 GSC 会对该 URL 报 Submitted URL marked `noindex`。二选一修复：① 去掉 `/batch` 页面 noindex（与「站点地图覆盖全部公开页面」口径一致）；② 将 `/batch` 移出 `PUBLIC_APP_ROUTES`（与 workspace 页不入图口径一致）。选 ② 时需同步既有 sitemap 路由钉住测试（见前序 QA 记录）。

观察项（不阻塞）：

1. `/batch` 本次改写了标题，按文件「日期对应真实发布」的约定，上线后应把 `APP_ROUTE_LAST_MODIFIED` 的 `/batch` 值从回退值 2026-12-15 改为实际发布日期；其注释 Neither page has a logged content change yet 随本变更失效。
2. `/reeltranscript` lastModified 仍为 2026-12-01，而该页实际发布于 2026-12-09（`strat-2026-12-09-dda18c2d/qa.md` 观察项已记录），建议随下次源码补丁一并修正。
3. `/library` 页源码不在本次快照，渲染后的 robots meta 与 title 需在预览确认（runbook §3.4 / §3.6）。

**结论：覆盖、日期规则、排除项静态核验通过；含 1 项已记录 finding 待主人决策源码跟进。**

## 4. /admin/feedback 保护（静态核验）

`src/middleware.ts`：

- `adminFeedbackGate` 覆盖 `/admin/feedback`（含子路径）与 `/api/admin/feedback`（含子路径）：无 `SESSION_SECRET`、无会话、prelaunch 匿名用户、无邮箱、或邮箱不在 `FEEDBACK_ADMIN_EMAILS` 允许名单 → 一律 block。
- block 响应 404 JSON，带 `cache-control: no-store` 与 `x-robots-tag: noindex, nofollow`——管理路径对外不可达、不可索引、不暴露存在性。
- `matcher: /:path*` 全量生效；canonical 308 重定向先行、门禁在后，顺序正确。
- 路由内 `authorize()` 保持逐请求权威校验，middleware 是外层闸门；公开反馈端点 `/api/feedback` 不在门禁范围，不会被误伤。

**结论：静态核验通过；渲染级复核（匿名 404 + noindex 头、合法管理员可达、公开端点不误伤）按 runbook §4 执行后回填。**

## 5. /batch 标题（静态核验）

`src/app/batch/page.tsx`：

- title：`Batch Transcribe TikTok & Reel Videos — Evidence Matrix`（55 字符；若根 layout 含 `%s | ReelTranscript` 模板，以渲染结果为准）——描述批量转写 + 证据报告用途，非占位文案。
- description：一次批量转写多条公开 TikTok/Reel（3 免费 / 10 Pro）并导出带来源链接的证据报告。
- H1 `Short-video message audit`、副标 `Free evidence preview · Pro campaign workspace`，与 `BatchWorkspace` / `ResearchExample` 的实际功能一致；OpenGraph / Twitter / canonical 同步覆盖。
- robots：`noindex, nofollow`——与 sitemap 列出的矛盾见 §3 Finding。

**结论：标题与用途一致、不再占位，静态核验通过（noindex 矛盾记录在案）。**

## 6. 首页主打词内容与互链（静态核验）

`src/app/page.tsx`：

- `HOME_FAQ_EXTRAS` 4 条 FAQ 全部对准 tiktok transcript generator（是什么 / 是否免费 / 是否带时间戳 / 能做什么）；由 `<Faq extraFaqs={HOME_FAQ_EXTRAS} />` 渲染，并镜像进 FAQPage JSON-LD（`mainEntity: [...FAQS, ...HOME_FAQ_EXTRAS]`）——可见文案与结构化数据同源。
- 正文新增 Inside the ReelTranscript TikTok transcript generator 章节：免费额度、30+ 语言、SRT/VTT、Instagram Reels、上传音频、英译等主打词内容自然覆盖；只强化首页，未新建重复页。
- 首页互链（源码在位）：Explore 卡片 `/tools`、`/use-cases`、`/blog`；上传区 `/tools/audio-extractor`。
- 对侧回链（`/tools`、`/use-cases`、`/blog` → 首页/彼此）的页面源码不在本次快照可读范围，渲染级核验入 runbook §5。

**结论：首页侧静态核验通过；四页互链闭环以 runbook §5 回填为准。**

## 7. 四工具静态核对

| 工具 | 承载 | 全流程链路（源码在位） | 关键事件 |
| --- | --- | --- | --- |
| 转写 | `TranscribeTool`（首页 hero + SEO 落地页 compact） | `parseSocialUrl` 校验 → `POST /api/transcribe` → 结果区（TranscriptBody / 时间轴跳转）→ Copy TXT / Download .txt / SRT·VTT（付费门禁）/ 存 Library / 本地历史 | `transcript_submit`、`resolver_succeeded`、`transcription_completed`、`result_copy`、`result_download` |
| 字幕转换 | `SubtitleConvertTool`（/tools/[tool]，10 种模式：srt/vtt ↔ txt、word、pdf、converter、editor） | 上传或粘贴 → `parseSubtitles` → 输出区 → Copy / Download（txt/srt/vtt blob、docx 动态 import、pdf 打印窗口）→ ToolBridge 互链 | `tool_result_view`、`result_copy`、`result_download`（带 format） |
| 下载器 | `/tiktok-subtitle-downloader`（`TranscribeTool` mode=subtitle） | 仅接受 TikTok 链接 → Create Subtitles — Free → 时间戳生成 SRT/VTT；免费档 SRT/VTT 按钮 🔒 锁定并提示升级，TXT 免费复制/下载；Pro / 分钟包（creditJob）解锁后本地构建并下载 | `transcript_submit`、`transcription_completed`、`result_copy` / `result_download`（result_type=ai_transcribed_subtitle） |
| 翻译 | `TranscribeTool` mode=translator（/tiktok-translator 等）+ 非 translator 结果区续翻面板 | TikTok 链接 → 转写 → 自动 `/api/translate`（目标语言白名单）→ `TranslationPanel` 双语对照 → 保存双语草稿 / 重试 / 额度升级恢复链路 | `transcript_submit`、`translation_started/completed/failed`、`result_copy` |
| （附）音频提取/MP3 | `AudioExtractTool`（audio-extractor / video-to-mp3） | ffmpeg.wasm 本地提取 → 下载音频 → 一键转写 → TXT/SRT/VTT | `tool_submit`、`transcript_submit`、`transcription_completed/failed`、`result_copy`、`result_download` |

预览全流程回归步骤与回填表见 runbook §1。

**结论：四工具前端流程、门禁与事件点位静态核验在位；「全流程可用」以预览实测为准。**

## 8. Required check

`repository CI`（typecheck、lint、unit tests、build）由确定性流水线在提交后执行并留档；本地等价 `npm run check`。本文件不自报其结果。

## 9. 结论

**静态核验通过**：GA4 三事件上报点位齐备；sitemap 覆盖与日期规则符合文件约定（含 1 项 /batch noindex-vs-sitemap finding 已记录）；/admin/feedback 门禁完备；/batch 标题对准用途；首页主打词内容与 FAQ 已渲染并镜像进 JSON-LD；四工具链路在位。预览实测（四工具全流程、GA4 事件观察、渲染级复核）按同目录 `preview-runbook.md` 执行并回填后，本目录即为该 change 的完整验收证据。
