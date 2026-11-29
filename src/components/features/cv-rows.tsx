import { formatDateRange } from "~/lib/dates";
import type { CvEntry } from "../../../generated/prisma";

export function CvRows({ entries }: { entries: CvEntry[] }) {
	return (
		<ul className="m-0 list-none p-0">
			{entries.map((entry) => (
				// Each row sizes to its own column, so dates and location only
				// move to the right when there is room for them.
				<li className="@container border-border border-t py-4" key={entry.id}>
					<div className="flex @lg:flex-row flex-col @lg:justify-between @lg:gap-6 gap-1">
						<div className="min-w-0">
							<span className="block font-bold">{entry.title}</span>
							<span className="block font-semibold text-ink-muted">
								{entry.organization}
							</span>
						</div>
						<div className="shrink-0 @lg:text-right text-ink-muted">
							<span className="block tabular-nums">
								{formatDateRange(entry)}
							</span>
							{[entry.location, entry.note].map(
								(text) =>
									text && (
										<span className="block" key={text}>
											{text}
										</span>
									),
							)}
						</div>
					</div>
				</li>
			))}
		</ul>
	);
}
