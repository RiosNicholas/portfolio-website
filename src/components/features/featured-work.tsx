import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { textLinkClass } from "~/components/ui/button-link";
import { Reveal } from "~/components/ui/reveal";
import type { CaseStudy } from "../../../generated/prisma";

export function FeaturedWork({ studies }: { studies: CaseStudy[] }) {
	if (studies.length === 0) return null;

	return (
		<section aria-labelledby="featured-work" className="shell pt-band">
			<div className="flex flex-wrap items-baseline justify-between gap-4">
				<Reveal
					as="h2"
					className="m-0 font-semibold text-2xl tracking-tight md:text-3xl lg:text-4xl"
					id="featured-work"
				>
					Featured work
				</Reveal>
				<Link className={textLinkClass} href="/projects">
					All projects
				</Link>
			</div>
			<ul className="m-0 mt-8 grid list-none grid-cols-1 gap-3 p-0 md:mt-10 md:grid-cols-2">
				{studies.map((study) => (
					<li
						className={studies.length === 1 ? "md:col-span-2" : undefined}
						key={study.id}
					>
						<Reveal className="h-full">
							<Link
								className="flex h-full flex-col overflow-hidden rounded-3xl bg-surface text-ink no-underline transition-transform duration-300 ease-out hover:-translate-y-1"
								href={`/projects#${study.id}`}
							>
								{study.previewImageUrl && (
									<div className="relative h-36">
										<Image
											alt={study.previewImageAlt ?? ""}
											className="object-cover object-top"
											fill
											sizes={
												studies.length === 1
													? "100vw"
													: "(min-width: 768px) 50vw, 100vw"
											}
											src={study.previewImageUrl}
											unoptimized={!study.previewImageUrl.startsWith("/")}
										/>
									</div>
								)}
								<div className="flex flex-1 items-end justify-between gap-4 p-4 md:p-5">
									<div className="min-w-0">
										<h3 className="m-0 flex items-start gap-2 font-semibold text-xl tracking-tight md:text-2xl">
											{study.title}
											<ArrowRight
												aria-hidden
												className="mt-1 size-5 shrink-0"
											/>
										</h3>
										<p className="m-0 text-ink-muted text-sm">
											{[study.role, study.context, study.startYear]
												.filter(Boolean)
												.join(" · ")}
										</p>
									</div>
									{study.highlightValue && (
										<p className="m-0 shrink-0 text-right">
											<span className="block font-semibold text-2xl">
												{study.highlightValue}
											</span>
											<span className="block text-ink-muted text-sm">
												{study.highlightLabel}
											</span>
										</p>
									)}
								</div>
							</Link>
						</Reveal>
					</li>
				))}
			</ul>
		</section>
	);
}
