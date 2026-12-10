import { describe, expect, it } from "vitest";

import { buildLlmsTxt } from "./llms-txt";

const base = {
	profile: {
		summary: "Software engineer.\n\nBuilds web apps.",
		intro: "Hi, I am Nicholas.",
		projectsLede: "Things I built.",
		writingLede: "Things I wrote.",
	},
	caseStudies: [
		{ id: "voyager", title: "Voyager", description: "A map app\nfor trips." },
	],
	articles: [
		{
			title: "First post",
			href: "/writing/first",
			summary: "About the first.",
		},
	],
};

describe("buildLlmsTxt", () => {
	it("builds the H1, summary, and sections with absolute links", () => {
		expect(buildLlmsTxt(base)).toBe(
			[
				"# Nicholas Rios",
				"> Software engineer. Builds web apps.",
				[
					"## Pages",
					"- [About](https://nrios.dev/about): Hi, I am Nicholas.",
					"- [Projects](https://nrios.dev/projects): Things I built.",
					"- [Writing](https://nrios.dev/writing): Things I wrote.",
					"- [Resume PDF](https://nrios.dev/nicholas-rios-resume.pdf): The full CV as a PDF.",
				].join("\n"),
				[
					"## Projects",
					"- [Voyager](https://nrios.dev/projects#voyager): A map app for trips.",
				].join("\n"),
				[
					"## Writing",
					"- [First post](https://nrios.dev/writing/first): About the first.",
				].join("\n"),
				[
					"## Links",
					"- [GitHub](https://github.com/RiosNicholas)",
					"- [LinkedIn](https://www.linkedin.com/in/nicholas-rios/)",
				].join("\n"),
			].join("\n\n"),
		);
	});

	it("omits the Writing section until an Article is published", () => {
		expect(buildLlmsTxt({ ...base, articles: [] })).not.toContain("## Writing");
	});
});
