import { unstable_cache } from "next/cache";
import { latestDate } from "~/lib/dates";
import { db } from "~/server/db";

/** Newest content update per page, for sitemap `lastModified`. */
export const getPageUpdatedAt = unstable_cache(
	async () => {
		const [
			profile,
			cvEntries,
			skills,
			languages,
			endorsements,
			cases,
			articles,
			mentions,
		] = await Promise.all([
			db.profile.aggregate({ _max: { updatedAt: true } }),
			db.cvEntry.aggregate({ _max: { updatedAt: true } }),
			db.skill.aggregate({ _max: { updatedAt: true } }),
			db.language.aggregate({
				where: { published: true },
				_max: { updatedAt: true },
			}),
			db.endorsement.aggregate({
				where: { published: true },
				_max: { updatedAt: true },
			}),
			db.caseStudy.aggregate({ _max: { updatedAt: true } }),
			db.article.aggregate({
				where: { published: true },
				_max: { updatedAt: true },
			}),
			db.mention.aggregate({
				where: { published: true },
				_max: { updatedAt: true },
			}),
		]);
		const at = (q: { _max: { updatedAt: Date | null } }) => q._max.updatedAt;

		return {
			home: latestDate([
				at(profile),
				at(cvEntries),
				at(skills),
				at(languages),
				at(endorsements),
				at(cases),
			]),
			about: latestDate([at(profile), at(cvEntries)]),
			projects: latestDate([at(profile), at(cases)]),
			writing: latestDate([at(profile), at(articles), at(mentions)]),
		};
	},
	["page-dates:v1"],
	{
		tags: [
			"profile",
			"cv-entries",
			"skills",
			"languages",
			"endorsements",
			"case-studies",
			"articles",
			"mentions",
		],
	},
);
