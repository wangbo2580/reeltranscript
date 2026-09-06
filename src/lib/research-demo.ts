import { analyzeTranscript } from "./script-analysis";
import type { ResearchSource } from "./research-pack";

// Original fictional scripts created for this walkthrough, not fetched videos.
// Times are illustrative; do not treat this fixture as a provider canary or usage.
const scripts = [
  ["Still wasting time searching your desk?", "Try putting one tray beside your keyboard for loose notes.", "Keep today's three tasks on one card.", "Try the layout tomorrow and note what you would change."],
  ["Here is my two-minute desk reset.", "I put papers in one tray and leave only today's task card visible.", "This is a description of the setup, not a measured productivity result.", "Save this checklist if you want to try it."],
  ["Before buying more desk storage, list what keeps getting lost.", "A tray might help with loose notes, but it will not solve every workspace problem.", "Choose one change to test this week."],
];

export const RESEARCH_DEMO: ResearchSource[] = scripts.map((lines, index) => {
  const timestamps = lines.map((text, i) => ({ text, start: i * 5, end: (i + 1) * 5 }));
  const transcript = lines.join(" ");
  const analysis = analyzeTranscript(transcript, timestamps);
  // Demonstrate an explicit review, not an assertion that a factual claim is true.
  analysis.hook = { text: lines[0], start: 0, end: 5, segmentIndex: 0, method: "manual" };
  analysis.proof = { text: "No measured outcome or independently verified proof is supplied.", method: "unresolved" };
  return { label: `Original demo script ${String.fromCharCode(65 + index)} — not a public video`, status: "done", transcript, timestamps, analysis };
});
