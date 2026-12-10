"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";

import { ButtonLink, buttonVariants } from "~/components/ui/button-link";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogTitle,
	DialogTrigger,
} from "~/components/ui/dialog";
import { profileLinks } from "~/lib/site-links";
import { cn } from "~/lib/utils";

/**
 * Phones get a plain download: iOS Safari embeds show only page 1 of a PDF,
 * so the dialog is desktop only. `?resume` opens it on load; closing drops it so
 * a reload stays closed.
 */
export function ResumeDialog() {
	const [open, setOpen] = useState(false);

	useEffect(() => {
		if (
			new URLSearchParams(location.search).has("resume") &&
			matchMedia("(min-width: 768px)").matches // md breakpoint
		)
			setOpen(true);
	}, []);

	return (
		<>
			<ButtonLink
				className="md:hidden"
				download
				href={profileLinks.resume}
				variant="pop"
			>
				Download resume
			</ButtonLink>
			<Dialog
				onOpenChange={(next) => {
					setOpen(next);
					if (next) return;
					const url = new URL(location.href);
					url.searchParams.delete("resume");
					history.replaceState(null, "", url);
				}}
				open={open}
			>
				<DialogTrigger
					className={cn(
						buttonVariants({ variant: "pop" }),
						"hidden md:inline-flex",
					)}
				>
					View resume
				</DialogTrigger>
				<DialogContent className="flex h-[85dvh] w-[min(90vw,44rem)] flex-col gap-card">
					<div className="flex items-center justify-between gap-4">
						<DialogTitle className="text-ink-muted text-sm">Resume</DialogTitle>
						<DialogClose
							aria-label="Close"
							className="grid size-11 shrink-0 place-items-center rounded-full bg-surface-raised text-ink"
						>
							<X aria-hidden className="size-4" />
						</DialogClose>
					</div>
					{/* #view=Fit fits one whole page to the frame. */}
					<iframe
						className="min-h-0 w-full flex-1 rounded-3xl bg-ground"
						src={`${profileLinks.resume}#view=Fit`}
						title="Resume - Nicholas Rios"
					/>
					<ButtonLink
						className="self-end"
						download
						href={profileLinks.resume}
						variant="primary"
					>
						Download PDF
					</ButtonLink>
				</DialogContent>
			</Dialog>
		</>
	);
}
