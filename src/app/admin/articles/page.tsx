"use client";

import { useCallback, useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
	AdminBadge,
	AdminButton,
	AdminCheckbox,
	AdminEmptyState,
	AdminErrorState,
	AdminField,
	AdminInput,
	AdminLabel,
	AdminList,
	AdminListRow,
	AdminLoading,
	AdminPageHeader,
	AdminRowActions,
	AdminSaveStatus,
	AdminTextarea,
	useFlash,
} from "~/components/admin/admin-ui";
import { AdminEditor, AdminGroup } from "~/components/admin/editor";
import { AdminTopicTagInput } from "~/components/admin/topic-tag-input";
import { slugify } from "~/lib/slugify";
import { articleInput } from "~/server/api/schemas/article";
import { api } from "~/trpc/react";

type ArticleRow = {
	id: string;
	slug: string;
	title: string;
	summary: string;
	body: string;
	topicTags: string[];
	published: boolean;
};

type FormState = Omit<ArticleRow, "id"> & { slugLocked: boolean };

const emptyForm: FormState = {
	slug: "",
	slugLocked: false,
	title: "",
	summary: "",
	topicTags: [],
	published: false,
	body: "",
};

const issueText: Record<string, string> = {
	slug: "Link ID must use lowercase words joined by hyphens.",
	title: "Add a title.",
	summary: "Add a summary.",
	body: "Add the article body.",
};

const previewCls =
	"space-y-3 text-ink text-sm leading-relaxed [&_:is(h1,h2,h3)]:font-semibold [&_:is(h1,h2,h3)]:text-ink [&_:is(h1,h2,h3)]:text-lg [&_a]:text-brand-strong [&_a]:underline [&_blockquote]:border-border [&_blockquote]:border-l-2 [&_blockquote]:pl-4 [&_code]:rounded-md [&_code]:bg-surface-hover [&_code]:px-1 [&_code]:font-mono [&_code]:text-xs [&_img]:h-auto [&_img]:max-w-full [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5";

export default function AdminArticlesPage() {
	const utils = api.useUtils();
	const {
		data: articles,
		isLoading,
		isError,
		error: queryError,
	} = api.article.all.useQuery();
	const [editing, setEditing] = useState<ArticleRow | "new" | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [saved, flash] = useFlash();
	const close = useCallback(() => setEditing(null), []);

	const deleteMutation = api.article.delete.useMutation({
		onSuccess: () => {
			utils.article.all.invalidate();
			utils.mention.topicTags.invalidate();
			flash("Deleted");
		},
		onError: (e) => setError(e.message),
	});

	function open(value: ArticleRow | "new") {
		setError(null);
		setEditing(value);
	}

	if (editing) {
		return (
			<ArticleEditor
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
						New article
					</AdminButton>
				}
				description="Posts you write here for the Writing page. Each one gets its own page on the site. Turn off Published to keep a post as a draft."
				title="Articles"
			/>
			<div className="mb-4">
				<AdminSaveStatus
					error={error}
					pending={deleteMutation.isPending}
					saved={saved}
				/>
			</div>

			{isLoading && <AdminLoading />}
			{isError && !articles && (
				<AdminErrorState>
					Couldn't load articles - {queryError.message}
				</AdminErrorState>
			)}
			{!isLoading && articles?.length === 0 && (
				<AdminEmptyState>No articles yet.</AdminEmptyState>
			)}

			{!isLoading && articles && articles.length > 0 && (
				<AdminList>
					{articles.map((row) => (
						<AdminListRow
							actions={
								<AdminRowActions
									name={row.title}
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
									{row.title}
								</span>
								<AdminBadge tone={row.published ? "accent" : "muted"}>
									{row.published ? "Published" : "Draft"}
								</AdminBadge>
							</div>
							<div className="text-ink-muted text-sm">/writing/{row.slug}</div>
						</AdminListRow>
					))}
				</AdminList>
			)}
		</div>
	);
}

function ArticleEditor({
	row,
	onClose,
	onSaved,
}: {
	row?: ArticleRow;
	onClose: () => void;
	onSaved: (message: string) => void;
}) {
	const utils = api.useUtils();
	const { data: tagSuggestions = [] } = api.mention.topicTags.useQuery();
	const initial: FormState = row ? { ...row, slugLocked: true } : emptyForm;
	const [form, setForm] = useState<FormState>(initial);
	const [error, setError] = useState<string | null>(null);

	const invalidate = () =>
		Promise.all([
			utils.article.all.invalidate(),
			utils.mention.topicTags.invalidate(),
		]);

	const createMutation = api.article.create.useMutation({
		onSuccess: async () => {
			await invalidate();
			onSaved("Added");
			onClose();
		},
		onError: (e) => setError(e.message),
	});
	const updateMutation = api.article.update.useMutation({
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
		const parsed = articleInput.safeParse({
			slug: form.slug.trim(),
			title: form.title.trim(),
			summary: form.summary.trim(),
			body: form.body,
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

	return (
		<AdminEditor
			dirty={JSON.stringify(form) !== JSON.stringify(initial)}
			error={error}
			onClose={onClose}
			onSave={submit}
			pending={pending}
			saveLabel={row ? "Save changes" : "Add article"}
			title={row ? `Edit article - ${form.title}` : "Add article"}
		>
			<AdminGroup title="Details">
				<AdminField htmlFor="title" label="Title">
					<AdminInput
						id="title"
						onChange={(e) =>
							setForm((f) => ({
								...f,
								title: e.target.value,
								slug: f.slugLocked ? f.slug : slugify(e.target.value),
							}))
						}
						value={form.title}
					/>
				</AdminField>
				<AdminField
					hint="The article's address: /writing/<id>. Lowercase words joined by hyphens."
					htmlFor="slug"
					label="Link ID"
				>
					<AdminInput
						id="slug"
						onChange={(e) =>
							setForm((f) => ({
								...f,
								slug: e.target.value,
								slugLocked: true,
							}))
						}
						value={form.slug}
					/>
				</AdminField>
				<AdminField className="sm:col-span-2" htmlFor="summary" label="Summary">
					<AdminTextarea
						id="summary"
						onChange={(e) =>
							setForm((f) => ({ ...f, summary: e.target.value }))
						}
						value={form.summary}
					/>
				</AdminField>
				<AdminField htmlFor="topicTags" label="Topic tags">
					<AdminTopicTagInput
						id="topicTags"
						onChange={(topicTags) => setForm((f) => ({ ...f, topicTags }))}
						suggestions={tagSuggestions}
						value={form.topicTags}
					/>
				</AdminField>
				<div className="flex items-end">
					<AdminCheckbox
						checked={form.published}
						label="Published"
						onChange={(published) => setForm((f) => ({ ...f, published }))}
					/>
				</div>
			</AdminGroup>

			<AdminGroup title="Body">
				<AdminField
					className="sm:col-span-2"
					hint="Images: paste a Markdown image link, e.g. ![alt](https://...)"
					htmlFor="body"
					label="Body (Markdown)"
				>
					<AdminTextarea
						className="min-h-80 font-mono text-xs"
						id="body"
						onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
						value={form.body}
					/>
				</AdminField>
				<div className="sm:col-span-2">
					<AdminLabel>Preview</AdminLabel>
					<div className="min-h-80 rounded-2xl border border-border bg-ground p-4">
						<div className={previewCls}>
							<Markdown remarkPlugins={[remarkGfm]}>{form.body}</Markdown>
						</div>
					</div>
				</div>
			</AdminGroup>
		</AdminEditor>
	);
}
