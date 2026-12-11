export type UseCaseFaq = {
  q: string;
  a: string;
};

export type UseCasePage = {
  slug: string;
  title: string;
  description: string;
  eyebrow: string;
  h1: string;
  h1Accent: string;
  subhead: string;
  toolMode: "transcript" | "script";
  introHeading: string;
  intro: string;
  workflowHeading: string;
  workflow: string[];
  outputHeading: string;
  outputs: string[];
  guardrailHeading: string;
  guardrail: string;
  actionLinks?: {
    href: string;
    title: string;
    description: string;
  }[];
  related: string[];
  faqs: UseCaseFaq[];
};

export const USE_CASES: UseCasePage[] = [
  {
    slug: "tiktok-video-to-text",
    title: "TikTok Video to Text — Free URL Workflow",
    description:
      "Convert a public TikTok video to editable text, review the transcript, and export it for notes, captions, research, or repurposing.",
    eyebrow: "Video to text",
    h1: "Turn a TikTok Video",
    h1Accent: "Into Text",
    subhead:
      "Paste a public TikTok URL to create editable text from the spoken audio, with timestamps when the source supports them.",
    toolMode: "transcript",
    introHeading: "Use the spoken audio instead of retyping the video",
    intro:
      "A caption and a transcript are not always the same thing. On-screen captions can be shortened, stylized, or missing entirely. This workflow processes the public video's audio so you can review the words as editable text and keep the source URL attached.",
    workflowHeading: "A practical video-to-text workflow",
    workflow: [
      "Copy the public TikTok video URL from the Share menu.",
      "Generate the transcript and scan names, numbers, product terms, and overlapping speech.",
      "Use timestamps to return to uncertain lines instead of guessing from memory.",
      "Copy the text or download it, then keep the original URL beside any notes or quotations.",
    ],
    outputHeading: "What you can do with the text",
    outputs: [
      "Create searchable notes from tutorials, interviews, reviews, and explainers",
      "Draft captions or outlines without replaying the same clip repeatedly",
      "Export subtitle-ready text when timing data is available",
      "Compare the wording used across several public videos in the Batch workspace",
    ],
    guardrailHeading: "Review before publishing",
    guardrail:
      "AI transcription can mishear names, slang, music-heavy sections, and people speaking at the same time. Verify important quotations against the source and use only videos and outputs you have the right to reuse.",
    actionLinks: [
      {
        href: "/tiktok-video-to-text-converter",
        title: "Open the TikTok video to text converter",
        description: "Convert a public TikTok video — or its audio — into editable text straight from the link.",
      },
    ],
    related: ["tiktok-transcript-for-chatgpt", "tiktok-content-repurposing", "batch-tiktok-transcription"],
    faqs: [
      { q: "Can I convert a TikTok link directly to text?", a: "Yes, when the individual video is public and reachable. Private, removed, age-restricted, region-blocked, silent, or photo-only posts may not produce a transcript." },
      { q: "Do I need a TikTok account?", a: "No. ReelTranscript works from a publicly accessible individual-video URL and never asks for your TikTok password." },
    ],
  },
  {
    slug: "tiktok-transcript-for-chatgpt",
    title: "TikTok Transcript for ChatGPT",
    description:
      "Prepare a clean TikTok transcript for ChatGPT or another AI assistant without losing the source, timestamps, or review step.",
    eyebrow: "AI workflow",
    h1: "Prepare a TikTok Transcript",
    h1Accent: "For ChatGPT",
    subhead:
      "Turn a public TikTok into reviewable text before asking an AI assistant to summarize, compare, classify, or repurpose it.",
    toolMode: "transcript",
    introHeading: "Give the model evidence, not a vague description",
    intro:
      "AI assistants cannot reliably infer everything said in a TikTok from its URL or caption. A reviewed transcript gives the model the actual spoken material. Keeping timestamps and the source URL lets you check whether a summary, claim, or rewritten passage is grounded in the video.",
    workflowHeading: "From TikTok URL to an AI-ready prompt",
    workflow: [
      "Generate the transcript and correct obvious names, numbers, and brand terms.",
      "Keep timestamps for any line that may be quoted or used as evidence.",
      "State the task clearly: summarize, compare, extract claims, find objections, or draft a new outline.",
      "Ask the assistant to separate direct transcript evidence from its own interpretation.",
    ],
    outputHeading: "Useful AI tasks after transcription",
    outputs: [
      "Create a concise brief with direct supporting lines",
      "Compare the hooks and calls to action in several videos",
      "Extract questions, claims, objections, examples, and named products",
      "Draft an original outline while keeping the source wording visible for review",
    ],
    guardrailHeading: "Do not let the rewrite erase provenance",
    guardrail:
      "A fluent answer can still be wrong. Retain the source URL, distinguish quotations from paraphrases, and verify factual or commercial claims before using an AI-generated summary or derivative draft.",
    related: ["tiktok-video-to-text", "tiktok-transcript-for-research", "batch-tiktok-transcription"],
    faqs: [
      { q: "Can ChatGPT transcribe a TikTok URL by itself?", a: "Availability varies by product and session. A dedicated transcript gives you inspectable text and a repeatable input instead of depending on whether an assistant can reach the video." },
      { q: "Which export should I use?", a: "Plain text is simplest for one video. Use the evidence CSV or client brief when comparing several sources or when timestamps and source status matter." },
    ],
  },
  {
    slug: "tiktok-competitor-analysis",
    title: "TikTok Competitor Analysis by Script",
    description:
      "Compare public competitor TikTok scripts, hooks, offers, proof, and calls to action without inventing performance data.",
    eyebrow: "Competitive research",
    h1: "TikTok Competitor",
    h1Accent: "Script Analysis",
    subhead:
      "Turn a shortlist of public TikToks into a source-linked evidence matrix for message, offer, proof, and CTA comparison.",
    toolMode: "script",
    introHeading: "Analyze what competitors say, not what you assume worked",
    intro:
      "A view count can tell you a video travelled, but it does not prove which line caused the result. Transcript-level comparison is useful because it makes the observable message concrete: the opening claim, audience problem, proposed solution, proof, and next action.",
    workflowHeading: "Build a reviewable competitor set",
    workflow: [
      "Choose videos around the same product, audience, offer, or campaign question.",
      "Transcribe each public URL and correct material errors before comparing language.",
      "Review Hook, Problem, Solution, Proof, and CTA against the timestamped source lines.",
      "Export the evidence matrix and mark gaps instead of filling missing proof with assumptions.",
    ],
    outputHeading: "Patterns worth recording",
    outputs: [
      "Repeated audience pains and the exact language used to describe them",
      "Offer framing, price references, guarantees, demonstrations, and proof types",
      "Opening structures and CTA patterns across comparable videos",
      "Claims that appear often but are weakly supported in the source material",
    ],
    guardrailHeading: "Competitive analysis is not content copying",
    guardrail:
      "Use the matrix to identify patterns, gaps, and questions. Do not republish a creator's transcript or lightly rewrite a competitor's script. Performance causality also remains unknown unless you have suitable distribution and conversion data.",
    related: ["tiktok-ad-transcript", "tiktok-hook-analysis", "batch-tiktok-transcription"],
    faqs: [
      { q: "How many TikToks can I compare?", a: "The free evidence matrix accepts up to three public videos. Pro campaign audits accept up to ten URLs while preserving failed-source and timestamp evidence." },
      { q: "Does the tool score virality?", a: "No. It structures observable transcript evidence and does not claim that a hook, phrase, or CTA caused views or sales." },
    ],
  },
  {
    slug: "tiktok-ad-transcript",
    title: "TikTok Ad Transcript — Claims, Proof, CTA",
    description:
      "Create a reviewable transcript of a public TikTok ad and map its hook, problem, offer, proof, and call to action.",
    eyebrow: "Ad research",
    h1: "Extract a TikTok Ad",
    h1Accent: "Transcript",
    subhead:
      "Inspect the spoken sales message in a public TikTok ad without relying on memory, screenshots, or a made-up performance score.",
    toolMode: "script",
    introHeading: "Make the ad's actual message inspectable",
    intro:
      "Short-form ads move quickly from interruption to promise, proof, and action. A transcript lets reviewers quote the actual language, flag unsupported claims, and compare offer structures without replaying the clip line by line.",
    workflowHeading: "A repeatable ad-review sequence",
    workflow: [
      "Capture the public individual-video URL and note the product, audience, and visible CTA separately.",
      "Generate the transcript, then correct brand names, prices, quantities, and guarantee language.",
      "Map the spoken Hook, Problem, Solution, Proof, and CTA back to timestamps.",
      "Record what is absent—especially evidence, qualification, pricing context, and the requested next step.",
    ],
    outputHeading: "Fields for an ad transcript brief",
    outputs: [
      "Opening claim and the audience problem it names",
      "Product mechanism, offer, price reference, and promised outcome",
      "Proof type: demonstration, testimonial, data, authority, or none observed",
      "Final CTA and any urgency, scarcity, or qualification language",
    ],
    guardrailHeading: "A transcript does not verify the advertisement",
    guardrail:
      "The tool records what the video says; it does not prove that a product claim is true, that a testimonial is representative, or that the ad converted. Verify regulated, financial, health, and performance claims independently.",
    related: ["tiktok-competitor-analysis", "tiktok-hook-analysis", "tiktok-transcript-for-research"],
    faqs: [
      { q: "Can I download the ad transcript?", a: "Yes. You can copy or download the transcript, and the script-analysis workflow can export structured evidence for review." },
      { q: "Can it tell me why an ad performed well?", a: "No. It reveals observable script structure. Explaining performance also requires creative, audience, spend, placement, timing, and conversion evidence." },
    ],
  },
  {
    slug: "tiktok-hook-analysis",
    title: "TikTok Hook Analysis — Opening vs Script",
    description:
      "Extract a TikTok video's opening hook, see its transcript evidence, and compare it with the problem, proof, and CTA that follow.",
    eyebrow: "Message analysis",
    h1: "TikTok Hook",
    h1Accent: "Analysis",
    subhead:
      "Review the opening line in context, with its timestamp and the rest of the message visible beside it.",
    toolMode: "script",
    introHeading: "A hook only matters in relation to what follows",
    intro:
      "Lists of viral-hook templates remove the line from its audience, promise, and evidence. This workflow starts with the transcript, identifies the likely opening hook, and keeps the next sections visible so you can judge whether the video earns the attention it requests.",
    workflowHeading: "Review the opening without guessing",
    workflow: [
      "Generate the transcript and inspect the first complete spoken idea, not only the first few words.",
      "Check which audience, problem, curiosity gap, result, or objection the opening invokes.",
      "Follow the transcript into the proposed solution and proof to see whether the hook is resolved.",
      "Compare several videos built for the same audience before treating a pattern as meaningful.",
    ],
    outputHeading: "Questions a hook review should answer",
    outputs: [
      "What exact attention promise is made in the opening?",
      "Who is expected to recognize the problem or desired result?",
      "Does the body supply evidence that matches the opening claim?",
      "Does the CTA continue the same job, or switch to an unrelated ask?",
    ],
    guardrailHeading: "Avoid fake virality precision",
    guardrail:
      "A hook can be identified from the message, but its causal impact cannot be isolated from distribution, visual creative, creator reputation, audience fit, timing, and paid spend using transcript evidence alone.",
    related: ["tiktok-ad-transcript", "tiktok-competitor-analysis", "tiktok-content-repurposing"],
    faqs: [
      { q: "Does it generate new hooks?", a: "The current workflow extracts and structures the source message. Use the evidence to draft an original opening, but review it yourself rather than treating a generated line as proven." },
      { q: "Can I compare hooks in bulk?", a: "Yes. Use the Batch evidence matrix for up to three free sources or ten Pro campaign sources." },
    ],
  },
  {
    slug: "tiktok-content-repurposing",
    title: "Repurpose a TikTok Video From Transcript",
    description:
      "Turn a public or rights-cleared TikTok into a reviewed transcript, then adapt the ideas into an original post, newsletter, outline, or caption.",
    eyebrow: "Content workflow",
    h1: "Repurpose a TikTok",
    h1Accent: "From Its Transcript",
    subhead:
      "Start from editable spoken text, preserve the source, and create a new format without losing claims, examples, or review context.",
    toolMode: "transcript",
    introHeading: "Separate transcription from rewriting",
    intro:
      "Repurposing works better when the source extraction and the new draft are separate steps. First create and correct the transcript. Then decide which idea, example, or argument belongs in the new channel instead of automatically turning every sentence into a post.",
    workflowHeading: "A source-aware repurposing workflow",
    workflow: [
      "Transcribe the video and correct any material errors before drafting.",
      "Mark the central claim, supporting example, proof, objection, and requested action.",
      "Choose one target format and audience rather than producing every format at once.",
      "Write an original structure, verify carried-over claims, and retain source credit where appropriate.",
    ],
    outputHeading: "Formats the transcript can support",
    outputs: [
      "A short newsletter section built around one supported lesson",
      "A blog outline that expands the source with independent evidence",
      "A caption or thread that preserves the core example without copying the script",
      "A client brief listing message elements, quotations, and open verification questions",
    ],
    guardrailHeading: "Repurpose material you have the right to use",
    guardrail:
      "A public URL is not blanket permission to republish someone else's words. Prefer your own videos, licensed material, quotations within applicable rules, or original analysis that adds real value and attribution.",
    related: ["tiktok-video-to-text", "tiktok-transcript-for-chatgpt", "tiktok-hook-analysis"],
    faqs: [
      { q: "Can I turn a TikTok into a blog post automatically?", a: "The transcript gives you source material, not a finished or fact-checked article. Add independent evidence, original structure, and your own analysis before publishing." },
      { q: "Does ReelTranscript store the source video?", a: "Source media is processed temporarily and is not retained. Transcript content is stored only when a signed-in user explicitly saves it to the Library." },
    ],
  },
  {
    slug: "batch-tiktok-transcription",
    title: "Batch TikTok Transcription — 10 Videos",
    description:
      "Transcribe several public TikTok videos into one evidence matrix with source status, timestamps, message fields, and exportable results.",
    eyebrow: "Batch workflow",
    h1: "Batch TikTok",
    h1Accent: "Transcription",
    subhead:
      "Process a focused set of public TikTok URLs and compare the resulting transcript evidence without losing failed sources or provenance.",
    toolMode: "transcript",
    introHeading: "Batch work should preserve differences between sources",
    intro:
      "Pasting many transcripts into one document hides which video supplied each line and often drops failures. ReelTranscript's Batch workspace keeps every URL, status, transcript, timestamp, and message field attached to its source so the comparison can be reviewed later.",
    workflowHeading: "Build a useful batch instead of a random collection",
    workflow: [
      "Define one comparison question and choose public videos that are genuinely comparable.",
      "Add up to three URLs on Free or ten URLs on Pro, then process the batch.",
      "Review failed sources and transcript errors before reading cross-video patterns.",
      "Export the evidence matrix or client brief with source URLs and gaps intact.",
    ],
    outputHeading: "Batch outputs for teams and researchers",
    outputs: [
      "Source-by-source transcripts with status and timestamps",
      "Comparable Hook, Problem, Solution, Proof, and CTA fields",
      "Repeated hook terms and evidence gaps across the selected set",
      "CSV or Markdown handoff for audit, research, or campaign review",
    ],
    guardrailHeading: "More URLs do not automatically create a representative sample",
    guardrail:
      "A convenience sample can reveal patterns in the videos you selected, but it cannot establish how an entire niche performs. Document why each source was included and avoid causal claims without audience, distribution, and outcome data.",
    related: ["tiktok-competitor-analysis", "tiktok-transcript-for-research", "tiktok-ad-transcript"],
    faqs: [
      { q: "How many videos can I transcribe together?", a: "Free users can compare up to three public videos. Pro campaign audits support up to ten URLs within the existing monthly transcript and minute allowances." },
      { q: "What happens when one URL fails?", a: "The failed source remains visible in the evidence set instead of silently disappearing, so the exported result does not pretend the batch was complete." },
    ],
  },
  {
    slug: "tiktok-transcript-for-ugc-agencies",
    title: "TikTok Transcripts for UGC Agencies",
    description:
      "Turn public or rights-cleared UGC videos into source-linked transcripts, script evidence, review notes, and client-ready campaign handoffs.",
    eyebrow: "Agency workflow",
    h1: "TikTok Transcripts",
    h1Accent: "For UGC Agencies",
    subhead:
      "Review creator scripts in batches, keep claims and corrections tied to each source, and hand clients evidence they can audit instead of an unlabeled transcript dump.",
    toolMode: "script",
    introHeading: "Move campaign review from replay loops to source-linked evidence",
    intro:
      "UGC agencies often receive creator drafts, live posts, and competitor examples across several chats and spreadsheets. A transcript is useful only when the team can trace every hook, product claim, proof point, and requested revision back to the correct video and timestamp. This workflow keeps that provenance intact while turning spoken content into a consistent review and client-handoff format.",
    workflowHeading: "A repeatable agency review workflow",
    workflow: [
      "Collect only public or rights-cleared individual video URLs and assign each one a creator, campaign, audience, and review purpose.",
      "Process a focused batch, then correct brand names, offer details, numbers, prohibited claims, and unclear lines against the source audio.",
      "Review Hook, Problem, Solution, Proof, and CTA fields beside timestamps so requested changes point to observable script evidence.",
      "Export a source-linked evidence matrix or client brief, retain failures and open questions, and save approved work to the Library for later comparison.",
    ],
    outputHeading: "What an agency can hand off",
    outputs: [
      "A creator-by-creator transcript set with public source URLs and status",
      "Timestamped notes for hooks, claims, proof, offer details, and calls to action",
      "A CSV evidence matrix for campaign-wide comparison and filtering",
      "A Markdown client brief that preserves corrections, failures, and unanswered review questions",
    ],
    guardrailHeading: "A transcript supports review; it does not grant usage rights or prove performance",
    guardrail:
      "Confirm creator permissions, campaign agreements, privacy obligations, and brand-claim requirements before processing or redistributing material. Do not copy competitor scripts, infer sales from views, or present an AI transcript as proof that a product claim is accurate. Human review remains necessary for names, numbers, regulated claims, and final client approval.",
    actionLinks: [
      {
        href: "/batch",
        title: "Build an evidence matrix",
        description: "Compare up to three public videos on Free or ten on Pro without losing source-level status.",
      },
      {
        href: "/tiktok-transcript-with-timestamps",
        title: "Review timestamped transcripts",
        description: "Return to uncertain names, claims, and product details without scrubbing through the whole video.",
      },
      {
        href: "/library",
        title: "Save approved campaign work",
        description: "Keep signed-in transcript and evidence records available for later review and reuse.",
      },
      {
        href: "/#pricing",
        title: "Compare Free and Pro limits",
        description: "Choose a plan based on monthly transcript, translation, batch, and Library needs.",
      },
    ],
    related: ["batch-tiktok-transcription", "tiktok-ad-transcript", "tiktok-competitor-analysis"],
    faqs: [
      {
        q: "Can a UGC agency review several TikTok scripts together?",
        a: "Yes. The Batch workspace keeps each URL, source status, transcript, timestamp, and message field separate while producing a comparable evidence matrix. Free supports up to three URLs and Pro campaign audits up to ten.",
      },
      {
        q: "Does ReelTranscript score which UGC creative will win?",
        a: "No. It structures observable script evidence. Predicting performance also requires creative, audience, spend, placement, timing, and conversion data that a transcript alone cannot provide.",
      },
      {
        q: "Can I send the result to a client?",
        a: "You can export an evidence CSV or Markdown brief. Review errors, rights, confidential information, and client-specific claim requirements before sharing it.",
      },
    ],
  },
  {
    slug: "tiktok-transcript-for-research",
    title: "TikTok Transcript for Research",
    description:
      "Create a source-linked TikTok transcript for qualitative research, claim review, coding, quotation checks, and evidence handoff.",
    eyebrow: "Research workflow",
    h1: "Use TikTok Transcripts",
    h1Accent: "For Research",
    subhead:
      "Keep the public source URL, transcript, timestamps, corrections, and evidence gaps together for a more reviewable research trail.",
    toolMode: "transcript",
    introHeading: "A research transcript needs provenance",
    intro:
      "Copying spoken text into a note removes the link between a claim and its source. A research-ready workflow keeps the URL, collection rationale, transcript status, timestamps, and corrections visible so another reviewer can reproduce or challenge the interpretation.",
    workflowHeading: "Create a defensible source record",
    workflow: [
      "Record the public URL, access date, selection rule, and research question.",
      "Generate the transcript and correct only what can be checked against the source.",
      "Use timestamps for quotations and mark inaudible, uncertain, or unavailable material explicitly.",
      "Export source-level evidence before coding themes or asking an AI assistant to summarize it.",
    ],
    outputHeading: "Evidence worth retaining",
    outputs: [
      "Original public URL and source status",
      "Timestamped transcript segments and documented corrections",
      "Structured message fields that remain traceable to source lines",
      "Failed-source and missing-evidence records instead of a falsely complete dataset",
    ],
    guardrailHeading: "Transcription is not research consent or factual verification",
    guardrail:
      "Follow your institution's ethics, privacy, copyright, citation, and data-retention requirements. A transcript records audible speech; it does not verify the speaker's claims or authorize reuse of personal information.",
    related: ["batch-tiktok-transcription", "tiktok-transcript-for-chatgpt", "tiktok-competitor-analysis"],
    faqs: [
      { q: "Are timestamps always available?", a: "Not every source returns the same timing quality. Treat missing timestamps as a limitation and verify important quotations directly against the video." },
      { q: "Can I cite the generated transcript as the source?", a: "Citation practices vary. Usually retain and cite the original video and access date, using the generated transcript as a working aid rather than replacing the primary source." },
    ],
  },
];

export function getUseCase(slug: string): UseCasePage | undefined {
  return USE_CASES.find((page) => page.slug === slug);
}
