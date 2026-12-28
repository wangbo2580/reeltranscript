import { SpokenExample } from "@/components/SpokenExample";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";


const title = "Transcription vs Translation for Subtitles";
const description = "Compare a spoken line, a transcript, an English translation and timed bilingual subtitles. Pick the right step for your audio, existing text or SRT files.";
const url = "/guides/transcription-vs-translation-for-subtitles";
export const metadata = {title,description,alternates:{canonical:url},openGraph:{title,description,url}};

export default function Page(){
  return <>
    <Header />
    <main id="top" className="mx-auto max-w-3xl px-4 pb-20 pt-8 sm:pt-14">
      <div className="mb-6 text-center">
        <SectionLabel>Subtitle guide</SectionLabel>
        <h1 className="h-display mt-4 text-3xl font-extrabold text-ink sm:text-5xl">Transcription vs Translation for Subtitles</h1>
        <p className="mx-auto mt-3 max-w-xl text-base leading-7 text-body">Transcription writes down what you hear in the original language. Translation conveys that meaning in another language. Subtitles add the times when each line should appear.</p>
      </div>
      <section aria-label="Choose your starting material" className="rounded-xl border border-line bg-surface p-5">
        <h2 className="font-bold text-ink">What do you have?</h2>
        <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          <Link className="rounded-lg bg-iris p-4 font-semibold text-white" href="/tiktok-subtitle-downloader">Speech → original subtitles</Link>
          <Link className="rounded-lg border border-line p-4 text-irislight" href="/translate-tiktok-video-to-english">Speech → English subtitles</Link>
          <Link className="rounded-lg border border-line p-4 text-irislight" href="/bilingual-subtitle-maker">Two SRT files → paired subtitles</Link>
          <a className="rounded-lg border border-line p-4 text-irislight" href="#text">Untimed words → timing checklist</a>
        </div>
        <p className="mt-4 text-body">Spoken and transcribed: “El tren sale a las ocho.”</p>
        <p className="text-body">English translation: “The train leaves at eight.”</p>
        <SpokenExample />
        <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-canvas p-3 text-sm text-ink">{"1\n00:00:02,000 --> 00:00:05,000\nEl tren sale a las ocho.\nThe train leaves at eight."}</pre>
      </section>
      <article className="legal-prose mt-10">
        <h2>One recording, four useful results</h2>
        <p>Imagine a travel video in which a station attendant says “El tren sale a las ocho.” A producer needs to find the quote later. A Spanish transcript gives the producer the exact words to search. An English editor needs to understand the announcement. “The train leaves at eight” supplies that meaning. A viewer watching without sound needs to see the sentence as the attendant speaks. For that viewer, the file needs an entrance and an exit as well as the words.</p>
        <p>The sample above gives the announcement a three second window starting two seconds into an illustrative cut. Those times describe the example alone. If you edit the station shot down to one second, the same sentences will need another timing decision. A transcript can survive a change to the opening title without any changes to the words. A subtitle file can become unusable after exactly that edit.</p>
        <p>A fourth result helps a language teacher. Keep the Spanish line and its English equivalent together under a single time range. The learner can hear “sale” and see how the translator handled it in this context. A second file with only English may be more useful to someone following the story at speed. Ask who will read the result and where before you start processing the recording.</p>
        <h2>Decide what the viewer needs to recover</h2>
        <p>For an interview in the same language as its audience, start by transcribing the speaker. Keep expressions that shape the answer. “I think we left at eight” expresses doubt. Removing the opening words turns a recollection into a firm statement. Mark uncertain words for review in a working copy. If the assignment calls for a verbatim record, preserve hesitations and false starts even when a later subtitle version will be condensed for reading.</p>
        <p>For a viewer who cannot follow the spoken language, commission or prepare a translation after checking the transcript. The translator needs the surrounding exchange. A short reply such as “ya” in Spanish can express that something has already happened, acknowledge a request or convey impatience. The previous question and the action on screen may settle which reading fits. Review the exchange as a whole before fitting the reply into its available time.</p>
        <p>For someone who cannot hear the soundtrack, consider the information carried by sound alone. Suppose the station announcement ends and a departure whistle interrupts the next conversation. A useful caption might identify the whistle and label an unseen speaker. A speech transcript may miss both. Watch the sequence muted and ask whether the audience can explain why the travelers suddenly start running. Add relevant sound cues manually when the delivery requires them.</p>
        <h2>Start from audio when there is no text</h2>
        <p>Find the exact cut your audience will see. Play the public clip while signed out to check access. Listen near the beginning and at the quietest passage. A public page can still yield unusable audio if a track is muted, speech is buried under music or an introduction consists only of titles. If you control the production, obtain a clean spoken track or the original recording with permission. Keep its relationship to the final edit clear.</p>
        <p>For a public TikTok, the <Link className="text-irislight" href="/tiktok-transcript-generator">transcript generator</Link> is a useful starting point when the immediate question is what somebody said. Copy a sentence and compare it with the recording. First check the words that would change the story if they were wrong. In the station example those are the vehicle, the action and the time. A plausible sentence about an arrival can slip past a reader who expects a departure.</p>
        <p>If original captions are the requested deliverable, go directly to the <Link className="text-irislight" href="/tiktok-subtitle-downloader">single video subtitle workflow</Link>. Check that the result contains usable timed segments before promising a file. If your viewer needs a different language, choose the <Link className="text-irislight" href="/tiktok-translator">translator</Link> and set the intended target first. Read the current allowance before starting. A translation retry on an existing result and a fresh transcription of a link are different operations.</p>
        <h2 id="text">Give untimed words a timeline</h2>
        <p>Start with the final video and a copy of the approved text. Find the first spoken phrase in both. Listen for the beginning of the sound and mark the point where the phrase ends. Watch for words that were dropped or added during recording. A prepared script often differs from the performance. Record the difference in your working notes and decide whether the output should reflect the spoken line or an approved editorial rewrite.</p>
        <p>Work in short units of meaning. In “Take the next train if this one is full,” keep the condition close enough that a viewer understands when to act. Watch the pause before the condition and check whether splitting the sentence would briefly give the wrong instruction. A change of speaker, a completed thought or a clear pause can be a good boundary. A line ending in the middle of a name usually deserves another look.</p>
        <p>In a subtitle editor, set the in and out points for each unit while listening. Replay at normal speed and then without sound. Check for lines that disappear while you are still reading or remain over an unrelated shot. Compare the last entrance with the end of the edited video. Export a timed original before commissioning the next language. Dividing the total runtime evenly among sentences ignores pauses, changes in pace and the length of each thought.</p>
        <h2>Keep a verified SRT when changing languages</h2>
        <p>When the original subtitles already align with the picture, give the translator a copy of the file and a viewing reference. Explain which terms stay in the original language, how character names are spelled and what the audience knows. Ask for an example from a difficult passage early. The most useful sample may include a pun, a fast exchange or an instruction that refers to a label on screen.</p>
        <p>Preserve the clock lines while translating the dialogue. Read adjacent cues together to resolve references such as “it” or “there.” If the target language needs a different word order, check that the revised caption does not reveal a surprise before the corresponding action. Where one cue genuinely needs to become two, record the change and make a matching split in the original if you plan to combine both languages later.</p>
        <p>Once two separate files are ready, use the <Link className="text-irislight" href="/bilingual-subtitle-maker">bilingual subtitle maker</Link> to compare their time ranges and preview the line order. That step requires both languages to be present already. If your delivery system accepts selectable language tracks, provide the files separately as well. Test that the language selector displays the expected labels and that choosing one track does not leave another visible underneath.</p>
        <h2>Diagnose the error before repeating the work</h2>
        <p>If the recording says “ocho” and the Spanish line says “once,” the first error is in recognition. Correct the source and revisit the corresponding English line. A faithful English rendering of the wrong Spanish number would still mislead a passenger. Compare the corrected time in every place it appears, including a closing recap. Repeated errors sometimes survive because only the first occurrence was fixed.</p>
        <p>If the original correctly says “sale” but the English line reads “arrives,” inspect the translation in context. Review the surrounding verb and the screen showing the platform sign. If the English words are correct but appear during an earlier question, examine the timecodes and file version. Translating the sentence again will leave an edit mismatch untouched. Check for a missing introduction, a different playback speed or an extra cut before changing individual cues.</p>
        <p>If the information exists only in a picture, pause on the frame. A station board might list a platform number that nobody says aloud. Transcribe that visible detail separately if it matters to the assignment, identify its source in the review notes and decide how to present it. A voice transcription tool cannot establish the contents of a sign. A request for an English voice track requires an additional recording or dubbing workflow.</p>
        <h2>Choose a deliverable and test it like the recipient</h2>
        <p>A researcher may want a searchable paragraph with the source and a time reference. A video editor usually needs a timed file compatible with the sequence. A web producer may ask for WebVTT for a player, while an editor may request SRT. Ask for a sample import if you are unsure. Renaming a text file cannot supply missing timing information. A subtitle file also leaves the visuals untouched until a player displays it or an editor renders it into the picture.</p>
        <p>For a review copy, include the language pair, cut identifier and date in the filename. Keep the checked original, the translated version and any combined export distinct. Put open questions in a separate note keyed to the time and the opening words. A cue number alone becomes unreliable after a split. Ask the reviewer to return the exact corrected wording along with the point at which it should appear.</p>
        <p>Finish by watching the opening, the most crowded sentence and the last exchange on the intended device. Use the <Link className="text-irislight" href="/subtitle-reading-speed">reading speed checker</Link> to locate lines that deserve extra attention. Read the negative statements, dates and measurements aloud against the source. Then watch the entire cut with only the proposed audience track enabled. If viewers can follow the sequence, identify each speaker and understand the key instruction at the right moment, you have a concrete basis for accepting the delivery.</p>
      </article>
    </main>
    <Footer />
  </>;
}
