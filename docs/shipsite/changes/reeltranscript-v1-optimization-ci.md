# ReelTranscript 第一版优化 — CI 校验汇总与合并准备

| 项 | 值 |
| --- | --- |
| 变更 | ReelTranscript 第一版优化：转化追踪、SEO 基础与关键页强化 |
| 任务 | task_47120fe6f6d843cf8fa4 — CI 校验汇总与合并准备（run #1） |
| 汇总基准提交 | 897b4a35667d1aadee48a42e7c3bcf9c632e69e9（集成分支顶部） |
| 集成分支 | shipsite/change-chg-638b584dcd384b9cb80a-v1 |
| 目标分支 | main |
| 记录日期 | 2026-11-28 |
| 同变更配套文档 | [reeltranscript-v1-optimization-qa.md](reeltranscript-v1-optimization-qa.md)（全工具回归 QA 与转化事件验收记录） |

本文档回答合并前三件事：需要哪些 CI 检查（§3）、变更包含哪些文件（§2）、部署要注意什么（§4）。CI 结果由流水线执行并记录，本文档不代填；合并与生产部署不由本任务执行（§0、§5）。

## 0. 诚实边界

1. typecheck / lint / test / build 四项必需检查由仓库 CI 与运行流水线执行并另行记录；本文档只定义检查集合与合并门槛，§3 状态列留待流水线结果回填，本文档不自行宣称任何检查通过。
2. 合并（merge 到 main）与生产部署（`npm run deploy`）均不在本任务范围内执行。
3. 本次只读上下文仅包含 package.json、next.config.ts、wrangler.jsonc、tsconfig.json、README.md 与 docs/shipsite/changes/ 下的 QA 文档，未包含 src/ 源码与 git 历史；因此 §2 的文件清单是按集成记录与 QA 静态核查重建的，权威清单以 §2.3 的 git 命令输出为准。
4. 本文档为纯 Markdown：不进入 typecheck（tsconfig 仅含 **/*.ts / **/*.tsx）、lint（eslint src）与测试范围，不会因新增本文档引入检查失败。

## 1. 变更分支与集成记录

| # | 任务分支 | 集成提交 | 来源提交 / 补丁 | 内容（按可见记录） |
| --- | --- | --- | --- | --- |
| 1 | shipsite/task-4b9cb80a-4feaa56f-a1 | aaa8e9226319 | 本次可见对话未含其补丁记录 | 变更实现的一部分；细节以 `git log` 为准 |
| 2 | shipsite/task-4b9cb80a-42999327-a1 | efcfd354502f | b400efef3688（6 个文件、9 处编辑，Cangjie） | 变更主实现补丁：转化追踪、SEO 基础、关键页强化 |
| 3 | shipsite/task-4b9cb80a-4ccc953c-a1 | 897b4a35667d | 7034903c825f（1 个文件，Houyi） | QA 验收记录：docs/shipsite/changes/reeltranscript-v1-optimization-qa.md |

集成分支顶部即 897b4a35667d（本任务汇总基准）。

## 2. 变更文件清单

### 2.1 已确认的文档新增（有提交记录佐证）

| 文件 | 证据 |
| --- | --- |
| docs/shipsite/changes/reeltranscript-v1-optimization-qa.md | 集成记录 #3：1 个文件补丁（7034903c825f） |
| docs/shipsite/changes/reeltranscript-v1-optimization-ci.md | 本任务交付，本次新增 |

### 2.2 实现涉及文件（按 QA 静态核查重建）

下表是 QA 文档做过静态核查、与本变更验收直接相关的功能面与文件；其中哪些确为本次修改（而非此前已存在），以 §2.3 git 输出为准后回填「本次修改」列。

| 功能面 | 涉及文件 | QA 证据 | 本次修改（待 diff 确认） |
| --- | --- | --- | --- |
| /batch 标题与用途一致 | src/app/batch/page.tsx | QA §5：占位文案已移除 | 待确认 |
| sitemap lastmod 全覆盖与排除策略 | src/app/sitemap.ts、src/lib/seo-pages.ts（STATIC_ROUTES） | QA §3.1 第 1、2 条 | 待确认 |
| robots 抓取策略 | src/app/robots.ts | QA §3.1 第 4 条 | 待确认 |
| GA4 事件出口与同意前队列 | src/lib/analytics.ts（trackEvent / trackResultCopyOrDownload） | QA §2.1 第 4 条 | 待确认 |
| 提交转写 / 转写成功事件 | src/components/TranscribeTool.tsx | QA §2.2 | 待确认 |
| 复制 / 下载结果事件 | src/components/TranscriptBody.tsx、TranslationPanel.tsx、TranscriptCleanupTool.tsx、SubtitleShiftTool.tsx、SubtitleMergeTool.tsx | QA §2.2 | 待确认 |
| /admin/feedback 数据层保护 | src/app/admin/feedback/page.tsx、src/app/api/admin/feedback/route.ts | QA §4（页面级 404 为 F2 后续建议，本变更未实现） | 待确认 |
| 首页关键词与 FAQ 强化 | home-faq-extras.ts（QA 引用名）及 Hero / FAQ 相关文件 | QA §3.1 第 5 条 | 待确认 |
| 配置引用 | next.config.ts（CSP、redirects）、wrangler.jsonc（NEXT_PUBLIC_GA_ID） | 本运行快照 + QA §2.1 第 3 条 | 待确认 |

### 2.3 权威清单生成命令（合并执行人运行并回填）

```bash
git fetch origin main
MB=$(git merge-base origin/main 897b4a35667d)
git diff --name-status "$MB"..897b4a35667d
git log --oneline "$MB"..897b4a35667d
```

把 `--name-status` 输出对照 §2.2 逐行确认后，本节即为合并说明中的变更清单权威来源。

## 3. CI 必需检查与合并门槛

`npm run check` 与四项必需检查一一对应（package.json：check = typecheck && lint && test && build）：

| 必需检查 | 命令 | 覆盖范围 | 状态（由 CI 记录回填） |
| --- | --- | --- | --- |
| typecheck | `npm run typecheck`（tsc --noEmit --incremental false） | 全仓 TS/TSX；测试文件与 vitest.config.ts 按 tsconfig exclude 不进 typecheck | 待流水线记录 |
| lint | `npm run lint`（eslint src --no-cache） | src/ | 待流水线记录 |
| test | `npm run test`（tsx --test tests/*.test.ts + vitest run） | node:test 用例 + vitest 用例（QA §6 列举 api/billing/reconcile、api/translate、api/transcribe、api/library/[id]/translation 等路由测试） | 待流水线记录 |
| build | `npm run build`（next build --webpack） | 生产构建；experimental.cpus=1 单核以适配低内存发布主机 | 待流水线记录 |

合并门槛：

1. 四项检查在集成分支 shipsite/change-chg-638b584dcd384b9cb80a-v1（基准 897b4a35667d）对目标 main 全部通过，且以 CI / 流水线记录为准；
2. 全部通过前不执行合并；任一失败先修复重跑，不绕过、不降级门槛。

## 4. 部署注意事项（合并后适用；本任务不执行生产部署）

1. **D1：本变更无需迁移。** 本次改动不含任何 schema 变更，部署前不需要执行 `npx wrangler d1 migrations apply reeltranscript --remote`。wrangler.jsonc 内的迁移注释属通用首次部署提醒，不是本变更的要求（某环境若从未初始化，仍按 README 首次部署流程一次性执行历史迁移，与本变更无关）。
2. **Secrets：无新增。** 本次快照未见本变更扩展 wrangler.jsonc 的 secrets.required（以 §2.3 diff 复核）；GA4 使用的 NEXT_PUBLIC_GA_ID=G-GKT8HWPBPM 是公开 var，非 secret。
3. **GA4 生效条件（运营须知）。** 事件仅对在 Cookie 横幅点击 Accept all 的访客上报（同意门控 + 队列补发，QA §2.1/§2.3）；预览或线上验证三个关键事件前必须先同意 Cookie，否则按设计不发事件，不要误判为漏埋点。
4. **CSP 已就绪。** next.config.ts 的 script-src 已含 https://www.googletagmanager.com，connect-src 已含 https://www.google-analytics.com 与 https://region1.google-analytics.com；GA4 脚本加载与 g/collect 上报不会被拦截，无需额外边缘配置。
5. **部署命令与责任边界。** 本任务不执行生产部署；合并后由 Owner 择机执行 `npm run deploy`（opennextjs-cloudflare build + deploy）到 Cloudflare Workers，预览环境用 `npm run preview`。
6. **其他基础设施无变更。** R2 UPLOADS、IMAGES、ASSETS、WORKER_SELF_REFERENCE、routes 均维持现状（以 §2.3 diff 复核）。
7. **回滚路径。** 因无 D1 / R2 / Secret 变更，回滚仅需回退 Worker 代码版本（重新部署上一版本或使用 wrangler 版本回滚），无数据回滚步骤。
8. **上线后首查。** 部署后优先确认：/sitemap.xml 可访问且每条 URL 带 lastmod；/batch 标题为新文案；GA4 DebugView 收到三个关键事件（需先同意 Cookie）。

## 5. 合并前检查单

| # | 事项 | 负责方 | 状态 |
| --- | --- | --- | --- |
| 1 | §3 四项必需检查在集成分支对 main 全绿，结果回填 §3 | CI / 运行流水线 | 待执行 |
| 2 | 运行 §2.3 命令，生成权威变更文件清单并回填 §2.2「本次修改」列 | 合并执行人 | 待执行 |
| 3 | QA 文档 §7.2 运行时验收项（四工具端到端、GA4 三事件实测、sitemap 全量复核）及 §7.3 发现（F1 Instagram 索引策略、F2 /admin/feedback 页面级 404、F3 事件名确认）由 Owner 决策：合并前闭环，或明确接受带险合并 | Owner / QA 执行人 | 待决策 |
| 4 | 确认合并方式与时机（普通 merge / squash，按平台惯例） | Owner | 待决策 |
| 5 | 生产部署不随合并自动执行，另行择机（§4） | Owner | 待执行 |

## 6. 结论

- 合并就绪定义 = §3 四项检查全绿（以 CI 记录为准）+ §5 检查单完成。
- 部署要点一句话：无迁移、无新 secret、无基础设施变更；GA4 依赖访客同意与既有 CSP 放行；生产部署另行执行。
- 变更整体验收（GA4 实测、四工具回归、sitemap 复核）的剩余运行时项独立记录在 QA 文档 §7.2，与本 CI 汇总任务互不阻塞，但均需在变更关闭前按 Owner 决策处理。

—— 记录完 ——
