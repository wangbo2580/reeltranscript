# ReelTranscript 第一版优化 — 全工具回归 QA 与转化事件验收记录

| 项 | 值 |
| --- | --- |
| 变更 | ReelTranscript 第一版优化：转化追踪、SEO 基础与关键页强化 |
| 任务 | task_b348150e78664ccc953c — 全工具回归 QA 与转化事件验证（run #1） |
| 验收基准提交 | efcfd354502ffb4759e3c24868fbc64507162447（集成分支 shipsite/change-chg-638b584dcd384b9cb80a-v1） |
| 记录日期 | 2026-11-28 |
| GA4 衡量 ID | G-GKT8HWPBPM（wrangler.jsonc → NEXT_PUBLIC_GA_ID） |

任务验收条目 → 章节：四个工具端到端（§1）；三个 GA4 事件实测证据（§2）；sitemap、/admin/feedback 保护、/batch 标题逐条核查（§3–§5）。

## 0. 验证方法与诚实边界

本记录严格区分两类证据，不混用、不代填：

- **A. 静态核查（已完成，本文档给出结论与依据）**：在验收基准提交的仓库快照上，逐文件核对路由、组件、配置与测试，引用具体文件与行为作为证据。
- **B. 预览环境运行时验证（本文档只给步骤与判定标准）**：四个工具的端到端操作、GA4 事件在 DebugView / 网络请求中的实测，必须由预览环境里的真实操作产生。执行人将结果与证据（请求 URL 或截图编号）追加到 §1.3 与 §2.4 的表格中；本记录不虚构任何运行时结果。

typecheck / lint / test / build 四项必需检查由仓库 CI 与运行流水线执行并另行记录，本文档不自行宣称其结果（见 §6）。

本次只读上下文未包含以下文件，凡依赖它们的结论均已在正文标注：src/lib/analytics.ts、src/lib/seo-pages.ts（STATIC_ROUTES）、src/lib/site.ts（NAV）、src/components/TranscribeTool.tsx、src/components/tools/SubtitleConvertTool.tsx、src/components/tools/FileTranscribeTool.tsx、src/components/tools/AudioExtractTool.tsx、src/components/feedback/FeedbackInbox.tsx。

## 1. 四个工具端到端回归

### 1.1 工具清单与静态接线核查

| 工具 | 入口 | 关键链路（静态核对） | 静态结论 |
| --- | --- | --- | --- |
| 转写（链接 / 文件） | / 首页 Hero、toolMode=transcript 的 SEO 落地页、/tools/mp3-to-text（FileTranscribeTool） | TranscribeTool → POST /api/upload（R2 临时存储 + 音频头校验 + 限额）→ POST /api/transcribe → TranscriptBody（plain / timestamped、分段复制）。api/transcribe/route.test.ts 覆盖：失败退款（free/pro 各退一次、不重复）、credits 预留与释放、匿名拒绝 credits、余额不足 402、日志不含敏感信息 | 接线完整；运行时待验证 |
| 字幕转换 | /tools/srt-to-txt、srt-to-vtt、vtt-to-txt、vtt-to-srt、srt-to-word、vtt-to-word、srt-to-pdf、vtt-to-pdf、subtitle-converter、srt-editor | tools/[tool]/page.tsx renderTool → SubtitleConvertTool（浏览器本地处理，无后端依赖）；16 个 slug 在 tools/[tool]/page.tsx INDEXED_TOOLS、tools/page.tsx LAUNCH_TOOL_SLUGS、sitemap.ts LAUNCH_TOOLS、ToolLanding LAUNCH_TOOL_HREFS 四处集合一致；generateStaticParams 排除旧 slug extract-audio-from-video（由 next.config.ts 永久重定向到 audio-extractor） | 接线完整；运行时待验证 |
| 下载器 | /tiktok-subtitle-downloader（SRT / VTT / TXT）、/tools/audio-extractor、/tools/video-to-mp3 | subtitle 页 = SeoLanding toolMode=subtitle，复用转写链路产出时间轴字幕；audio-extractor / video-to-mp3 = AudioExtractTool 本地 ffmpeg 提取（依赖 @ffmpeg/ffmpeg 0.12.10；CSP script-src wasm-unsafe-eval 与 worker-src blob: 已放行） | 接线完整；运行时待验证 |
| 翻译 | /tiktok-translator、/translate-tiktok-video-to-english、/translate-tiktok-from-russian（toolMode=translator） | TranscribeTool → POST /api/translate → TranslationPanel（双语逐段编辑、translated / bilingual SRT 与 bilingual VTT 导出、存 Library）。api/translate/route.test.ts 覆盖：attribution 全程保留、免费每日限额 429、credit 翻译视为已付费、provider 失败退款 | 接线完整；运行时待验证 |

注：TranscribeTool / SubtitleConvertTool / AudioExtractTool / FileTranscribeTool 的文件内容未随附本次上下文；接线结论基于其全部引用方（Hero、SeoLanding、tools/[tool]/page.tsx 的 renderTool switch、tools/page.tsx 卡片）与对应 API 路由及其测试文件。

### 1.2 静态小结

四个工具的页面、API、结果组件与测试在基准提交上齐备，无断链引用；是否「各自完成一次端到端且结果正确」以 §1.3 预览实测为准。

### 1.3 预览环境执行清单（待执行，结果由操作人追加）

前置：预览环境已应用 D1 迁移并配置 ALIYUN_ASR_API_KEY 等运行时密钥（见 README 的本地 / 预览流程）。

| # | 工具 | 步骤 | 预期结果 | 实际结果 | 证据 | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| E1 | 转写 | 首页粘贴一条公开 TikTok URL 并提交，等待结果，复制 TXT | 返回转写文本（有可靠时间轴时显示 timestamped 视图），复制成功 | 待填 | 待填 | 待执行 |
| E2 | 字幕转换 | 打开 /tools/srt-to-vtt，粘贴含 2 条 cue 的样例 SRT，输出并下载 | 生成合法 VTT（WEBVTT 头、时间与源一致），下载成功 | 待填 | 待填 | 待执行 |
| E3 | 下载器 | /tiktok-subtitle-downloader 粘贴公开 TikTok，生成时间轴后下载 SRT；若该源无时间轴，改测 /tools/audio-extractor 上传短视频提取音频 | SRT cue 与页面时间轴一致；或提取的音频可播放 | 待填 | 待填 | 待执行 |
| E4 | 翻译 | /tiktok-translator 粘贴公开 TikTok，目标语言 English，翻译后在双语面板编辑一行，导出 Bilingual .srt | 每条 cue 含原文+译文，人工编辑被保留在导出中 | 待填 | 待填 | 待执行 |

## 2. GA4 三个关键事件（提交转写 / 转写成功 / 复制或下载结果）

### 2.1 静态证据（加载与不丢失链路）

1. CookieConsent.tsx：GA4 仅在访客点 Accept all 后注入 gtag/js（id=G-GKT8HWPBPM），config 为 anonymize_ip=true、send_page_view=false，随后 dispatch GA_READY_EVENT。拒绝时不上报 GA4 —— 这是设计行为（cookieless 的 Plausible / Ahrefs 走独立通道），不是缺陷。
2. AnalyticsTracker.tsx：监听 GA_READY_EVENT → syncGa() 重放 config 与 user_properties（login_state、plan_type）并调用 flushPendingGaEvents() —— 同意之前触发的事件进入队列、同意后统一补发，不丢失；随后发送带 page_title / page_location / page_path 的 page_view。
3. next.config.ts CSP：script-src 含 https://www.googletagmanager.com；connect-src 含 https://www.google-analytics.com 与 https://region1.google-analytics.com —— GA4 脚本加载与 g/collect 上报不会被 CSP 拦截。
4. 事件出口统一经 src/lib/analytics 的 trackEvent / trackResultCopyOrDownload 队列（该文件未随附本次上下文；实际事件名以 §2.4 实测为准）。

### 2.2 触发点映射（静态可见调用点）

| 动作 | 静态可见触发点 |
| --- | --- |
| 提交转写 | TranscribeTool 提交动作（实现位于本次上下文未包含的 src/components/TranscribeTool.tsx / src/lib/analytics） |
| 转写成功 | 转写结果返回时触发（同上两处） |
| 复制或下载结果 | TranscriptBody.tsx copySegment：trackEvent(result_copy) + trackResultCopyOrDownload(copy)；TranslationPanel.tsx：result_copy / result_download；TranscriptCleanupTool.tsx：result_copy / result_download；SubtitleShiftTool.tsx 与 SubtitleMergeTool.tsx：result_download |

### 2.3 预览环境验证步骤（待执行）

1. 打开预览站点，在 Cookie 横幅点 Accept all（不点则 GA4 按设计不发事件，验证前务必先同意）。
2. 取证方式任选其一：GA4 DebugView（属性选中 G-GKT8HWPBPM），或 DevTools Network 过滤 collect，观察 g/collect?...&en=<事件名> 请求。
3. 依次操作：提交一次转写 → 等待结果成功 → 复制结果文本 / 下载 TXT。
4. 把每个动作实测的事件名与证据（请求 URL 或 DebugView 截图编号）填入 §2.4。

### 2.4 事件实测记录（待执行，结果由操作人追加）

| 动作 | 实测事件名 | 证据（g/collect URL 或 DebugView 截图） | 时间（UTC） | 状态 |
| --- | --- | --- | --- | --- |
| 提交转写 | 待填 | 待填 | 待填 | 待执行 |
| 转写成功 | 待填 | 待填 | 待填 | 待执行 |
| 复制或下载结果 | 待填 | 待填 | 待填 | 待执行 |

## 3. sitemap.xml 逐条核查

### 3.1 静态证据（src/app/sitemap.ts、src/app/robots.ts、next.config.ts）

1. lastmod 全覆盖：有真实发布记录的路由使用 LAST_MODIFIED / TOOL_LAST_MODIFIED 显式日期；其余统一回落常量 SITEMAP_RELEASE_DATE=2026-11-28（部署常量，非请求时间）→ 每条 URL 必有 lastmod。✔
2. 排除策略成文：SITEMAP_EXCLUDE 仅含 /instagram-transcript-generator；注释明确 /library、/batch、/account、/pro/success、/admin/feedback 按 noindex 策略不入 sitemap（避免 Search Console 的 Submitted URL marked noindex），gate 清除时需同步翻转三处（路由 robots、STATIC_ROUTES、SITEMAP_EXCLUDE）。✔
3. 无失效地址：next.config.ts 的 11 条永久重定向源（/tiktok-to-text、/instagram、/reel-transcript、/tools/extract-audio-from-video 等）均为旧路径，sitemap 输出只含新 slug / 线上页面（如 audio-extractor）。✔（完整清单以 §3.4 预览实测复核）
4. robots.ts：disallow /api/ 与 /files/，提供 sitemap.xml 链接，并对管理 / 工作台路径故意不 disallow、让爬虫读到页面级 noindex（robots.ts 内注释成文）。✔
5. 首页关键词强化：Hero 文案与 FAQ（FAQS + HOME_FAQ_EXTRAS，如 Is this TikTok transcript generator free, with no signup?）围绕 tiktok transcript generator；FAQPage JSON-LD 与可见文案同源（home-faq-extras.ts 被两端引用），未新建重复页。✔

### 3.2 四条重点路径核查表（变更验收逐项）

| 路径 | 在 sitemap？ | robots（页面 meta） | 页面标题 | 判定 |
| --- | --- | --- | --- | --- |
| /admin/feedback | 否 | noindex, nofollow, noarchive, nocache | Feedback Inbox | 管理路径不入索引 ✔；可访问性详见 §4（发现 F2） |
| /library | 否 | noindex, follow | Script Library（正常） | 工作台策略保持站外；见发现 F4 |
| /batch | 否 | noindex, follow | Batch TikTok Transcript Generator — Transcribe Multiple Videos at Once（已修复，详见 §5） | 工作台策略保持站外；见发现 F4 |
| /instagram-transcript-generator | 否（SITEMAP_EXCLUDE） | noindex, follow（beta gate 策略，页面注释成文） | Free Instagram Reel Transcript Generator — No Sign-Up（正常，无占位文案） | 见发现 F1 |

### 3.3 首页 / /tools / /use-cases / /blog 互链核查（静态）

- 全站 Footer（每页渲染）：Explore 导航含 /（TikTok transcript generator）、/tools、/use-cases、/blog —— 四页互链由全站组件保证。✔
- 首页：Features 导航 → /tools、/use-cases、/blog；Hero 工作流导航 → 时间戳页、script extractor、翻译页、/batch、/tools/mp3-to-text；SampleResult → script extractor、翻译页。✔
- /tools：hero 反链 /；三张卡 → transcriptGenerator / scriptExtractor / translateToEnglish 的 owner 页；工具卡片 16 个。✔
- /use-cases：nav 三卡 → /、/tiktok-script-extractor、/tiktok-transcript-api；用例卡 → /use-cases/[slug]。✔
- /blog：工具卡 4 张（SEO owner 页）；文章页 CTA → /、/tools/mp3-to-text、/tiktok-script-extractor。✔

### 3.4 预览环境复核步骤（待执行）

复核命令：node scripts/seo-audit.mjs <预览域名> operations/seo/2026-11-28-preview-route-audit.csv（该脚本核对 status / 唯一 title / 唯一 H1 / canonical / sitemap 归属 / JSON-LD）。运行后把 issues 为空的结论附在此处：待填。

发现（记录事实，不在本任务内改代码）：

- F1：/instagram-transcript-generator 仍按 beta resolver 成功率 gate 保持 noindex 且不入 sitemap；页面标题正常。与变更验收「公开内容页补进 sitemap」存在策略性差异 —— 若 Owner 判定 gate 已达标，需三处同步翻转（路由 robots 改 index、STATIC_ROUTES 增加路由、移出 SITEMAP_EXCLUDE）；否则维持现状。
- F4：/library 与 /batch 按工作台策略保持 noindex + 站外（标题均正常）。两页承载用户数据 / 工具工作台，维持 noindex 符合 sitemap.ts 注释中的既定策略；若 Owner 认定其为公开内容页，同样需三处同步翻转。

## 4. /admin/feedback 保护核查

- API 层（src/app/api/admin/feedback/route.ts）：authorize() 校验 FEEDBACK_ADMIN_EMAILS allowlist —— 未配置返回 503、未登录 401、不在名单 403；GET 与 PATCH 均先过授权；响应带 cache-control: private, no-store 与 x-robots-tag: noindex, nofollow, noarchive；preview=1 分支仅在 NODE_ENV=development 生效。→ 反馈数据无匿名读取通道。✔
- 页面层（src/app/admin/feedback/page.tsx）：metadata robots 为 noindex / nofollow / noarchive / nocache；服务端未设登录门槛，匿名 GET 返回 200 的空壳页面（无任何数据，数据获取需 API 授权）。robots.ts 依其注释设计，不对 /admin/ disallow，让爬虫读到 noindex。
- 判定：数据层访问保护 = 通过 ✔；「路径级 404 / 跳转」未实现 —— 记为发现 F2（见 §7.3），属后续小改建议，不构成数据泄露。

## 5. /batch 标题核查

- src/app/batch/page.tsx metadata.title = Batch TikTok Transcript Generator — Transcribe Multiple Videos at Once；description 与 keywords 同步描述批量转写用途。
- 该文件中不再出现占位文案 Short-Video Message Audit — Evidence Matrix（静态核对全文件确认）。
- 可见 H1 为 Short-video message audit，配合 eyebrow Free evidence preview · Pro campaign workspace，与页面实际用途（批量证据审计工作台）一致。
- 判定：✔ 标题与实际用途一致，占位文案已移除。

## 6. 必需检查（typecheck / lint / test / build）

四项由仓库 CI 与运行流水线在集成分支执行，结果以流水线记录为准，本文档不自行宣称。静态观察（仅为覆盖面事实，非结果）：package.json 的 npm run check 串联四项；vitest 覆盖 api/billing/reconcile、api/translate、api/transcribe、api/library/[id]/translation 四个路由测试，另有 tests/*.test.ts（node test runner）。

## 7. 结论

### 7.1 静态核查通过项

1. /batch 标题修复（§5）。
2. sitemap lastmod 策略全覆盖、排除策略成文、重定向旧源不在列（§3.1）。
3. /admin/feedback：API allowlist 保护 + 页面 noindex + 响应 x-robots-tag（§4）。
4. GA4 加载链：consent 门控、事件队列补发、CSP 放行（§2.1）；结果复制 / 下载事件在 TranscriptBody、TranslationPanel、TranscriptCleanupTool、SubtitleShiftTool、SubtitleMergeTool 均有调用点（§2.2）。
5. 四页互链完整（§3.3）；首页 FAQ 与文案已含 tiktok transcript generator 关键词且 JSON-LD 同源（§3.1 第 5 条）。
6. 四个工具的页面 / API / 结果组件 / 测试接线完整（§1.1）。

### 7.2 待预览环境执行项（阻塞验收闭环）

1. §1.3：四工具端到端各一次且结果正确。
2. §2.4：三个 GA4 事件实测事件名与证据。
3. §3.4：GET /sitemap.xml 全量复核（seo-audit 脚本 issues 为空）。
4. §6：流水线四项必需检查结果。

执行完成后，请把结果与证据回填至对应表格并把状态列改为 已执行 / 通过，本记录即为完整验收闭环。

### 7.3 发现与后续建议（均超出本任务可写范围，需 Owner 决策或另开小改）

- F1：Instagram 落地页是否入索引取决于 beta resolver 成功率 gate；gate 达标时需三处同步翻转（§3.4 / §3.2）。
- F2：/admin/feedback 页面 HTML 匿名仍返回 200（无数据）。若验收口径为路径级不可访问，可在 page.tsx 服务端加 allowlist 校验后 notFound()，或用 middleware 兜底。
- F3：提交转写 / 转写成功两个事件的具体事件名无法从本次上下文确认（实现在未随附文件），以 §2.4 实测为准；若实测缺失，优先检查 TranscribeTool 与 src/lib/analytics 的事件上报。

—— 记录完 ——
