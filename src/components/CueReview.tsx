"use client";

import { useState, useRef } from "react";
import { trackEvent } from "@/lib/analytics";
import { reviewSrt } from "@/lib/cue-review";

const sample = "1\n00:00:01,000 --> 00:00:03,000\nPack the blue bag and bring the keys.\n\n2\n00:00:03,500 --> 00:00:05,500\nSee you soon!";
const secondary = "rounded-xl border border-line px-4 py-2.5 text-sm font-semibold text-ink hover:border-irislight";
const primary = "rounded-xl bg-irisdeep px-5 py-3 font-bold text-white hover:bg-iris";
export function CueReview({speed}:{speed:boolean}) {
  const [text,setText] = useState("");
  const [limit,setLimit] = useState(speed?"16":"22");
  const [message,setMessage] = useState("");
  const [result,setResult] = useState<ReturnType<typeof reviewSrt>>();
  const [only,setOnly] = useState(false);
  const [size,setSize] = useState(20);
  const input = useRef<HTMLTextAreaElement>(null);
  const revision = useRef(0);
  function edit(value: string) {
    revision.current++;
    setText(value);setResult(undefined);setMessage("");setOnly(false);setSize(20);
  }
  async function open(file: File) {
    const version = ++revision.current;
    setResult(undefined); setMessage("");setOnly(false);
    if (file.size > 800000) return setMessage("Choose a smaller SRT file (up to 800 KB).");
    try {
      const source = new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer());
      if (version === revision.current) edit(source);
    } catch { if (version === revision.current) setMessage("Could not read this file. Save a UTF-8 copy and retry."); }
  }
  const surface = speed ? "subtitle-reading-speed" : "subtitle-line-breaker";
  function run() {
    revision.current++;
    try { setResult(reviewSrt(text,Number(limit),speed));
      if (text !== sample) trackEvent("cue_review_completed", {surface});
      setMessage("");setSize(20);setOnly(false); }
    catch(error){setResult(undefined);setMessage(error instanceof Error ? error.message : "Check the file format.");}
  }
  function download(){
    if (!result) return;
    const url = URL.createObjectURL(new Blob([result.output],{type:speed?"text/csv;charset=utf-8":"application/x-subrip;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download=speed?"reading-speed.csv":"wrapped.srt";
    document.body.appendChild(a);a.click();a.remove();
    if (text !== sample) trackEvent("cue_download_requested", {surface});setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  const flagged = result?.rows.filter(r=>r.flag) ?? [];
  const rows = (only ? flagged : result?.rows) ?? [];
  return <div className="space-y-4 rounded-2xl border border-iris/30 bg-surface p-4 text-left shadow-xl sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <label htmlFor="cues" className="font-bold text-ink">Paste plain SRT</label>
      <button type="button" className={secondary} onClick={()=>edit(sample)}>Try example</button>
    </div>
    <textarea id="cues" ref={input} spellCheck={false} className="block w-full rounded-xl border border-line bg-canvas p-3 font-mono text-base text-ink" rows={5} value={text} placeholder={sample.split("\n\n")[0]} onChange={e=>edit(e.target.value)} />
    <input className="block w-full text-sm text-body file:mr-2 file:rounded-lg file:bg-canvas file:p-2 file:text-irislight" aria-label="Open SRT" type="file" accept=".srt,text/plain,application/x-subrip" onChange={e=>{const f=e.target.files?.[0];if(f)void open(f);e.target.value="";}}/>
    <div className="flex flex-wrap items-center gap-3">
      <label className="flex flex-wrap items-center gap-2 text-body">{speed?"Target CPS":"Characters per line"}
        <input className="w-20 rounded-lg border border-line bg-canvas p-2 text-ink" type="number" min="1" max="100" value={limit} onChange={e=>{edit(text);setLimit(e.target.value)}} />
      </label>
      <button className={primary} onClick={run}>{speed?"Check speed":"Wrap lines"}</button>
      <button className={secondary} onClick={()=>edit("")}>Clear</button>
    </div>
    <p className="text-sm text-muted">Local only · 2,000 cues · 200,000 characters · No styling or overlapping cues</p>
    {message && <p role="alert" className="text-amber-300">{message}</p>}
    {result && <>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
        <p role="status" className="font-bold text-ink">{result.rows.length} cues · {flagged.length} {speed?"over target":"to review"}</p>
        <button onClick={download} className={primary}>{speed?"Download CSV":"Download SRT"}</button>
      </div>
      <label className="flex items-center gap-2 text-body"><input type="checkbox" checked={only} onChange={e=>{setOnly(e.target.checked);setSize(20)}}/>Show flagged cues only</label>
      {rows.slice(0,size).map(r=><div key={r.start} className="rounded-xl bg-canvas p-4 text-sm text-body">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className={r.flag?"text-amber-300":"text-irislight"}>#{r.id} · {r.clock}</strong>
          <button className={secondary} onClick={()=>{
            const t=input.current;if(!t)return;
            const start=t.value.indexOf(r.clock)+r.clock.length+1;
            t.focus(); t.setSelectionRange(start,start+r.before.length);
            t.scrollTop=(t.value.slice(0,start).split("\n").length-2)*parseFloat(getComputedStyle(t).lineHeight);
          }}>Edit cue</button>
        </div>
        {speed ? <><p className="mt-2 font-semibold">{r.count} characters · {r.ms} ms · {r.cps.toFixed(3)} CPS · {r.extra ? "+"+r.extra+" ms needed":"Within target"}</p><p className="whitespace-pre-wrap break-words">{r.before}</p></> :
        <div className="mt-3 grid gap-4 sm:grid-cols-2">{[r.before,r.after].map((v,i)=><div key={i} className="min-w-0">
          <b>{i?"After":"Before"}</b><p className="whitespace-pre-wrap break-words text-base text-ink">{v}</p></div>)}</div>}
        {!speed && r.flag && <p className="mt-2 text-amber-300">{r.wide?"Long token exceeds target.":"More than two lines. Review the cue."}</p>}
      </div>)}
      {rows.length>size && <button className={secondary} onClick={()=>setSize(size+20)}>Show more cues</button>}
    </>}
  </div>;
}
