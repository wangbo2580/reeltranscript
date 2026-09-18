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
  );
}
