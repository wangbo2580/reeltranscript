# 预览环境实测 Runbook · competitor-parity

配套文件：`qa-evidence.md`（静态证据与状态总览）。本文件全部用例执行并回填后，即为「逐项实测记录」。

## 0. 准备

- 预览地址（回填）：________（流水线 preview 部署产物，或本地 `npm run preview`）
- QA 流量标记：页面 URL 追加 `?rt_traffic=release_qa`（仅 `release_qa` / `synthetic` 两个受控值生效，见 `src/lib/analytics.ts` 与 `tests/analytics.test.ts`）。
- 账号矩阵：
  - A 匿名（无痕窗口）
  - B 免费登录（Google OAuth）
  - C Pro：预发可在 workers.dev 域临时开 `PRELAUNCH_OPEN_ACCESS=true`（仅精确 host 生效，自定义域 fail-closed；执行后关闭），或 Creem test mode 完成一次订阅
  - D 分钟包：Creem test mode 购买 $4.99 / 200 分钟（`CREEM_PRODUCT_CREDITS`）
- 测试素材：2–3 条公开 TikTok / Instagram Reels 链接；一个 <5 分钟 mp3；一个 5–60 分钟音频（仅 C/D 用，Pro 单条上限 60 分钟）。

接口预检（可选，辅助定位；非浏览器证据）：

```bash
# 匿名 SRT 导出应返回 402 upgrade_required（payload 含定价）
curl -s -X POST "https://<preview-host>/api/export/srt" \
  -H 'content-type: application/json' \
  -d '{"timestamps":[{"start":0,"end":1.5,"text":"hello"}]}'

# 匿名用量应返回 free / dailyLimit=3 / remaining
curl -s "https://<preview-host>/api/usage"
```

## 1. 免费档：链接转写 + 时间戳 + TXT

| 编号 | 步骤 | 预期 | 实测结果（待填） | 留证（待填） |
| --- | --- | --- | --- | --- |
| 1.1 | A 在首页粘贴公开 TikTok 链接转写 | 出稿；返回时间戳时正文按时间轴显示 | | |
| 1.2 | 结果区复制 TXT / 下载 TXT | 成功，内容与结果区一致 | | |
| 1.3 | B 当天第 4 次转写 | 限额提示（3/天），不产生成功记录 | | |
| 1.4 | 免费提交 >5 分钟链接 | 拒绝并提示 `Over 5 min — Pro required for longer files.` | | |

## 2. SRT/VTT 解锁

| 编号 | 步骤 | 预期 | 实测结果（待填） | 留证（待填） |
| --- | --- | --- | --- | --- |
| 2.1 | A/B 对 1.1 结果点 SRT 导出 | 升级提示（402），链接指向 `/#pricing`，文案含 $4.99 / $8/月 / $59/年 | | |
| 2.2 | C（Pro）重复 2.1 | `.srt` 下载成功，时间轴与结果区一致 | | |
| 2.3 | D（分钟包）重复 2.1 | `.srt` 下载成功 | | |
| 2.4 | C/D 对 1.1 结果点 VTT 导出 | `.vtt` 以 `WEBVTT` 开头 | | |

## 3. 上传入口

| 编号 | 步骤 | 预期 | 实测结果（待填） | 留证（待填） |
| --- | --- | --- | --- | --- |
| 3.1 | 打开 `/tools/mp3-to-text` 与 `/tools/audio-extractor` | 上传转写入口显性可见，可从任一入口进入 | | |
| 3.2 | A 上传 <5 分钟 mp3 → 转写 → 结果区 | 出稿；TXT 可导出；SRT/VTT 按 §2 门禁 | | |
| 3.3 | 上传扩展名与内容不符的文件（如 .mp3 实为文本） | 被拒（魔数校验） | | |
| 3.4 | 从任一入口的出稿结果走到导出 | 全链路可达（TXT/SRT/VTT） | | |

## 4. 批量

| 编号 | 步骤 | 预期 | 实测结果（待填） | 留证（待填） |
| --- | --- | --- | --- | --- |
| 4.1 | B 在 `/batch` 一次粘贴 3 条公开链接运行 | 逐个出稿，逐行状态可见 | | |
| 4.2 | 免费额度耗尽后运行批量 | 受限额提示；可恢复 `/batch?resume_workflow=batch#batch-workspace` | | |
| 4.3 | C 运行 10 条（单次上限） | 全部逐个出稿；可导出审计报告 | | |

## 5. 编辑/搜索/替换 + 导出

| 编号 | 步骤 | 预期 | 实测结果（待填） | 留证（待填） |
| --- | --- | --- | --- | --- |
| 5.1 | 结果区编辑正文并保存 | 修改生效；保存到 Library 后重新打开一致 | | |
| 5.2 | 结果区 / Library 搜索关键词 | 命中并过滤/高亮 | | |
| 5.3 | 替换某词并应用 | 全文替换生效 | | |
| 5.4 | 导出 TXT / SRT / VTT（C 或 D） | 三格式均成功且内容对应 | | |
| 5.5 | 用 SRT 走现有字幕转换工具到 DOCX/PDF | 工具可达并可用 | | |

## 6. 分享

| 编号 | 步骤 | 预期 | 实测结果（待填） | 留证（待填） |
| --- | --- | --- | --- | --- |
| 6.1 | Library 保存项生成只读分享链接 | 链接生成成功 | | |
| 6.2 | A 无痕窗口打开分享链接 | 只读可访问，无编辑入口 | | |
| 6.3 | 关闭分享后复访原链接 | 立即失效（404/不可读） | | |

## 7. 俄译英 + 双语导出

| 编号 | 步骤 | 预期 | 实测结果（待填） | 留证（待填） |
| --- | --- | --- | --- | --- |
| 7.1 | 在 `/translate-tiktok-from-russian` 转写俄语视频 → 结果区进入翻译（目标 English） | 翻译面板可达并输出译文 | | |
| 7.2 | 双语 SRT/VTT 导出 | 每条 cue 两行：原文 + 译文 | | |
| 7.3 | 编辑某段译文后保存到 Library | 修改保留（重新打开一致） | | |

## 8. 定价与结账不变

| 编号 | 步骤 | 预期 | 实测结果（待填） | 留证（待填） |
| --- | --- | --- | --- | --- |
| 8.1 | `/#pricing` 截图三档 | $4.99/200 分钟包、$8/月、$59/年，与上线版本一致 | | |
| 8.2 | 逐一点击三档结账按钮 | 进入 Creem 结账，不改变价格与按钮行为（产品 ID 见 `wrangler.jsonc`） | | |
| 8.3 | 比对本任务 diff | 本 QA 任务 docs-only，未触碰 `src/**` 与结账代码 | | |

## 9. 现有页面完好（逐路由 200 巡检）

路由清单：`/`、`/tools`、`/tools/audio-extractor`、`/tools/mp3-to-text`、`/library`、`/batch`、`/blog`、`/use-cases`、`/instagram-transcript-generator`、`/reeltranscript`、`/tiktok-script-extractor`、`/tiktok-subtitle-downloader`、`/tiktok-transcript-api`、`/tiktok-transcript-generator-alternatives`、`/tiktok-transcript-with-timestamps`、`/tiktok-translator`、`/translate-tiktok-from-russian`、`/translate-tiktok-video-to-english`、`/terms`、`/privacy`、`/refund`、`/dmca`、`/cookie-policy`、`/disclaimer`、`/account`、`/pro/success`。

| 编号 | 步骤 | 预期 | 实测结果（待填） | 留证（待填） |
| --- | --- | --- | --- | --- |
| 9.1 | 逐路由访问并记录状态码 | 全部 200，内容无缺失 | | |

## 10. 回填与收尾

- 每项实测后：在「实测结果」列填 通过/失败 + 一句现象；「留证」列贴截图文件名或关键记录。
- 失败项：记录复现步骤与截图，回流实现任务修复后重跑该项。
- 全部通过后：在 `qa-evidence.md` §1 状态总览将对应行「预览实测」改为 ✓，并填写实测执行日期。
- CI：`repository CI check` 由流水线执行并留档；本地等价 `npm run check`。本文档不自报 CI 结论。
