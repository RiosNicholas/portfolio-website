import Markdown from "react-markdown";
import { textLinkClass } from "~/components/ui/button-link";
import { Reveal } from "~/components/ui/reveal";
import { formatDateRange } from "~/lib/dates";
import { cn } from "~/lib/utils";
import { getCvEntries } from "~/server/data/cv-entries";
import { getProfile } from "~/server/data/profile";
import type { CvEntry } from "../../../generated/prisma";

function CvRows({ entries }: { entries: CvEntry[] }) {
	return (
		<ul className="m-0 list-none p-0">
			{entries.map((entry) => {
				// `where` is stored as "Organization · Location".
				const [organization, ...rest] = entry.where.split(" · ");
				return (
					// Each row sizes to its own column, so dates and location only
					// move to the right when there is room for them.
					<li className="@container border-border border-t py-4" key={entry.id}>
						<div className="flex @lg:flex-row flex-col @lg:justify-between @lg:gap-6 gap-1">
							<div className="min-w-0">
								<span className="block font-bold">{entry.title}</span>
								<span className="block font-semibold text-ink-muted">
									{organization}
								</span>
							</div>
							<div className="shrink-0 @lg:text-right text-ink-muted">
								<span className="block tabular-nums">
									{formatDateRange(entry)}
								</span>
								{rest.length > 0 && (
									<span className="block">{rest.join(" · ")}</span>
								)}
							</div>
						</div>
					</li>
				);
			})}
		</ul>
	);
}

// Certificates shown per issuer before the rest sit behind "Show all".
const CERT_PREVIEW = 3;

function Certifications({ entries }: { entries: CvEntry[] }) {
	// Entries arrive newest first, so issuers keep the order of their newest certificate.
	const issuers = new Map<string, CvEntry[]>();
	for (const entry of entries) {
		const [issuer = entry.where] = entry.where.split(" · ");
		issuers.set(issuer, [...(issuers.get(issuer) ?? []), entry]);
	}
	const cert = (entry: CvEntry) => (
		<li className="@container" key={entry.id}>
			<div className="flex @lg:flex-row flex-col @lg:justify-between @lg:gap-6 gap-1">
				<span className="min-w-0">{entry.title}</span>
				<span className="shrink-0 @lg:text-right text-ink-muted tabular-nums">
					{formatDateRange(entry)}
				</span>
			</div>
		</li>
	);

	return (
		<div className="flex flex-col">
			{[...issuers].map(([issuer, certs]) => (
				<div className="border-border border-t py-4" key={issuer}>
					<h3 className="m-0 font-semibold text-ink-muted">{issuer}</h3>
					<ul className="m-0 mt-2 flex list-none flex-col gap-2 p-0">
						{certs.slice(0, CERT_PREVIEW).map(cert)}
					</ul>
					{certs.length > CERT_PREVIEW && (
						<details className="group mt-2 flex flex-col">
							<summary
								className={cn(
									textLinkClass,
									// Last so "Show fewer" sits under the list it collapses.
									"order-last block w-fit cursor-pointer list-none [&::-webkit-details-marker]:hidden",
								)}
							>
								<span className="group-open:hidden">
									Show all {certs.length}
								</span>
								<span className="hidden group-open:inline">Show fewer</span>
							</summary>
							<ul className="m-0 mb-2 flex list-none flex-col gap-2 p-0">
								{certs.slice(CERT_PREVIEW).map(cert)}
							</ul>
						</details>
					)}
				</div>
			))}
		</div>
	);
}

// On wide layouts the heading rail sticks while its content scrolls past.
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
			<div className="flex max-w-5xl flex-col gap-12">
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
