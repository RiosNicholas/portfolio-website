"use client";

import { Maximize2, X } from "lucide-react";
import Image from "next/image";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogTitle,
	DialogTrigger,
} from "~/components/ui/dialog";

export function CaseStudyPreview({
	alt,
	src,
	title,
}: {
	alt: string;
	src: string;
	title: string;
}) {
	return (
		<Dialog>
			<DialogTrigger asChild>
				<button
					aria-label={`View full screenshot of ${title}`}
					className="relative block h-35 w-full cursor-zoom-in overflow-hidden rounded-b-2xl border border-border md:h-50"
					type="button"
				>
					<Image
						alt={alt}
						className="object-cover object-top"
						fill
						sizes="(min-width: 1024px) 75vw, 100vw"
						src={src}
						unoptimized={!src.startsWith("/")}
					/>
					<span className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-surface via-60% via-surface/85 to-transparent" />
					<span className="absolute right-3 bottom-3 rounded-full border border-border bg-surface p-2 text-ink">
						<Maximize2 aria-hidden className="size-4" />
					</span>
				</button>
			</DialogTrigger>
			<DialogContent className="max-w-[min(90vw,64rem)]">
				<div className="mb-3 flex items-center justify-between gap-4">
					<DialogTitle className="text-ink-muted text-sm">{title}</DialogTitle>
					<DialogClose
						aria-label="Close"
						className="grid size-11 shrink-0 place-items-center rounded-full bg-surface-raised text-ink"
					>
						<X aria-hidden className="size-4" />
					</DialogClose>
				</div>
				{/* biome-ignore lint/performance/noImgElement: remote screenshots have no known size to pass next/image */}
				<img
					alt={alt}
					className="block h-auto max-w-full rounded-2xl border border-border"
					src={src}
				/>
			</DialogContent>
		</Dialog>
	);
}
