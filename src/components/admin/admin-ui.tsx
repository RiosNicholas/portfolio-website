"use client";

import { ChevronDown, Pencil, Trash2 } from "lucide-react";
import type {
	ButtonHTMLAttributes,
	InputHTMLAttributes,
	SelectHTMLAttributes,
	TextareaHTMLAttributes,
} from "react";
import { useEffect, useRef, useState } from "react";
import { cn } from "~/lib/utils";

/** Form and list primitives for `/admin`. */

export function AdminLabel({
	children,
	htmlFor,
}: {
	children: React.ReactNode;
	htmlFor?: string;
}) {
	return (
		<label
			className="mb-1.5 block font-medium text-ink text-sm"
			htmlFor={htmlFor}
		>
			{children}
		</label>
	);
}

const fieldCls =
	"min-h-11 w-full rounded-2xl border border-border bg-ground px-4 py-2 text-base text-ink outline-none transition-colors placeholder:text-ink-muted focus-visible:border-brand disabled:opacity-60";

export function AdminInput(props: InputHTMLAttributes<HTMLInputElement>) {
	const { className, ...rest } = props;
	return <input className={cn(fieldCls, className)} {...rest} />;
}

export function AdminTextarea(
	props: TextareaHTMLAttributes<HTMLTextAreaElement>,
) {
	const { className, ...rest } = props;
	return (
		<textarea
			className={cn(fieldCls, "min-h-24 resize-y", className)}
			{...rest}
		/>
	);
}

export function AdminSelect(props: SelectHTMLAttributes<HTMLSelectElement>) {
	const { className, ...rest } = props;
	return (
		<div className="relative">
			<select
				className={cn(
					fieldCls,
					"scheme-light dark:scheme-dark cursor-pointer appearance-none pr-9",
					className,
				)}
				{...rest}
			/>
			<ChevronDown
				aria-hidden="true"
				className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted"
			/>
		</div>
	);
}

export function AdminField({
	label,
	htmlFor,
	children,
	hint,
	className,
}: {
	label: string;
	htmlFor?: string;
	children: React.ReactNode;
	hint?: string;
	className?: string;
}) {
	return (
		<div className={className}>
			<AdminLabel htmlFor={htmlFor}>{label}</AdminLabel>
			{children}
			{hint && <p className="mt-1 mb-0 text-ink-muted text-sm">{hint}</p>}
		</div>
	);
}

export function AdminCheckbox({
	label,
	checked,
	onChange,
}: {
	label: string;
	checked: boolean;
	onChange: (checked: boolean) => void;
}) {
	return (
		<label className="flex min-h-11 cursor-pointer items-center gap-2 font-medium text-base text-ink">
			<input
				checked={checked}
				className="size-4 accent-brand"
				onChange={(e) => onChange(e.target.checked)}
				type="checkbox"
			/>
			{label}
		</label>
	);
}

type ButtonVariant = "primary" | "ghost" | "danger";
type ButtonSize = "sm" | "md";

const buttonVariants: Record<ButtonVariant, string> = {
	primary: "bg-brand text-on-brand hover:bg-brand-hover",
	ghost: "bg-surface-hover text-ink hover:bg-brand-soft",
	danger: "text-destructive hover:bg-destructive/10",
};

const buttonSizes: Record<ButtonSize, string> = {
	sm: "min-h-9 px-3 text-sm",
	md: "min-h-11 px-5 text-base",
};

export function AdminButton({
	variant = "ghost",
	size = "md",
	className,
	...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
	variant?: ButtonVariant;
	size?: ButtonSize;
}) {
	return (
		<button
			className={cn(
				"inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-semibold transition-colors duration-200 disabled:pointer-events-none disabled:opacity-50",
				buttonSizes[size],
				buttonVariants[variant],
				className,
			)}
			type="button"
			{...props}
		/>
	);
}

const SAVED_MS = 3000;

/** A message that clears itself after `SAVED_MS`. Pair with `AdminSaveStatus`. */
export function useFlash() {
	const [message, setMessage] = useState<string | null>(null);
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
	useEffect(() => () => clearTimeout(timer.current), []);
	return [
		message,
		(next: string) => {
			clearTimeout(timer.current);
			setMessage(next);
			timer.current = setTimeout(() => setMessage(null), SAVED_MS);
		},
	] as const;
}

/** Inline result of a form action, announced politely. Error wins over
 * pending, which wins over the saved message. */
export function AdminSaveStatus({
	pending,
	saved,
	error,
}: {
	pending: boolean;
	saved: string | null;
	error: string | null;
}) {
	return (
		<p
			aria-live="polite"
			className={cn(
				"m-0 min-w-0 self-center text-sm",
				error ? "text-destructive" : "text-ink-muted",
			)}
		>
			{error ?? (pending ? "Saving…" : saved)}
		</p>
	);
}

export function AdminCard({ children }: { children: React.ReactNode }) {
	return <div className="rounded-3xl bg-surface p-card">{children}</div>;
}

export function AdminList({ children }: { children: React.ReactNode }) {
	return <div className="flex flex-col gap-2">{children}</div>;
}

export function AdminListRow({
	children,
	actions,
}: {
	children: React.ReactNode;
	actions?: React.ReactNode;
}) {
	return (
		<div className="flex flex-col gap-3 rounded-3xl bg-surface px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
			<div className="min-w-0 flex-1">{children}</div>
			<div className="flex shrink-0 gap-2">{actions}</div>
		</div>
	);
}

/** Edit and Delete for a list row. Delete asks first, naming the row. */
export function AdminRowActions({
	name,
	onEdit,
	onDelete,
}: {
	name: string;
	onEdit: () => void;
	onDelete: () => void;
}) {
	return (
		<>
			<AdminButton aria-label={`Edit ${name}`} onClick={onEdit} size="sm">
				<Pencil aria-hidden className="size-3.5" />
				Edit
			</AdminButton>
			<AdminButton
				aria-label={`Delete ${name}`}
				onClick={() => {
					if (confirm(`Delete "${name}"? This can't be undone.`)) onDelete();
				}}
				size="sm"
				variant="danger"
			>
				<Trash2 aria-hidden className="size-3.5" />
				Delete
			</AdminButton>
		</>
	);
}

type BadgeTone = "accent" | "muted";

const badgeTones: Record<BadgeTone, string> = {
	accent: "bg-brand-soft text-brand-strong",
	muted: "bg-surface-hover text-ink-muted",
};

export function AdminBadge({
	children,
	tone = "muted",
}: {
	children: React.ReactNode;
	tone?: BadgeTone;
}) {
	return (
		<span
			className={cn(
				"inline-flex shrink-0 items-center rounded-full px-2 py-0.5 font-medium text-xs",
				badgeTones[tone],
			)}
		>
			{children}
		</span>
	);
}

export function AdminSectionLabel({ children }: { children: React.ReactNode }) {
	return (
		<h2 className="m-0 mb-3 font-semibold text-ink text-lg">{children}</h2>
	);
}

export function AdminLoading() {
	return <p className="text-ink-muted text-sm">Loading…</p>;
}

export function AdminPageHeader({
	title,
	description,
	action,
}: {
	title: string;
	description: string;
	action?: React.ReactNode;
}) {
	return (
		<div className="mb-8 flex flex-wrap items-end justify-between gap-4">
			<div>
				<h1 className="m-0 font-semibold text-2xl text-ink tracking-tight md:text-4xl">
					{title}
				</h1>
				<p className="mt-2 mb-0 max-w-prose text-base text-ink-muted">
					{description}
				</p>
			</div>
			{action}
		</div>
	);
}

export function AdminEmptyState({ children }: { children: React.ReactNode }) {
	return (
		<p className="rounded-3xl border border-border border-dashed p-6 text-center text-ink-muted">
			{children}
		</p>
	);
}

export function AdminErrorState({ children }: { children: React.ReactNode }) {
	return (
		<p className="rounded-3xl border border-destructive border-dashed p-6 text-center text-destructive text-sm">
			{children}
		</p>
	);
}
