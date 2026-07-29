#!/usr/bin/env node
// Ping IndexNow (Bing, Yandex, Seznam, Naver) with the URLs in the live sitemap.
//
//   node scripts/indexnow.mjs              # submit every URL in sitemap.xml
//   node scripts/indexnow.mjs --dry-run    # print what would be submitted
//   node scripts/indexnow.mjs --url https://reeltranscript.com/some-page
//
// Ownership is proven by public/<key>.txt, which must be reachable at
// https://reeltranscript.com/<key>.txt and contain exactly the key.
//
// This does NOT affect Google — Google does not participate in IndexNow. It is
// worth running because Bing/ChatGPT search is a real share of traffic for tools
// like this one, and the cost is a single HTTP call.

const HOST = "reeltranscript.com";
const ORIGIN = `https://${HOST}`;
const KEY = "fafb9ee272b3a16808e2dd7ec6f1b76a";
const KEY_LOCATION = `${ORIGIN}/${KEY}.txt`;
const ENDPOINT = "https://api.indexnow.org/IndexNow";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const single = args.includes("--url") ? args[args.indexOf("--url") + 1] : null;

async function sitemapUrls() {
  const res = await fetch(`${ORIGIN}/sitemap.xml`);
  if (!res.ok) throw new Error(`sitemap.xml returned ${res.status}`);
  const xml = await res.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
}

async function main() {
  // Fail early and loudly if the key file is not actually served — IndexNow
  // rejects the whole submission otherwise, and it does so quietly.
  const keyRes = await fetch(KEY_LOCATION);
  const keyBody = keyRes.ok ? (await keyRes.text()).trim() : "";
  if (keyBody !== KEY) {
    throw new Error(
      `key file check failed: ${KEY_LOCATION} returned ${keyRes.status} with body "${keyBody.slice(0, 40)}" (expected the key). Deploy public/${KEY}.txt first.`,
    );
  }
  console.log(`key file OK: ${KEY_LOCATION}`);

  const urlList = single ? [single] : await sitemapUrls();
  if (urlList.length === 0) throw new Error("no URLs to submit");

  console.log(`${urlList.length} URL(s):`);
  for (const u of urlList) console.log(`  ${u}`);

  if (dryRun) {
    console.log("\n--dry-run: nothing submitted");
    return;
  }

  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList }),
  });

  const text = await res.text();
  console.log(`\nIndexNow responded ${res.status} ${res.statusText} ${text || "(empty body)"}`);
  // 200 = accepted, 202 = accepted but key still being validated. Anything else
  // is a real failure and should not be reported as a success.
  if (res.status !== 200 && res.status !== 202) {
    process.exitCode = 1;
    console.error("submission FAILED");
  } else {
    console.log("submission accepted");
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
