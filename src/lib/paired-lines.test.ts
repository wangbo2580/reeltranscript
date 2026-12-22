import { expect, test } from "vitest";
import { pairLines } from "./paired-lines";

test("blank lines keep later translations aligned across Windows and mobile input", () => {
  expect(pairLines("Lima\r\nMadrid\r\n北京", "Lima\n\nBeijing\n")).toEqual([
    { source: "Lima", translation: "Lima" },
    { source: "Madrid", translation: "" },
    { source: "北京", translation: "Beijing" },
  ]);
});
test("a missing final source does not hide the last translation", () => {
  expect(pairLines("Uno", "One\nTwo").at(-1)).toEqual({ source: "", translation: "Two" });
});
