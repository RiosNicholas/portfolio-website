import type { Metadata } from "next";

import { AboutBio } from "~/components/features/about-bio";
import { AboutHero } from "~/components/features/about-hero";
import { ContactCta } from "~/components/features/contact-cta";
import { JsonLd } from "~/components/layout/json-ld";
import { profilePageJsonLd } from "~/lib/structured-data";
import { getYearsOfExperience } from "~/server/data/cv-entries";

export async function generateMetadata(): Promise<Metadata> {
	const years = await getYearsOfExperience();
	const tenure =
		years === "<1"
			? "under a year"
			: `${years} ${years === "1" ? "year" : "years"}`;
	const description = `About Nicholas Rios - ${tenure} building software, focused on frontend platform engineering, design systems, and agentic AI. Based in New York City area.`;

	return {
		title: "About",
		description,
		alternates: { canonical: "/about" },
		openGraph: {
			type: "profile",
			url: "/about",
			title: "About - Nicholas Rios",
			description,
		},
	};
}

export default async function AboutPage({
	searchParams,
}: {
	searchParams: Promise<{ resume?: string }>;
}) {
	const { resume } = await searchParams;
	return (
		<main id="main-content">
			<JsonLd data={profilePageJsonLd} />
			<AboutHero openResume={resume === "1"} />
			<AboutBio />
			<ContactCta />
		</main>
	);
}
