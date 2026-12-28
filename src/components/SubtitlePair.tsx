"use client";
import { useState } from "react";
import { pairTracks, pairedSrt } from "@/lib/paired-srt";
import { trackEvent } from "@/lib/analytics";

const original = "1\n00:00:01,000 --> 00:00:03,000\nNos vemos a las seis.\n\n2\n00:00:04,000 --> 00:00:07,000\nTrae el mapa.";
const translation = "7\n00:00:01,000 --> 00:00:03,000\nSee you at six.\n\n8\n00:00:04,200 --> 00:00:07,000\nBring the map.";
const button = "min-h-11 rounded-lg border border-line px-4 text-sm font-semibold text-ink";
export function SubtitlePair(){
  const [source,setSource] = useState("");
  const [target,setTarget] = useState("");
  const [example,demo] = useState(false);
  const [error,fail] = useState("");
  const [approved,approve] = useState(false);
  const [reverse,flip] = useState(false);
  const [pairs,show] = useState<ReturnType<typeof pairTracks>>([]);
  function reset(){show([]);approve(false);fail("");}
  const changes = pairs.filter(x => x.shifted).length;
  function download(){
    const a = document.createElement("a");
    a.download = "paired-subtitles.srt";
    a.href = URL.createObjectURL(new Blob([pairedSrt(pairs,reverse,approved)],{type:"application/x-subrip;charset=utf-8"}));
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    if(!example)
      trackEvent("bilingual_download_requested",{item_count:pairs.length,surface:"srt_pair"});
  }

  return <section aria-label="Combine SRT tracks" className="space-y-3 rounded-xl border border-line bg-surface p-4 text-sm text-body">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span>Paste two SRT tracks. Edit either box to correct a line.</span>
      <button className={button} disabled={!!(source || target)} onClick={()=>{reset();demo(true);setSource(original);setTarget(translation)}}>Try example</button>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      {["Original SRT","Translated SRT"].map((text,i)=><label key={text} className="min-w-0 font-semibold">{text}
        <textarea className="mt-1 block w-full rounded-lg border border-line bg-canvas p-2 font-mono text-sm font-normal"
          rows={6} value={i ? target : source} spellCheck={false} dir="auto" placeholder={(i ? translation : original).split("\n\n")[0]}
          onChange={e=>{reset();(i ? setTarget : setSource)(e.target.value)}}/>
      </label>)}
    </div>
    <div className="flex flex-wrap gap-3">
      <button className={button+" bg-iris text-white"} onClick={()=>{
        reset();
        try {
          const rows = pairTracks(source,target);
          show(rows);
          if(!example) trackEvent("bilingual_preview_ready",{item_count:rows.length,surface:"srt_pair"});
        } catch(e) { fail((e as Error).message); }
      }}>Pair by time</button>
      <button className={button} onClick={()=>{reset();demo(false);setSource("");setTarget("");flip(false)}}>Clear both</button>
    </div>
    {error && <p role="alert" className="text-red-400">{error}</p>}
    {pairs.length>0 && <>
      <p role="status">{pairs.length} pairs · {changes} timing differences. Output uses original times.</p>
      <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={reverse} onChange={e=>flip(e.target.checked)}/>Translation on top</label>
      <ol className="max-h-80 space-y-3 overflow-auto">
        {pairs.map((p,i)=><li key={i} className="rounded-lg bg-canvas p-3 [overflow-wrap:anywhere]">
          <div className="text-xs text-irislight">#{i+1} · {p.clock}</div>
          {p.shifted && <div className="text-xs text-amber-400">Check translation time · {p.targetClock}</div>}
          {(reverse?[p.target,p.source]:[p.source,p.target]).map((line,j)=><p key={j} className="whitespace-pre-wrap" dir="auto">{line}</p>)}
        </li>)}
      </ol>
      {changes>0 && <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={approved} onChange={e=>approve(e.target.checked)}/>I checked the differences. Use original times.</label>}
      <button className={button+" bg-iris text-white disabled:opacity-50"} disabled={changes>0&&!approved} onClick={download}>Download bilingual SRT</button>
    </>}
  </section>
}
