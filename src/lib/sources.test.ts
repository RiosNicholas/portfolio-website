import { describe, expect, it } from "vitest";

import { embedUrlFor, isShortLink, sourceFor, titleRequired } from "./sources";

describe("sourceFor", () => {
	it("recognizes known domains and their subdomains", () => {
		expect(sourceFor("https://www.linkedin.com/posts/x")).toEqual({
			name: "LinkedIn",
			known: true,
		});
		expect(sourceFor("https://youtu.be/abc")).toEqual({
			name: "YouTube",
			known: true,
		});
	});

	it("does not match a lookalike domain", () => {
		expect(sourceFor("https://evil-linkedin.com/post")).toEqual({
			name: "evil-linkedin.com",
			known: false,
		});
		expect(sourceFor("https://linkedin.com.example.org/post")).toEqual({
			name: "linkedin.com.example.org",
			known: false,
		});
	});

	it("names an unknown source by the admin's name, else by its host without www", () => {
		expect(sourceFor("https://www.example.com/a", "Example Weekly")).toEqual({
			name: "Example Weekly",
			known: false,
		});
	});

	it("returns null for a URL that is not http(s)", () => {
		expect(sourceFor("not a url")).toBeNull();
		expect(sourceFor("javascript:alert(1)")).toBeNull();
	});
});

describe("embedUrlFor", () => {
	it.each([
		[
			"https://www.youtube.com/watch?v=dQw4w9WgXcQ",
			"https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
		],
		[
			"https://youtu.be/dQw4w9WgXcQ?t=42",
			"https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
		],
		[
			"https://www.youtube.com/shorts/dQw4w9WgXcQ",
			"https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
		],
	])("embeds the YouTube video in %s", (url, embed) => {
		expect(embedUrlFor(url)).toBe(embed);
	});

	it("does not embed a YouTube URL with a malformed video id", () => {
		expect(embedUrlFor("https://www.youtube.com/watch?v=short")).toBeNull();
	});

	it("does not embed a YouTube-looking path on another host", () => {
		expect(embedUrlFor("https://evil.com/watch?v=dQw4w9WgXcQ")).toBeNull();
	});

	it("embeds LinkedIn posts and feed updates, keeping the URN type", () => {
		const embed =
			"https://www.linkedin.com/embed/feed/update/urn:li:activity:7123456789012345678";

		expect(
			embedUrlFor(
				"https://www.linkedin.com/posts/someone-activity-7123456789012345678-AbCd",
			),
		).toBe(embed);
		expect(
			embedUrlFor(
				"https://www.linkedin.com/feed/update/urn%3Ali%3Aactivity%3A7123456789012345678/",
			),
		).toBe(embed);
	});

	it("does not embed a LinkedIn profile page", () => {
		expect(embedUrlFor("https://www.linkedin.com/in/someone")).toBeNull();
	});
});

describe("short links and titles", () => {
	it("flags lnkd.in links only", () => {
		expect(isShortLink("https://lnkd.in/abc123")).toBe(true);
		expect(isShortLink("https://www.linkedin.com/in/someone")).toBe(false);
	});

	it("requires a title only for links that neither embed nor need resolving", () => {
		expect(titleRequired("https://example.com/article")).toBe(true);
		expect(titleRequired("https://youtu.be/dQw4w9WgXcQ")).toBe(false);
		expect(titleRequired("https://lnkd.in/abc123")).toBe(false);
	});
});
