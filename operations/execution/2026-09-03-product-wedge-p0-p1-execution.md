# ReelTranscript 产品楔子 P0/P1 执行记录

> 日期：2026-09-03
> 终态：`LOCAL_COMMITTED / PUSH_BLOCKED / NOT_DEPLOYED`
> 范围：P0 TikTok Subtitle Downloader；P1 TikTok Translator。
> 发布边界：功能提交为 `01aae82`；GitHub 443 网络阻断导致尚未 push，未部署本批功能。此前付费保护热修复不受影响，已在生产运行。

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
| 独立获客页 `/tiktok-translator` | completed | 唯一 title、description、canonical、H1、FAQ/WebApplication schema；robots 为 index/follow；进入 sitemap 与全站导航 |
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

## 未完成且不得冒充完成

- `PUSH_BLOCKED / NOT_DEPLOYED`：本地提交 `01aae82` 已完成；到 `github.com:443` 的连接连续失败，未 push。为避免生产领先远程源码，本批未部署；生产仍运行上一版付费保护热修复。
- `PROVIDER_RUNTIME_NEEDS_DEPLOY_VERIFICATION`：本地没有 Alibaba key，不能完成真实 Qwen 请求；生产仅核实 secret 名称存在，尚未证明该 key 对 `qwen-mt-flash` 有权限，也未证明 endpoint/区域组合运行成功。
- `DATA_INSUFFICIENT`：尚无真实用户的 landing → submit → translation complete → edit/export → upgrade 数据，不能声称获客或付费转化已验证。
- `DEPENDENCY_AUDIT_OPEN`：`npm audit --omit=dev` 检出 6 个既有传递依赖告警（3 high、3 moderate），来自 OpenNext/Wrangler、Tailwind/PostCSS 和 Express 链；本轮未改 package/lock，也未直接执行可能大幅重写工具链的 audit fix。
- 部署后应执行一个有权使用的短公开视频小样，确认真实转录、翻译对齐、双语 SRT/VTT、服务端事件；D1 看失败率/成本，D3 看激活，D7 看自然查询与升级行为。
