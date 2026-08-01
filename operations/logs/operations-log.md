# ReelTranscript 运营日志

本文件采用追加式记录。新记录写在文件顶部，不删除旧事实；纠正历史记录时增加新的“更正”条目。

## 2026-08-01｜生产提交与部署更正

### 事实

- 用户在本轮后续消息中明确授权 commit 和 deploy；此前“未获部署授权”的记录因此被后续授权取代。
- `0006_operational_funnel.sql` 已在迁移前完成远端 D1 导出备份，随后成功应用；远端迁移列表为空，`operational_funnel` 表查询成功。
- 生产 Worker 已由本轮发布分支部署。Cloudflare 所需 9 个 secret 名称均仍存在，没有读取、输出或修改 secret 值。
- Post-deploy smoke：HTTP apex 和 `www` 均 308 到 canonical；首页、Extractor、robots、API 正常；17/17 sitemap URL 返回 200；Instagram 与 Batch 继续 noindex。

### 验证

- `npm run check`：TypeScript、ESLint、Node 34/34、Vitest 37/37、Next.js production build 通过。
- OpenNext/Cloudflare production deploy 通过；生产 smoke 全部通过。
- `PRELAUNCH_OPEN_ACCESS=false`；没有打开生产测试开关、没有付款、没有修改生产 secret、没有外部发布。

### 剩余缺口

- GA4 unwanted referrals 仍需后台人工配置；GA4/Plausible/GSC 数据仍需等待平台刷新。
- Instagram 46 条闸门和完整 benchmark 仍受现有额度/授权边界约束，页面保持 noindex。
- Next.js `middleware` 命名弃用与 OpenNext Windows 兼容提醒均为非阻断警告。

## 2026-08-01｜P0/P1 本地执行与只读生产核验

### 事实

- 生产 sitemap 17 条 URL；对 sitemap、关键非索引页和 10 条历史路径共审计 32 个终点，17/17 sitemap URL 均为 200、自 canonical、一个 H1。
- 生产 `http://reeltranscript.com` 当前返回 200；本地 canonical-host 修复覆盖 apex HTTP 与 alternate host，但尚未部署。
- Instagram 页面继续 noindex 且不在 sitemap；46 条成功率闸门没有获授权打开生产测试开关，因此没有解禁。
- 20 条固定 benchmark URL 已全部发起；当前匿名出口 20/20 在 resolver 前被 429 拒绝，URL 成功率分母为 0。
- 同一 TT-01 公共样本：GetTranscribe 显示结构化 overview 后要求注册才能查看完整 transcript/export；TokScript 无登录显示 transcript；VEED URL 流程未触达；Kapwing 粘贴 URL 要 Upgrade；SocialKit 要新账号/API key。
- 30 个引荐目标为 30 个不同域名；21 个提交入口本轮 HTTP 2xx，9 个为 403/429/验证码/账号/付费/互链边界。外部提交数仍为 0。

### 动作

- 完成隐私安全的浏览器 + D1 漏斗、Creem 归因代码防护、指标字典、周表、核对 SQL 与 GA4 手动清单。
- 完成 Batch 跨视频摘要、证据回跳、纠错、项目名/标签和 CSV/Markdown 导出；Library 支持 transcript 纠错和重新分析。
- 完成 sitemap/robots/canonical/redirect/title/H1/schema 审计与本地安全修复。
- 完成 benchmark 结构、原始表、竞品公开入口观察、30 域目标、逐域 UTM、素材包和 6 篇社区回答草稿。

### 验证

- `npm run check`：TypeScript、ESLint、Node 34/34、Vitest 37/37、Next.js production build 全部通过。
- `npx opennextjs-cloudflare build`：通过；只保留 Windows 兼容提醒与 Next.js middleware 命名弃用提醒。
- `npm audit --omit=dev`：0 vulnerabilities；`git diff --check`：exit 0。
- 本地浏览器核验首页、Extractor、Batch、Library；相关 localhost 控制台错误 0。

### 缺口

- 没有 commit、push、deploy、D1 migration、GA4 后台修改或外部发布；生产尚未获得本轮代码和 `0006_operational_funnel.sql`。
- GSC/GA4/Plausible/Clarity 的数据变化需等待部署和平台刷新。
- 完整 20 条 ReelTranscript 与竞品质量 benchmark 仍需要现有授权 Pro 额度或用户明确授权的一次受控测试。
- Next.js 建议把 `middleware` 迁到 `proxy`，但本轮不在构建失败路径，未为消除提醒扩大部署风险。

## 2026-07-27｜正式运营基线建立

### 事实

- `reeltranscript.com` 已绑定 Cloudflare Worker，首页、robots 和 sitemap 正常。
- Creem 审核已通过，正式产品、API Key、Webhook 和 Cloudflare Secret 已配置。
- 月付和年付按钮已开放，正式月付 checkout 可创建。
- Creem 后台模拟 `checkout.completed` 最终返回 HTTP 200。
- Google OAuth 登录会跳转到 Google，并使用正式域名回调。
- Sitemap 中 15 个索引 URL 全部返回 200 且包含 H1。
- 当前没有真实有效的付费 Pro 用户。

### 验证

- TypeScript、ESLint、Node 31/31、Vitest 21/21、Next.js、OpenNext 均通过。
- `npm audit --omit=dev`：0 vulnerabilities。
- 未登录访问 Library、账户导出、账单状态、checkout 和客户门户均被正确拒绝。
- 非法 Creem Webhook 签名返回 401。

### 待办

- [ ] 完成一次真实付款闭环。
- [ ] 确认 GSC 产权并提交 sitemap。
- [ ] 确认 Bing Webmaster 已读取 sitemap。
- [ ] 验证 GA4 实时事件、Plausible Campaign 维度和 Clarity 会话。
- [ ] 实测 `contact@reeltranscript.com` 邮件转发。
- [ ] 建立公开 URL 解析成功率样本。
- [ ] 启动首批 3 个推广实验。

### 决策

- 不立即批量创建 SEO 页面；只根据 GSC 查询词、真实用户问题和已有页面表现扩展。
- 首月重点不是购买广告，而是验证解析稳定性、用户激活、内容定位和付费闭环。
- 所有社区推广先贡献可用内容，再提供产品链接，避免无差别发帖。
