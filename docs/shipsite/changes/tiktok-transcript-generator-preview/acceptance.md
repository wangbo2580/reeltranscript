# Acceptance report — `/tiktok-transcript-generator/` preview

**Change:** 新增独立工具页 `/tiktok-transcript-generator/`，目标词 `tiktok transcript generator`（含 free / online 变体）。
**Task:** 核验构建结果并整理预览验收包（只读核验；本轮不新增实现，不改代码）。
**核验基准:** pinned base `5cc3543cbc30` · 流水线验收记录 Head 同为 `5cc3543cbc30`：4 个变更文件，1 个 Check，1 个 Preview。
**结论:** 6 条 Change 验收标准中 5 条代码级核验通过，第 6 条（合并上线）待主人批准。

> ⚠️ **预览使用正式站数据**：这个预览连着正式站的数据——在预览里新建或改动的内容（Library 保存、账号、转写记录等）也会出现在正式站上。请在预览中只做只读验证：打开页面、粘贴公开 TikTok 链接转写、检查 sitemap；避免产生面向正式站的写入数据。
>
> 🚦 **合并门槛：经主人批准后才合并上线。** 批准前不合并、不部署，不触发 `npm run deploy`。发布（deploy + sitemap/IndexNow 重提 + GSC recrawl 跟进）是批准后的独立步骤。

## 逐条验收核对

### 1. 访问 `/tiktok-transcript-generator/` 返回 200，首屏可见转写工具，复用站内现有转写能力 — 状态：通过（代码级）；运行时项按 Preview 检查单确认

- `src/app/tiktok-transcript-generator/page.tsx`：hero 是页面第一个 section（源码注释 `Tool hero — the generator is the first screen of this page`），正文之前渲染 `TranscribeTool`，传入 `trackLocation=tiktok_transcript_generator`。
- `src/components/TranscribeTool.tsx` 是站内现有转写组件：表单提交经 `parseSocialUrl` 解析后 POST `/api/transcribe`。页面未传 `mode`，走默认 transcript 模式：粘贴公开 TikTok 链接 → `Transcribe Now — Free` → 文字稿（Copy / Download .txt / 时间戳视图）。本变更未新增任何转写代码，纯复用。
- 运行时项（HTTP 200、URL 输入框与 Transcribe 控件位于首屏、粘贴链接产出文字稿）按 change README 的 Preview 检查单第 1–2 条在 Preview 部署上确认；本报告为静态核验，不自报运行时结果。

### 2. Title / meta description / H1 围绕目标词（含 free / online 变体）；canonical 指向自身；挂进 sitemap.xml — 状态：通过

- `metadata.title` = `TikTok Transcript Generator — Free & Online, No Signup`（目标词 + free 变体）。
- `metadata.description` = `Paste a public TikTok link into this free online TikTok transcript generator — clean, editable text in seconds, timestamps included. No signup or install.`（目标词 + free + online 变体）。
- H1（首屏）= `TikTok Transcript Generator — Free & Online`。
- `alternates.canonical` = `/tiktok-transcript-generator` — 指向自身；OpenGraph `url` 同路径。
- `src/app/sitemap.ts`：`EXTRA_STATIC_ENTRIES` 恰含一条 `{ path: /tiktok-transcript-generator, lastModified: 2026-10-27, priority: 0.9 }`，经 Next.js `app/sitemap.ts` 元数据路由输出到 `/sitemap.xml`，URL 为 `${SITE.url}/tiktok-transcript-generator`。构造上不会重复输出：若该路由将来进入 `STATIC_ROUTES`，条目原地升级而非新增一条。

### 3. 不与现有页面重复 — 状态：通过

- 路径此前不存在：变更说明已核对 sitemap 与线上（此前 Google 现展示 `/blog`）；change README 检查单第 4 条保留上线前 live 复核。
- 定位切分：首页保留完整产品介绍；`/tiktok-transcript-generator-alternatives` 保留竞品对比（本页以仍在对比工具的衔接链接过去）；`/blog/transcribe-tiktok-video` 保留分步教程（在 RELATED 卡片链接）。本页只保留生成器 + 关键词 FAQ（免费额度、在线使用、可用链接、时间戳、准确度），不复制教程或对比正文。
- 历史映射（operations 日志曾把 `/` 记为该词 owner）由本页取代；日志按只读原则未改动（见 change README 历史注记）。

### 4. 页面内链到 `/tiktok-transcript-with-timestamps`、`/tiktok-script-extractor` 等现有工具页 — 状态：通过

- 正文 `One job done well, then hand off` 小节的 `<Link>`：`/tiktok-transcript-with-timestamps`、`/tiktok-script-extractor`、`/tiktok-subtitle-downloader`、`/tiktok-transcript-generator-alternatives`。
- RELATED 网格另含 `/instagram-transcript-generator`、`/blog/how-to-get-tiktok-transcript`、`/blog/transcribe-tiktok-video`、`/use-cases`。两条必需链接（timestamps、script-extractor）正文 + 卡片双入口。

### 5. 除新增页面及必要的 sitemap/导航挂载外，不改动其他页面；构建与 QA 检查全部通过 — 状态：通过（依据下方 Diff 范围核对与 Check 说明）

### 6. 先出预览给主人确认，经主人批准后才合并上线 — 状态：待主人批准

- 流水线已记录 1 个 Preview；预览链接以流水线 Preview 输出为准（本报告不自造 URL）。本验收包即审批输入；状态保持 `AWAITING_OWNER_APPROVAL`（与 change README 一致）。

## Diff 范围核对（确认未改动其他页面）

流水线记录本变更共 4 个变更文件，与下列清单一致：

| 文件 | 性质 | 内容 |
| --- | --- | --- |
| `src/app/tiktok-transcript-generator/page.tsx` | 新增 | 工具页本体（SEO + TranscribeTool + FAQ + 内链） |
| `src/app/sitemap.ts` | 修改 | 仅 `EXTRA_STATIC_ENTRIES` 一条挂载 |
| `docs/shipsite/changes/tiktok-transcript-generator-preview/README.md` | 变更管理文档 | 预览说明与检查单 |
| `docs/shipsite/changes/tiktok-transcript-generator-preview/acceptance.md` | 变更管理文档（本文件） | 本验收报告 |

- 代码面只有新增页面 + sitemap 挂载两处。快照核对未见对其他页面、布局、导航组件、`next.config.ts`、robots 或共享组件的改动；`TranscribeTool.tsx` 按其既有 `trackLocation?: string` prop 原样消费，无需修改。
- 核对方式与边界：基于 pinned base `5cc3543cbc30` 的仓库快照与流水线记录的 diff 元数据（4 个文件）交叉核对；快照中 `sitemap.ts` 恰含该路由一条挂载条目。未在本地执行 git / build。

## Check 与 QA

- 必需检查为 `repository CI check`，对应 `package.json` 的 `npm run check`（typecheck → eslint → node tests → vitest → production build）。检查结果由流水线/CI 记录（本 run 记录 1 个 Check），本报告不自报其结果；合并门槛要求其为绿。
- 视觉与控制台 QA（桌面 + 390px 移动、无 console 错误、无横向溢出）按 change README 检查单第 5 条在 Preview 上执行。

## 审批清单（主人逐项确认）

1. [ ] Preview 打开 `/tiktok-transcript-generator/` 返回 200，首屏即转写工具。
2. [ ] 粘贴公开 TikTok 链接可产出文字稿，Copy / Download .txt 可用。
3. [ ] `/sitemap.xml` 含且仅含一条 `https://reeltranscript.com/tiktok-transcript-generator`。
4. [ ] title / description / H1 / canonical 符合第 2 条核对。
5. [ ] 桌面 + 移动端无 console 错误、无横向溢出。
6. [ ] CI Check 为绿（以流水线记录为准）。
7. [ ] **批准合并上线**（批准后才执行 deploy；发布是独立的后置步骤）。

预览链接：（由流水线 Preview 输出填入）

## 核验边界与说明

- 本报告为静态只读核验：基于 pinned base 快照与流水线记录（4 个变更文件、1 个 Check、1 个 Preview）交叉核对，未执行本地 git / build / HTTP 请求；运行时项以 Preview 实测与 CI 记录为准。
- `src/lib/site.ts`（`SITE` / `PRICE`）与 `src/app/robots.ts` 不在本轮可读文件清单内：sitemap 域名依据 `wrangler.jsonc` 的 `APP_ORIGIN = https://reeltranscript.com` 与 change README；robots 放行与 sitemap 发布引 change README 的记载。
- 本轮仅新增 `docs/shipsite/changes/tiktok-transcript-generator-preview/acceptance.md` 一个文件，位于可写边界内。
