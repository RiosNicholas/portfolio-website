import { describe, expect, it } from "vitest";

import { caseStudyInput } from "./case-study";

const base = {
	id: "accountabuddy",
	startYear: 2023,
	startMonth: 11,
	endYear: null,
	endMonth: null,
	present: true,
	featured: false,
	title: "Accountabuddy",
	role: "Designer",
	description: "A habit app.",
	tags: [],
};

describe("caseStudyInput", () => {
	it("only accepts an http(s) link", () => {
		const parses = (url: string) =>
			caseStudyInput.safeParse({ ...base, url }).success;
		expect(parses("https://example.com")).toBe(true);
		expect(parses("javascript:alert(1)")).toBe(false);
		expect(parses("example.com")).toBe(false);
	});

	it("takes a Preview image as an https link or a path in public", () => {
		const parses = (previewImageUrl: string) =>
			caseStudyInput.safeParse({ ...base, previewImageUrl }).success;
		expect(parses("https://cdn.example.com/shot.png")).toBe(true);
		expect(parses("/projects/accountabuddy.png")).toBe(true);
		expect(parses("//evil.example.com/shot.png")).toBe(false);
		expect(parses("javascript:alert(1)")).toBe(false);
		expect(parses("http://example.com/shot.png")).toBe(false);
	});

	it("keeps the start year inside 1900 to 2100", () => {
		expect(caseStudyInput.safeParse({ ...base, startYear: 1900 }).success).toBe(
			true,
		);
		expect(caseStudyInput.safeParse({ ...base, startYear: 1899 }).success).toBe(
			false,
		);
		expect(caseStudyInput.safeParse({ ...base, startYear: 2101 }).success).toBe(
			false,
		);
	});

	it("rejects a month outside 1 to 12", () => {
		expect(caseStudyInput.safeParse({ ...base, startMonth: 13 }).success).toBe(
			false,
		);
	});
});
