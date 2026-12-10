import { unstable_cache } from "next/cache";
import { db } from "~/server/db";

export const getCaseStudies = unstable_cache(
	() => db.caseStudy.findMany({ orderBy: { sortOrder: "asc" } }),
	["case-studies:all:v5"],
	{ tags: ["case-studies"] },
);

export const getFeaturedCaseStudies = unstable_cache(
	() =>
		db.caseStudy.findMany({
			where: { featured: true },
			orderBy: { sortOrder: "asc" },
			take: 2, // the home page shows at most two
		}),
	["case-studies:featured:v1"],
	{ tags: ["case-studies"] },
);
