"use client";
import { useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { comparePaste, findLines, linesFromText, quoteBlock, type Line } from "@/lib/transcript-excerpt";

const field="mt-1 block w-full min-w-0 rounded-lg border border-line bg-canvas p-3 text-base text-ink";
const btn="min-h-11 rounded-lg border border-line px-3 font-semibold text-irislight disabled:opacity-50";
export function Takeaway({value,example=false,kind}:{value:string;example?:boolean;kind:string}){
  const [message,say]=useState("");
  const [pasted,paste]=useState("");
  const [practice,simulate]=useState(false);
  function emit(event:string){
    if(!example&&!practice)trackEvent(event,{surface:"transcript_handoff",result_type:kind});
  }
  async function copy(){
    if(practice){say("Practice block. Select the text or save TXT.");return;}
    try{await navigator.clipboard.writeText(value);}
    catch{say("Clipboard unavailable. Select the text or save TXT.");emit("clipboard_write_failed");return;}
    say("Copied. Paste below to verify.");emit("result_copy");
  }
  function save(){
    try {
      const a=document.createElement("a");
      a.href=URL.createObjectURL(new Blob([value],{type:"text/plain;charset=utf-8"}));
      a.download=kind+".txt";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      say("TXT requested. Open it to verify the last line.");emit("transcript_txt_requested");
    }catch{say("Download unavailable. Select the text instead.");emit("export_failed");}
  }
  return <div className="min-w-0 space-y-2">
    <label className="block">Selected text<textarea className={field} rows={5} readOnly value={value} dir="auto" /></label>
    {kind==="phone" && <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={practice} onChange={e=>{simulate(e.target.checked);say("")}}/>Practice a blocked copy</label>}
    <div className="flex flex-wrap gap-2">
      <button type="button" className={btn} onClick={copy}>Copy selection</button>
      <button type="button" className={btn} onClick={e=>{
        const t=e.currentTarget.parentElement?.parentElement?.querySelector("textarea");
        t?.focus();t?.select();say("Use your device’s Copy command, then paste to check.");emit("manual_selection_requested");
      }}>Select manually</button>
      <button type="button" className={btn} onClick={save}>Save selection TXT</button>
    </div>
    <p role="status">{message}</p>
    <label className="block">Paste back to check<textarea className={field} rows={2} value={pasted} onChange={e=>paste(e.target.value)} /></label>
    <p aria-live="polite">{comparePaste(value,pasted)}</p>
  </div>
}

export function QuoteSearch({lines,source,example=false}:{lines:Line[];source:string;example?:boolean}){
  const [query,set]=useState(example?"blue":"");
  const [page,go]=useState(0);
  const [date,stamp]=useState("");
  const hits=findLines(lines,query);
  const k=Math.min(page,hits.length-1);
  let note="",problem="";
  if(k>=0){
    try{note=quoteBlock(lines,hits[k],source,date)}
    catch(e){problem=(e as Error).message}
  }
  return <div className="space-y-3">
    <label className="block">Find words within a line<input className={field} value={query} onChange={e=>{set(e.target.value);stamp(new Date().toISOString());go(0)}}/></label>
    {problem && <p role="alert">{problem}</p>}
    {!!query.trim() && (k<0?<p role="status">No matching line. Try a shorter phrase or check the spelling.</p>:
      <div className="flex flex-wrap items-center gap-2">
        <span>Match {k+1} of {hits.length} · line {hits[k]+1}</span>
        <button type="button" disabled={!k} className={btn} onClick={()=>go(k-1)}>Previous match</button>
        <button type="button" disabled={k===hits.length-1} className={btn} onClick={()=>go(k+1)}>Next match</button>
      </div>)}
    {note && <Takeaway key={k+"-"+query+source} kind="quote" value={date ? note : note.split("\nNote created")[0]} example={example}/>}
  </div>
}

export function TranscriptTakeaway({phone=false}:{phone?:boolean}){
  const [value,set]=useState("");
  const [source,url]=useState("");
  const [example,demo]=useState(false);
  const [index,select]=useState(-1);
  const [revision,reset]=useState(0);
  const lines=value.split(/\r?\n/);
  const options=lines.flatMap((s,i)=>s.trim()?[i]:[]);
  const sample=phone?"Open the side door.\nBring the blue case.\nMeet me at gate seven.":"[0:02] Take the blue train.\n[0:06] Change at Central.\n[0:10] Follow the blue signs.\n[0:14] Exit at gate seven.";
  function change(text:string,practice:boolean){
    set(text);demo(practice);select(-1);reset(n=>n+1);
  }
  return <section className="space-y-3 rounded-xl border border-line bg-surface p-4 text-sm text-body">
    <div className="flex flex-wrap gap-2">
      <button className={btn} disabled={!!value||!!source} onClick={()=>change(sample,true)}>Try example</button>
      <button className={btn} onClick={()=>{change("",false);url("")}}>Clear all</button>
    </div>
    <label className="block">Paste transcript<textarea rows={5} className={field} dir="auto" placeholder={sample} value={value} onChange={e=>change(e.target.value,example)}/></label>
    {!phone && <label className="block">Public TikTok link (optional)<input className={field} value={source} onChange={e=>{url(e.target.value)}} /></label>}
    {value.length>100000||lines.length>2000 ? <p role="alert">Use up to 100,000 characters and 2,000 lines per section.</p>
      :!value.trim()?<p>Paste some text or try the example. No clipboard reading.</p>
      :phone ? <>
        <label className="block">Choose a passage<select className={field} value={index} onChange={e=>select(+e.target.value)}>
          <option value={-1}>Full transcript</option>
          {options.map(i=><option value={i} key={i}>Line {i+1}</option>)}
        </select></label>
        <Takeaway kind="phone" key={revision+"-"+index} value={index<0?value:lines[index]} example={example}/>
      </> : <QuoteSearch key={revision} lines={linesFromText(value)} source={source} example={example}/>}
  </section>
}
