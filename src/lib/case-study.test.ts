import { describe, expect, it } from "vitest";

import type { CaseStudy } from "../../generated/prisma";
import { caseTitle, keyFigure } from "./case-study";

const study = (fields: Partial<CaseStudy>) => fields as CaseStudy;

describe("caseTitle", () => {
	it("joins the title parts and trims the result", () => {
		expect(
			caseTitle(
				study({ title: "Agentic ", titleEm: "research", titleSuffix: " " }),
			),
		).toBe("Agentic research");
	});

	it("skips missing parts", () => {
		expect(
			caseTitle(
				study({ title: "Accountabuddy", titleEm: null, titleSuffix: null }),
			),
		).toBe("Accountabuddy");
	});
});

describe("keyFigure", () => {
	it("picks the first quantity, skipping dates and labels", () => {
		const figure = keyFigure(
			study({
				stats: [
					{ k: "Period", v: "Nov '23 - May '24" },
					{ k: "Team", v: "Solo" },
					{ k: "Productivity", v: "+40% productivity" },
					{ k: "Users", v: "500+" },
				],
			}),
		);

		expect(figure).toEqual({ k: "Productivity", v: "+40% productivity" });
	});

	it("skips a stat that is only a year", () => {
		const figure = keyFigure(
			study({
				stats: [
					{ k: "Launched", v: "2024" },
					{ k: "Tracks", v: "44,894 tracks" },
				],
			}),
		);

		expect(figure).toEqual({ k: "Tracks", v: "44,894 tracks" });
	});

	it("returns undefined when no stat is a quantity", () => {
		expect(
			keyFigure(
				study({
					stats: [
						{ k: "Role", v: "Lead" },
						{ k: "Period", v: "2023 - 2024" },
					],
				}),
			),
		).toBeUndefined();
	});

	it.each([
		"2000+",
		"2024 hours saved",
		"1999 downloads",
		"2000%",
	])("keeps a quantity that contains a year-like number: %s", (v) => {
		expect(keyFigure(study({ stats: [{ k: "Users", v }] }))).toEqual({
			k: "Users",
			v,
		});
	});

	it.each([
		"2024",
		"2023 - 2024",
		"2023-2024",
		"2021 - Present",
		"May 2024",
		"Nov 2023 - May 2024",
		"Nov '23",
		"Nov '23 - May '24",
		"Shipped 2024",
		"Presented 2023",
		"2021 – present",
		"2021 - now",
		"2023-24",
		"2023/2024",
		"2024-05",
		"05/2024",
		"Q3-2024",
		"(2024)",
		"May 2024 (3 months)",
		"Nov ’23",
		"2024 to present",
		"2019 onwards",
	])("skips the date %s", (v) => {
		expect(
			keyFigure(
				study({
					stats: [
						{ k: "Period", v },
						{ k: "Users", v: "500+" },
					],
				}),
			),
		).toEqual({ k: "Users", v: "500+" });
	});
});
