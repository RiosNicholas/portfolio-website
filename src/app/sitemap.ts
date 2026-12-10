import type { MetadataRoute } from "next";

import { siteUrl } from "~/lib/site-links";
import { getPageUpdatedAt } from "~/server/data/page-dates";
import { getPublishedArticleSlugs } from "~/server/data/writing";

/**
 * Resume has no database content, so it gets no `lastModified`. A missing
 * date is more honest than a generation time.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
	const [pages, articles] = await Promise.all([
		getPageUpdatedAt(),
		getPublishedArticleSlugs(),
	]);

	return [
		{ url: `${siteUrl}/`, lastModified: pages.home },
		{ url: `${siteUrl}/about`, lastModified: pages.about },
		{ url: `${siteUrl}/projects`, lastModified: pages.projects },
		{ url: `${siteUrl}/writing`, lastModified: pages.writing },
		{ url: `${siteUrl}/resume` },
		...articles.map(({ slug, updatedAt }) => ({
			url: `${siteUrl}/writing/${slug}`,
			lastModified: new Date(updatedAt),
		})),
	];
}
