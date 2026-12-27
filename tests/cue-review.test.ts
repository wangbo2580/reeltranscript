import {test} from "node:test";
import assert from "node:assert/strict";
import {reviewSrt} from "../src/lib/cue-review";
const src = "1\n00:00:01,000 --> 00:00:03,000\nPack the blue bag and bring the keys.\n\n2\n00:00:03,500 --> 00:00:05,500\nSee you soon!";
test("plain SRT reflow preserves words and timestamps even on CRLF input",()=>{
 const {rows,output}=reviewSrt(src.replaceAll("\n","\r\n"),22,false);
 assert.equal(rows[0].after,"Pack the blue bag and\nbring the keys.");
 assert.equal(reviewSrt(output,22,false).output,output);
 assert.equal(reviewSrt(src,17,false).rows[0].flag,true);
 assert.equal(reviewSrt(src.replace("See you soon!","今天下雨，记得带伞。"),5,false).rows[1].after,"今天下雨，\n记得带伞。");
 assert.ok(reviewSrt(src.replace("See you soon!","Northbound"),6,false).rows[1].wide);
});
test("CPS counts graphemes and rounds missing time up without exporting speech",()=>{
 const {rows,output}=reviewSrt(src,16,true);
 assert.deepEqual(rows.map(r=>[r.count,r.cps,r.extra]),[[37,18.5,313],[13,6.5,0]]);
 assert.ok(!output.includes("bag"));
 assert.equal(reviewSrt(src.replace("See you soon!","e\u0301👩‍🚀"),1,true).rows[1].flag,false);
 assert.equal(reviewSrt(src.replace("Pack the blue bag and bring the keys.","Bring the blue bag and keys."),16,true).rows[0].count,28);
});
test("reject broken or unsupported blocks without a partial output",()=>{
 for(const bad of ["", "WEBVTT", src.replace("03,500","02,500"),src.replace("See","<i>See"),src.replace("\n\n","\n"),src.replace("01,000","03,000")])assert.throws(()=>reviewSrt(bad,16,true));
 assert.throws(()=>reviewSrt(src,0,false));
});
