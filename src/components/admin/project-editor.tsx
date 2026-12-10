"use client";

import { upload } from "@vercel/blob/client";
import Image from "next/image";
import { useRef, useState } from "react";
import {
	AdminButton,
	AdminCheckbox,
	AdminField,
	AdminInput,
	AdminTextarea,
} from "~/components/admin/admin-ui";
import { AdminDateRange } from "~/components/admin/date-range";
import { AdminEditor, AdminGroup } from "~/components/admin/editor";
import { AdminTopicTagInput } from "~/components/admin/topic-tag-input";
import { CaseStudy } from "~/components/features/case-study";
import { VISIBLE_TAGS } from "~/components/features/case-study-tags";
import { type DateForm, fromDateForm, toDateForm } from "~/lib/dates";
import { slugify } from "~/lib/slugify";
import { caseStudyInput } from "~/server/api/schemas/case-study";
import { api } from "~/trpc/react";
import type { CaseStudy as CaseStudyData } from "../../../generated/prisma";

const blank: CaseStudyData = {
	id: "",
	startYear: null,
	startMonth: null,
	endYear: null,
	endMonth: null,
	present: false,
	featured: false,
	title: "",
	role: "",
	organization: null,
	context: null,
	highlightValue: null,
	highlightLabel: null,
	description: "",
	url: null,
	previewImageUrl: null,
	previewImageAlt: null,
	tags: [],
	sortOrder: 0,
	createdAt: new Date(0),
	updatedAt: new Date(0),
};

type Form = {
	title: string;
	/** Null until the user edits it, so it follows the title. */
	id: string | null;
	featured: boolean;
	role: string;
	organization: string;
	context: string;
	url: string;
	previewImageUrl: string;
	previewImageAlt: string;
	date: DateForm;
	description: string;
	tags: string[];
	highlightValue: string;
	highlightLabel: string;
};

function toForm(project: CaseStudyData | null): Form {
	const base = project ?? blank;
	return {
		title: base.title,
		id: project?.id ?? null,
		featured: base.featured,
		role: base.role,
		organization: base.organization ?? "",
		context: base.context ?? "",
		url: base.url ?? "",
		previewImageUrl: base.previewImageUrl ?? "",
		previewImageAlt: base.previewImageAlt ?? "",
		date: toDateForm(base),
		description: base.description,
		tags: base.tags,
		highlightValue: base.highlightValue ?? "",
		highlightLabel: base.highlightLabel ?? "",
	};
}

export function ProjectEditor({
	project,
	projects,
	canUpload,
	onClose,
	onSaved,
}: {
	project: CaseStudyData | null;
	projects: CaseStudyData[];
	canUpload: boolean;
	onClose: () => void;
	onSaved: (message: string) => void;
}) {
	const utils = api.useUtils();
	const initial = toForm(project);
	const [form, setForm] = useState(initial);
	const [error, setError] = useState<string | null>(null);
	const [imageNote, setImageNote] = useState<string | null>(null);
	const [uploading, setUploading] = useState(false);
	const fileInput = useRef<HTMLInputElement>(null);

	const set = <K extends keyof Form>(key: K, value: Form[K]) =>
		setForm((f) => ({ ...f, [key]: value }));

	const onSuccess = (message: string) => async () => {
		await utils.caseStudy.all.invalidate();
		onSaved(message);
	};
	const onError = (e: { message: string }) => setError(e.message);
	const create = api.caseStudy.create.useMutation({
		onSuccess: onSuccess("Added"),
		onError,
	});
	const update = api.caseStudy.update.useMutation({
		onSuccess: onSuccess("Saved"),
		onError,
	});
	const fetchImage = api.caseStudy.previewFromUrl.useMutation({
		onSuccess: (image) => {
			if (image) set("previewImageUrl", image);
			else setImageNote("No preview image found at that link");
		},
		onError: () => setImageNote("No preview image found at that link"),
	});

	async function uploadImage(file: File) {
		setImageNote(null);
		setUploading(true);
		try {
			const blob = await upload(file.name, file, {
				access: "public",
				contentType: file.type,
				handleUploadUrl: "/api/blob/upload",
			});
			set("previewImageUrl", blob.url);
		} catch {
			setImageNote("Upload failed. Use a png, jpeg or webp up to 4 MB.");
		} finally {
			setUploading(false);
		}
	}

	const linkId = form.id ?? slugify(form.title);
	const input = {
		id: linkId,
		...fromDateForm(form.date),
		title: form.title.trim(),
		role: form.role.trim(),
		organization: form.organization.trim() || null,
		context: form.context.trim() || null,
		highlightValue: form.highlightValue.trim() || null,
		highlightLabel: form.highlightLabel.trim() || null,
		description: form.description.trim(),
		featured: form.featured,
		url: form.url.trim() || null,
		previewImageUrl: form.previewImageUrl.trim() || null,
		previewImageAlt: form.previewImageAlt.trim() || null,
		tags: form.tags,
	};

	function submit() {
		setError(null);
		const { startYear } = input;
		if (
			!input.title ||
			!input.id ||
			!input.role ||
			!input.description ||
			startYear === null
		) {
			setError("Add a title, link ID, role, description and start year.");
			return;
		}
		if (!project && projects.some((p) => p.id === input.id)) {
			setError("Another project already uses this link ID.");
			return;
		}
		if (!caseStudyInput.shape.url.safeParse(input.url).success) {
			setError("Use a full http(s) link.");
			return;
		}
		if (
			!caseStudyInput.shape.previewImageUrl.safeParse(input.previewImageUrl)
				.success
		) {
			setError("Use an https link or a /path in public for the preview image.");
			return;
		}
		if (!!input.highlightValue !== !!input.highlightLabel) {
			setError("Add both a highlight value and label, or leave both empty.");
			return;
		}
		const payload = { ...input, startYear };
		if (project) update.mutate(payload);
		else create.mutate(payload);
	}

	const preview = (
		<CaseStudy
			study={{
				...(project ?? blank),
				...input,
				title: input.title || "Project title",
			}}
		/>
	);

	return (
		<AdminEditor
			dirty={JSON.stringify(form) !== JSON.stringify(initial)}
			error={error}
			onClose={onClose}
			onSave={submit}
			pending={create.isPending || update.isPending}
			preview={preview}
			saveLabel={project ? undefined : "Add project"}
			title={project ? `Edit ${project.title}` : "New project"}
		>
			<AdminGroup title="Basics">
				<AdminField className="sm:col-span-2" htmlFor="title" label="Title">
					<AdminInput
						id="title"
						onChange={(e) => set("title", e.target.value)}
						value={form.title}
					/>
				</AdminField>
				<AdminField
					hint="The project's address: /projects#<id>. It can't change later."
					htmlFor="id"
					label="Link ID"
				>
					<AdminInput
						disabled={!!project}
						id="id"
						onChange={(e) => set("id", e.target.value)}
						value={linkId}
					/>
				</AdminField>
				<AdminField htmlFor="role" label="Role">
					<AdminInput
						id="role"
						onChange={(e) => set("role", e.target.value)}
						placeholder="Lead developer"
						value={form.role}
					/>
				</AdminField>
				<AdminField htmlFor="organization" label="Organization (optional)">
					<AdminInput
						id="organization"
						onChange={(e) => set("organization", e.target.value)}
						value={form.organization}
					/>
				</AdminField>
				<AdminField
					hint="Such as Capstone or Solo"
					htmlFor="context"
					label="Context (optional)"
				>
					<AdminInput
						id="context"
						onChange={(e) => set("context", e.target.value)}
						value={form.context}
					/>
				</AdminField>
				<AdminField
					className="sm:col-span-2"
					htmlFor="url"
					label="Live link (optional)"
				>
					<AdminInput
						id="url"
						onChange={(e) => set("url", e.target.value)}
						placeholder="https://"
						type="url"
						value={form.url}
					/>
				</AdminField>
				<AdminCheckbox
					checked={form.featured}
					label="Featured on home (max 2)"
					onChange={(featured) => set("featured", featured)}
				/>
			</AdminGroup>

			<AdminGroup title="Preview image">
				<AdminField
					className="sm:col-span-2"
					hint="A full link or a /path in public. Left empty, it fills from the live link."
					htmlFor="previewImageUrl"
					label="Image"
				>
					<AdminInput
						id="previewImageUrl"
						onChange={(e) => set("previewImageUrl", e.target.value)}
						placeholder="https:// or /projects/name.png"
						value={form.previewImageUrl}
					/>
				</AdminField>
				<div className="flex flex-wrap gap-2 sm:col-span-2">
					<AdminButton
						disabled={!form.url.trim() || fetchImage.isPending}
						onClick={() => fetchImage.mutate({ url: form.url.trim() })}
						size="sm"
					>
						Fetch from link
					</AdminButton>
					{canUpload && (
						<AdminButton
							disabled={uploading}
							onClick={() => fileInput.current?.click()}
							size="sm"
						>
							{uploading ? "Uploading…" : "Upload"}
						</AdminButton>
					)}
					<input
						accept="image/png,image/jpeg,image/webp"
						className="hidden"
						onChange={(e) => {
							const file = e.target.files?.[0];
							if (file) uploadImage(file);
							e.target.value = "";
						}}
						ref={fileInput}
						type="file"
					/>
				</div>
				{imageNote && (
					<p
						aria-live="polite"
						className="m-0 text-ink-muted text-sm sm:col-span-2"
					>
						{imageNote}
					</p>
				)}
				{form.previewImageUrl && (
					<div className="flex flex-wrap items-end gap-3 sm:col-span-2">
						<div className="relative aspect-video w-40 overflow-hidden rounded-2xl bg-surface-raised">
							<Image
								alt="Current preview image"
								className="object-cover"
								fill
								sizes="10rem"
								src={form.previewImageUrl}
								unoptimized={!form.previewImageUrl.startsWith("/")}
							/>
						</div>
						<AdminButton
							onClick={() => set("previewImageUrl", "")}
							size="sm"
							variant="danger"
						>
							Remove image
						</AdminButton>
					</div>
				)}
				<AdminField
					className="sm:col-span-2"
					hint="Leave empty to read Screenshot of the project title."
					htmlFor="previewImageAlt"
					label="Alt text (optional)"
				>
					<AdminInput
						id="previewImageAlt"
						onChange={(e) => set("previewImageAlt", e.target.value)}
						value={form.previewImageAlt}
					/>
				</AdminField>
			</AdminGroup>

			<AdminGroup title="Dates">
				<div className="sm:col-span-2">
					<AdminDateRange
						onChange={(date) => set("date", date)}
						value={form.date}
					/>
				</div>
			</AdminGroup>

			<AdminGroup title="Story">
				<AdminField
					className="sm:col-span-2"
					htmlFor="description"
					label="Description"
				>
					<AdminTextarea
						id="description"
						onChange={(e) => set("description", e.target.value)}
						value={form.description}
					/>
				</AdminField>
				<AdminField
					className="sm:col-span-2"
					hint={`The first ${VISIBLE_TAGS} show on the card. Drag to reorder.`}
					htmlFor="tags"
					label="Tags"
				>
					<AdminTopicTagInput
						id="tags"
						onChange={(tags) => set("tags", tags)}
						suggestions={[...new Set(projects.flatMap((p) => p.tags))]}
						value={form.tags}
					/>
				</AdminField>
			</AdminGroup>

			<AdminGroup title="Highlight (optional)">
				<p className="m-0 text-ink-muted text-sm sm:col-span-2">
					One figure shown large on the project card.
				</p>
				<AdminField htmlFor="highlightValue" label="Value">
					<AdminInput
						id="highlightValue"
						onChange={(e) => set("highlightValue", e.target.value)}
						placeholder="500+"
						value={form.highlightValue}
					/>
				</AdminField>
				<AdminField htmlFor="highlightLabel" label="Label">
					<AdminInput
						id="highlightLabel"
						onChange={(e) => set("highlightLabel", e.target.value)}
						placeholder="Students & staff"
						value={form.highlightLabel}
					/>
				</AdminField>
			</AdminGroup>
		</AdminEditor>
	);
}
