export const MAX_SHARE = 12000;

// Never follow a short link during preflight. Keep only supported public
// link shapes, without credentials, query parameters or fragments.
export function cleanTikTokLink(raw: string): string | null {
  if (!/^https?:\/\/[a-z0-9.]+\//i.test(raw) || /[\s\\]/.test(raw)) return null;
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase();
    const path = raw.slice(raw.indexOf("/", raw.indexOf("://") + 3)).split(/[?#]/)[0];
    if (url.pathname !== path || url.username || url.password || url.port) return null;
    if (host === "vm.tiktok.com" || host === "vt.tiktok.com") {
      if (!/^\/[a-zA-Z0-9_-]{4,80}\/?$/.test(path)) return null;
    } else if (["tiktok.com", "www.tiktok.com", "m.tiktok.com"].includes(host)) {
      if (!/^\/(?:@[\w.]{1,64}\/video\/\d{6,25}|t\/[a-zA-Z0-9_-]{4,80})\/?$/.test(path)) return null;
    } else return null;
    return "https://" + host + path;
  } catch {
    return null;
  }
}

export function checkShare(text: string) {
  const found = new Set<string>();
  let skipped = 0;
  if (text.length > MAX_SHARE) return { links: [], skipped, tooLong: true };
  for (const match of text
    .replace(/[,;](?=https?:\/\/)/gi, " ")
    .matchAll(/(?:^|[\s([<，。；：、【“"'!])((?:https?:\/\/)[^\s<>"'“”【】，。；、]+)/giu)) {
    const clean = cleanTikTokLink(match[1].replace(/[)\]}>.,;!:?…）]+$/u, ""));
    if (clean) found.add(clean);
    else skipped++;
  }
  return { links: [...found], skipped, tooLong: false };
}
