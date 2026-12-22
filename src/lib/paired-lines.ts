// Preserve internal blank rows so a missing translation never shifts the next quote up.
export function pairLines(source: string, translation: string) {
  const split = (value: string) => value.replace(/\r\n?/g, "\n").trimEnd().split("\n").map(s => s.trim());
  const left = split(source);
  const right = split(translation);
  return Array.from({ length: Math.max(left.length, right.length) }, (_, i) => ({
    source: left[i] ?? "", translation: right[i] ?? "",
  }));
}
