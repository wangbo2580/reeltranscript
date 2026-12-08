# QA 记录 — strat-2026-12-09-dda18c2d · /reeltranscript

- 变更：新增品牌指南页 `/reeltranscript`（关键词 reeltranscript），并接入 `src/app/sitemap.ts`。
- 核验基线：提交 d1714044bb48（前一任务集成后的快照）。
- 性质说明：本文件记录源码级静态核验证据与复现命令；`npm run check`、生产构建与 SEO 审计由治理运行时/CI 实际执行并记录于运行日志，本文不代为声明其通过与否。

## 1. 构建与必需检查

`package.json`：`check` = `typecheck` → `lint` → `test`（tsx --test + vitest run）→ `build`（next build --webpack）。

```bash
npm run check
```

静态证据：
- 页面为 App Router 服务端组件（`src/app/reeltranscript/page.tsx`），导出 `metadata`（title / description / canonical / OpenGraph / Twitter）与默认导出，无客户端钩子；`package.json` 未新增依赖。
- 页面仅引用既有模块：`next/link`、`@/components/sections/SeoLanding`、`@/lib/json-ld` 的 `safeJsonLd`、`@/lib/site` 的 `PRICE` 与 `SITE`。
- SeoLanding 的 props（`h1Accent`、`currentSlug`、`defaultViewMode`、`relatedHrefs`）不在本次读取范围，由 typecheck 把关（见第 7 节）。

## 2. SEO 审计复现（scripts/seo-audit.mjs）

生产（部署后）：

```bash
node scripts/seo-audit.mjs https://reeltranscript.com operations/seo/2026-12-09-production-audit.csv
```

预览：

```bash
npm run build && npm run start
node scripts/seo-audit.mjs http://127.0.0.1:3000 operations/seo/2026-12-09-preview-audit.csv
```

> 预览环境注意：审计按 origin 计算 canonical，而页面 canonical 固定指向生产域名，本地审计会对 `/reeltranscript` 报 `CANONICAL_MISMATCH`——这是环境差异，不是页面缺陷；canonical 正确性以生产 origin 审计为准。

`/reeltranscript` 预期审计行（kind=sitemap）：

| 字段 | 预期 | 依据 |
| --- | --- | --- |
| status | 200 | App Router 静态路由（page.tsx 存在） |
| indexable | true | 页面无 noindex；未列入 SITEMAP_EXCLUDE（当前为空集） |
| in_sitemap | true | guideEntries 含 `${SITE.url}/reeltranscript`（monthly, priority 0.6） |
| title | 恰 1 条 | metadata.title = "reeltranscript — Turn Reels and TikToks Into Text"（49 字符，<60；若根布局含 title 模板，以渲染结果为准） |
| h1_count | 1 | SeoLanding h1="reeltranscript" + h1Accent（组件渲染单 H1，以审计结果为准） |
| canonical | https://reeltranscript.com/reeltranscript | alternates.canonical = /reeltranscript |
| schema_types | SoftwareApplication、FAQPage | 见第 3 节 |
| issues | 空 | 生产 origin 下 |

## 3. JSON-LD 有效性

- 结构化数据含 `"@context": "https://schema.org"` 与 `@graph` 两个节点（`SoftwareApplication`、`FAQPage`），均带 `@type`；审计脚本对每个 ld+json 块做 `JSON.parse`，解析失败会标记 `INVALID_JSON_LD`，本页不存在该风险。
- 序列化走 `src/lib/json-ld.ts` 的 `safeJsonLd`（`JSON.stringify` 后把 `<` 替换为 `\u003c`），输出仍是合法 JSON，并避免 `</script>` 提前闭合。
- FAQPage 的 Question/Answer 与页面底部可见 FAQ 同源（同一 `FAQ` 数组渲染为可见文案），结构化数据不声明不可见内容；`offers.price = "0"` 与免费额度文案（每日 3 次、单次 5 分钟以内）一致。

## 4. 站内链接可达性（对照 src/app/sitemap.ts 与 next.config.ts）

| 链接 | 存在依据 |
| --- | --- |
| `/` | staticEntries（`/`，priority 1） |
| `/translate-tiktok-from-russian` | LAST_MODIFIED 明细（STATIC_ROUTES） |
| `/tiktok-transcript-with-timestamps` | HIGH_PRIORITY_ROUTES + LAST_MODIFIED |
| `/tiktok-script-extractor` | HIGH_PRIORITY_ROUTES |
| `/tiktok-translator` | HIGH_PRIORITY_ROUTES |
| `/tools/remove-timestamps-from-transcript` | LAUNCH_TOOLS |
| `/tools` | toolEntries |
| `/#pricing` | 首页定价锚点（首页文件不在读取范围，见第 7 节） |
| `/reeltranscript`（页面自引 + relatedHrefs） | guideEntries（本次新增） |

- 旧路径 `/reel-transcript` 已有 301 → `/instagram-transcript-generator`（next.config.ts），与新页 `/reeltranscript` 不冲突、不互相抢量。

## 5. 付费点与定价/结账未变更

- 首屏工具框即免费转写入口；教程三步每步之后均有两条出口链接：主页免费工具（`/`）与 `/translate-tiktok-from-russian`，与提纲的转化路径一致。
- 付费点仅为展示与链接：`PRICE.creditPack`、`PRICE.proMonthly` 只用于文案插值；唯一商业链接为 `/#pricing`。页面无结账表单、无 `/api/*` 调用、无任何 Creem 相关代码。
- 本次变更触碰的源码仅为 `src/app/reeltranscript/page.tsx` 与 `src/app/sitemap.ts`；`wrangler.jsonc`（`CREEM_MODE`、`CREEM_PRODUCT_*`）、`src/lib/site.ts`（PRICE 常量）与结账/升级组件均未改动——定价与 Creem 结账路径保持原状。

## 6. 必需检查归属

repository CI、typecheck、lint、test 由治理运行时/CI 执行并记录；本文仅提供静态证据与复现命令，不代为声明结果。

## 7. 观察项（不阻塞验收）

1. `src/app/sitemap.ts` 中 `/reeltranscript` 的 `lastModified` 为 2026-12-01，与本变更发布日 2026-12-09 不一致；按该文件「仅记录可对应真实发布日期」的约定，建议后续小补丁改为 2026-12-09（超出本任务唯一可写路径 qa.md，未改动）。
2. `/#pricing` 的锚点目标位于首页；首页文件不在本次读取范围且本次无改动，建议预览时点检一次锚点滚动。
3. SeoLanding props 与 `text-irislight` 主题类依赖既有组件/主题，由 typecheck/build 与预览覆盖；若 typecheck 失败，需回到页面任务修复（本任务仅可写 qa.md）。
