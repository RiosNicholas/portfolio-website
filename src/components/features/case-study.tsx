import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import { Reveal } from "~/components/ui/reveal";
import { formatDateRange } from "~/lib/dates";
import type { CaseStudy as CaseStudyData } from "../../../generated/prisma";

export function CaseStudy({ study }: { study: CaseStudyData }) {
	const dates = formatDateRange(study);

	return (
		<article
			aria-labelledby={`${study.id}-title`}
			className="scroll-mt-12"
			id={study.id}
		>
			<Reveal className="rounded-3xl bg-surface p-card">
				{study.previewImageUrl && (
					<div className="relative -mx-card -mt-card mb-card h-18 overflow-hidden rounded-t-3xl bg-surface-raised md:h-30">
						<Image
							alt={study.previewImageAlt || `Screenshot of ${study.title}`}
							className="object-cover object-top"
							fill
							sizes="(min-width: 1024px) 75vw, 100vw"
							src={study.previewImageUrl}
							unoptimized={!study.previewImageUrl.startsWith("/")}
						/>
					</div>
				)}
				<div className="flex flex-col gap-2 md:flex-row md:items-baseline md:justify-between md:gap-8">
					<h2
						className="m-0 font-semibold text-xl md:text-2xl"
						id={`${study.id}-title`}
					>
						{study.url ? (
							<a
								className="inline-flex items-start gap-2 text-ink no-underline hover:text-brand-strong"
								href={study.url}
								rel="noopener noreferrer"
								target="_blank"
							>
								{study.title}
								<ArrowUpRight aria-hidden className="mt-1 size-5 shrink-0" />
								<span className="sr-only">(opens in a new tab)</span>
							</a>
						) : (
							study.title
						)}
					</h2>
					{dates && (
						<p className="m-0 shrink-0 text-ink-muted text-sm">{dates}</p>
					)}
				</div>
				<p className="mt-4 mb-0 text-ink-muted text-sm">
					{[study.role, study.organization, study.context]
						.filter(Boolean)
						.join(" · ")}
				</p>
				<div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_auto]">
					<p className="m-0 max-w-prose text-base">{study.description}</p>
					{study.highlightValue && (
						<p className="m-0 md:text-right">
							<span className="block font-semibold text-xl tracking-tight md:text-2xl">
								{study.highlightValue}
							</span>
							<span className="text-ink-muted text-sm">
								{study.highlightLabel}
							</span>
						</p>
					)}
				</div>
				<ul
					aria-label="Built with"
					className="mt-4 mb-0 flex list-none flex-wrap gap-2 p-0"
				>
					{study.tags.map((tag) => (
						<li
							className="rounded-full bg-surface-raised px-3 py-1 font-medium text-ink text-sm"
							key={tag}
						>
							{tag}
						</li>
					))}
				</ul>
			</Reveal>
		</article>
	);
}
