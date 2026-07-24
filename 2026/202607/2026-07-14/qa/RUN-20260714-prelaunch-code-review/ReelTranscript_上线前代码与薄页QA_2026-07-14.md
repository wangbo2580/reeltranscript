# ReelTranscript 上线前代码与薄页 QA

- 初次审查：2026-07-14
- 合并复核：2026-07-24
- 范围：代码可控的上线前功能、Creem 支付接入、SEO 索引面、内容厚度、桌面/移动端交互
- 结论：**代码范围 DONE；外部环境与真实交易 NEEDS_REVIEW**

## 结论

当前代码已完成上线前可由仓库内解决的功能和防护。在本次审查覆盖范围内，没有残留的可复现代码缺陷、编译错误、测试失败或已知功能断链。Cloudflare OpenNext 生产产物可成功生成。

正式上线仍需在真实环境完成密钥、远程数据库迁移、Creem Test Mode 交易和真实视频成功率验收。这些项目依赖外部账户或生产环境，不能用本地 mock 冒充已通过。

## 本轮完成的代码范围

### Creem 与账户闭环

- Creem 月付/年付 checkout、签名 webhook、去重处理、订阅状态同步、取消/退款/争议后的权益回收。
- Account & Billing 页面、Creem Customer Portal、支付成功状态轮询。
- 账户数据 JSON 导出、Library 全量删除、账户删除申请入口。
- 删除 PayPal checkout/webhook/runtime；数据库只保留旧字段兼容注释，等待远程数据审计后再决定是否清列。

### 转录、上传与成本防护

- 社媒 URL 使用真实 hostname 解析，拒绝 `tiktok.com.evil`、带凭据 URL 和非 HTTP(S) 协议。
- 上传文件按魔数检测，限制大小、时长和转录后时长，避免仅信任扩展名或客户端时长。
- 上传对象绑定用户或匿名请求所有者，避免跨访客复用上传 key。
- URL、上传、转录与导出接口补齐限流、错误归类和安全输出。
- SRT/VTT 导出规范化 cue、时间戳和文件名。

### Library、Batch 与分析证据

- Library 搜索、分页、单条删除、全量删除、时间戳显示和证据片段定位。
- Batch 最多 10 条、CSV 导出、保存完成结果到 Library、24 小时本地草稿恢复和中断恢复。
- Hook、Problem、Solution、Proof、CTA 保留对应时间戳证据，避免把不可追溯的分析包装成事实。
- 修复 320px 视口下 Batch 表格撑破页面的问题。

### SEO、内容和分析埋点

- 首页与 TikTok Script Extractor 保留明确的搜索意图和可审查示例。
- 删除重复或过薄的旧落地页；旧 URL 使用 308 跳转承接。
- Instagram beta 和重复博客 noindex；sitemap 只保留计划参与排名的页面。
- 私有账户、Library、Batch、Pro success、API 和文件路由 noindex/robots 隔离。
- 补齐 canonical、JSON-LD 安全序列化、Plausible 事件队列与关键漏斗事件。
- 法务文案覆盖临时媒体处理、选择性保存、Batch 本地草稿、Creem 续费/退款和 AI 结果边界。

## 自动化验证

- `npm run typecheck`：通过。
- `npm run lint`：通过，0 warning / 0 error。
- `npm run test:node`：22/22 通过。
- `npm run test:vitest`：18/18 通过。
- `npm run build`：通过，29 个 Next.js 页面/路由生成成功。
- `npx opennextjs-cloudflare build`：通过，生成 `.open-next/worker.js`。
- `npm audit --omit=dev`：0 vulnerabilities。
- `git diff --check`：通过；仅存在 Windows LF/CRLF 提示，无空白错误。

测试覆盖包括 URL 伪装、上传文件签名、批量草稿、Creem 签名与周期、月末周期计算、时长绕过、JSON-LD 注入、OAuth returnTo、分析时间戳和字幕导出。

## 浏览器与页面验收

- 首页桌面端：H1、canonical、index、2 组 JSON-LD 正常，无横向溢出。
- 390px：首页输入区与移动菜单可用，无横向溢出。
- 320px：首页和修复后的 Batch 均无横向溢出。
- 恶意伪装 TikTok URL：前端明确拒绝，不发起有效转录。
- Account 未登录态、Library 未登录态、Batch Pro 门槛均有可执行去向。
- SRT to TXT：实测 2 个 cue 转换为纯文本成功。
- 旧 `/tiktok-to-text` 308 到 `/`；旧竞品比较页 308 到 `/tiktok-script-extractor`。

开发模式控制台曾出现 React dev 对严格 CSP 的 `eval()` 提示；已把 `unsafe-eval` 限定为开发环境，生产 CSP 不放宽。

## 薄页面与索引面复核

- sitemap 共 15 个 URL，全部返回 200 且都有 H1。
- sitemap 页面服务端可见正文字符数约 1,004–9,211；工具详情页约 2,526–3,241，核心首页 5,587，Script Extractor 3,104。
- 已删除/重定向的旧薄页不在 sitemap。
- 3 个 beta/重复工具页以及 2 个重复博客仍可供产品导航或测试，但明确 noindex，不参与当前 SEO 竞争。
- 当前未发现可索引的空壳页、仅表单无解释页或重复模板换词页。

## 正式上线前必须在真实环境验证

1. 配置 Aliyun ASR、Google OAuth、会话/限流密钥、Creem API/Webhook/Product ID；把 `wrangler.jsonc` 的生产 Product 占位值替换为真实值。
2. 按顺序应用 `0001`–`0004` 迁移到远程 D1，并核对历史 PayPal 字段是否存在真实数据。
3. 在 Creem Test Mode 完成月付、年付、重复 webhook、取消、到期、退款、争议和 Portal 返回全矩阵。
4. 用 30–50 条真实 TikTok 链接验证解析成功率达到上线门槛；Instagram 继续保持 beta，未过线前不承诺稳定。
5. 验证真实 ASR 返回的时间戳可生成可用 SRT/VTT；配置 R2 生命周期清理策略。
6. 部署后验证 HTTPS、裸域 canonical、www 永久跳转、Plausible/GSC 和生产 CSP/控制台。

## 最终状态

- 代码实现：DONE
- 静态检查与单元测试：DONE
- 本地浏览器 QA：DONE
- Cloudflare 构建：DONE
- 薄页和索引面：DONE
- 真实第三方/生产环境验收：NEEDS_REVIEW

## 2026-07-24 合并复核

- 已合并远端 Phase A/Phase D 与本地上线加固实现，保留 provider-neutral billing schema、`billing/reconcile`、`TranscriptBody`、统一时长策略与 Vitest；同时保留 webhook 状态机、账户导出、Batch 草稿、上传所有权/文件魔数、真实 hostname 校验、OAuth returnTo、JSON-LD 安全、分析埋点和薄页治理。
- 依赖升级至 Next.js 16.2.11、OpenNext Cloudflare 1.20.2，并保留 `sharp`、`postcss` 安全覆盖；`npm audit --omit=dev` 为 0 vulnerabilities。
- `npm run check`、OpenNext Cloudflare 构建、迁移顺序验证、路由/robots/sitemap/308 本地 HTTP smoke test 与 `git diff --check` 全部通过。
- 未部署、未执行远程 D1 迁移、未用真实密钥或真实第三方账户冒充验收。
