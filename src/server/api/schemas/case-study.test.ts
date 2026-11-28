import { describe, expect, it } from "vitest";

import { caseStudyInput } from "./case-study";

const base = {
	id: "accountabuddy",
	num: "01",
	startYear: 2023,
	startMonth: 11,
	endYear: null,
	endMonth: null,
	present: true,
	title: "Accountabuddy",
	role: "Designer",
	org: "Self",
	description: "A habit app.",
	tags: [],
	stats: [
		{ k: "Users", v: "500+" },
		{ k: "Retention", v: "+40%" },
		{ k: "Period", v: "Nov '23" },
	],
};

describe("caseStudyInput", () => {
	it("requires exactly three stats", () => {
		expect(caseStudyInput.safeParse(base).success).toBe(true);
		expect(
			caseStudyInput.safeParse({ ...base, stats: base.stats.slice(0, 2) })
				.success,
		).toBe(false);
		expect(
			caseStudyInput.safeParse({
				...base,
				stats: [...base.stats, { k: "Extra", v: "1" }],
			}).success,
		).toBe(false);
	});

	it("only accepts an http(s) link", () => {
		const parses = (url: string) =>
			caseStudyInput.safeParse({ ...base, url }).success;
		expect(parses("https://example.com")).toBe(true);
		expect(parses("javascript:alert(1)")).toBe(false);
		expect(parses("example.com")).toBe(false);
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
