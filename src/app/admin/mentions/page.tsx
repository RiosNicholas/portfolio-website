"use client";

import Image from "next/image";
import { useCallback, useState } from "react";
import {
	AdminBadge,
	AdminButton,
	AdminCheckbox,
	AdminEmptyState,
	AdminErrorState,
	AdminField,
	AdminInput,
	AdminList,
	AdminListRow,
	AdminLoading,
	AdminPageHeader,
	AdminRowActions,
	AdminSaveStatus,
	AdminSelect,
	useFlash,
} from "~/components/admin/admin-ui";
import { months } from "~/components/admin/date-range";
import { AdminEditor, AdminGroup } from "~/components/admin/editor";
import { AdminTopicTagInput } from "~/components/admin/topic-tag-input";
import { formatDateParts } from "~/lib/dates";
import {
	embedUrlFor,
	isShortLink,
	sourceFor,
	titleRequired,
} from "~/lib/sources";
import { MAX_DAY, mentionInput } from "~/server/api/schemas/mention";
import { api } from "~/trpc/react";

type MentionRow = {
	id: string;
	url: string;
	title: string | null;
	sourceName: string | null;
	imageUrl: string | null;
	year: number;
	month: number | null;
	day: number | null;
	topicTags: string[];
	published: boolean;
};

type FormState = {
	url: string;
	title: string;
	sourceName: string;
	year: string;
	month: string;
	day: string;
	topicTags: string[];
	/** The fetched or pasted image shown in the preview. */
	image: string;
	/** False keeps the server's image. True sends `image`, or null when empty. */
	imageTouched: boolean;
	published: boolean;
};

const emptyForm: FormState = {
	url: "",
	title: "",
	sourceName: "",
	year: String(new Date().getFullYear()),
	month: "",
	day: "",
	topicTags: [],
	image: "",
	imageTouched: false,
	published: true,
};

const issueText: Record<string, string> = {
	url: "Use a full link that starts with http:// or https://.",
	title: "Add a title, since this link doesn't embed.",
	imageUrl: "Use a preview image link that starts with https://.",
	year: "Add a valid year.",
	month: "Pick a month from the list.",
	day: "Pick a month first, then a day that exists in it.",
};

export default function AdminMentionsPage() {
	const utils = api.useUtils();
	const {
		data: mentions,
		isLoading,
		isError,
		error: queryError,
	} = api.mention.all.useQuery();
	const [editing, setEditing] = useState<MentionRow | "new" | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [saved, flash] = useFlash();
	const close = useCallback(() => setEditing(null), []);

	const deleteMutation = api.mention.delete.useMutation({
		onSuccess: () => {
			utils.mention.all.invalidate();
			utils.mention.topicTags.invalidate();
			flash("Deleted");
		},
		onError: (e) => setError(e.message),
	});

	function open(value: MentionRow | "new") {
		setError(null);
		setEditing(value);
	}

	if (editing) {
		return (
			<MentionEditor
				key={editing === "new" ? "new" : editing.id}
				onClose={close}
				onSaved={flash}
				row={editing === "new" ? undefined : editing}
			/>
		);
	}

	return (
		<div>
			<AdminPageHeader
				action={
					<AdminButton onClick={() => open("new")} variant="primary">
						New mention
					</AdminButton>
				}
				description="Links on the Writing page to work that lives on other sites, like a post you wrote elsewhere or an interview with you. Turn off Published to hide one."
				title="Mentions"
			/>
			<div className="mb-4">
				<AdminSaveStatus
					error={error}
					pending={deleteMutation.isPending}
					saved={saved}
				/>
			</div>

			{isLoading && <AdminLoading />}
			{isError && !mentions && (
				<AdminErrorState>
					Couldn't load mentions - {queryError.message}
				</AdminErrorState>
			)}
			{!isLoading && mentions?.length === 0 && (
				<AdminEmptyState>No mentions yet.</AdminEmptyState>
			)}

			{!isLoading && mentions && mentions.length > 0 && (
				<AdminList>
					{mentions.map((row) => (
						<AdminListRow
							actions={
								<AdminRowActions
									name={row.title ?? row.url}
									onDelete={() => {
										setError(null);
										deleteMutation.mutate({ id: row.id });
									}}
									onEdit={() => open(row)}
								/>
							}
							key={row.id}
						>
							<div className="flex items-center gap-2">
								<span className="font-semibold text-ink text-sm">
									{row.title ?? sourceFor(row.url, row.sourceName)?.name}
								</span>
								{!row.published && <AdminBadge>Draft</AdminBadge>}
							</div>
							<div className="text-ink-muted text-sm">
								{sourceFor(row.url, row.sourceName)?.name} ·{" "}
								{formatDateParts(row.year, row.month, row.day)}
							</div>
						</AdminListRow>
					))}
				</AdminList>
			)}
		</div>
	);
}

function MentionEditor({
	row,
	onClose,
	onSaved,
}: {
	row?: MentionRow;
	onClose: () => void;
	onSaved: (message: string) => void;
}) {
	const utils = api.useUtils();
	const { data: tagSuggestions = [] } = api.mention.topicTags.useQuery();
	const initial: FormState = row
		? {
				url: row.url,
				title: row.title ?? "",
				sourceName: row.sourceName ?? "",
				year: String(row.year),
				month: row.month ? String(row.month) : "",
				day: row.day ? String(row.day) : "",
				topicTags: row.topicTags,
				image: row.imageUrl ?? "",
				imageTouched: false,
				published: row.published,
			}
		: emptyForm;
	const [form, setForm] = useState<FormState>(initial);
	const [error, setError] = useState<string | null>(null);

	const invalidate = () =>
		Promise.all([
			utils.mention.all.invalidate(),
			utils.mention.topicTags.invalidate(),
		]);

	const createMutation = api.mention.create.useMutation({
		onSuccess: async () => {
			await invalidate();
			onSaved("Added");
			onClose();
		},
		onError: (e) => setError(e.message),
	});
	const updateMutation = api.mention.update.useMutation({
		onSuccess: async () => {
			await invalidate();
			onSaved("Saved");
			onClose();
		},
		onError: (e) => setError(e.message),
	});

	const pending = createMutation.isPending || updateMutation.isPending;

	function submit() {
		setError(null);
		const parsed = mentionInput.safeParse({
			url: form.url,
			title: form.title.trim() || null,
			sourceName: form.sourceName.trim() || null,
			imageUrl: form.imageTouched ? form.image.trim() || null : undefined,
			year: Number(form.year),
			month: form.month ? Number(form.month) : null,
			day: form.day ? Number(form.day) : null,
			topicTags: form.topicTags,
			published: form.published,
		});
		if (!parsed.success) {
			setError(
				parsed.error.issues
					.map((i) => issueText[String(i.path[0])] ?? i.message)
					.join(" "),
			);
			return;
		}
		if (row) {
			updateMutation.mutate({ id: row.id, ...parsed.data });
		} else {
			createMutation.mutate(parsed.data);
		}
	}

	const url = form.url.trim();
	const source = sourceFor(url);
	const embeds = embedUrlFor(url) !== null;
	const needsTitle = titleRequired(url);
	const sourceHint = !source
		? "The Source is recognized from the link."
		: isShortLink(url)
			? `${source.name} short link, resolved when you save`
			: `${source.name} - ${embeds ? "shown as an embed" : "shown as a link"}`;

	return (
		<AdminEditor
			dirty={JSON.stringify(form) !== JSON.stringify(initial)}
			error={error}
			onClose={onClose}
			onSave={submit}
			pending={pending}
			saveLabel={row ? "Save changes" : "Add mention"}
			title={row ? `Edit mention - ${form.title || form.url}` : "Add mention"}
		>
			<AdminGroup title="Link">
				<AdminField
					className="sm:col-span-2"
					hint={sourceHint}
					htmlFor="url"
					label="URL"
				>
					<AdminInput
						id="url"
						inputMode="url"
						onChange={(e) =>
							setForm((f) => ({
								...f,
								url: e.target.value,
								image: f.imageTouched ? f.image : "",
							}))
						}
						placeholder="https://..."
						value={form.url}
					/>
				</AdminField>
				<AdminField
					hint={
						needsTitle
							? undefined
							: "The embed shows the post, so a title is optional"
					}
					htmlFor="title"
					label={needsTitle ? "Title" : "Title (optional)"}
				>
					<AdminInput
						id="title"
						onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
						value={form.title}
					/>
				</AdminField>
				{source && !source.known && (
					<AdminField
						hint="Shown instead of the domain"
						htmlFor="sourceName"
						label="Source name (optional)"
					>
						<AdminInput
							id="sourceName"
							onChange={(e) =>
								setForm((f) => ({ ...f, sourceName: e.target.value }))
							}
							placeholder={source.name}
							value={form.sourceName}
						/>
					</AdminField>
				)}
			</AdminGroup>

			<AdminGroup title="Date">
				<div className="grid grid-cols-2 gap-4 sm:col-span-2 sm:grid-cols-3">
					<AdminField
						className="col-span-2 sm:col-span-1"
						htmlFor="year"
						label="Year"
					>
						<AdminInput
							id="year"
							inputMode="numeric"
							onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
							type="number"
							value={form.year}
						/>
					</AdminField>
					<AdminField htmlFor="month" label="Month">
						<AdminSelect
							id="month"
							onChange={(e) =>
								setForm((f) => ({
									...f,
									month: e.target.value,
									day: e.target.value ? f.day : "",
								}))
							}
							value={form.month}
						>
							<option value="">No month</option>
							{months.map((name, i) => (
								<option key={name} value={i + 1}>
									{name}
								</option>
							))}
						</AdminSelect>
					</AdminField>
					<AdminField htmlFor="day" label="Day">
						<AdminInput
							disabled={!form.month}
							id="day"
							inputMode="numeric"
							max={MAX_DAY}
							min={1}
							onChange={(e) => setForm((f) => ({ ...f, day: e.target.value }))}
							type="number"
							value={form.day}
						/>
					</AdminField>
				</div>
			</AdminGroup>

			<AdminGroup title="Details">
				<AdminField
					className="sm:col-span-2"
					htmlFor="topicTags"
					label="Topic tags"
				>
					<AdminTopicTagInput
						id="topicTags"
						onChange={(topicTags) => setForm((f) => ({ ...f, topicTags }))}
						suggestions={tagSuggestions}
						value={form.topicTags}
					/>
				</AdminField>
				{source && !embeds && (
					<AdminField className="sm:col-span-2" label="Preview image">
						{form.image && URL.canParse(form.image) ? (
							// 1.91:1 is the Open Graph image ratio
							<div className="relative aspect-[1.91/1] w-full max-w-sm overflow-hidden rounded-2xl border border-border">
								<Image
									alt=""
									className="object-cover"
									fill
									sizes="24rem"
									src={form.image}
									unoptimized
								/>
							</div>
						) : (
							<p className="m-0 text-ink-muted text-sm">
								{form.imageTouched
									? "No image. The Writing page shows a text card."
									: "Fetched from the page when you save."}
							</p>
						)}
						{form.imageTouched && (
							<AdminInput
								className="mt-2"
								id="image"
								inputMode="url"
								onChange={(e) =>
									setForm((f) => ({ ...f, image: e.target.value }))
								}
								placeholder="https://... (empty for no image)"
								value={form.image}
							/>
						)}
						<div className="mt-2 flex gap-2">
							<AdminButton
								onClick={() => setForm((f) => ({ ...f, imageTouched: true }))}
								size="sm"
							>
								Replace
							</AdminButton>
							<AdminButton
								onClick={() =>
									setForm((f) => ({ ...f, image: "", imageTouched: true }))
								}
								size="sm"
								variant="danger"
							>
								Clear
							</AdminButton>
						</div>
					</AdminField>
				)}
				<div className="flex items-end">
					<AdminCheckbox
						checked={form.published}
						label="Published"
						onChange={(published) => setForm((f) => ({ ...f, published }))}
					/>
				</div>
			</AdminGroup>
		</AdminEditor>
	);
}
