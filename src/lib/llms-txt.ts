import { profileLinks, siteUrl } from "~/lib/site-links";
import type { CaseStudy, Profile } from "../../generated/prisma";

type LlmsTxtInput = {
	profile: Pick<Profile, "summary" | "intro" | "projectsLede" | "writingLede">;
	caseStudies: Pick<CaseStudy, "id" | "title" | "description">[];
	articles: { title: string; href: string; summary: string | null }[];
};

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

const item = (text: string, url: string, note?: string | null) =>
	note ? `- [${text}](${url}): ${oneLine(note)}` : `- [${text}](${url})`;

const section = (heading: string, items: string[]) =>
	items.length ? [`## ${heading}`, ...items].join("\n") : "";

export function buildLlmsTxt({ profile, caseStudies, articles }: LlmsTxtInput) {
	return [
		"# Nicholas Rios",
		`> ${oneLine(profile.summary)}`,
		section("Pages", [
			item("About", `${siteUrl}/about`, profile.intro),
			item("Projects", `${siteUrl}/projects`, profile.projectsLede),
			item("Writing", `${siteUrl}/writing`, profile.writingLede),
			item(
				"Resume PDF",
				`${siteUrl}${profileLinks.resume}`,
				"The full CV as a PDF.",
			),
		]),
		section(
			"Projects",
			caseStudies.map((s) =>
				item(s.title, `${siteUrl}/projects#${s.id}`, s.description),
			),
		),
		section(
			"Writing",
			articles.map((a) => item(a.title, `${siteUrl}${a.href}`, a.summary)),
		),
		section("Links", [
			item("GitHub", profileLinks.github),
			item("LinkedIn", profileLinks.linkedin),
		]),
	]
		.filter(Boolean)
		.join("\n\n");
}
