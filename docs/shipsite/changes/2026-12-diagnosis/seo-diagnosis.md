# SEO 诊断 — 抓取、站点地图与内链可达性（2026-12）

- Change：站点问题诊断与第一版优化补缺
- Task：`task_9de8a0ebf1094fba8301`「修复抓取、站点地图与内链可达性」
- 核验基线：pinned base `7fabc7995564`（当前 main HEAD）
- 复核对象：`src/app/robots.ts`、`src/app/sitemap.ts`、`src/lib/seo-pages.ts`、`src/lib/site.ts`、`src/lib/search-intents.ts`、`src/components/layout/Header.tsx`、`src/components/layout/Footer.tsx`、`src/lib/canonical-host.ts`、`next.config.ts`、`scripts/seo-audit.mjs`、`scripts/indexnow.mjs`、`public/llms.txt`、`operations/seo/**` 与 `docs/shipsite/changes/**` 既有 QA 记录
- 本任务写入：`src/app/sitemap.ts`（两处修复）+ 本文件。robots、Header、Footer、next.config、seo-pages 复核后无需改动，未越界。
- 归属声明：`typecheck` / `lint` 等 required check 与构建、部署、线上抓取由确定性运行时执行并留档，本文件不自证其结论；标注「待线上复验」的项不得视为通过。

## 1. 修复前证据（pinned base 静态复核）

### 1.1 robots.ts — 通过，无缺陷

`rules` 仅 `disallow: ["/api/", "/files/"]`，`allow: "/"`；workspace 与支付回执页（/account、/pro/success、/batch、/library、/admin/feedback）不在禁抓清单，抓取器可读到页面自身的 noindex meta——这正是 2026-08 审计（`operations/seo/2026-08-01-technical-seo-audit.md` 交付物 3）确立的正确策略。sitemap 指针指向 `${SITE.url}/sitemap.xml`。**未改动。**

### 1.2 sitemap — 两处真实缺陷（已修复，见 §3）

覆盖面核对（修复前）：STATIC_ROUTES（首页、12 个 TikTok/翻译/时间戳/对比/Instagram/API 落地页、use-cases 及全部 slug、博客及 3 篇博文、6 个法律页）、toolEntries（/tools + 16 个工具页）、guideEntries（/reeltranscript、/guides/real-tiktok-transcript、/guides/reel-transcript、/guides/translate-tiktok-from-russian 俄译门控）、显式工具落地页（/tiktok-transcript-generator、/tiktok-video-transcript-generator、/tiktok-script-generator、/tiktok-transcript-extractor、/tiktok-video-to-text-converter）——SEO_CARDS 引用的每个 href 均有对应条目，无遗漏。

缺陷（真实漏报/错报，非统计窗口）：

1. **noindex 页被列入 sitemap**：`PUBLIC_APP_ROUTES = ["/batch", "/library"]` 进入 sitemap，但两页 metadata 均声明 noindex——/batch 为 `robots: { index: false, follow: false }`（`docs/shipsite/changes/conversion-seo-hardening-qa/qa-evidence.md` §5 Finding，源码级确认），/library 为 `robots: noindex, follow`（`docs/shipsite/changes/reeltranscript-v1-optimization-qa.md` §3.3）。与 sitemap.ts 自身注释「a noindex URL must never be sitemap-listed」直接矛盾；上线后 GSC 会对这两条 URL 报 *Submitted URL marked 'noindex'*，浪费抓取配额并污染收录统计。这是源码错误，不是「提交后未收录」的窗口期现象。
2. **/reeltranscript lastmod 失真**：sitemap 写 `2026-12-01`，该页实际发布于 2026-12-09（`docs/shipsite/changes/strat-2026-12-09-dda18c2d/qa.md` 观察项 1 已记录此差异），违反文件内「日期必须对应真实发布、不得猜测」的约定。

### 1.3 Header/Footer 内链 — 通过，无断链

逐条核对（目标路由的存在依据均为 sitemap 条目 / STATIC_ROUTES / LAUNCH_TOOLS / FOOTER_LEGAL / USE_CASES 映射）：

- Header `NAV`：/tiktok-subtitle-downloader、/tiktok-translator、/tiktok-script-extractor、/batch、/use-cases、/library、/blog、/#pricing——全部为真实路由或首页锚点；/batch、/library 虽是 noindex 工作台页，页面本身存在且可达（登录后），不是断链，保留入口正确。
- Footer `FOOTER_GROWTH_LINKS`（36 条）：全部 SEO 落地页、6 个 use-case slug、3 篇博文、16 个 /tools/* 工具页（逐一比对 `LAUNCH_TOOLS` 常量，一一对应）、/tools 枢纽——全部命中 sitemap/STATIC_ROUTES。
- Footer `FOOTER_LEGAL` 6 条与 STATIC_ROUTES 法律页一致。
- Footer「Explore ReelTranscript」区 4 条硬编码链接（/、/tools、/use-cases、/blog）均存在。

未发现指向不存在路由的内链。use-case slug 的最终渲染级确认归入上线后 `seo-audit` 全量巡检。

### 1.4 canonical — 通过，无缺陷

- `canonical-host.ts`：`www` / workers.dev 与 apex http 一律 308 到 `https://reeltranscript.com`（canonical host），回归测试既有约定。
- `next.config.ts` redirects 11 条旧别名（/tiktok-to-text 等）均为 permanent，与 `scripts/seo-audit.mjs` 的 redirect 清单一致，线上 CSV（`operations/seo/2026-08-01-production-route-audit.csv`）实测 10/10 返回 308。
- 各落地页 `alternates.canonical` 自指（本仓库历次 QA 均已核验），与 CANONICAL_HOST 一致。**未改动。**

### 1.5 统计窗口与真实漏报的区分

| 现象 | 判定 | 依据 |
| --- | --- | --- |
| GSC「已提交 vs 已收录」差值大 | 统计窗口为主 | sitemap 从 2026-08 的 17 条扩到当前约 60 条，抓取/收录统计天然滞后部署数天至数周 |
| /batch、/library 报 *Submitted URL marked 'noindex'* | **真实缺陷** | 页面 metadata 与 sitemap 条目源码级矛盾，任何统计窗口都无法解释 |
| /reeltranscript lastmod 与发布日不符 | **真实缺陷（元数据）** | strat-2026-12-09 记录在案 |
| 新工具页（generator/script-generator 等）排名/点击为 0 | 待观察，暂不判漏报 | 页面 2026-12 下旬才上线，处于索引窗口内；GSC 数据滞后 |

## 2. 尚未证实的原因（如实记录，不判通过）

1. 本代理无网络与构建工具，无法请求线上或预览 URL，以下页面的源码不在本次快照内，其真实存在性（非 404）**未经证实**：`/guides/reel-transcript`、`/guides/real-tiktok-transcript`、`/tiktok-transcript-generator`、`/tiktok-script-generator`、`/tiktok-video-transcript-generator`、`/tiktok-transcript-extractor`、`/tiktok-video-to-text-converter`、全部 use-case slug 页。它们在仓库文件索引与历次 QA/上线记录中有佐证，但不能凭此判「sitemap 无 404 项」通过——须按 §4 在预览/线上用 seo-audit 全量验证后再下结论。
2. `/batch`、`/library` 是否应改为可索引（方案①）属产品决策，超出本任务范围；本任务按工作台页既有 noindex 定位选择方案②（移出 sitemap）。
3. `public/llms.txt` 未列出 2026-12 新增工具页与 guides（该文件只读、不在本任务可写范围）：仅影响 LLM 引擎可达性，不影响抓取/收录验收，记为遗留观察。

## 3. 方案与实际修复

| # | 缺陷 | 方案 | 实际修复（`src/app/sitemap.ts`） |
| --- | --- | --- | --- |
| 1 | noindex 页入 sitemap | 移除 /batch、/library 条目（方案②：与 /account、/pro/success 同类，noindex URL 永不入图），删除 `PUBLIC_APP_ROUTES` / `APP_ROUTE_LAST_MODIFIED` / `appEntries` | ✅ 已改；注释记录原因与诊断文档指引 |
| 2 | /reeltranscript lastmod 失真 | 改为可追溯的真实发布日 2026-12-09 并注明出处 | ✅ 已改 |
| 3 | robots / 内链 / canonical | 复核通过 | 无改动（保留现状即正确） |

修复后 sitemap 仅含可索引页：每条 URL 仍有 lastmod（缺项回退 `TRACEABLE_FALLBACK_DATE` 的政策不变）、无 noindex 条目、无重复（generator 路由的防重过滤保留）。

## 4. 前后验证（复现命令；由运行时/部署侧执行并回填）

修复前（base 7fabc7995564 线上，如已部署）预期可见：

```bash
curl -s https://reeltranscript.com/sitemap.xml | grep -E '/batch|/library'
# 预期（修复前）：两条 <loc> 存在，但两页渲染 noindex → GSC 报 Submitted URL marked 'noindex'
```

修复后（合并部署后执行）：

```bash
# 4.1 sitemap 不再含 noindex 页
curl -s https://reeltranscript.com/sitemap.xml | grep -E '<loc>[^<]*(/batch|/library|/account|/pro/success|/admin)'
# 预期：无输出

# 4.2 全量审计：状态码 / canonical / robots / JSON-LD / 死链
node scripts/seo-audit.mjs https://reeltranscript.com operations/seo/2026-12-diagnosis-production-audit.csv
# 预期：sitemap 每条 status=200、indexable=true、canonical 自指、issues 为空；
#       不应再出现 NOINDEX_IN_SITEMAP；本代理无法代跑，结果以运行时留档为准

# 4.3 robots 不阻断关键页
curl -s https://reeltranscript.com/robots.txt
# 预期：仅 Disallow: /api/ 与 /files/，Sitemap: https://reeltranscript.com/sitemap.xml

# 4.4 /reeltranscript lastmod
curl -s https://reeltranscript.com/sitemap.xml | grep -A1 '<loc>https://reeltranscript.com/reeltranscript</loc>'
# 预期：lastmod 2026-12-09

# 4.5 Header/Footer 内链抽检：NAV + FOOTER_GROWTH_LINKS 逐条 curl 状态码
# 预期：全部 200 或既有 308 重定向到 200 目标；/batch、/library 为 noindex 页但页面可达
```

预览环境注意：seo-audit 按 origin 计算 canonical，预览域名下会报 `CANONICAL_MISMATCH`——这是环境差异非缺陷，canonical 判定以生产 origin 审计为准。

## 5. 验收映射

| 任务验收 | 判定 | 留证 |
| --- | --- | --- |
| sitemap 覆盖全部关键可索引页且无 404 项 | 覆盖性静态通过（SEO_CARDS/工具/guides/legal 全有条目）；「无 404」待 §4.2 线上复验后判 | §1.2、§3、§4.2 |
| robots 不阻断关键页抓取 | 静态通过 | §1.1、§4.3 |
| Header/Footer 与落地页内链无断链，canonical 指向正确 | 静态通过；渲染级抽检待线上 | §1.3、§1.4、§4.5 |

## 6. 遗留观察（不阻塞本任务验收）

1. `public/llms.txt` 补列 2026-12 新工具页与 guides——需单独任务（本文件只读不可写）。
2. `/tiktok-script-generator` 等未落日志页仍取 `TRACEABLE_FALLBACK_DATE`，实际上线日志落档后按仓库流程回填真实日期。
3. use-case slug 页的渲染级可达性由 §4.2 全量审计覆盖。
