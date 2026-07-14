import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	async redirects() {
		return [
			{ source: "/tiktok-to-text", destination: "/", permanent: true },
			{ source: "/tiktok-audio-to-text", destination: "/", permanent: true },
			{ source: "/tiktok-transcript-for-creators", destination: "/", permanent: true },
			{ source: "/tiktok-transcript-for-research", destination: "/", permanent: true },
			{ source: "/blog/tiktok-script-extractor", destination: "/tiktok-script-extractor", permanent: true },
			{ source: "/instagram", destination: "/instagram-transcript-generator", permanent: true },
			{ source: "/reel-transcript", destination: "/instagram-transcript-generator", permanent: true },
			{ source: "/transcribe-instagram-video", destination: "/instagram-transcript-generator", permanent: true },
			{ source: "/facebook", destination: "/", permanent: true },
			{ source: "/compare/reeltranscript-vs-tokscript", destination: "/", permanent: false },
		];
	},
};

export default nextConfig;

// Enable calling `getCloudflareContext()` in `next dev`.
// See https://opennext.js.org/cloudflare/bindings#local-access-to-bindings.
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
