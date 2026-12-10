import {
	HeroField,
	pageHeroClass,
	RisingWords,
} from "~/components/layout/hero-field";
import { ButtonLink } from "~/components/ui/button-link";
import { Reveal } from "~/components/ui/reveal";
import { profileLinks } from "~/lib/site-links";
import { getProfile } from "~/server/data/profile";

export async function AboutHero() {
	const profile = await getProfile();
	return (
		<HeroField className={pageHeroClass} labelledBy="about-title">
			<h1
				className="m-0 font-semibold text-2xl tracking-tight md:text-4xl lg:text-5xl"
				id="about-title"
			>
				<RisingWords text="About me" />
			</h1>
			<div className="mt-card grid grid-cols-1 gap-card md:grid-cols-12 md:items-end">
				<Reveal
					as="p"
					className="m-0 max-w-[36rem] text-pretty text-base text-hero-muted md:col-span-8 md:text-lg"
					delay={0.3}
				>
					{profile.intro}
				</Reveal>
				<Reveal className="md:col-span-4 md:flex md:justify-end" delay={0.4}>
					<ButtonLink external href={profileLinks.resume} variant="pop">
						View resume
					</ButtonLink>
				</Reveal>
			</div>
		</HeroField>
	);
}
