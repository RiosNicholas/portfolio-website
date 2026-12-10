/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially useful
 * for Docker builds.
 */
import "./src/env.js";

/** @type {import("next").NextConfig} */
const config = {
	// YouTube facade thumbnails. Mention previews come from any site, so they
	// render unoptimized instead of opening the resizer to every host (#63).
	images: {
		remotePatterns: [{ protocol: "https", hostname: "i.ytimg.com" }],
		// 31 days, so optimized images aren't re-transformed often (Hobby caps transformations).
		minimumCacheTTL: 2678400,
	},
	// Article Share cards render on request, so ship the card fonts with them.
	outputFileTracingIncludes: { "/writing/**": ["./src/app/fonts/*.ttf"] },
	// The Work page became Projects; keep old links and /work#<id> anchors alive.
	async redirects() {
		return [
			{ source: "/work", destination: "/projects", permanent: true },
			// Not permanent: browsers cache 308s, and this target carries UI state.
			{ source: "/resume", destination: "/about?resume=1", permanent: false },
		];
	},
	// Friendly save name for the resume; the URL stays lowercase and hyphenated.
	async headers() {
		return [
			{
				source: "/(.*)",
				headers: [
					{
						key: "Content-Security-Policy",
						value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
					},
					{ key: "X-Frame-Options", value: "DENY" },
					{ key: "X-Content-Type-Options", value: "nosniff" },
					{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
					{
						key: "Permissions-Policy",
						value: "camera=(), microphone=(), geolocation=()",
					},
				],
			},
			{
				source: "/nicholas-rios-resume.pdf",
				headers: [
					{
						key: "Content-Disposition",
						value: 'inline; filename="Nicholas_Rios_Resume.pdf"',
					},
					// The About dialog frames this PDF, so only this site may embed it.
					{ key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
					{ key: "X-Frame-Options", value: "SAMEORIGIN" },
				],
			},
		];
	},
};

export default config;
