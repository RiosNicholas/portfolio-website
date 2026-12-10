"use client";

import { useState } from "react";
import { cn } from "~/lib/utils";

/** Tags past this many sit behind a "+N" toggle. The admin hint uses it too. */
export const VISIBLE_TAGS = 8;

const pill = "rounded-full px-3 py-1 font-medium text-sm";

export function CaseStudyTags({ tags }: { tags: string[] }) {
	const [expanded, setExpanded] = useState(false);
	const hidden = tags.length - VISIBLE_TAGS;

	return (
		<ul
			aria-label="Built with"
			className="mt-4 mb-0 flex list-none flex-wrap gap-2 p-0"
		>
			{/* Hidden rather than left out, so every tag stays in the HTML. */}
			{tags.map((tag, i) => (
				<li
					className={cn(pill, "bg-surface-raised text-ink")}
					hidden={!expanded && i >= VISIBLE_TAGS}
					key={tag}
				>
					{tag}
				</li>
			))}
			{hidden > 0 && (
				<li>
					<button
						aria-expanded={expanded}
						aria-label={
							expanded
								? undefined
								: `+${hidden} more ${hidden === 1 ? "tag" : "tags"}`
						}
						className={cn(
							pill,
							"cursor-pointer border border-border text-ink-muted hover:text-ink",
						)}
						onClick={() => setExpanded(!expanded)}
						type="button"
					>
						{expanded ? "Show less" : `+${hidden}`}
					</button>
				</li>
			)}
		</ul>
	);
}
