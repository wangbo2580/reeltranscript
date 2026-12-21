export const createTrial = process.env.NEXT_PUBLIC_CREATE_TRIAL === "1";
export type Reference = { url: string; text: string; revision: number; note?: string };
export type Shot = { line: string; visual: string; overlay: string; seconds: number };
export const blankShot = (): Shot => ({ line: "", visual: "", overlay: "", seconds: 5 });
export function outline(raw: string) {
  const lines = raw
    .trim()
    .split(/\n+|(?<=[.!?。！？])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return lines.length ? lines.map((line) => ({ ...blankShot(), line })) : [blankShot(), blankShot()];
}
export function prepareScript(hook: string, shots: Shot[]) {
  const spoken = [hook, ...shots.map((s) => s.line)]
    .map((s) => s.trim())
    .filter(Boolean)
    .join("\n\n");
  const seconds = shots.reduce((n, s) => n + s.seconds, 0) + (hook.trim() ? 3 : 0);
  return { spoken, seconds };
}
export function download(name: string, content: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function bringToStudio(refs: Reference[], navigate: (path: string) => void) {
  if (!createTrial || !refs.length) return;
  try {
    sessionStorage.setItem("rt-studio-in", JSON.stringify({ at: Date.now(), refs }));
    navigate("/create");
  } catch {
    window.alert("Storage is unavailable. Copy your notes into Create instead.");
  }
}
export const DAY = 86400000;
