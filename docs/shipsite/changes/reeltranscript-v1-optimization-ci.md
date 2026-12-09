# CI 校验汇总与合并准备 — ReelTranscript 第一版优化（chg-638b584dcd384b9cb80a-v1）

- 任务：task_47120fe6f6d843cf8fa4 — CI 校验汇总与合并准备
- 目标分支：`main`
- pinned base（本任务快照）：`5f697f6e2ad5`（change 分支 `shipsite/change-chg-638b584dcd384b9cb80a-v1-on-a3852ecd`）
- 本任务写入范围：仅本文件。docs-only，不改动任何源码，不执行生产部署。

## 1. CI 校验（由运行时/仓库 CI 执行并留档，本文件不自报结论）

Required checks（合并到 `main` 前必须全部通过）：

| Check | 本地等价命令 |
| --- | --- |
| typecheck | `npm run typecheck` |
| lint | `npm run lint` |
| test | `npm run test`（node `tsx --test` + vitest） |
| build | `npm run build`（`next build --webpack`） |

- 一键等价：`npm run check`（见 `package.json`，顺序 typecheck → lint → test → build）。
- **合并门禁**：以上四项在目标分支上全绿后，方可合并到 `main`。通过与否以流水线记录为准，本文档不代报结果。
- 若任一 check 失败：修复后重跑全部四项，不得跳项合并。

## 2. 变更文件清单（静态记录汇总）

本 change（ReelTranscript 第一版优化：转化追踪、SEO 基础与关键页强化）按任务集成日志与 QA 记录（`docs/shipsite/changes/reeltranscript-v1-optimization-qa.md`）汇总如下；逐文件精确 diff 以运行时对 change 基线的集成 diff 记录为准。

| 任务分支 | 提交 | 记录 |
| --- | --- | --- |
| `shipsite/task-4b9cb80a-4feaa56f-a2` | `94f94693bf6d` | 1 个文件、2 处编辑（实现补丁） |
| `shipsite/task-4b9cb80a-42999327-a2` | `44a6e4fb2d00`（集成 commit） | 实现补丁集成 |
| `shipsite/task-4b9cb80a-4ccc953c-a2` | `490e85fc6511` | 1 个文件、0 处编辑（QA 记录 `reeltranscript-v1-optimization-qa.md`） |

涉及的改动面（依据 QA 记录核查与集成日志）：

- 转化追踪：GA4 三个关键事件（`transcript_submit` / `transcription_completed` / `result_copy`·`result_download`）的上报点位与 gtag 队列/补发链路（`src/lib/analytics.ts` 与工具组件）。
- 站点地图：`src/app/sitemap.ts` 覆盖补全（公开内容页收录、每条 URL 带真实 lastmod、管理类路径不收录）。
- 管理路径保护：`/admin/feedback` 页面与 API 的访问门禁（匿名访问按验收口径返回 404/受保护响应）。
- `/batch` 页标题：替换占位文案为与批量转写用途一致的标题。
- 首页强化：首页内容与 FAQ 强化 tiktok transcript generator 相关词，互链 `/tools`、`/use-cases`、`/blog`；未新建重复页、未删除页面。
- 配套文档：`docs/shipsite/changes/reeltranscript-v1-optimization-qa.md`（全工具回归 QA 与转化事件验证记录，含 ⏳ 待预览实测回填项）。

## 3. 部署注意事项

1. **wrangler d1 无需迁移**：本 change 未新增 `migrations/` 文件，不涉及 D1 schema 变更；部署前无需执行 `wrangler d1 migrations apply`。（如与无关变更合并进同一发布，则以整体 diff 中实际新增的 migration 文件为准。）
2. **无新增 secrets / wrangler vars**：`wrangler.jsonc` 的 secrets 清单与 `vars` 本 change 未改动；`NEXT_PUBLIC_BUILD_ENV=production`、`NEXT_PUBLIC_GA_ID` 等保持原值。
3. **GA4 取证的构建前提**：分析标签仅在 `NEXT_PUBLIC_BUILD_ENV=production` 构建中注入（`deploy`/`upload` 脚本已导出该变量；`npm run preview` 有意不带）。因此「GA4 网络层收到事件」的验收需在生产构建的预览或上线后生产环境观察；第一方镜像链路 `POST /api/_site/events`（写入 D1 `shipsite_events`）不受该门控，可作任意构建下的对账证据。
4. **Cookie 同意门控**：GA4 gtag 事件受 `rt_cookie_consent` 同意状态门控（未同意时事件仅进本地 pending 队列），实测前需在浏览器点「Accept all」或预置 `localStorage.setItem('rt_cookie_consent', 'accepted')`。
5. **合并与部署顺序**：required checks 全绿 → 合并 PR 到 `main` → （部署由平台/部署侧另行执行，本任务不执行生产部署）→ 部署后按 QA 记录 §2/§3 与 conversion-seo-hardening runbook 回填预览/线上实测证据。
6. **回滚方式**：本 change 为修复与内容强化（不删页面、不改既有功能），如上线后异常，revert 合并 commit 并重新部署即可，无数据迁移需要回滚。

## 4. 合并前确认清单

- [ ] required checks：typecheck / lint / test / build 在本分支全绿（以流水线记录为准）
- [ ] change 分支已完整集成全部任务分支（本 change 集成记录见 owner 日志：`fc6d58248fa0`、`44a6e4fb2d00`、`5f697f6e2ad5`）
- [ ] QA 记录中「⏳ 待预览实测」项已在预览环境执行并回填（四工具回归、GA4 三事件取证、sitemap 覆盖与 lastmod）
- [ ] 变更 diff 无越界：不删页面、不改定价/结账行为（`wrangler.jsonc` 产品 ID 与 `PRICE` 常量未变）
- [ ] 部署侧知悉 §3 各项（无需 D1 迁移、无新 secrets、GA4 生产构建前提）

## 5. 范围声明

本任务 docs-only：仅新增本文件。合并、CI 执行、预览与生产部署均由确定性运行时与平台/部署侧执行并留档；本文件不自证任何 check 的通过结论，也不执行生产部署。
