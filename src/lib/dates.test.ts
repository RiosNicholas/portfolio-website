import { describe, expect, it } from "vitest";

import {
	type DateFields,
	formatDateRange,
	fromDateForm,
	latestDate,
	sortByDate,
	toDateForm,
	yearsOfExperience,
} from "./dates";

const range = (
	fields: Partial<DateFields> & Pick<DateFields, "startYear">,
): DateFields => ({
	startMonth: null,
	endYear: null,
	endMonth: null,
	present: false,
	...fields,
});

describe("formatDateRange", () => {
	it("shows month and year, or year only, for each end of the range", () => {
		expect(
			formatDateRange(
				range({ startYear: 2020, startMonth: 1, endYear: 2021, endMonth: 6 }),
			),
		).toBe("Jan 2020 - Jun 2021");
		expect(formatDateRange(range({ startYear: 2019, endYear: 2022 }))).toBe(
			"2019 - 2022",
		);
	});

	it("shows Present for an open role", () => {
		expect(
			formatDateRange(range({ startYear: 2025, startMonth: 3, present: true })),
		).toBe("Mar 2025 - Present");
	});

	it("shows only the start when there is no end and the role is not current", () => {
		expect(formatDateRange(range({ startYear: 2024, startMonth: 11 }))).toBe(
			"Nov 2024",
		);
	});

	it("shows a single date when the start and end are the same", () => {
		expect(
			formatDateRange(
				range({ startYear: 2023, startMonth: 12, endYear: 2023, endMonth: 12 }),
			),
		).toBe("Dec 2023");
		expect(formatDateRange(range({ startYear: 2021, endYear: 2021 }))).toBe(
			"2021",
		);
	});

	it("keeps a range when the start and end differ in precision", () => {
		expect(
			formatDateRange(range({ startYear: 2023, endYear: 2023, endMonth: 6 })),
		).toBe("2023 - Jun 2023");
	});

	it("returns an empty string when there is no start", () => {
		expect(formatDateRange(range({ startYear: null }))).toBe("");
	});
});

describe("sortByDate", () => {
	it("puts current roles first, then the most recently ended, then the most recently started", () => {
		const past = range({ startYear: 2018, endYear: 2021, endMonth: 5 });
		const earlierEnd = range({ startYear: 2010, endYear: 2019, endMonth: 12 });
		const current = range({ startYear: 2016, startMonth: 2, present: true });
		const sameEndLaterStart = range({
			startYear: 2020,
			startMonth: 1,
			endYear: 2021,
			endMonth: 5,
		});

		const sorted = sortByDate([earlierEnd, past, current, sameEndLaterStart]);

		expect(sorted).toEqual([current, sameEndLaterStart, past, earlierEnd]);
	});

	it("does not reorder the input array", () => {
		const input = [
			range({ startYear: 2010, endYear: 2011 }),
			range({ startYear: 2020, present: true }),
		];
		const copy = [...input];

		sortByDate(input);

		expect(input).toEqual(copy);
	});
});

describe("yearsOfExperience", () => {
	const now = new Date(2026, 5, 15);

	it("counts overlapping roles once", () => {
		// Jan 2020 to Dec 2021 plus Jul 2021 to Jun 2023 is 42 months, not 48.
		const entries = [
			range({ startYear: 2020, startMonth: 1, endYear: 2021, endMonth: 12 }),
			range({ startYear: 2021, startMonth: 7, endYear: 2023, endMonth: 6 }),
		];

		expect(yearsOfExperience(entries, now)).toBe("3");
	});

	it("counts a current role up to the given date", () => {
		// Jan 2024 through Jun 2026 is 30 months.
		const entries = [range({ startYear: 2024, startMonth: 1, present: true })];

		expect(yearsOfExperience(entries, now)).toBe("2");
	});

	it("treats a year-only end as running through December", () => {
		// Jan 2015 through Dec 2016 is 24 months.
		const entries = [range({ startYear: 2015, endYear: 2016 })];

		expect(yearsOfExperience(entries, now)).toBe("2");
	});

	it("reports under one year, and ignores entries without a start", () => {
		expect(yearsOfExperience([], now)).toBe("<1");
		expect(
			yearsOfExperience(
				[
					range({ startYear: 2026, startMonth: 3, present: true }),
					range({ startYear: null }),
				],
				now,
			),
		).toBe("<1");
	});
});

describe("toDateForm and fromDateForm", () => {
	it("turns numbers into form strings and back", () => {
		const fields = range({
			startYear: 2020,
			startMonth: 4,
			endYear: 2022,
			endMonth: null,
		});

		expect(toDateForm(fields)).toEqual({
			startYear: "2020",
			startMonth: "4",
			endYear: "2022",
			endMonth: "",
			present: false,
		});
		expect(fromDateForm(toDateForm(fields))).toEqual(fields);
	});

	it("reads blank and whitespace-only fields as null", () => {
		expect(
			fromDateForm({
				startYear: "2020",
				startMonth: "  ",
				endYear: "",
				endMonth: "",
				present: false,
			}),
		).toEqual(range({ startYear: 2020 }));
	});

	it("clears the end when the role is current", () => {
		expect(
			fromDateForm({
				startYear: "2024",
				startMonth: "1",
				endYear: "2025",
				endMonth: "3",
				present: true,
			}),
		).toEqual({
			startYear: 2024,
			startMonth: 1,
			endYear: null,
			endMonth: null,
			present: true,
		});
	});
});

describe("latestDate", () => {
	it("returns the newest date as ISO, skipping nulls", () => {
		expect(
			latestDate([
				new Date("2026-01-02T00:00:00Z"),
				null,
				new Date("2026-03-04T05:06:07Z"),
			]),
		).toBe("2026-03-04T05:06:07.000Z");
	});

	it("returns undefined when there is no date", () => {
		expect(latestDate([null, null])).toBeUndefined();
		expect(latestDate([])).toBeUndefined();
	});
});
