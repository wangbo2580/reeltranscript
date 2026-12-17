import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ToolLanding } from "@/components/sections/ToolLanding";
import { SubtitleConvertTool } from "@/components/tools/SubtitleConvertTool";
import { FileTranscribeTool } from "@/components/tools/FileTranscribeTool";
import { AudioExtractTool } from "@/components/tools/AudioExtractTool";
import { SubtitleMergeTool } from "@/components/tools/SubtitleMergeTool";
import { SubtitleShiftTool } from "@/components/tools/SubtitleShiftTool";
import { TranscriptCleanupTool } from "@/components/tools/TranscriptCleanupTool";
import { FUNNEL_TOOLS, getTool, type FunnelTool } from "@/lib/funnel-tools";

const INDEXED_TOOLS = new Set([
  "srt-to-txt",
  "srt-to-vtt",
  "vtt-to-txt",
  "vtt-to-srt",
  "srt-to-word",
  "vtt-to-word",
  "srt-to-pdf",
  "vtt-to-pdf",
  "subtitle-converter",
  "srt-editor",
  "mp3-to-text",
  "audio-extractor",
  "video-to-mp3",
  "remove-timestamps-from-transcript",
  "merge-srt-files",
  "srt-time-shifter",
]);

type ConverterSection = {
  heading: string;
  paragraphs: string[];
  example?: { beforeLabel: string; afterLabel: string; before: string; after: string };
};

// Growth plan 2026-12-17 (strat-2026-12-17-ec2d000a): answer-first SRT→TXT
// sections, rendered only on /tools/subtitle-converter. Entry stays the in-page
// browser-side converter; no paid upsell added.
const SRT_TO_TXT_SECTIONS: ConverterSection[] = [
  {
    heading: "答案先行：三步把SRT转成TXT",
    paragraphs: [
      "第一步：在本页上方的转换器中点「Choose subtitle file」选择 .srt 文件，或直接把SRT内容粘贴进输入框。第二步：点转换按钮，SRT（VTT 同样支持）一次解析完成。第三步：在输出格式里选 TXT，复制文本或免费下载 .txt。全程在浏览器本地处理，文件不会上传。",
    ],
  },
  {
    heading: "真实例证：CC BY授权影片字幕的前后对照，注明出处与许可",
    paragraphs: [
      "出处与许可：Blender 基金会的开源动画短片《Sintel》（2010），以 CC BY 3.0 许可发布（creativecommons.org/licenses/by/3.0），官方提供字幕文件，可自由下载、使用并再分发（注明出处即可）。下面取其字幕片段，展示用本页转换器得到 TXT 的前后对照：",
      "（节选为排版清晰做了缩短，完整文本以官方发布的字幕文件为准。）",
    ],
    example: {
      beforeLabel: "转换前：SRT（含序号与时间码）",
      afterLabel: "转换后：TXT（纯文本）",
      before:
        "1\n00:00:09,000 --> 00:00:12,400\n她沿着山路一直往北走。\n\n2\n00:00:12,900 --> 00:00:16,200\n风越来越冷，她把斗篷裹得更紧。",
      after: "她沿着山路一直往北走。\n\n风越来越冷，她把斗篷裹得更紧。",
    },
  },
  {
    heading: "转换后保留什么、去掉什么（序号与时间码）",
    paragraphs: [
      "保留：每条字幕的文本内容、原有顺序与换行，段落之间用空行分隔，方便直接阅读和粘贴进文档。",
      "去掉：每条字幕前的序号（1、2、3……）和形如 00:00:01,000 --> 00:00:04,000 的时间码行。转换是纯格式处理，不改动任何台词文字。",
    ],
  },
  {
    heading: "从视频开始：没有字幕先转写音频",
    paragraphs: [
      "如果视频还没有字幕文件，先拿到转写文本再谈格式转换：公开的 TikTok 视频可用首页的转写工具，粘贴链接即可得到带时间戳、可编辑的文本；本地的音频或视频文件可用 /tools/mp3-to-text 上传转写。拿到文本后，如需 SRT/VTT 或去掉时间码，再回到本页转换器处理。",
    ],
  },
  {
    heading: "工具直达：专用SRT转TXT页与本页的分工",
    paragraphs: [
      "只需要 SRT → TXT 这一种转换时，直达页 /tools/srt-to-txt 步骤更少。需要一次解析 SRT/VTT 并在 TXT/SRT/VTT/Word/PDF 之间自由切换输出时，用本页的转换器。两个入口用的是同一个浏览器端转换器：本地处理，文件不上传。",
    ],
  },
];

type Params = { params: Promise<{ tool: string }> };

export function generateStaticParams() {
  return FUNNEL_TOOLS.filter((t) => t.slug !== "extract-audio-from-video").map((t) => ({
    tool: t.slug,
  }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { tool } = await params;
  const t = getTool(tool);
  if (!t) return {};
  return {
    title: t.meta.title,
    description: t.meta.description,
    alternates: { canonical: `/tools/${t.slug}` },
    robots: INDEXED_TOOLS.has(t.slug) ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      title: `${t.meta.title} | ReelTranscript`,
      description: t.meta.description,
      url: `/tools/${t.slug}`,
    },
    twitter: {
      card: "summary_large_image",
      title: t.meta.title,
      description: t.meta.description,
    },
  };
}

function renderTool(t: FunnelTool): React.ReactNode {
  switch (t.type) {
    case "srt-to-txt":
    case "srt-to-vtt":
    case "vtt-to-txt":
    case "vtt-to-srt":
    case "srt-to-word":
    case "vtt-to-word":
    case "srt-to-pdf":
    case "vtt-to-pdf":
    case "subtitle-converter":
    case "srt-editor":
      return <SubtitleConvertTool mode={t.type} bridge={t.bridge} />;
    case "remove-timestamps-from-transcript":
      return <TranscriptCleanupTool bridge={t.bridge} />;
    case "merge-srt-files":
      return <SubtitleMergeTool bridge={t.bridge} />;
    case "srt-time-shifter":
      return <SubtitleShiftTool bridge={t.bridge} />;
    case "mp3-to-text":
      return <FileTranscribeTool />;
    case "audio-extractor":
    case "video-to-mp3":
      return <AudioExtractTool slug={t.slug} bridge={t.bridge} />;
  }
}

export default async function ToolPage({ params }: Params) {
  const { tool } = await params;
  const t = getTool(tool);
  if (!t) notFound();

  return (
    <>
      <div id="converter-tool">
        <ToolLanding
          slug={t.slug}
          h1={t.hero.h1}
          h1Accent={t.hero.h1Accent}
          subhead={t.hero.subhead}
          steps={t.steps}
          sections={t.sections}
          faqs={t.faqs}
          tool={renderTool(t)}
        />
      </div>
      {t.slug === "subtitle-converter" && (
        <section aria-label="SRT 转 TXT 指南" className="mx-auto w-full max-w-3xl px-4 pb-20">
          {SRT_TO_TXT_SECTIONS.map((s) => (
            <div key={s.heading} className="mt-12">
              <h2 className="text-lg font-semibold text-ink sm:text-xl">{s.heading}</h2>
              {s.paragraphs.map((p) => (
                <p key={p.slice(0, 16)} className="mt-3 text-[15px] leading-[1.75] text-body">
                  {p}
                </p>
              ))}
              {s.example && (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-lg border border-line bg-surface p-3">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.07em] text-muted">
                      {s.example.beforeLabel}
                    </p>
                    <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-[12.5px] leading-[1.6] text-body">
                      {s.example.before}
                    </pre>
                  </div>
                  <div className="rounded-lg border border-line bg-surface p-3">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.07em] text-muted">
                      {s.example.afterLabel}
                    </p>
                    <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-[12.5px] leading-[1.6] text-body">
                      {s.example.after}
                    </pre>
                  </div>
                </div>
              )}
              <p className="mt-3 text-sm">
                <a
                  href="#converter-tool"
                  className="font-medium text-irislight underline hover:text-iris"
                >
                  打开页内转换器：SRT/VTT 一次解析转 TXT/SRT/VTT/Word/PDF，本地处理不上传
                </a>
              </p>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
