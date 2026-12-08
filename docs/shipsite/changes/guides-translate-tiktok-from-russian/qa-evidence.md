# QA 证据 — guides-translate-tiktok-from-russian（教程页 + sitemap 条目）

- 任务：`task_be05ad911c804312ac7e` — 预览就绪后合并上线并复验线上 200 与 sitemap
- 关联变更：重新落地 `/guides/translate-tiktok-from-russian/` 教程页（基于最新 main，搬用旧分支已预览认可的最终稿）
- 审查基线：pinned base `0bb2a47b9127`（change 分支 `shipsite/change-chg-f086abc05cde434189fa-v1`，实现提交 `56c5891dc29b` 已集成）
- 本任务写入范围：仅 `docs/shipsite/changes/guides-translate-tiktok-from-russian/**`，docs-only，不触碰任何源码。

## 0. 方法与诚实性声明

执行本任务的代理没有合并、部署或线上访问工具。本文件因此分两层：

1. **静态源码核验**（本文件 §1–§5，已完成）：基于 pinned base 快照逐项核对页面与 sitemap 源码。
2. **运行时/部署侧验证**（§6，待执行）：仓库 CI、合并、生产部署与线上 200/sitemap 复验由确定性流水线执行并留档，本文件不代为自证其结论。

## 1. 路由与 SEO 标签（静态核验）

- 路由可解析：`src/app/guides/translate-tiktok-from-russian/page.tsx` 按 App Router 约定提供 default export，映射 `/guides/translate-tiktok-from-russian`（静态服务端组件，无动态 API，无交互工具）。
- title：`Translate TikTok from Russian to English — Free Guide`（54 字符，截断安全；关键词置首，含 free 变体）。若根 layout 含 `%s | ReelTranscript` 模板，以渲染结果为准。
- meta description（162 字符）：`Learn how to translate a TikTok from Russian to English online for free in five steps, with FAQ answers on accuracy, slang, names, and bilingual subtitle exports.` — 覆盖 `translate tiktok from russian` 主词与 free/online 自然变体，含 five steps / accuracy / slang / bilingual 导出等意图词。
- H1：`How to Translate a TikTok from Russian to English`，关键词置首，单 H1。
- canonical：`alternates.canonical = /guides/translate-tiktok-from-russian`，自指；经 `metadataBase`（`SITE.url`）解析为 `https://reeltranscript.com/guides/translate-tiktok-from-russian`。OpenGraph title/description/url 同步覆盖，不回退根 layout 默认值。
- 门控：`robots` 随 `PUBLIC_FEATURES.translator` 在 index/follow 与 noindex/follow 间切换，与 sitemap 条目同源门控。
- 工具 vs 教程定位区分：页面无任何交互转写/翻译表单、无 `/api/*` 调用，仅教学正文 + 3 处指向工具页的内链；与 `/translate-tiktok-from-russian` 工具页内容不重复，且按变更要求不互链返回（工具页未反向链接本教程页）。

## 2. 教程形态（静态核验）

- 5 步分步教程：`STEPS` 常量（Copy URL → Open translator → Run job → Check transcript → Copy/export），有序列表渲染 `Step N — name` + 锚点 `#step-N`，与 HowTo JSON-LD 同源。
- 5 条 FAQ：`FAQ` 常量（免费额度 / 是否需字幕 / 准确度 / 字幕下载 / 屏幕文字与配音），页面底部可见渲染，与 FAQPage JSON-LD 同源。
- HowTo JSON-LD 的 name/description/step 均直接引用 `H1`/`DESCRIPTION`/`STEPS` 常量，BreadcrumbList 引用 `SITE.url`+`PATH`，结构化数据不声明页面不可见内容；经 `safeJsonLd` 序列化。

## 3. 工具页内链计数（静态核验）

页面共 3 处 `<Link href="/translate-tiktok-from-russian">`（`TOOL_PATH`）：

1. 首屏 CTA：`Open the Russian → English Translator`（hero 段后主按钮）。
2. "What you need before you start" 列表内：`Russian → English translator`。
3. "Review the English draft before you use it" 段落内：`Russian → English translator`。

与变更验收「首屏 CTA 与正文共 3 处」一致；无其他路由的出站内链（无返回互链要求，工具页未改动）。

## 4. sitemap 挂载（静态核验）

- `src/app/sitemap.ts` `guideEntries` 含 `https://reeltranscript.com/guides/translate-tiktok-from-russian`：changeFrequency monthly、priority 0.6、lastModified `GUIDE_LAUNCH_DATE = "2026-12-15"`。
- 日期约定：文件内注释明确旧分支计划的 2026-12-13 因撤回从未使用，`GUIDE_LAUNCH_DATE` 须保持真实上线日期、不得猜测超前；当前值 2026-12-15 为实现侧记录的实际发布日期。若实际部署日期不同，由上线记录（同目录 `release.md` §4）回填实际值后按仓库流程以小补丁修正，sitemap 与文档日期保持一致。
- 门控沿用：条目仅在 `PUBLIC_FEATURES.translator` 为真时输出，与页面 robots 门控同源——noindex 状态下永不为该页列 sitemap 条目。该路由不在 `STATIC_ROUTES` 也不在 `SITEMAP_EXCLUDE`，无双列风险。

## 5. 范围核对（静态核验）

- 实现补丁为 2 文件 3 编辑（`page.tsx` 新增 + `sitemap.ts` 两处编辑），未改动工具页 `/translate-tiktok-from-russian`、未新增 redirect、未触碰 `wrangler.jsonc` 或结账代码。
- 页面仅依赖既有模块：`next/link`、`@/lib/json-ld`（`safeJsonLd`）、`@/lib/site`（`PUBLIC_FEATURES`、`SITE`）；编译期正确性由 typecheck/build 把关。

## 6. 运行时/部署侧验证（由流水线执行，本文件不自证）

| 项 | 状态 | 留证位置 |
| --- | --- | --- |
| 仓库 CI / `npm run check`（typecheck/lint/test/build） | 待运行时记录 | 流水线日志 |
| 分支合并进 main + 生产部署 | 待部署侧执行 | 同目录 `release.md` §3–§4 |
| 线上 `/guides/translate-tiktok-from-russian/` 返回 200、canonical 自指 | 待部署侧执行 | `release.md` §4 |
| 线上 `/sitemap.xml` 含该条目且 lastModified 为实际上线日期 | 待部署侧执行 | `release.md` §4 |

## 7. QA 结论

**静态核验通过**：路由可解析、SEO 标签与 canonical 自指、5 步 + 5 FAQ 教程形态、3 处工具页内链、无工具 UI、sitemap 条目带门控与真实日期、diff 范围未越界。合并上线与线上复验以流水线执行结果为准，见同目录 `release.md`。
