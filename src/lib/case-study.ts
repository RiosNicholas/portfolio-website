import type { CaseStudy } from "../../generated/prisma";

/** Shape of `CaseStudy.stats` (Prisma `Json`), validated by Zod on write. */
export type CaseStat = { k: string; v: string };

export function caseTitle(study: CaseStudy) {
	return `${study.title ?? ""}${study.titleEm ?? ""}${study.titleSuffix ?? ""}`.trim();
}

// A date ends in a year or a year range, optionally after words ("Nov '23",
// "May 2024", "Shipped 2024", "2023 - present"). "2000+" or "2024 hours saved"
// do not end in a year, so they still count as quantities.
const DATE_LIKE =
	/'\d{2}\b|(^|\s)(19|20)\d{2}(\s*[-–]\s*(\S+\s+)?((19|20)\d{2}|present))?$/i;

/**
 * The one figure worth showing large: the first stat whose value is a real
 * quantity ("+40% productivity", "500+", "44,894 tracks"), not a date or a
 * label. Returns undefined when a project has none.
 */
export function keyFigure(study: CaseStudy): CaseStat | undefined {
	const stats = study.stats as unknown as CaseStat[];
	return stats.find((stat) => /\d/.test(stat.v) && !DATE_LIKE.test(stat.v));
}
