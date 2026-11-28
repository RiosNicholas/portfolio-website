import { describe, expect, it } from "vitest";

import { parseLegacyDate } from "./legacy-date";

describe("parseLegacyDate", () => {
	it("reads an open-ended range as Present", () => {
		expect(parseLegacyDate("Feb '25 - Present")).toEqual({
			startYear: 2025,
			startMonth: 2,
			endYear: null,
			endMonth: null,
			present: true,
		});
	});

	it("reads a closed month-to-month range", () => {
		expect(parseLegacyDate("Mar 2020 - Jun '21")).toEqual({
			startYear: 2020,
			startMonth: 3,
			endYear: 2021,
			endMonth: 6,
			present: false,
		});
	});

	it("reads a year-only range", () => {
		expect(parseLegacyDate("2019 - 2022")).toEqual({
			startYear: 2019,
			startMonth: null,
			endYear: 2022,
			endMonth: null,
			present: false,
		});
	});

	it("reads a single date with no end", () => {
		expect(parseLegacyDate("Oct '23")).toEqual({
			startYear: 2023,
			startMonth: 10,
			endYear: null,
			endMonth: null,
			present: false,
		});
	});

	it("treats a trailing dash as Present", () => {
		expect(parseLegacyDate("2025 -")).toMatchObject({
			startYear: 2025,
			present: true,
		});
	});

	it("accepts a curly apostrophe, an en dash and any letter case", () => {
		expect(parseLegacyDate("FEB \u201925 \u2013 present")).toEqual({
			startYear: 2025,
			startMonth: 2,
			endYear: null,
			endMonth: null,
			present: true,
		});
	});

	it.each([
		["an empty string", ""],
		["an unknown month", "Smarch 2020"],
		["an unknown end", "Feb '25 - Foo"],
		["a third part", "Feb '25 - Mar '24 - Apr '25"],
		["a two-digit year without an apostrophe", "Feb 25"],
		["a non-date", "Freelance"],
	])("returns null for %s", (_label, text) => {
		expect(parseLegacyDate(text)).toBeNull();
	});
});
