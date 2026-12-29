import test from "node:test";
import assert from "node:assert/strict";
import { comparePaste, linesFromText, findLines, quoteBlock } from "../src/lib/transcript-excerpt";

test("search within one line and include real context only",()=>{
 const rows=linesFromText("[0:03] First Blue TRAIN\n\nUntimed sentence.\n[1:02:03] Blue train!");
 assert.deepEqual(findLines(rows," BLUE   train "),[0,2]);
 assert.deepEqual(findLines(rows,"train untimed"),[]);
 assert.equal(rows[1].time,undefined);
 const note=quoteBlock(rows,2,"https://www.tiktok.com/@sample/video/12345678?utm_source=a","2026");
 assert.match(note,/Before: Untimed sentence.\nQuote: \[1:02:03\] Blue train!/);
 assert.doesNotMatch(note,/utm_source|After:/);
 assert.throws(()=>quoteBlock(rows,0,"https://example.com","2026"));
 assert.equal(linesFromText("[0:89] hello")[0].time,undefined);
});
test("compare line endings, truncation and edits",()=>{
 assert.match(comparePaste("a\nb","a\r\nb"),/Full match/);
 assert.match(comparePaste("a\nb","b"),/beginning/);
 assert.match(comparePaste("a\nb","a"),/end/);
 assert.match(comparePaste("a\nb\nc","a\nz\nc"),/line 2/);
 assert.match(comparePaste("a","a\nb"),/line 2/);
});
