import { buildLlmsTxt } from "~/lib/llms-txt";
import { getCaseStudies } from "~/server/data/case-studies";
import { getProfile } from "~/server/data/profile";
import { getWritingFeed } from "~/server/data/writing";

export const dynamic = "force-static";

export async function GET() {
	const [profile, caseStudies, feed] = await Promise.all([
		getProfile(),
		getCaseStudies(),
		getWritingFeed(),
	]);
	const articles = feed.flatMap((item) =>
		item.kind === "article" && item.title
			? [{ title: item.title, href: item.href, summary: item.summary }]
			: [],
	);

	return new Response(buildLlmsTxt({ profile, caseStudies, articles }), {
		headers: { "Content-Type": "text/plain; charset=utf-8" },
	});
}
