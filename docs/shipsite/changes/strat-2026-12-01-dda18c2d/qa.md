# QA 记录 · strat-2026-12-01-dda18c2d（/reeltranscript guide 页 + sitemap 挂载）

- 变更：新增 guide 页承接垂直长尾词 `reeltranscript`（线上原 404），并挂载进 sitemap；不改整站。
- 审查对象：内容补丁提交 `3b8531cab9cd`（2 个文件、1 处编辑），集成于 change 分支（基线 `73404baae11b`）。
- 审查方式：quality 角色静态代码审查。自动化检查（typecheck/lint/test/build）由流水线执行并留档，见第 6 节。

## 1. Diff 范围核对结论

**结论：符合范围，无越界改动，未改动其他页面。**

| 文件 | 类型 | 内容 |
| --- | --- | --- |
| `src/app/reeltranscript/page.tsx` | 新增 | guide 页正文、metadata、JSON-LD |
| `src/app/sitemap.ts` | 编辑 | 仅新增 `guideEntries`（`/reeltranscript`）并在返回数组中拼接 |

核对依据：

- 流水线补丁记录为 2 个文件、1 处编辑，与上表一一对应。
- 可读范围复核：`next.config.ts` 无新增 redirect（`/reeltranscript` 不被任何既有 redirect 命中）；`src/app/layout.tsx`、`src/lib/canonical-host.ts` 与基线一致，未因本变更修改。
- `STATIC_ROUTES`、`LAUNCH_TOOLS`、`SITEMAP_EXCLUDE` 等既有结构未动。

## 2. 路由与 SEO 标签

- 路由可解析：`src/app/reeltranscript/page.tsx` 按 App Router 约定提供 default export，映射 `/reeltranscript`；与首页、`/tools`、博客定位不重复。
- title：`reeltranscript — Turn Reels and TikToks Into Text`（layout 模板 `%s | ReelTranscript` 自动追加品牌后缀），关键词置首。
- meta description：对准 reeltranscript，覆盖免费/教程/时间戳/导出/多语言意图。
- H1：`reeltranscript — Turn a Reel Into Text`，关键词置首。
- canonical：`alternates.canonical` 指向 `/reeltranscript`，经 `metadataBase`（`SITE.url`）解析为 `https://reeltranscript.com/reeltranscript`；与 `src/lib/canonical-host.ts` 的 `CANONICAL_HOST = reeltranscript.com` 一致。
- OpenGraph / Twitter / JSON-LD 均随页面覆盖，不会回退到根 layout 默认值；FAQ 结构化数据逐条对应页面可见文案（符合仓库约定），经 `safeJsonLd` 序列化。
- 冲突检查：既有 redirect `/reel-transcript`（带连字符）→ `/instagram-transcript-generator` 与新路由 `/reeltranscript`（无连字符）不冲突；`/compare/reeltranscript-vs-tokscript` 亦无关。

## 3. sitemap.xml 挂载

- `src/app/sitemap.ts`（App Router metadata 路由，产物 `/sitemap.xml`）返回值包含 `${SITE.url}/reeltranscript`：lastModified 2026-12-01、changeFrequency monthly、priority 0.6。
- 采用独立 `guideEntries` 而非修改 `STATIC_ROUTES`：diff 最小化，且不触碰 `LAST_MODIFIED` / `HIGH_PRIORITY_ROUTES` 的类型约束。维护注意项（非缺陷）：该页后续增删需手工同步此数组。
- 不在 `SITEMAP_EXCLUDE`，不会被排除；`STATIC_ROUTES` 不含该路由，与既有条目无重复。

## 4. 内链与 CTA / 转化路径

内链核对（目标路由均能由 `src/app/sitemap.ts` 既有条目佐证存在）：

- `/tiktok-transcript-with-timestamps`（正文 ×2 + relatedHrefs）✓
- `/tiktok-script-extractor`（正文 + relatedHrefs）✓
- `/tools`、`/tools/remove-timestamps-from-transcript`、`/`（首页工具）✓

CTA 与转化链路：

- `SeoLanding` 承载页内转写框（placeholder/platform/currentSlug/defaultViewMode/relatedHrefs 已传入），正文明确指引页顶工具框，构成首屏 CTA（粘贴链接即转写）。
- 转化路径完整：教程内容 → 页内工具 → 免费额度（3 次/天、单条 ≤5 分钟、无账号无卡）→ 结果生成后在复制/下载完整文字稿、更长时长、字幕导出处引导分钟包（$4.99 / 200 分钟）与 Pro（$8/月）；付费参数与 `wrangler.jsonc`（`FREE_DAILY_LIMIT=3`、`FREE_MAX_DURATION_SEC=300`）及 README 定价口径一致。

## 5. 事实一致性抽查

- 免费额度、分钟包、Pro 限额与 `wrangler.jsonc`、README 一致。
- 仅在结果生成后请求付费、仅支持公开视频、AI 转写需人工核对等声明与站点既有口径一致。
- 结构化数据未声明页面不可见的内容。

## 6. 自动化检查（由流水线执行，本记录不自证）

typecheck / lint / test / build 由确定性流水线在本记录之后执行并留档，本文件不自行声明其通过结论。静态审查未发现会导致类型或构建错误的明显问题：导入路径、`Metadata` 用法、JSX 结构与仓库既有页面模式一致。`SeoLanding`、`safeJsonLd`、`SITE`、`seo-pages` 不在本次可读范围，按调用契约审查，其编译期正确性由 typecheck/build 覆盖。

## 7. 上线门禁重申

按 change 验收第 4 条：先出预览给主人确认，经主人批准后才合并上线（platform 角色）。本 QA 不替代该门禁。

## 8. QA 结论

**通过（静态审查层面）**：路由可解析、SEO 标签与 canonical 正确、sitemap 含 `/reeltranscript`、内链可达、CTA/转化路径完整、diff 范围仅限新增页面与 sitemap 挂载、未改动其他页面。最终放行以流水线 `npm run check`（typecheck/lint/test/build）结果与主人批准为准。
