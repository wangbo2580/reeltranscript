# Release 记录 · strat-2026-12-01-dda18c2d（/reeltranscript guide 页 + sitemap 挂载）

- 变更对象：`src/app/reeltranscript/page.tsx`（新增 guide 页）+ `src/app/sitemap.ts`（挂载 `/reeltranscript`）。
- 集成基线：change 分支 `shipsite/change-chg-9057a12abea6430ca29a-v1`，pinned base `8606c23b445d`。
- QA 静态审查：见同目录 `qa.md`（通过）。自动化检查（build / preview-deployment）由流水线执行并留档，本文件不自证结论。

## 1. 预览部署

- 预览方式：`opennextjs-cloudflare preview`（`npm run preview`），由确定性流水线执行 required check `preview-deployment`；本文件不代替其留档。
- 预览验证点（供主人确认时核对）：
  - 预览环境 `/reeltranscript/` 返回 200，页面 H1/title/meta/canonical 对准 `reeltranscript`。
  - 预览环境 `/sitemap.xml` 包含 `<loc>…/reeltranscript</loc>`（lastModified 2026-12-01）。
  - 页内 CTA（粘贴链接即转写）、内链 `/tiktok-transcript-with-timestamps`、`/tiktok-script-extractor`、`/tools`、首页可达。
- 状态：预览提交给主人确认中。**尚未收到主人批准。**

## 2. 上线门禁（未解除）

按 change 验收第 4 条与本任务验收：

1. 预览环境可访问 `/reeltranscript/` 并提交主人确认 —— 待主人反馈。
2. 主人文档化批准记录存在于本文件（见第 3 节）之后，才执行合并到 `main` 与生产部署。
3. 合并并部署后验证线上 `/reeltranscript/` 返回 200 且 `https://reeltranscript.com/sitemap.xml` 含该 URL。

**在主人批准写入本文件之前，不合并、不上生产。**

## 3. 主人批准记录

（待填 —— 收到主人明确批准后在此追加：批准时间、批准渠道、批准人、批准内容范围。）

- 状态：**pending**

## 4. 发布执行记录

（待填 —— 批准后在此记录：合并 commit、`npm run deploy` / `opennextjs-cloudflare deploy` 执行结果、线上 `/reeltranscript/` 200 验证、`/sitemap.xml` 含该 URL 验证。）

## 5. 范围声明

本任务仅新增/维护本 `release.md`；不改动任何页面、`sitemap.ts`、`wrangler.jsonc` 或整站代码。站点改动全部由前序任务完成（内容补丁 `3b8531cab9cd`、QA 记录 `9eeaca86e231`）。
