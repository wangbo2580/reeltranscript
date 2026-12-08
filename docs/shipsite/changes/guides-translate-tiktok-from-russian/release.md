# Release 记录 — guides-translate-tiktok-from-russian（教程页 + sitemap 条目上线）

- 变更对象：`src/app/guides/translate-tiktok-from-russian/page.tsx`（新增教程页）+ `src/app/sitemap.ts`（挂载 `/guides/translate-tiktok-from-russian`）。
- 集成基线：change 分支 `shipsite/change-chg-f086abc05cde434189fa-v1`，pinned base `0bb2a47b9127`；实现提交 `56c5891dc29b`（任务分支 `shipsite/task-434189fa-40338b84-a1`）。
- 前情：旧分支 `shipsite/change-chg-65d7f14933e04e76bfe8-v2`（head `ad248a12`）因两次冲突、重试用尽被撤回；本稿按主人要求基于最新 main 重新落地，页面代码搬用旧分支已获预览认可的最终稿。
- 静态 QA：见同目录 `qa-evidence.md`（通过，静态层面）。本文件不自证 CI/部署结论。

## 1. 预览

- 预览由确定性流水线的 preview/部署检查执行并留档；本文件不代替其结论。
- 预览验证点（供主人核对）：`/guides/translate-tiktok-from-russian/` 200；title/H1/meta description/canonical 对准 `translate tiktok from russian`；5 步教程 + 5 条 FAQ 渲染；首屏 CTA 与正文共 3 处链接 `/translate-tiktok-from-russian`；`/sitemap.xml` 含该条目（monthly、priority 0.6、lastModified 2026-12-15）。

## 2. 上线门禁

1. 仓库 CI 与 `npm run check` 全绿 —— 由流水线执行并留档。
2. 预览就绪并经主人批准合并 —— 批准记录写入 §3。
3. 合并进 main 后执行生产部署，随后按 §4 复验线上 200 与 sitemap。

**主人文档化批准写入 §3 之前，不合并、不上生产。**

## 3. 主人批准记录

（待填 —— 收到主人明确批准后在此追加：批准时间、批准渠道、批准人、批准内容范围。）

- 状态：**pending**

## 4. 合并与线上复验记录

（待部署侧在合并与部署后回填：合并 commit、部署方式与结果、以下复验输出。）

```bash
# 4.1 线上页面状态码与 canonical
curl -sS -o /dev/null -w '%{http_code}\n' https://reeltranscript.com/guides/translate-tiktok-from-russian/
curl -sS https://reeltranscript.com/guides/translate-tiktok-from-russian/ | grep -o '<link rel="canonical" href="[^"]*"'
# 预期：200；canonical = https://reeltranscript.com/guides/translate-tiktok-from-russian

# 4.2 sitemap 条目与 lastModified
curl -sS https://reeltranscript.com/sitemap.xml | grep -A2 'guides/translate-tiktok-from-russian'
# 预期：<loc>https://reeltranscript.com/guides/translate-tiktok-from-russian</loc>，
#       lastmod 为实际上线日期（当前源码值 2026-12-15；若实际部署日期不同，
#       先以小补丁修正 sitemap.ts 的 GUIDE_LAUNCH_DATE 再部署，保持两处一致）
```

- 状态：**pending**

## 5. 范围声明

本任务 docs-only：仅新增本目录两份文档（`qa-evidence.md`、`release.md`），不改动任何页面、`sitemap.ts` 或整站代码。站点改动全部由实现任务提交 `56c5891dc29b` 完成；合并、部署与线上复验由确定性运行时执行并留档。
