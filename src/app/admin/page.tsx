import Link from "next/link";
import { AdminPageHeader } from "~/components/admin/admin-ui";
import { adminSections } from "~/components/admin/sections";

export default function AdminPage() {
	return (
		<div>
			<AdminPageHeader
				description="Saved changes show up on the site right away."
				title="Admin"
			/>
			<div className="grid grid-cols-1 gap-card sm:grid-cols-2 lg:grid-cols-4">
				{adminSections.map((section) => (
					<Link
						className="flex flex-col gap-1 rounded-3xl bg-surface p-card no-underline transition-colors hover:bg-surface-hover"
						href={section.href}
						key={section.href}
					>
						<span className="font-semibold text-ink text-lg">
							{section.title}
						</span>
						<span className="text-ink-muted text-sm">
							{section.description}
						</span>
					</Link>
				))}
			</div>
		</div>
	);
}
