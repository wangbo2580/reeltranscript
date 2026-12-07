# QA 证据 · 竞品能力对齐（competitor-parity）

- 任务：`task_acd57ef3b26746c586e7` — 全功能预览环境实测与验收证据
- 关联变更：功能补齐——SRT/VTT、上传转写、编辑、批量、分享（对标 Transcript365 / TokScript / TikoTranscript / Kome.ai）
- 基准提交：`eebc9b989f81`（change 分支 `shipsite/change-chg-4dcd65422da34b7eb128-v1`）
- 实测执行日期：待回填（执行同目录 `preview-runbook.md` 后填写）

## 0. 方法与诚实性声明

执行本任务的代码代理没有浏览器或预览环境工具，无法亲自完成真实浏览器实测。本目录因此提供两层互补记录：

1. **静态代码核对**（本文件，已完成）：基于基准提交快照，逐项列出承载该功能的确切文件、常量与既有单测，可逐条复核。
2. **真实浏览器实测清单**（`preview-runbook.md`，待执行）：逐项给出预览环境操作步骤、预期结果与留证位置，由具备预览环境访问权的一方执行并回填截图/记录。

本文件不伪造截图、不代填实测结论；凡未经真实浏览器执行的项目，状态一律为「静态核对 ✓ · 实测 待执行」。这与仓库既有约定一致（见 `docs/shipsite/changes/strat-2026-12-01-dda18c2d/release.md`：自动化检查由流水线执行并留档，文档不自证结论）。

以下文件在仓库索引中在位、但其内容未包含在本次快照中，静态结论仅止于「文件在位」，运行时行为以浏览器实测为准：
`src/components/results/TranscriptBody.tsx`、`src/components/results/TranslationPanel.tsx`、`src/components/library/LibraryClient.tsx`、`src/components/batch/BatchWorkspace.tsx`、`src/components/sections/Pricing.tsx`、`src/components/tools/FileTranscribeTool.tsx`、`src/components/tools/upload-transcribe.ts`、`src/app/api/upload/route.ts`、`src/app/api/library/[id]/share/route.ts`、`src/app/share/[token]/page.tsx`。

## 1. 状态总览

| # | 验收项 | 静态核对 | 预览实测 | 留证位置 |
| --- | --- | --- | --- | --- |
| 1 | 免费档链接转写 + 时间戳显示 + TXT 复制/下载 | ✓ | 待执行 | runbook §1 |
| 2 | SRT/VTT 时间戳导出（分钟包或 Pro 解锁，与定价一致） | ✓ | 待执行 | runbook §2 |
| 3 | 上传入口（MP3 to Text / Audio Extractor 与转写打通） | 部分 | 待执行 | runbook §3 |
| 4 | 批量：一次多链接逐个出稿（免费受限额） | 部分 | 待执行 | runbook §4 |
| 5 | 结果区编辑/搜索/替换 + TXT/SRT/VTT 导出 | 部分 | 待执行 | runbook §5 |
| 6 | 分享：只读链接可生成、可关闭 | 部分 | 待执行 | runbook §6 |
| 7 | 俄译英结果区可达 + 双语导出保留 | ✓（lib/服务端） | 待执行 | runbook §7 |
| 8 | 三档定价与 Creem 结账按钮未变 | 部分 | 待执行 | runbook §8 |
| 9 | 现有页面未删除、未改动 | ✓ | 待执行 | runbook §9 |
| 10 | 所有 CI check 通过 | 由流水线判定 | — | 流水线留档 |

## 2. 逐项静态证据

### 2.1 免费档：链接转写 + 时间戳 + TXT

- 免费每日 3 次：`wrangler.jsonc` `FREE_DAILY_LIMIT: '3'`；`src/app/api/usage/route.ts` 以 `intVar(env.FREE_DAILY_LIMIT, 3)` 返回 `{ plan: 'free', dailyLimit, usedToday, remaining }`。
- 免费 5 分钟上限：`wrangler.jsonc` `FREE_MAX_DURATION_SEC: '300'`；`src/lib/duration.ts` `classifyDuration` 对非 Pro 超 300s 返回 `Over 5 min — Pro required for longer files.`；全局硬上限 3600s（`HARD_MAX_DURATION_SEC`，个人条目上限）。单测：`tests/duration-policy.test.ts`、`src/lib/duration.test.ts`（含『伪装短时长被段级回退识破』用例）。
- 链接解析：`src/lib/media-url.ts` `parseSocialUrl` 仅接受 tiktok.com / instagram.com / facebook.com（含 `fb.watch`、`fb.com`）及其子域；拒绝仿冒域、带凭据与非常规协议 URL。单测：`tests/media-url.test.ts`。
- 时间戳：转写成功响应约定含 `timestamps`（`src/server/http.ts` 文件头注释 `{ transcript, language?, timestamps? }`）；`src/server/srt.ts` `normalizeSegments` 丢弃非法段、上限 2000 段。
- TXT 免费：`src/app/api/export/srt/route.ts` 与 `src/app/api/export/vtt/route.ts` 门禁注释明确 `TXT copy/download remains free for everyone` —— TXT 不经过这两个受限路由。

### 2.2 SRT/VTT 解锁（与定价一致）

- 门禁：两个导出路由同构实现——`currentUser` + `isPro(user)` 或 `canAccessCreditJob(env, user.id, creditJobId)`；否则返回结构化 402：`code: upgrade_required`、`feature: srt_export | vtt_export`、`upgradeUrl: /#pricing`，payload 内含 `creditPack: Buy 200 minutes / $4.99`、`pro: $8/month`、`annual: $59/year`。
- 与变更定价口径一致：免费 TXT；SRT/VTT 归 $4.99/200 分钟包（`wrangler.jsonc` `CREEM_PRODUCT_CREDITS`，注释 `$4.99 / 200-minute one-time product`）或 Pro（$8/月、$59/年）。
- 分钟包按分钟计费、可跨批次授予且余额不足 fail-closed：`src/server/credits.ts`（`billableCreditMinutes`、`planCreditAllocations`；`src/server/credits.test.ts`：61 分钟按 2 分钟计）。
- 字幕正确性：SRT 逗号毫秒、VTT `WEBVTT` 头 + 点毫秒（`src/server/srt.ts`；`tests/subtitles.test.ts`、`src/server/srt.test.ts`）；时间戳为空返回 400。
- 预发布 Pro 测试通道：`PRELAUNCH_OPEN_ACCESS=true` 且请求 host 精确等于配置的 workers.dev `APP_ORIGIN` 时授予测试 Pro，自定义域上 fail-closed（`tests/prelaunch-access.test.ts`）。

### 2.3 上传入口

- 在位文件：`src/app/api/upload/route.ts`、`src/components/tools/FileTranscribeTool.tsx`、`src/components/tools/upload-transcribe.ts`、`src/app/files/[key]/route.ts`、`src/server/uploads.ts`、`src/server/audio-validation.ts`。
- 限制与生命周期：`UPLOAD_HOURLY_LIMIT: '12'`、`UPLOAD_TTL_MINUTES: '30'`（`wrangler.jsonc`）；R2 临时存储、转写后即删（README）；`/files/[key]` 供 ASR 拉取，key 限 `uuid.ext`、30 分钟 TTL，过期即删并 404（`src/app/files/[key]/route.ts`）。
- 类型校验：mp3/m4a/aac/wav/ogg 魔数识别，伪装文件被拒（`tests/audio-validation.test.ts`）。
- 待浏览器确认：工具页（`/tools/mp3-to-text`、`/tools/audio-extractor`）入口显性化与『上传 → 转写 → 结果区导出』全链路（组件内容未随快照载入）。

### 2.4 批量

- 页面：`src/app/batch/page.tsx` 挂载 `BatchWorkspace`（组件内容未随快照载入）。
- 草稿与上限：`src/lib/batch-draft.ts` 单次最多 10 条 URL（`rows.slice(0, 10)`），草稿 TTL 24h（`BATCH_DRAFT_TTL_MS`），中断行回放时标注 `Previous run was interrupted. Run the batch again to finish this URL.`（单测：`tests/batch-draft.test.ts`）。
- 断点恢复：批量恢复链接 `/batch?resume_workflow=batch#batch-workspace`（`tests/pending-workflow.test.ts`）。
- 额度口径：免费 3/天（共享 `FREE_DAILY_LIMIT`）；Pro 月度 300 次 / 900 分钟（README『Creem billing』节；`/api/usage` 的 `PRO_MONTHLY_LIMIT`、`PRO_MONTHLY_MINUTE_LIMIT`、`PRO_MONTHLY_SECOND_LIMIT`）；首页 Metrics `10 URLs per Pro campaign audit`。
- 逐个出稿的 UI 行为需浏览器确认。

### 2.5 编辑/搜索/替换 + 导出

- 服务端编辑已证：`PATCH /api/library/[id]` 支持更新 `title`（≤160）、`tags`（≤10×40）与 `transcript`（1–100,000 字符）；修改转写后重新生成 analysis 并清空 `timestamps_json`（`src/app/api/library/[id]/route.ts`）。
- 搜索：`/library` 页文案 `Search the transcripts and script structures you chose to save.`（`src/app/library/page.tsx`）；结果区与 Library 的搜索/替换 UI 在 `TranscriptBody.tsx` / `LibraryClient.tsx`，内容未随快照载入 → 浏览器逐项确认。
- 导出：结果区 TXT 免费；SRT/VTT 走 §2.2 门禁路由；DOCX/PDF 途经现有字幕转换工具（`src/components/tools/SubtitleConvertTool.tsx` 在位）。

### 2.6 分享（只读、可关闭）

- 在位文件：`src/app/api/library/[id]/share/route.ts`（含 `route.test.ts`）、`src/app/share/[token]/page.tsx`。
- 『可关闭（撤销后失效）』与只读呈现：路由内容未随快照载入 → 以 runbook §6（生成、无痕访问、关闭、复访失效）浏览器验证为准。

### 2.7 俄译英 + 双语导出

- 页面在位：`/translate-tiktok-from-russian`、`/translate-tiktok-video-to-english`；归属由 `tests/search-intents.test.ts` 钉住（`translateFromRussian.owner`、`translateToEnglish.owner`）。
- 翻译能力：目标语言白名单含 English（`src/lib/translation.ts` `TRANSLATION_LANGUAGES`）；服务端 qwen-mt-flash 分块翻译并按段对齐（`src/server/translate.ts`；`src/server/translate.test.ts`）；Library 端点 `src/app/api/library/[id]/translation/route.ts`（含测试）。
- 双语导出：`translatedSubtitle(segments, 'srt' | 'vtt', bilingual=true)` 每条 cue 输出 `原文\n译文`（`src/lib/translation.test.ts` 断言 `Hola\nHello`）。
- 编辑保留：`src/lib/saved-translation.ts` 校验后保留用户修改过的 `sourceText`/`translatedText`（`src/lib/saved-translation.test.ts`）。
- 结果区入口（`TranslationPanel.tsx`）内容未随快照载入 → 浏览器确认可达。

### 2.8 定价与 Creem 结账未变

- 服务端常量（`wrangler.jsonc`）：`CREEM_MODE: 'prod'`；`CREEM_PRODUCT_MONTHLY: prod_7400EzkPi2zSlWGMRN8G0g`、`CREEM_PRODUCT_ANNUAL: prod_4cEhCfn3mKkTLtpzM93gOk`、`CREEM_PRODUCT_CREDITS: prod_78MHNyVSNJQnH788lYqoJp`。
- 结账链路在位：`/api/checkout/creem`、`/api/webhooks/creem`、`/api/billing/{portal,reconcile,status,abandonment}`；Webhook 以 `creem-signature` HMAC 校验（README）。
- 价格数字一致性：导出 402 payload 的 $4.99 / $8/month / $59/year 与变更口径一致（§2.2）。
- 定价 UI（`src/components/sections/Pricing.tsx`）内容未随快照载入 → 以 runbook §8 截图比对为准。
- 本 QA 任务本身为 docs-only（仅新增本目录文档），未触碰 `src/**` 与任何结账代码。

### 2.9 现有页面完好

- 仓库文件索引包含全部既有路由与组件：首页、`/tools` 与 `/tools/[tool]`、`/library`、`/batch`、`/blog`、`/use-cases`、全部 SEO 落地页（instagram-transcript-generator、reeltranscript、tiktok-script-extractor、tiktok-subtitle-downloader、tiktok-transcript-api、tiktok-transcript-generator-alternatives、tiktok-transcript-with-timestamps、tiktok-translator、translate-tiktok-from-russian、translate-tiktok-video-to-english）、法律页（terms/privacy/refund/dmca/cookie-policy/disclaimer）、`/account`、`/admin/feedback`、`/pro/success`、`/share/[token]`。
- `next.config.ts` 重定向表未变；本任务无 `src/**` 改动（docs-only diff，可在集成 diff 中复核）。
- 逐路由 200 巡检清单见 runbook §9。

## 3. CI

- Required check `repository CI check` 由确定性流水线在提交后执行并留档；本文件不自报通过与否。
- 本地等价命令：`npm run check`（= `typecheck` + `lint` + `test:node` + `test:vitest` + `next build`，见 `package.json`）。

## 4. 结论与剩余阻塞

- 静态结论：基准提交 `eebc9b989f81` 已具备验收所述功能面的服务端与 lib 层实现；免费/付费门禁、时长限制与定价常量均与变更口径一致；本 QA 任务 docs-only，不影响定价、结账与既有页面。
- 剩余阻塞：**『逐项实测证据（截图/记录）』要求真实浏览器执行**，本代理无浏览器工具，无法代为完成。请具备预览环境访问权的一方按 `preview-runbook.md` 执行并回填；回填完成后本目录即满足该验收项。在此之前，runbook 各项状态为「待执行」，不视为已通过。
