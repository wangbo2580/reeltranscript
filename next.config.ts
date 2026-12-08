import type { NextConfig } from "next";

const developmentScriptPolicy = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";

const nextConfig: NextConfig = {
	agentRules: false,
	experimental: {
		// Keep Next/OpenNext builds viable on the low-memory Windows release host.
		cpus: 1,
	},
	async headers() {
		return [
			{
				source: "/:path*",
				headers: [
					{ key: "X-Content-Type-Options", value: "nosniff" },
					{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
					{ key: "X-Frame-Options", value: "DENY" },
					{ key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
					{
						key: "Content-Security-Policy",
						value: [
							"default-src 'self'",
							"base-uri 'self'",
							"object-src 'none'",
							"frame-ancestors 'none'",
							"form-action 'self'",
							`script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:${developmentScriptPolicy} https://plausible.io https://plausible.shipsolo.io https://www.googletagmanager.com https://*.google-analytics.com https://www.clarity.ms https://*.clarity.ms https://analytics.ahrefs.com https://static.cloudflareinsights.com https://cloudflareinsights.com https://unpkg.com`,
							"style-src 'self' 'unsafe-inline'",
							"font-src 'self' data:",
							"img-src 'self' data: blob: https:",
							"connect-src 'self' blob: https://plausible.io https://plausible.shipsolo.io https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://region1.google-analytics.com https://*.clarity.ms https://analytics.ahrefs.com https://static.cloudflareinsights.com https://cloudflareinsights.com https://unpkg.com",
							"worker-src 'self' blob:",
							"upgrade-insecure-requests",
						].join("; "),
					},
				],
			},
		];
	},
	async redirects() {
		return [
			{ source: "/tools/extract-audio-from-video", destination: "/tools/audio-extractor", permanent: true },
			{ source: "/tiktok-to-text", destination: "/", permanent: true },
			{ source: "/tiktok-audio-to-text", destination: "/", permanent: true },
			{ source: "/tiktok-transcript-for-creators", destination: "/", permanent: true },
			{ source: "/tiktok-transcript-for-research", destination: "/", permanent: true },
			{ source: "/blog/tiktok-script-extractor", destination: "/tiktok-script-extractor", permanent: true },
			{ source: "/instagram", destination: "/instagram-transcript-generator", permanent: true },
			{ source: "/reel-transcript", destination: "/instagram-transcript-generator", permanent: true },
			{ source: "/transcribe-instagram-video", destination: "/instagram-transcript-generator", permanent: true },
			{ source: "/facebook", destination: "/", permanent: true },
			{ source: "/compare/reeltranscript-vs-tokscript", destination: "/tiktok-script-extractor", permanent: true },
		];
	},
};

export default nextConfig;

// Enable calling `getCloudflareContext()` in `next dev`.
// See https://opennext.js.org/cloudflare/bindings#local-access-to-bindings.
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
if (process.env.NODE_ENV === "development") {
	initOpenNextCloudflareForDev();
}
