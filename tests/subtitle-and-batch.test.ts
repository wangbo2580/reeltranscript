import test from "node:test";
import assert from "node:assert/strict";
import { pairTracks, pairedSrt } from "../src/lib/paired-srt";
import { cleanList, costLabel, selectBatch, sourceKey, sourceLink } from "../src/lib/batch-selection";
const cue = (a:number,b:number,text:string) => "3\n00:00:0"+a+",000 --> 00:00:0"+b+",000\n"+text;
test("pair by time, preserve edits, require review and support reverse order",()=>{
  const a=cue(1,4,"Hola\nAna"), b=cue(2,4,"Hello Ana");
  const pairs=pairTracks(a,b);
  assert.throws(()=>pairedSrt(pairs,false,false),/Review/);
  assert.match(pairedSrt(pairs,true,true),/01,000 --> 00:00:04,000\r\nHello Ana\r\nHola\r\nAna/);
  assert.equal(pairTracks(a,a)[0].shifted,false);
});
test("reject ambiguous, unmatched and invalid tracks",()=>{
  const a=cue(1,4,"A"), b=cue(4,7,"B");
  assert.throws(()=>pairTracks(a,b),/shared time/);
  assert.throws(()=>pairTracks(a+"\n\n"+b,a),/missing/);
  assert.throws(()=>pairTracks(a+"\n\n"+b,cue(1,3,"x")+"\n\n"+cue(3,7,"y")),/multiple/);
  assert.throws(()=>pairTracks(a,"WEBVTT"),/Translation/);
});
test("collapse known variants before applying cap and allow another representative",()=>{
  const list=["https://m.tiktok.com/@ad/video/12345678/?a=1","https://www.tiktok.com/@b/video/12345678","https://instagram.com/reels/abcDEF/?igsh=a","https://www.instagram.com/reel/abcDEF/","https://instagram.com/reel/AbcDEF/","bad line"];
  const first=selectBatch(list.join("\n"),[]);
  assert.deepEqual(first.planned.map(r=>r.i),[0,2,4]);
  assert.equal(sourceKey(sourceLink(list[0])),sourceKey(sourceLink(list[1])));
  assert.deepEqual(selectBatch(list.join("\n"),[0,2]).planned.map(r=>r.i),[1,3,4]);
  assert.equal(sourceLink("https://user:password@www.tiktok.com/@a/video/1234567"),"");
});
test("clean download keeps order and case, without fetching or exporting redirects or tracking", () => {
  const input = [
    "https://m.tiktok.com/@a/video/12345678?utm_source=test",
    "https://www.tiktok.com/@b/video/12345678",
    "https://instagram.com/reels/abcDEF/?igsh=a",
    "https://instagram.com/reel/AbcDEF/",
    "https://www.instagram.com/reel/abcDEF/",
    "https://vm.tiktok.com/SomeShort/",
    "https://instagram.com/share/12345/?secret=1",
    "https://instagram.com.invalid/reel/abcDEF/",
    "private note",
  ].join("\n");
  assert.deepEqual(cleanList(selectBatch(input, []).planned), [
    "https://www.tiktok.com/@a/video/12345678",
    "https://www.instagram.com/reel/abcDEF/",
    "https://www.instagram.com/reel/AbcDEF/",
  ]);
  assert.deepEqual(cleanList(selectBatch(input, [0,1,2,3,4]).planned), []);
});
test("show unknown, time, reuse and shortfall without treating estimates as charges",()=>{
  assert.equal(costLabel({index:0,state:"duration_required"}),"Unknown duration · skipped");
  assert.equal(costLabel({index:0,state:"insufficient",minutes:2,seconds:61}),"1:01 · Need 2 pack min · skipped");
  assert.match(costLabel({index:0,state:"reuse"}),/no new job/);
  assert.match(costLabel({index:0,state:"confirm_credits",minutes:2,seconds:61}),/2 pack min · confirm/);
});
