"use client";

import { useState } from "react";

export function SpokenExample() {
  const [note,setNote]=useState("");
  function listen() {
    const synth = window.speechSynthesis;
    const voice = synth?.getVoices().find(v=>v.localService && /^es[-_]/i.test(v.lang));
    if (!voice) {
      setNote("No local Spanish voice available. Read the Spanish sentence above against the sample cue.");
      return;
    }
    if (synth.speaking) return;
    const example = new SpeechSynthesisUtterance("El tren sale a las ocho.");
    example.voice = voice;
    example.lang = voice.lang;
    example.onerror = ()=>setNote("Playback unavailable. The full example is printed above.");
    setNote("");
    synth.speak(example);
  }
  return <>
    <button className="mt-2 min-h-11 rounded-lg border border-line px-3 text-sm text-irislight" onClick={listen}>
      Hear Spanish example · local synthetic voice
    </button>
    <p role="status" className="text-sm text-muted">{note}</p>
  </>;
}
