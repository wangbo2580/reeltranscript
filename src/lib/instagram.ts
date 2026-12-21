import { checkedTrack, matchesTrack } from "@/server/timing";
import type { Segment } from "@/server/srt";

// Local only. Never resolve share redirects or pass the surrounding message through.
export function inspectReel(input: string): { url?: string; hint: string } {
  const links = input.trim().match(/(?:^|[\s(<])(?:https?:\/\/|(?:www\.|m\.)?instagram\.com\/)[^\s<>]+/gi) ?? [];
  if (links.length !== 1)
    return { hint: "Paste one Instagram Reel link. On your phone, open the Reel and tap Share → Copy link." };
  const candidate = links[0].replace(/^[\s(<]/, "").replace(/[.,!)。]+$/, "");
  let link: URL;
  try {
    link = new URL(/^https?:/i.test(candidate) ? candidate : "https://" + candidate);
  } catch {
    return { hint: "This link looks incomplete. Copy it again from the Reel." };
  }
  if (!["instagram.com", "www.instagram.com", "m.instagram.com"].includes(link.hostname) ||
      link.username || link.password || link.port || candidate.includes("\\"))
    return { hint: "Use a direct instagram.com link without login details." };
  const match = link.pathname.match(/^\/(?:[\w.]+\/)?reels?\/([\w-]{5,64})\/?$/i);
  if (match && !/^\/(share|stories|p|explore)\//i.test(link.pathname))
    return {
      url: "https://www.instagram.com/reel/" + match[1] + "/",
      hint: "Reel link found. Check that it plays while signed out. Only the clean link below will be submitted.",
    };
  if (/^\/share\//i.test(link.pathname))
    return { hint: "This is a share redirect. Open it in your browser, then copy the final /reel/ address." };
  if (/^\/stories\//i.test(link.pathname))
    return { hint: "Stories can expire or require sign-in. Use your own audio if you have permission." };
  if (/^\/p\//i.test(link.pathname))
    return { hint: "This is a post link. Open the video in Reels and copy its /reel/ address." };
  return { hint: "A profile or feed does not identify one clip. Open a specific public Reel and copy its link." };
}

export function reelTrack(result: {
  transcript: string; timestamps?: Segment[]; durationSec?: number; timing?: string;
}) {
  if (result.timing === "unavailable") return [];
  const track = checkedTrack(result.timestamps, result.durationSec);
  return matchesTrack(result.transcript, track) ? track : [];
}
