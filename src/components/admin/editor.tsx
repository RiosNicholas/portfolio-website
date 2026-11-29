"use client";

import { useEffect, useRef, useState } from "react";
import { AdminButton, AdminSaveStatus } from "~/components/admin/admin-ui";

const LEAVE = "Leave without saving your changes?";

const buttonLabel = (button: Element) =>
	button.getAttribute("aria-label") ?? button.textContent?.trim();

/** Full editing screen: grouped fields, an optional live preview of the public
 * component, and a save bar that stays in view. Warns before unsaved changes
 * are lost. */
export function AdminEditor({
	title,
	dirty,
	pending,
	error,
	saved = null,
	saveLabel = "Save changes",
	preview,
	onSave,
	onClose,
	children,
}: {
	/** Omit when the page already has its own heading. */
	title?: string;
	dirty: boolean;
	pending: boolean;
	error: string | null;
	saved?: string | null;
	saveLabel?: string;
	preview?: React.ReactNode;
	onSave: () => void;
	/** Omit on a page with nothing to go back to. */
	onClose?: () => void;
	children: React.ReactNode;
}) {
	const heading = useRef<HTMLHeadingElement>(null);
	const formRef = useRef<HTMLFormElement>(null);
	// React renders before it removes the list, so the opener is still in the DOM here.
	// Saving can reorder rows, so the label finds the opener and the index only catches a renamed row.
	const [opener] = useState(() => {
		if (!onClose) return null;
		const buttons = [
			...document.querySelectorAll<HTMLButtonElement>("main button"),
		];
		const active = document.activeElement as HTMLButtonElement;
		return { index: buttons.indexOf(active), label: buttonLabel(active) };
	});

	// The button that opened the editor is gone, so move focus here.
	useEffect(() => {
		if (!onClose) return;
		window.scrollTo(0, 0);
		heading.current?.focus({ preventScroll: true });
		const form = formRef.current;
		return () => {
			// StrictMode runs this cleanup while the form is still mounted, so skip then.
			requestAnimationFrame(() => {
				if (!opener || opener.index < 0 || form?.isConnected) return;
				const buttons = [
					...document.querySelectorAll<HTMLButtonElement>("main button"),
				];
				(
					buttons.find((button) => buttonLabel(button) === opener.label) ??
					buttons[opener.index]
				)?.focus();
			});
		};
	}, [onClose, opener]);

	useEffect(() => {
		if (!dirty) return;
		const unload = (e: BeforeUnloadEvent) => e.preventDefault();
		// beforeunload doesn't fire for client-side navigation.
		const click = (e: MouseEvent) => {
			const link = (e.target as Element).closest("a[href]:not([target])");
			if (link && !confirm(LEAVE)) {
				e.preventDefault();
				e.stopPropagation();
			}
		};
		window.addEventListener("beforeunload", unload);
		document.addEventListener("click", click, true);
		return () => {
			window.removeEventListener("beforeunload", unload);
			document.removeEventListener("click", click, true);
		};
	}, [dirty]);

	return (
		<form
			noValidate
			onSubmit={(e) => {
				e.preventDefault();
				onSave();
			}}
			ref={formRef}
		>
			{title && (
				<h1
					className="m-0 mb-6 font-semibold text-2xl text-ink tracking-tight md:text-4xl"
					ref={heading}
					tabIndex={-1}
				>
					{title}
				</h1>
			)}
			<div
				className={
					preview
						? "grid grid-cols-1 items-start gap-6 lg:grid-cols-2"
						: "max-w-2xl"
				}
			>
				<div className="flex min-w-0 flex-col gap-4">{children}</div>
				{preview && (
					<div className="min-w-0 lg:sticky lg:top-6">
						<h2 className="m-0 mb-3 font-medium text-ink-muted text-sm">
							Preview
						</h2>
						<div inert>{preview}</div>
					</div>
				)}
			</div>
			<div className="sticky bottom-0 z-10 mt-6 flex flex-wrap gap-2 border-border border-t bg-ground py-3">
				<AdminButton disabled={pending} type="submit" variant="primary">
					{saveLabel}
				</AdminButton>
				{onClose && (
					<AdminButton
						onClick={() => {
							if (!dirty || confirm(LEAVE)) onClose();
						}}
					>
						Cancel
					</AdminButton>
				)}
				<AdminSaveStatus error={error} pending={pending} saved={saved} />
			</div>
		</form>
	);
}

/** A titled set of related fields. Children lay out in two columns from `sm`;
 * give full-width ones `sm:col-span-2`. */
export function AdminGroup({
	title,
	children,
}: {
	title: string;
	children: React.ReactNode;
}) {
	return (
		<section className="rounded-3xl bg-surface p-card">
			<h2 className="m-0 mb-4 font-semibold text-ink text-lg">{title}</h2>
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
		</section>
	);
}
