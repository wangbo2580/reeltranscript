import assert from "node:assert/strict";
import test from "node:test";
import { audioKindMatchesExtension, detectAudioKind } from "../src/server/audio-validation";

test("detects supported audio signatures", () => {
  assert.equal(detectAudioKind(Uint8Array.from([0x49, 0x44, 0x33])), "mp3");
  assert.equal(detectAudioKind(Uint8Array.from([0x4f, 0x67, 0x67, 0x53])), "ogg");
  assert.equal(
    detectAudioKind(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45])),
    "wav",
  );
});

test("rejects disguised or unsupported files", () => {
  assert.equal(detectAudioKind(Uint8Array.from([0x4d, 0x5a, 0x90, 0x00])), null);
  assert.equal(audioKindMatchesExtension("wav", "mp3"), false);
});
