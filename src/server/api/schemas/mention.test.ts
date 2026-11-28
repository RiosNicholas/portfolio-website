import { describe, expect, it } from "vitest";

import { mentionInput } from "./mention";

const base = {
	url: "https://example.com/post",
	title: "A post",
	sourceName: null,
	year: 2024,
	month: 2,
	day: null,
	topicTags: [],
};

const issuePaths = (input: unknown) => {
	const result = mentionInput.safeParse(input);
	return result.success ? [] : result.error.issues.map((i) => i.path.join("."));
};

describe("mentionInput", () => {
	it("accepts a complete mention and defaults it to published", () => {
		const result = mentionInput.parse(base);

		expect(result.published).toBe(true);
	});

	it("rejects links that are not http(s)", () => {
		expect(issuePaths({ ...base, url: "ftp://example.com/file" })).toContain(
			"url",
		);
	});

	it("requires a title for a link that does not embed", () => {
		expect(issuePaths({ ...base, title: null })).toEqual(["title"]);
	});

	it("does not require a title for an embeddable link or a short link", () => {
		expect(
			issuePaths({ ...base, url: "https://youtu.be/dQw4w9WgXcQ", title: null }),
		).toEqual([]);
		expect(
			issuePaths({ ...base, url: "https://lnkd.in/abc123", title: null }),
		).toEqual([]);
	});

	it("accepts a day that exists in the month, including Feb 29 in a leap year", () => {
		expect(issuePaths({ ...base, month: 2, day: 29, year: 2024 })).toEqual([]);
	});

	it("rejects a day that does not exist in the month", () => {
		expect(issuePaths({ ...base, month: 2, day: 30, year: 2024 })).toEqual([
			"day",
		]);
		expect(issuePaths({ ...base, month: 2, day: 29, year: 2023 })).toEqual([
			"day",
		]);
		expect(issuePaths({ ...base, month: 4, day: 31, year: 2024 })).toEqual([
			"day",
		]);
	});

	it("rejects a day with no month", () => {
		expect(issuePaths({ ...base, month: null, day: 5 })).toEqual(["day"]);
	});

	it("accepts an https image, null to clear it, or no image at all", () => {
		expect(
			issuePaths({ ...base, imageUrl: "https://cdn.example.com/a.png" }),
		).toEqual([]);
		expect(issuePaths({ ...base, imageUrl: null })).toEqual([]);
		expect(issuePaths(base)).toEqual([]);
	});

	it("rejects a plain http image", () => {
		expect(
			issuePaths({ ...base, imageUrl: "http://cdn.example.com/a.png" }),
		).toEqual(["imageUrl"]);
	});

	it("trims and de-duplicates topic tags, keeping the first casing", () => {
		const result = mentionInput.parse({
			...base,
			topicTags: [" UX ", "ux", "", "Design"],
		});

		expect(result.topicTags).toEqual(["UX", "Design"]);
	});
});
