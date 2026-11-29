"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { adminSections } from "~/components/admin/sections";

export function AdminNav() {
	const pathname = usePathname();
	return (
		<nav aria-label="Admin sections" className="mb-8">
			<ul className="m-0 flex list-none gap-2 overflow-x-auto p-1 md:flex-wrap">
				{[{ href: "/admin", title: "Overview" }, ...adminSections].map(
					({ href, title }) => (
						<li className="shrink-0" key={href}>
							<Link
								aria-current={pathname === href ? "page" : undefined}
								className="block rounded-full bg-surface px-4 py-2 font-medium text-ink text-sm no-underline transition-colors hover:bg-surface-hover aria-[current=page]:bg-brand-soft aria-[current=page]:text-brand-strong"
								href={href}
							>
								{title}
							</Link>
						</li>
					),
				)}
			</ul>
		</nav>
	);
}
