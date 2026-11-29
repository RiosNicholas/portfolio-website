import Markdown from "react-markdown";
import { Certifications } from "~/components/features/certifications";
import { CvRows } from "~/components/features/cv-rows";
import { Reveal } from "~/components/ui/reveal";
import { getCvEntries } from "~/server/data/cv-entries";
import { getProfile } from "~/server/data/profile";
import type { CvEntry } from "../../../generated/prisma";

function CvSection({
	id,
	heading,
	children,
}: {
	id?: string;
	heading: string;
	children: React.ReactNode;
}) {
	return (
		<Reveal className="grid grid-cols-1 gap-card lg:grid-cols-12">
			<h2
				className="m-0 font-semibold text-lg lg:sticky lg:top-12 lg:col-span-3 lg:self-start"
				id={id}
			>
				{heading}
			</h2>
			<div className="lg:col-span-9">{children}</div>
		</Reveal>
	);
}

export async function AboutBio() {
	const [entries, profile] = await Promise.all([getCvEntries(), getProfile()]);
	const byCategory = (category: CvEntry["category"]) =>
		entries.filter((e) => e.category === category);
	const sections = [
		{ heading: "Experience", entries: byCategory("EXPERIENCE"), Rows: CvRows },
		{ heading: "Education", entries: byCategory("EDUCATION"), Rows: CvRows },
		{ heading: "Awards", entries: byCategory("AWARD"), Rows: CvRows },
		{ heading: "Activities", entries: byCategory("ACTIVITY"), Rows: CvRows },
		{
			heading: "Certifications",
			entries: byCategory("CERTIFICATION"),
			Rows: Certifications,
		},
	].filter((section) => section.entries.length > 0);

	return (
		<section aria-labelledby="summary" className="shell pt-10 md:pt-14">
			<div className="flex flex-col gap-12">
				<CvSection heading="Summary" id="summary">
					<div className="flex max-w-prose flex-col gap-4">
						<Markdown
							components={{
								p: ({ node, ...props }) => <p className="m-0" {...props} />,
							}}
						>
							{profile.summary}
						</Markdown>
					</div>
				</CvSection>

				{sections.map(({ heading, entries: items, Rows }) => (
					<CvSection heading={heading} key={heading}>
						<Rows entries={items} />
					</CvSection>
				))}
			</div>
		</section>
	);
}
