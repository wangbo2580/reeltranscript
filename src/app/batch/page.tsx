import Link from "next/link";
import { Modes } from "@/components/Modes";
import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { BatchWorkspace } from "@/components/batch/BatchWorkspace";
import { ResearchExample } from "@/components/batch/ResearchExample";
import { SITE } from "@/lib/site";

const BATCH_METADATA_TITLE = "Batch Transcribe TikTok & Reel Videos — Free Batch Transcript Tool";
const BATCH_METADATA_DESCRIPTION =
  "Transcribe multiple public TikTok or Instagram Reel URLs in one batch — up to 3 on Free, 10 with Pro — and export timestamped transcripts as a source-linked evidence report.";

export const metadata: Metadata = {
  title: BATCH_METADATA_TITLE,
  description: BATCH_METADATA_DESCRIPTION,
  alternates: { canonical: "/batch" },
  robots: { index: true, follow: true },
  openGraph: {
    title: BATCH_METADATA_TITLE,
    description: BATCH_METADATA_DESCRIPTION,
    url: `${SITE.url}/batch`,
    siteName: SITE.name,
    type: "website",
  },
  twitter: {
    card: "summary",
    title: BATCH_METADATA_TITLE,
    description: BATCH_METADATA_DESCRIPTION,
  },
};

export default function BatchPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1200px] px-4 py-7 sm:px-6 sm:py-12">
        <div className="mx-auto mb-5 max-w-3xl text-center">
          <div className="text-xs font-bold uppercase tracking-[0.1em] text-irislight">
            Research · Check links before you run
          </div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-ink sm:text-4xl">
            Compare TikTok and Reel transcripts
          </h1>
          <p className="mt-3 text-base leading-7 text-muted">
            Paste links, check the cost, then compare opening lines and supporting quotes. Export a CSV or a
            research brief.
          </p>
        </div>
        <Modes active="Research" />
        <BatchWorkspace />
        <ResearchExample />
        <article className="legal-prose mx-auto mt-10 max-w-3xl">
        <h2>Estimate a batch before transcribing videos</h2>
        <p>Start with one question that all the clips can help answer. For example, how do three creators explain the same kitchen tool before they show it working? Copy the public link for each individual video into the box above, one per line. Use direct TikTok video or Instagram Reel addresses where possible. Check that the accounts and clips match your notes before asking for an estimate. The list shows which sources will be included.</p>
        <p>Checking links is a separate action from running them. The check may look up video information to find a duration. It does not start transcription or reserve a place in your allowance. Wait for the per-source results and read the summary. Use the second button only when the selected clips and any requested pack minutes match what you intended. You can cancel a preview, change your selection and check again.</p>
        <h2>Read the list before spending minutes</h2>
        <p>The number beside a source refers to its position among the nonempty lines. If a direct Reel link appears twice with different sharing tags, the list can reduce both to the same Reel address. Known TikTok video links can also point to one video despite a different mobile hostname, creator spelling or tracking query. The duplicate row points back to the first selected copy. You can deselect that first copy and inspect which remaining entry takes its place.</p>
        <p>Two short links may redirect to the same video even when their codes differ. On the other hand, two different video IDs can carry identical footage reposted by separate accounts. The list cannot identify every redirect or compare the contents of videos before transcription. Open uncertain links yourself, copy the final public addresses and decide whether a repost belongs in the comparison. Keep both when the authors add different spoken commentary that matters to your question.</p>
        <p>A line marked Check link needs attention before it can join the selection. Remove the surrounding share message, make sure the URL occupies a line of its own and copy it again from the video if the end is missing. A recognizable web address is only the first test. A profile, expired story or restricted post may still yield no playable media. Use a source you have permission to process and avoid private links or addresses containing account information.</p>
        <h2>Choose a subset that fits</h2>
        <p>For a free comparison choose two or three distinct clips within the available daily allowance. Pro can check a group of up to ten at a time. If you have pasted a longer shortlist, uncheck rows until the selected group fits. A list above the group limit cannot give you a complete duration estimate. Keep a separate copy of the larger list with your research notes, particularly if you intend to compare several groups against one reference video.</p>
        <p>Suppose you have four clips showing the same product. The first two open with a demonstration, the third opens with a question and the last contains only a title card and music. For a comparison of spoken openings, select the first three. Record why the fourth was excluded. For a separate study of visual hooks, the fourth clip may be exactly the example you need, but its visual information will require a different review.</p>
        <p>After you change a checkbox, check the list again. Removing a source can change which later row fits within the remaining allowance. Another tab can also use a job between the check and the run. Read the latest confirmation before accepting it. If the allowance has changed, return to the preview and reassess the group. A preview is a planning aid, and the service checks the actual request again when processing begins.</p>
        <h2>Interpret the time and the balance</h2>
        <p>The clock on a priced row shows minutes and seconds of media. A free use counts against the daily allowance. A Pro result uses the applicable monthly job and duration allowances. A row asking for pack confirmation gives a whole number of pack minutes for that source. The total at the bottom covers the ready pack rows. Reused work and unavailable sources are excluded from that amount. A group can therefore have a zero pack estimate and still consume free or Pro capacity.</p>
        <p>Consider two eligible videos that both need pack minutes. One lasts sixty one seconds, the other fifty nine seconds. Their combined runtime is exactly two minutes, yet the first needs two whole minutes and the second needs one. Rounding happens separately for each source. With two available minutes the first can fit while the second shows a shortfall. The total required for both is three. You can leave the second out of this run or reconsider which sources to combine.</p>
        <p>A shortage describes the known rows evaluated together. For example, if the first clip cannot fit, the preview can still allocate the available balance to a later shorter clip. Check the actual labels to see which one is ready. A monthly job or minute limit is a separate restriction. Do not assume that buying minutes will lift a batch size limit or make a video above the supported length processable.</p>
        <p>Unknown duration means the check could not price that row. It may be a temporary lookup problem or a source the service cannot read. Confirm playback while signed out, replace a redirect with its destination and check again later if necessary. An unknown row will be skipped. Treat your budget for that part of the project as unresolved, even when every other row has a price.</p>
        <h2>Reuse a finished source and protect earlier work</h2>
        <p>When a completed source is still in the current workspace, a matching selected link can be marked for reuse. This is useful when adding a second demonstration to an existing comparison. Look for the reuse label before proceeding. If you expected a match and see a new use instead, stop and compare the two addresses. Check whether you are in the same browser and workspace and whether the earlier result actually finished.</p>
        <p>Save a copy of important results before starting a different group. The next run builds a comparison from the selected rows. Earlier results that you leave out may disappear from the visible matrix. A local draft is optional and intended for temporary recovery on this device. It can be lost when browser data is cleared. Leave it off when working on a shared machine and avoid entering private client details into project names or tags.</p>
        <p>Watch the progress as individual items finish. If a source fails, read its message and keep the successful evidence. A request that appeared to time out may already have reached the service. Check the previous result and usage before approving a separate request. If the original is inaccessible, document the gap and work with the remaining sources. Missing speech cannot tell you that a particular claim was absent from the video.</p>
        <h2>Turn the comparison into a useful research brief</h2>
        <p>Begin with the first complete spoken thought from each clip. Separate a promise from the example offered in support. “This takes ten seconds” is a claim. “Watch as I set the timer” is a direction to the viewer. The accompanying picture might show a real measurement, but the spoken words alone do not establish the elapsed time. Replay the shot and describe any visual evidence separately with its time and source.</p>
        <p>Look for a meaningful difference rather than counting repeated words alone. Two creators may both say “easy” while one shows a short setup and the other discusses cleanup. Give the statements different labels in your notes. A third creator might describe the same setup without using that adjective. Compare the actual task each viewer sees. Keep a quote and its surrounding sentence together when the second sentence qualifies the first.</p>
        <p>Export the evidence CSV when you want to sort the rows or inspect source coverage. Open it as text data and verify the original links, the failed entries and any quotes containing punctuation. Use the client brief for a readable handoff. Review the wording, add your observations and identify the limits of the sample. Three videos selected for a similar opening can illustrate different techniques, but they cannot tell you which technique drives more purchases.</p>
        <h2>Compare two drafts of the same clip</h2>
        <p>
          Open Review source on a completed row, then Review script &amp; export lines. Use Compare another draft
          for a second version with one line per original row. The comparison uses line positions. If a reviewer split
          a sentence, join its parts before comparing. Equal row counts alone cannot detect a swapped line.
          Check the original wording and time beside each proposed change before accepting it or keeping the original.
        </p>
        <p>
          Use Changes only to isolate revisions, then Download line CSV for a table of the entire selected source.
          The file keeps both versions, the decision, the reviewed text and your note in separate columns.
          Rejected proposals remain visible in that audit file. Use the script TXT instead when an editor should
          see only the original lines and approved edits with your notes. Neither download replaces the group evidence
          CSV. Finish this separate review before switching rows, editing the main transcript or closing the workspace.
        </p>
        <h2>Take one clip from research to subtitles</h2>
        <p>A comparison often ends with one clip selected for editing. Return to that specific source and check the final cut. The evidence report is organized around claims and excerpts, while a subtitle track needs complete timed dialogue. For a delivery in another language, the <Link className="text-irislight" href="/guides/transcription-vs-translation-for-subtitles">transcription and translation guide</Link> explains what to keep from the original and which steps need a language reviewer.</p>
        <p>If the editor has already prepared two aligned subtitle tracks, use the <Link className="text-irislight" href="/bilingual-subtitle-maker">bilingual subtitle maker</Link> to check their cue boundaries and combine the reviewed words. Keep the subtitle delivery separate from the research export. Label the files with the source, language and version so a reviewer can return from an excerpt to the precise video used for the final captions.</p>
        <h2>Reconnect after an interrupted comparison</h2>
        <p>Use Recheck failed rows in last group to return to that group, even if you have since changed the shortlist. Copy any new links elsewhere first. This check looks for outstanding receipts on unsuccessful rows in this tab. If a previous request still appears active, wait before checking again. If it finished, look for a saved copy. A status check cannot retrieve the missing transcript itself. When status cannot be established, verify the original account and balance before considering a separate job.</p>
        <p>When the fresh estimate is ready, confirm the reuse labels beside completed clips. Your existing draft fields should stay with those sources. Run only when the remaining eligible rows and the cost look right. In the matrix choose Review source to open the transcript, including a plain result without timing. The collection time refers to when this browser received the result. It cannot establish when the creator published the post.</p>
        <p>For a longer passage use the <Link href="/tiktok-quote-finder" className="text-irislight">quote finder</Link> with the reviewed transcript. If only part of the passage arrives in your notes, <Link href="/guides/copy-tiktok-transcript-on-phone" className="text-irislight">check the pasted copy</Link> before using the quotation.</p>
        </article>
      </main>
      <Footer />
    </>
  );
}
