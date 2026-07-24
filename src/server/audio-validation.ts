export type AudioKind = "mp3" | "m4a" | "aac" | "wav" | "ogg";

export function detectAudioKind(bytes: Uint8Array): AudioKind | null {
  const ascii = (start: number, length: number) =>
    String.fromCharCode(...bytes.slice(start, start + length));
  if (ascii(0, 3) === "ID3") return "mp3";
  if (bytes[0] === 0xff && (bytes[1] & 0xf6) === 0xf0) return "aac";
  if (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) return "mp3";
  if (ascii(0, 4) === "RIFF" && ascii(8, 4) === "WAVE") return "wav";
  if (ascii(0, 4) === "OggS") return "ogg";
  if (ascii(4, 4) === "ftyp") return "m4a";
  return null;
}

export function audioKindMatchesExtension(kind: AudioKind, extension: string): boolean {
  return kind === extension;
}
