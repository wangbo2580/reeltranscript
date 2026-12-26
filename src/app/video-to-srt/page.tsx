import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { AudioExtractTool } from "@/components/tools/AudioExtractTool";

const path = "/video-to-srt";
const title = "Video to SRT Subtitle Generator";
const description = "Extract audio from a local video, listen before uploading, and get a timed transcript. SRT export requires Pro or an eligible minute-credit job.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: { title, description, url: path },
};

export default function Page() {
  return (
    <>
      <Header />
      <main id="top">
        <section className="relative overflow-hidden px-4 pb-10 pt-14">
          <div className="glow-hero" />
          <div className="relative z-10 mx-auto max-w-3xl">
            <div className="mb-4 flex justify-center"><SectionLabel>Subtitle workflow</SectionLabel></div>
            <h1 className="h-display text-center text-3xl font-extrabold text-ink sm:text-[2.6rem]">{title}</h1>
            <p className="mx-auto mb-7 mt-4 max-w-xl text-center leading-7 text-body">Preview the audio locally first. Upload only when you’re ready. SRT export requires timecodes and Pro or an eligible minute-credit job.</p>
            <AudioExtractTool slug="video-to-srt" bridge={{
              line: "Check timing before importing your captions.",
              ctaHref: "/subtitle-validator",
              ctaLabel: "Validate an SRT file",
            }} />
          </div>
        </section>
        <article className="prose-reel mx-auto max-w-3xl space-y-4 px-4 pb-16 leading-7 text-body [&_a]:text-irislight [&_a]:underline">
          <h2 className="text-xl font-semibold text-ink">From a video file to timed captions</h2>
          <p>Use a video you have permission to process. The browser extracts the first audio track as a 128 kbps MP3. Play it before sending. If the dialogue is missing, <Link href="/guides/instagram-reels-no-audio">check the track</Link> or try a different export.</p>
          <p>Audio uploads are limited to 8 MB on Free and 80 MB on Pro. The server checks your allowance. A text-only transcript can be copied or saved as TXT. SRT needs start and end times for each cue.</p>
          <p>After export, import the SRT alongside the original video. Compare the first and last lines with the voice, then <Link href="/subtitle-validator">check overlapping cues</Link> or <Link href="/tools/srt-editor">edit the timing</Link>. For audio only, use the <Link href="/tools/audio-extractor">audio extractor</Link>.</p>
          <h2 className="pt-5 text-xl font-semibold text-ink">How to convert MP4 to SRT without losing sync</h2>
          <p>Start with the exact cut that will receive the subtitles. A fifteen second social clip and the opening fifteen seconds of a longer interview can contain the same words at different times. A logo, a jump cut or a half second of silence at the beginning changes where every caption belongs. Save the finished video under a distinct name and leave the working project intact.</p>
          <p>Choose the video in the tool above. The first time you open a file, the browser loads the audio processing software. Give it a moment, especially on a phone. When the audio player appears, press play. Listen for the first complete sentence, a line near the middle and the final word. If the last sentence cuts off, fix the source before you spend an allowance on speech recognition.</p>
          <p>The audio preview is local. The separate upload button sends the extracted audio for transcription. It does not send the pictures for interpretation. A title card that says “Bookings close Friday” will need a caption you write yourself if nobody reads it aloud. The same applies to a price, a spelling correction or a diagram that only appears on screen.</p>
          <h2 className="pt-5 text-xl font-semibold text-ink">Which file should you use?</h2>
          <p>For a finished MP4 with clear narration, use the video itself. For an interview with several camera angles, use the edited master that includes every speaker. A camera microphone may pick up the host while the guest is recorded on a separate channel. Hearing only the questions in the preview is a good reason to stop and export a combined dialogue mix.</p>
          <p>For a tutorial with loud background music, make a second export with the music muted. Keep the full timeline including pauses and opening graphics. You can use the cleaner copy to generate subtitles for the published version as long as both cuts run at the same speed and all edits occur at the same times. Name the clean file so nobody mistakes it for the audience copy.</p>
          <p>An example makes this distinction useful. A cooking video begins with two seconds of a finished dish before the presenter speaks. The editor sends you a voiceover that starts immediately. The words are easy to hear, but the captions will appear two seconds early. Exporting the voiceover from the beginning of the project preserves the opening silence and removes that correction from every cue.</p>
          <h2 className="pt-5 text-xl font-semibold text-ink">Check the size and processing allowance</h2>
          <p>The number beside the preview describes the extracted audio. A large high resolution video can produce a small audio file because the pictures stay out of the upload. At 128 kilobits per second, one minute of audio takes roughly 960,000 bytes before container overhead. Five minutes takes about 4.8 million bytes. Use the actual size shown in the tool when deciding whether the file fits.</p>
          <p>Check duration separately. A small file can exceed the free five minute length limit. A very short file can also fail if its duration cannot be read. Wait for the duration to appear before you submit. If it remains unavailable, try exporting a short sample from your editor with an ordinary audio track, then open the sample here and check the player again.</p>
          <p>If you only need a quote, trim a copy to the relevant passage. Keep a note of the original start time. A subtitle generated seven seconds into a clip that begins at one minute in the master belongs at one minute and seven seconds in the full video. Add that offset only if you intend to attach the subtitles to the full master.</p>
          <h2 className="pt-5 text-xl font-semibold text-ink">Read a SubRip subtitle file</h2>
          <p>An SRT file contains a sequence of numbered blocks called cues. Each cue has a start time, an end time and the text viewers see in that interval. A blank line separates neighboring cues. Here is a short example you can compare with the exported file.</p>
          <pre className="overflow-x-auto rounded-xl border border-line bg-canvas p-4 text-sm text-ink">{`1
00:00:01,200 --> 00:00:03,400
Fold the paper in half.

2
00:00:03,500 --> 00:00:05,600
Then press along the edge.`}</pre>
          <p>The first line appears at one second and two hundred milliseconds. It disappears at three seconds and four hundred milliseconds. The next line appears a tenth of a second later. The comma separates seconds from milliseconds. A dot in that position is common in WebVTT and is worth checking when an editor rejects a file copied from another format.</p>
          <p>Open the file in a plain text editor if you want to inspect a particular cue. Keep the arrow and both time values on the same line. If your editor hides filename extensions, verify that the saved name really ends in .srt. A file named lesson.srt.txt may appear to be a subtitle file in the folder and still be treated as a text document during import.</p>
          <h2 className="pt-5 text-xl font-semibold text-ink">Turn an accurate transcript into readable subtitles</h2>
          <p>First listen for meaning. Check names, product numbers, fractions and short negative words. In a repair demonstration, “do not tighten this screw” and “tighten this screw” lead to opposite actions. Play the original recording again before changing a word you are unsure about. A transcript that reads smoothly can still contain an important error.</p>
          <p>Then read the captions at normal playback speed with the sound muted. Notice where your eyes have to hurry. Split a long explanation at a natural pause. Keep a number next to its unit and a first name next to the surname when possible. If a split leaves a single word flashing on screen, move that word into a neighboring cue and replay the transition.</p>
          <p>For example, a speaker says “Fold the paper in half, then press along the edge.” A useful break comes after “half” because the viewer can finish the first action before reading the second. Splitting after “the” makes the viewer wait for the object. On a narrow phone, check the actual line wrapping inside the destination player before approving the text.</p>
          <p>If two people alternate quickly, make each change of speaker clear. A short speaker name or a consistent dialogue marker can help when the speaker is off camera. Add meaningful sounds by hand when the audience needs them to follow the scene. A doorbell that explains why someone leaves the room is more useful than a running description of background traffic.</p>
          <h2 className="pt-5 text-xl font-semibold text-ink">Fix subtitles that appear early, late or out of sync</h2>
          <p>Look at three points before you edit anything. Find an unmistakable first word, a phrase near the middle and the last spoken line. Write down the difference between each voice and its caption. The pattern tells you which correction to try and whether a single adjustment is likely to work.</p>
          <p>If every caption is about one second late, try moving all cues one second earlier in a copy. Check that the first cue still has a valid start time. If the beginning is correct and the end falls increasingly behind, compare the running times of the caption source and the final video. A speed change calls for retiming or a fresh transcript from the final cut.</p>
          <p>A sudden change halfway through the video often points to an edit. Suppose the first ten cues are correct and everything after a deleted title card arrives three seconds late. Leave those first ten cues alone. Correct the affected section, then review the cue immediately before and after the cut. Shifting the entire file would spoil the part that already worked.</p>
          <h2 className="pt-5 text-xl font-semibold text-ink">What to do if you get text but no SRT</h2>
          <p>Save the words first. A plain text transcript gives you an editable record even when the recognition result contains no usable timecodes. Check whether the interface says timing is unavailable or whether it offers an export that requires an eligible job. These messages describe different situations. A change in account access cannot create missing timestamps.</p>
          <p>If you already have a valid timed file and only need another format, use the <Link href="/tools/subtitle-converter">subtitle converter</Link> instead of processing the video again. If you have just a few lines and no timing, listen to the final edit and mark the start and end of each line manually. Check every cue against the voice before you deliver the result.</p>
          <h2 className="pt-5 text-xl font-semibold text-ink">Deliver subtitles to an editor or client</h2>
          <p>Keep the video and subtitle file together with matching base names such as demo-final.mp4 and demo-final.srt. For multiple languages, add a clear language label and tell the recipient which file to select. Include a note if a name needs confirmation or if you left an unclear phrase for review. Preserve a separate copy of the first export so later revisions are easy to compare.</p>
          <p>Import the subtitle file into the intended player or editing project. Select the caption track and test the first line, the fastest passage and the ending. Check punctuation and accented letters. Broken characters can indicate a text encoding problem. Saving a copy as UTF-8 and importing it again is a useful first check. Look for duplicated captions if the original video already contains visible text.</p>
          <p>Finally, decide how the audience will see the captions. A separate SRT lets a compatible player show or hide a text track. To make the words part of the picture, import the cues into your video editor, position them away from faces and controls, then render a new video with the captions visible. Open that exported video on a phone before handing it off. Keep the editable SRT alongside it so a spelling correction does not require another transcription.</p>
        </article>
      </main>
      <Footer />
    </>
  );
}
