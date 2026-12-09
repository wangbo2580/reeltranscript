# QA Evidence — /tiktok-transcript-generator/ 重落地（合并前）

- 变更：重新落地 /tiktok-transcript-generator/ 工具页（旧冲突分支已撤销，本次在最新主干重做同一目标）。
- 任务：task_4a578d75bffe4fabb9e1「QA 验证与证据记录」。
- 证据锚点：pinned base commit `1724efdfc6e1e34e75114c86a1d877705298b0f2`（分支 shipsite/change-chg-5e06d5817f144a539f7a-v1-on-70ac9368）。
- 验证方式：对快照源码做静态核对（`src/app/tiktok-transcript-generator/page.tsx`、`src/app/sitemap.ts`、`src/lib/seo-pages.ts`、`src/app/tiktok-transcript-generator-alternatives/page.tsx`、`next.config.ts`、`wrangler.jsonc`）。构建/HTTP 结果由仓库 CI 与运行时执行并记录，本文档不代为声称；生产复验为上线后待办（见第 8 节）。
- 关键词背景：`tiktok transcript generator`，近 28 天展示 60、点击 0、平均排名 29.6。

**结论：五项合并前验证在源码级全部通过；required check `npm run check`（typecheck → lint → test → build）由运行时/CI 在本分支执行并记录；生产复验明确列为合并上线后的待办，本任务不声称已完成。**

## 1. 路由存在，构建后返回 200

- 页面以 App Router 静态路由实现：`src/app/tiktok-transcript-generator/page.tsx` 导出默认页面组件，路径即 `/tiktok-transcript-generator`。
- 已核对 `next.config.ts` 的 `redirects()` 全部条目：无任何 source 匹配该路径（现有 redirect 如 `/tiktok-to-text`、`/tiktok-audio-to-text`、`/tiktok-transcript-for-creators` 等均指向 `/` 或其他页面，无一冲突），该路径不会被重定向。
- 因此构建成功后该路由以 200 提供（构建属 required check `npm run check`，由 CI/运行时执行）；生产域名的 HTTP 200 复验列入上线后待办。

## 2. 首屏即转写工具

- `<main>` 的第一个区块即 hero，元素顺序为：SectionLabel「Free & Online」→ H1 → 一句副标题 → 可交互的 `<TranscribeTool placeholder=... compact />` → 「Free · No signup · Private」。转写表单位于首屏，正文、面包屑与 FAQ 全部在 hero 之后。
- `compact` 模式为该页提供 seo_page 分析口径并跳过表单下方的设备本地历史列表，不影响工具可用性。

## 3. Metadata / canonical / JSON-LD

| 项 | 源码值 | 判定 |
| --- | --- | --- |
| title | `Free Online TikTok Transcript Generator` | 连续包含目标词，含 free + online ✅ |
| H1 | `Free Online TikTok Transcript Generator`（Generator 为着色 span，不拆词） | 同上 ✅ |
| description | `Turn a public TikTok link into editable transcript text with a free, online generator — three transcripts a day without an account, TXT copy and download included.` | 含 TikTok / transcript / generator / free / online 全部词元；完整连续目标词由 title 与 H1 承载 ✅ |
| canonical | `alternates.canonical = https://${CANONICAL_HOST}/tiktok-transcript-generator` | 绝对 https、指向本页自身 PATH，自指 ✅ |
| JSON-LD | `@graph` = SoftwareApplication（offers price 0 USD）+ BreadcrumbList（2 级，末项指向本页 PATH，基于 SITE.url）+ FAQPage（5 问与页面可见 FAQ 同源），经 `safeJsonLd` 序列化 | ✅ |

- `CANONICAL_HOST` 为 `src/lib/canonical-host` 的站点级常量（生产域名按 `wrangler.jsonc` routes 为 reeltranscript.com）；渲染出的 `<link rel="canonical">` 精确值在预览与生产复验确认。
- 页面 `metadata.title` 为纯字符串；若根布局配置了 title template，渲染值会追加品牌后缀，精确渲染值同样在复验时确认。
- openGraph/twitter 的 title 与 description 同源，og url 为本页 PATH。

## 4. Sitemap 恰一条，lastModified 为批准上线日

- 唯一挂载点：`src/app/sitemap.ts` 的 `generatorEntry`：url = `${SITE.url}/tiktok-transcript-generator`，`lastModified = GENERATOR_LAUNCH_DATE = 2026-12-22`。该常量注释明确记录：2026-12-22 为页面批准上线日，且只允许在实际生效日调整（旧冲突分支携带的日期从未发布）。
- 唯一性双重保障：`STATIC_ROUTES`（`src/lib/seo-pages.ts`）本身不含该路由，且 `staticEntries` 构建时显式剔除 `GENERATOR_ROUTE`；`appEntries` / `guideEntries` / `toolEntries` 均不可能产生该 URL。
- 判定：sitemap 中该 URL 恰 1 条；priority 0.9、monthly，与其他 TikTok 工具落地页一致。线上 `/sitemap.xml` 的最终渲染核对列入生产复验。

## 5. 内链可达

- 页面「Where to take the transcript next」一节含指向 `/tiktok-transcript-with-timestamps` 与 `/tiktok-script-extractor` 的 `<Link>`（另含 `/tiktok-transcript-generator-alternatives`），满足变更要求的两个必链。
- 三个目标均登记在 `STATIC_ROUTES`（注释：Routes that exist as static pages, drives sitemap.ts），且均不在 `SITEMAP_EXCLUDE`（当前为空集）；`/tiktok-transcript-generator-alternatives/page.tsx` 源码已在本仓库核对存在。
- 各目标线上 HTTP 200 的确认列入生产复验清单（本任务无运行中的服务可供请求）。

## 6. 与现有页面无内容重复

- vs `/tiktok-transcript-generator-alternatives`（源码已逐行核对）：对比页为 5 家工具对比表 + methodology 声明 + 4 条 FAQ（如 `What is the best TikTok transcript generator alternative?`、`Are these transcript tools ranked by accuracy?`）；本页为工具操作页：三步流程、返回物说明、下一步工作流 + 5 条页面专属 FAQ（如 `Is this generator free, and does it run online?`）。两页 FAQ 问题零交集，无共用段落。
- vs 博客教程（`BLOG_POSTS`：`How to Get a TikTok Transcript (3 Ways)`、`How to Transcribe a TikTok Video Fast`、`How to Convert an Instagram Reel to Text`）：博客为通用教程文章；本页步骤明确指向本页表单的工具操作，未复述教程文本。
- vs 首页产品页：本页正文与 FAQ 为该页新写；首页源码不在本任务读取范围内（见「范围与限制」），渲染级重复抽检列入生产复验清单。

## 7. CI 门禁

- required check：`npm run check` = typecheck + lint + test（node + vitest）+ build，由运行时/仓库 CI 在本分支执行并记录结果；本文档不代为声称其通过与否，以 CI 记录为准。

## 8. 生产复验 — 合并上线后待办（本任务不声称完成）

- [ ] `https://reeltranscript.com/tiktok-transcript-generator` 返回 200，首屏可见可用转写表单。
- [ ] 渲染 HTML 中 `<link rel="canonical">` = `https://reeltranscript.com/tiktok-transcript-generator`，title/H1/description 与第 3 节表格一致，JSON-LD 三节点可解析且与可见内容一致。
- [ ] `/sitemap.xml` 中该 URL 恰 1 条，lastmod = `2026-12-22`。
- [ ] `/tiktok-transcript-with-timestamps`、`/tiktok-script-extractor`、`/tiktok-transcript-generator-alternatives` 线上 200。
- [ ] 与线上首页、对比页、博客教程做渲染级重复抽检。
- [ ] GSC 提交并回访目标词点击与排名。

## 范围与限制

- 本任务仅新增本文档（`docs/shipsite/changes/tiktok-transcript-generator-relaunch/qa-evidence.md`），未改动任何源码。
- 结论锚定 pinned base `1724efdfc6e1`；若合并前上述被核对文件再变更，需重跑本清单。
- `src/app/page.tsx`（首页）与 `src/lib/canonical-host.ts` 不在本任务读取范围内，相关两项确认已列入第 8 节复验清单。