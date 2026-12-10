import { BentoGrid } from "~/components/features/bento-grid";
import { ContactCta } from "~/components/features/contact-cta";
import { Endorsements } from "~/components/features/endorsements";
import { FeaturedWork } from "~/components/features/featured-work";
import { HeroSection } from "~/components/features/hero-section";
import { JsonLd } from "~/components/layout/json-ld";
import { Reveal } from "~/components/ui/reveal";
import { websiteJsonLd } from "~/lib/structured-data";
import { getFeaturedCaseStudies } from "~/server/data/case-studies";
import { getYearsOfExperience } from "~/server/data/cv-entries";
import { getPublishedEndorsements } from "~/server/data/endorsements";
import { getPublishedLanguages } from "~/server/data/languages";
import { getProfile } from "~/server/data/profile";
import { getSkillsByKind } from "~/server/data/skills";

export default async function HomePage() {
	const [skills, tools, endorsements, languages, profile, years, featured] =
		await Promise.all([
			getSkillsByKind("SKILL"),
			getSkillsByKind("TOOL"),
			getPublishedEndorsements(),
			getPublishedLanguages(),
			getProfile(),
			getYearsOfExperience(),
			getFeaturedCaseStudies(),
		]);

	return (
		<main id="main-content">
			<JsonLd data={websiteJsonLd} />
			<HeroSection />

			<section aria-labelledby="at-a-glance" className="shell pt-section">
				<Reveal
					as="h2"
					className="m-0 font-semibold text-2xl tracking-tight md:text-3xl lg:text-4xl"
					id="at-a-glance"
				>
					At a glance
				</Reveal>
				<BentoGrid
					languages={languages}
					profile={profile}
					skills={skills}
					tools={tools}
					years={years}
				/>
			</section>

			<FeaturedWork studies={featured} />

			<Endorsements endorsements={endorsements} />
			<ContactCta />
		</main>
	);
}
