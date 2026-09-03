# ReelTranscript 产品楔子 P0/P1 执行记录

> 日期：2026-09-03
> 终态：`PRODUCTION_VERIFIED / OBSERVING`
> 范围：P0 TikTok Subtitle Downloader；P1 TikTok Translator。
> 发布边界：功能提交 `01aae82`；分阶段入口提交 `9c26c42`；翻译生产 canary 通过后公开提交 `ed973bb`。三个提交均已推送 agent 分支并 fast-forward 到 `origin/main`。

## P0 — TikTok Subtitle Downloader

| 项目 | 状态 | 验收事实 |
| --- | --- | --- |
| 独立获客页 `/tiktok-subtitle-downloader` | completed | 唯一 title、description、canonical、H1、FAQ/WebApplication schema；robots 为 index/follow；进入 sitemap 与全站导航 |
| TikTok-only 输入边界 | completed | 非 TikTok URL 在客户端阻止，页面不承诺 Instagram/YouTube |
| 免费字幕工作流 | completed | 沿用真实转录结果生成 SRT、VTT、TXT；本页单条结果无需登录即可下载 |
| 诚实产品口径 | completed | 明示字幕来自 AI 转录，不伪装为抓取 TikTok 原生 caption；已有其他页面的 Pro 字幕权限不被放开 |
| 字幕可用性与导出 | completed | 过滤无效 cue、规范时间戳、处理重叠/零时长片段；SRT/VTT 生成有单元测试 |
| 漏斗观测 | completed | 页面维度识别 `subtitle_downloader`；复用 submit/result/download 事件并保留平台、workflow、outcome 等无敏感维度 |

## P1 — TikTok Translator

| 项目 | 状态 | 验收事实 |
| --- | --- | --- |
| 独立获客页 `/tiktok-translator` | completed | 唯一 title、description、canonical、H1、FAQ/WebApplication schema；先以 noindex/无入口方式完成生产 canary，通过后切换为 index/follow 并进入 sitemap 与全站导航 |
| 转录后翻译工作流 | completed | TikTok 转录成功后自动提交带时间戳 segments；目标语言在提交前选择 |
| 翻译服务适配器 | completed | 复用现有 Alibaba Model Studio key/base URL；使用官方当前推荐的 `qwen-mt-flash` 与 OpenAI-compatible endpoint |
| 语言范围 | completed | English、Spanish、Chinese、French、German、Japanese、Portuguese、Korean、Arabic、Hindi、Italian、Vietnamese 共 12 种，服务端 allowlist 校验 |
| 对齐与容错 | completed | 分块翻译、XML segment id 对齐；批量格式丢失时按 segment 限并发恢复；请求超时与 429/5xx 错误分类 |
| 结果编辑与导出 | completed | 原文/译文按时间戳并列；译文可编辑；支持复制译文、translated SRT、bilingual SRT、bilingual VTT |
| 免费与 Pro 边界 | completed | Free 每日 1 条且单次最多 15,000 字符；Pro 取消日限但保留 30 次/小时防滥用，单次最多 80,000 字符；失败退回 Free 日额度 |
| 漏斗观测 | completed | `translation_started/completed/failed` 服务端汇总事件；页面识别 `translator`，记录目标语言、纠错和导出，不记录字幕正文 |
| 套餐表达 | completed | Free/Pro 权益与首页 Pricing 文案纳入 translation，避免只把 Pro 描述为 campaign audit |

## 验证

- `npm.cmd run typecheck`：通过。
- `npm.cmd run lint`：通过。
- `npm.cmd run test`：通过；Node 38/38、Vitest 46/46，共 84/84；新增付费合同回归，锁定 `$8/月`、`$59/年`、300 次、900 分钟、60 分钟、10 条批量、Library 与 SRT/VTT 权益。
- `npm.cmd run build`：通过；30/30 静态页生成，新增两页与 `/api/translate` 路由均进入构建产物。
- `git diff --check`：通过；仅有 Windows LF→CRLF 提示。
- 本地桌面浏览器：两页 200、标题/H1/canonical/robots 正确，无错误 overlay；非 TikTok URL 正确显示阻止信息。
- 本地 390px 移动浏览器：两页无横向溢出，主输入、语言选择与 CTA 可见。
- 本地 `/api/translate` 空 segments：HTTP 400，返回稳定的 `invalid_segments`，没有触发外部翻译费用。
- 本地 sitemap：Subtitle Downloader 进入 sitemap；Translator 在生产 canary 通过前保持 `noindex`，不进入 sitemap、导航或套餐承诺。
- Cloudflare 只读 secret 清单：生产项目存在 `ALIYUN_ASR_API_KEY` 名称；未读取或修改 secret 值。

## 分阶段生产发布与验收

- 第一阶段提交 `9c26c42` 部署为 Cloudflare Worker Version `fa4997cf-4f67-497a-abf4-ffed870f7413`：Subtitle Downloader 公开；Translator 页面/API 已部署，但页面 `noindex`，不在导航、首页承诺或 sitemap。
- Translator 生产 canary 使用两条合成西班牙语时间戳片段，不使用客户内容、不冒充客户、不消耗客户 transcript/minute 配额。`/api/translate` 返回 HTTP 200，provider=`qwen_mt`、target=`English`、segments=2、aligned=true，证明生产 key、model、endpoint 和对齐链路可用。
- canary 通过后提交 `ed973bb` 将 Translator 纳入导航、首页产品表达和 sitemap，并改为 index/follow；部署为 Cloudflare Worker Version `89c0906c-b200-4ce1-b08c-58d3f8976882`。
- 生产页面 `/`、`/tiktok-subtitle-downloader`、`/tiktok-translator`、`/batch`、`/account`、`/library` 与 `/api/usage` 均为 HTTP 200；首页包含两个新入口，两个 URL 均在 sitemap，Translator self-canonical 正确且不含 noindex。
- 鉴权/支付边界 smoke：未登录 `/api/checkout/creem` 与 `/api/billing/portal` 均为 401；伪造签名 `/api/webhooks/creem` 为 401。未创建 checkout、未修改支付、未调用客户数据。
- 发布后 D1 只读核验：唯一 production Creem subscription 仍为 active/monthly，`scheduled_cancel=0`；对应用户仍为 Pro/monthly，订阅和权益到期时间均为 `2026-10-02T16:33:18.778Z`，查询 `rows_written=0`。

## 观察项与不得冒充完成

- `DATA_INSUFFICIENT`：尚无真实用户的 landing → submit → translation complete → edit/export → upgrade 数据，不能声称获客或付费转化已验证。
- `DEPENDENCY_AUDIT_OPEN`：`npm audit --omit=dev` 检出 6 个既有传递依赖告警（3 high、3 moderate），来自 OpenNext/Wrangler、Tailwind/PostCSS 和 Express 链；本轮未改 package/lock，也未直接执行可能大幅重写工具链的 audit fix。
- Provider 基础运行时已由合成片段 canary 验证；真实用户完整 TikTok URL → 转录 → 翻译 → 编辑/双语导出的采用与质量仍待生产行为数据验证。
- D1 看现有订阅权益、核心完成率、新功能失败率与成本；D3 看复访、翻译/字幕激活和回归；D7 看自然查询、导出/后续采用与升级行为。上线成功不等于获客、转化或留存成立。
