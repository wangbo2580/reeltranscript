import { cleanTikTokLink } from "./tiktok-check";
import { formatTimestamp } from "./time";

export type Line = { text: string; time?: string };
export function linesFromText(value:string):Line[]{
  return value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map(text=>{
    const m = text.match(/^\[(?:(\d{1,3}):)?(\d{1,3}):([0-5]\d)\]\s+(.+)$/);
    if(!m || (m[1] && +m[2]>59)) return {text};
    return {text:m[4],time:formatTimestamp(+(m[1]||0)*3600 + +m[2]*60 + +m[3])};
  });
}
export function findLines(lines:Line[],query:string){
  const normalize=(s:string)=>s.normalize("NFKC").toLowerCase().trim().replace(/\s+/g," ");
  const needle=normalize(query);
  return needle ? lines.flatMap((l,i)=>normalize(l.text).includes(needle)?[i]:[]) : [];
}
export function quoteBlock(lines:Line[],i:number,source:string,captured:string){
  const link=source.trim() ? cleanTikTokLink(source.trim()) : "";
  if(link===null)throw Error("Use one public TikTok video link or leave the source blank.");
  const display=(line:Line)=> (line.time ? "["+line.time+"] " : "")+line.text;
  return [i>0&&"Before: "+display(lines[i-1]),"Quote: "+display(lines[i]),
    i+1<lines.length&&"After: "+display(lines[i+1]),link&&"Source: "+link,"Note created (UTC): "+captured].filter(Boolean).join("\n");
}
export function comparePaste(a:string,b:string){
  const norm=(s:string)=>s.replace(/\r\n?/g,"\n");
  if(!b)return "Paste your copy to compare it.";
  const left=norm(a),right=norm(b);
  if(left===right)return "Full match including the last line.";
  if(left.startsWith(right))return "The end is missing. Check the last line.";
  if(left.endsWith(right))return "The beginning is missing. Check the first line.";
  const lines=left.split("\n"),copy=right.split("\n");
  const index=lines.findIndex((l,i)=>l!==copy[i]);
  return "First difference at line "+(index<0?lines.length+1:index+1)+". Check spacing and punctuation.";
}
