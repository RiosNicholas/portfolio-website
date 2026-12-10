import { LinkedInLogoIcon } from "@radix-ui/react-icons";

import {
	ButtonLink,
	newTabHint,
	textLinkClass,
} from "~/components/ui/button-link";
import { Reveal } from "~/components/ui/reveal";
import { contactEmail, profileLinks } from "~/lib/site-links";
import { cn } from "~/lib/utils";
import { getProfile } from "~/server/data/profile";

export async function ContactCta() {
	const profile = await getProfile();
	return (
		<section
			aria-labelledby="contact-heading"
			className="shell pt-section"
			id="contact"
		>
			<Reveal
				as="h2"
				className="m-0 font-semibold text-2xl tracking-tight md:text-3xl lg:text-4xl"
				id="contact-heading"
			>
				Let&apos;s build something good.
			</Reveal>
			<div className="mt-8 grid grid-cols-1 gap-10 md:mt-10 lg:grid-cols-12 lg:items-end">
				<Reveal
					as="p"
					className="m-0 max-w-[32rem] text-base md:text-lg lg:col-span-6"
					delay={0.08}
				>
					{profile.contactLede}
				</Reveal>
				<Reveal
					className="flex flex-col gap-5 lg:col-span-6 lg:items-end"
					delay={0.16}
				>
					<div className="flex flex-wrap gap-3 lg:justify-end">
						<ButtonLink external href={profileLinks.linkedin}>
							<LinkedInLogoIcon aria-hidden className="size-5" />
							Connect on LinkedIn
						</ButtonLink>
						<ButtonLink href={`mailto:${contactEmail}`} variant="secondary">
							Email me
						</ButtonLink>
					</div>
					<a
						className={cn(textLinkClass, "text-base")}
						href={profileLinks.resume}
						rel="noopener noreferrer"
						target="_blank"
					>
						View full resume
						<span className="sr-only">{newTabHint}</span>
					</a>
				</Reveal>
			</div>
		</section>
	);
}
