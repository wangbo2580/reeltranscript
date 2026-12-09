# 预览环境实测 Runbook · conversion-seo-hardening

配套文件：`qa-evidence.md`（静态证据与 finding 记录）。本文件全部用例执行并回填后，即为该 change 的预览实测记录；由具备预览环境访问权的运行时/部署侧执行。

## 0. 准备

- 预览地址（回填）：________
- QA 流量标记：所有被测页面 URL 追加 `?rt_traffic=release_qa`（仅 `release_qa` / `synthetic` 两个受控值生效，见 `src/lib/analytics.ts`）。
- 账号：匿名（无痕窗口）为主；（可选）Pro 或分钟包账号用于 1.3 的 SRT/VTT 解锁复验。
- 测试素材：2 条公开 TikTok 链接（其一输出含时间戳）、1 个 .srt 文件、1 个 <5 分钟视频或音频文件。
- GA4 观察前提（重要，如实执行）：analytics 标签只在 `NEXT_PUBLIC_BUILD_ENV=production` 构建中注入；`npm run preview` 有意不带该变量，预览构建默认不加载 GA4/Plausible 标签。实测「GA4 收到事件」须满足其一并在 §2 回填所用方式：
  - 方式 A：部署侧以生产变量构建预览（`NEXT_PUBLIC_BUILD_ENV=production` 前置于构建命令）；
  - 方式 B：上线后在生产环境复测（事件带 `traffic_class=release_qa`，可与真实流量区分）；
  - 任意构建下的客户端边界观察：DevTools Console 查看 `window.plausible.q` 是否含对应事件元组（记录为「事件已发出、未达 GA4 网络层」）。
- 方式 A/B 下另需：`localStorage.setItem('rt_cookie_consent', 'accepted')`（consent 门控 GA 事件补发队列），并打开 GA4 DebugView/Realtime（property `G-GKT8HWPBPM`）或 Network 过滤 `google-analytics.com/g/collect`。

## 1. 四工具全流程

| 编号 | 工具 / 入口 | 步骤 | 预期 | 实测结果（待填） | 留证（待填） |
| --- | --- | --- | --- | --- | --- |
| 1.1 | 转写 · `/`（或任一落地页工具框） | 粘贴公开 TikTok 链接 → 提交 → 出稿 → Copy TXT → Download .txt | 出稿（带时间戳时正文按时间轴展示）；复制与下载成功且内容一致 | | |
| 1.2 | 字幕转换 · `/tools/srt-to-vtt` 与 `/tools/subtitle-converter` | 上传或粘贴 .srt → 转换 → Copy → Download；converter 再切 txt/srt/vtt/docx/pdf 各一次 | 输出区显示 cue 数；各格式内容对应；docx/pdf 不抛错 | | |
| 1.3 | 下载器 · `/tiktok-subtitle-downloader` | 粘贴公开 TikTok → Create Subtitles — Free → 免费档观察 → （可选）付费账号重复下载 SRT/VTT | 出稿且 TXT 免费可复制/下载；免费档 SRT/VTT 按钮 🔒 并提示升级；付费解锁后 SRT/VTT 下载成功 | | |
| 1.4 | 翻译 · `/tiktok-translator` | 粘贴公开 TikTok → Translate TikTok — Free → 双语面板 → Copy 面板内容 | 转写出稿后自动翻译；逐段双语对照渲染；面板可复制；免费翻译额度口径（1 条/天）一致 | | |

## 2. GA4 三个关键事件

在 §0 方式 A 或 B 下执行，每步带 `?rt_traffic=release_qa`：

| 编号 | 动作 | 事件名 | 观察点 | 实测结果（待填） | 留证（待填） |
| --- | --- | --- | --- | --- | --- |
| 2.1 | 1.1 的提交步 | `transcript_submit` | DebugView/Realtime 或 g/collect `en=transcript_submit`；props 含 `traffic_class=release_qa` | | |
| 2.2 | 1.1 出稿 | `transcription_completed` | 同上；含 `elapsed_ms` | | |
| 2.3 | 1.1 的 Copy TXT 或 Download .txt | `result_copy` / `result_download` | 同上 | | |

无标签构建的替代观察：`window.plausible.q` 出现上述事件名（如实记录为客户端边界观察）。

## 3. 站点地图与渲染复核

| 编号 | 步骤 | 预期 | 实测结果（待填） | 留证（待填） |
| --- | --- | --- | --- | --- |
| 3.1 | `curl -s https://<preview-host>/sitemap.xml` 后抽查条目 | 含 `/instagram-transcript-generator`、`/library`、`/batch`、`/reeltranscript`、`/guides/translate-tiktok-from-russian`、`/tools` 及 16 个工具页、博客 / use-cases / 法律页 | | |
| 3.2 | 抽查每类条目的 `<lastmod>` | 每条 URL 均有日期；多次抓取日期不变（非请求时间） | | |
| 3.3 | 在 sitemap 内容中搜 `admin`、`account`、`pro/success` | 均无条目 | | |
| 3.4 | 渲染检查 `/batch` 与 `/library` 的 robots meta | `/batch` 当前源码为 `noindex, nofollow`——与 sitemap 列出相矛盾（qa-evidence §3 Finding），如实记录渲染值；`/library` 记录实际值 | | |
| 3.5 | sitemap 全量条目状态码（脚本或逐条抽样 ≥10） | 全部 200，无失效地址 | | |
| 3.6 | 抽查 `/instagram-transcript-generator` 与 `/library` 的 `<title>` | 非占位、与页面用途一致 | | |

## 4. /admin/feedback 保护

| 编号 | 步骤 | 预期 | 实测结果（待填） | 留证（待填） |
| --- | --- | --- | --- | --- |
| 4.1 | 匿名 `curl -i https://<preview-host>/admin/feedback` | 404 + `x-robots-tag: noindex, nofollow` + `cache-control: no-store` | | |
| 4.2 | 匿名 `curl -i -X POST https://<preview-host>/api/admin/feedback` | 404 | | |
| 4.3 | 匿名 `curl -i -X POST https://<preview-host>/api/feedback` | 非 404（公开反馈端点未被门禁误伤） | | |
| 4.4 | （可选）`FEEDBACK_ADMIN_EMAILS` 名单内账号登录访问 | 正常可达 | | |

## 5. /batch 标题与互链

| 编号 | 步骤 | 预期 | 实测结果（待填） | 留证（待填） |
| --- | --- | --- | --- | --- |
| 5.1 | 查看 `/batch` 的 `<title>` 与 H1 | title 为 `Batch Transcribe TikTok & Reel Videos — Evidence Matrix`（若模板追加品牌后缀以渲染为准）；H1 `Short-video message audit`；无占位文案 | | |
| 5.2 | 首页 Explore 卡片与上传区链接 | `/tools`、`/use-cases`、`/blog`、`/tools/audio-extractor` 在位且可点达 | | |
| 5.3 | 在 `/tools`、`/use-cases`、`/blog` 巡检 Header/Footer 与正文链接 | 四页互链闭环（每页可达首页与其余页面） | | |
| 5.4 | 首页 FAQ 区与页面源码中的 JSON-LD | 4 条新增 tiktok transcript generator 问答渲染，FAQPage JSON-LD 同步包含 | | |

## 6. 回填与收尾

- 每项实测后：在「实测结果」列填 通过/失败 + 一句现象；「留证」列贴截图文件名或关键输出。
- 失败项记录复现步骤，回流实现任务修复后重跑该项。
- `repository CI`（typecheck / lint / unit tests / build）由流水线执行并留档；本地等价 `npm run check`；本文档不自报 CI 结论。
