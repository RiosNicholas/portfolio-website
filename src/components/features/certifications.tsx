import { textLinkClass } from "~/components/ui/button-link";
import { formatDateRange } from "~/lib/dates";
import { cn } from "~/lib/utils";
import type { CvEntry } from "../../../generated/prisma";

// Certificates shown per issuer before the rest sit behind "Show all".
const CERT_PREVIEW = 3;

export function Certifications({ entries }: { entries: CvEntry[] }) {
	// Entries arrive newest first, so issuers keep the order of their newest certificate.
	const issuers = new Map<string, CvEntry[]>();
	for (const entry of entries) {
		const issuer = entry.organization?.trim() ?? "";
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
		<>
			{[...issuers].map(([issuer, certs]) => (
				<div className="border-border border-t py-4" key={issuer}>
					{issuer && (
						<h3 className="m-0 font-semibold text-ink-muted">{issuer}</h3>
					)}
					<ul className="m-0 mt-2 flex list-none flex-col gap-2 p-0">
						{certs.slice(0, CERT_PREVIEW).map(cert)}
					</ul>
					{certs.length > CERT_PREVIEW && (
						<details className="group mt-2 flex flex-col">
							<summary
								className={cn(
									textLinkClass,
									// Last so "Show fewer" sits under the list it collapses.
									"order-last block w-fit cursor-pointer [&::-webkit-details-marker]:hidden",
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
		</>
	);
}
