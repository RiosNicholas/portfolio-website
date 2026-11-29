"use client";

import { useCallback, useState } from "react";
import {
	AdminButton,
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
	AdminSectionLabel,
	AdminSelect,
	useFlash,
} from "~/components/admin/admin-ui";
import { AdminDateRange } from "~/components/admin/date-range";
import { AdminEditor, AdminGroup } from "~/components/admin/editor";
import { Certifications } from "~/components/features/certifications";
import { CvRows } from "~/components/features/cv-rows";
import {
	type DateForm,
	formatDateRange,
	fromDateForm,
	toDateForm,
} from "~/lib/dates";
import { api } from "~/trpc/react";
import type { CvEntry } from "../../../../generated/prisma";

type CvCategory = CvEntry["category"];

const categories: { value: CvCategory; label: string }[] = [
	{ value: "EXPERIENCE", label: "Experience" },
	{ value: "EDUCATION", label: "Education" },
	{ value: "ACTIVITY", label: "Activities" },
	{ value: "AWARD", label: "Awards" },
	{ value: "CERTIFICATION", label: "Certifications" },
];

const fieldLabels: Record<
	CvCategory,
	{ title: string; organization: string; location?: string; note?: string }
> = {
	EXPERIENCE: {
		title: "Job title",
		organization: "Company",
		location: "Location",
	},
	EDUCATION: {
		title: "Degree",
		organization: "School",
		location: "Location",
		note: "Honors (optional)",
	},
	ACTIVITY: {
		title: "Role",
		organization: "Organization",
		location: "Location",
		note: "Note (optional)",
	},
	AWARD: { title: "Award", organization: "Given by", location: "Location" },
	CERTIFICATION: { title: "Certificate", organization: "Issuer" },
};

type CvForm = {
	category: CvCategory;
	dates: DateForm;
	title: string;
	organization: string;
	location: string;
	note: string;
};

const blankForm: CvForm = {
	category: "EXPERIENCE",
	dates: {
		startYear: "",
		startMonth: "",
		endYear: "",
		endMonth: "",
		present: false,
	},
	title: "",
	organization: "",
	location: "",
	note: "",
};

function toForm(row: CvEntry | null): CvForm {
	if (!row) return blankForm;
	return {
		category: row.category,
		dates: toDateForm(row),
		title: row.title,
		organization: row.organization ?? "",
		location: row.location ?? "",
		note: row.note ?? "",
	};
}

function CvEditor({
	row,
	onClose,
	onSaved,
}: {
	row: CvEntry | null;
	onClose: () => void;
	onSaved: (message: string) => void;
}) {
	const utils = api.useUtils();
	const initial = toForm(row);
	const [form, setForm] = useState(initial);
	const [error, setError] = useState<string | null>(null);
	const labels = fieldLabels[form.category];
	const isCertification = form.category === "CERTIFICATION";

	const done = async (message: string) => {
		await utils.cvEntry.all.invalidate();
		onSaved(message);
		onClose();
	};
	const createMutation = api.cvEntry.create.useMutation({
		onSuccess: () => done("Added"),
		onError: (e) => setError(e.message),
	});
	const updateMutation = api.cvEntry.update.useMutation({
		onSuccess: () => done("Saved"),
		onError: (e) => setError(e.message),
	});
	const pending = createMutation.isPending || updateMutation.isPending;

	const { startYear, ...dates } = fromDateForm(form.dates);
	const data = {
		...dates,
		startYear,
		category: form.category,
		title: form.title.trim(),
		organization: form.organization.trim() || null,
		location: isCertification ? null : form.location.trim() || null,
		note: isCertification ? null : form.note.trim() || null,
	};

	function submit() {
		setError(null);
		if (!data.title || data.startYear === null) {
			setError("Add a title and a start year.");
			return;
		}
		if (isCertification && !data.organization) {
			setError("Add an issuer for this certificate.");
			return;
		}
		const input = { ...data, startYear: data.startYear };
		if (row) {
			updateMutation.mutate({ id: row.id, ...input });
		} else {
			createMutation.mutate(input);
		}
	}

	// CvEntry still types the legacy `where` column, so the preview sets it.
	const now = new Date();
	const previewEntry: CvEntry = {
		...data,
		id: row?.id ?? "preview",
		title: data.title || labels.title,
		years: null,
		where: "",
		sortOrder: row?.sortOrder ?? 0,
		createdAt: now,
		updatedAt: now,
	};

	return (
		<AdminEditor
			dirty={JSON.stringify(form) !== JSON.stringify(initial)}
			error={error}
			onClose={onClose}
			onSave={submit}
			pending={pending}
			preview={
				isCertification ? (
					<Certifications entries={[previewEntry]} />
				) : (
					<CvRows entries={[previewEntry]} />
				)
			}
			saveLabel={row ? undefined : "Add entry"}
			title={row ? "Edit entry" : "New entry"}
		>
			<AdminGroup title="Entry">
				<AdminField htmlFor="category" label="Category">
					<AdminSelect
						id="category"
						onChange={(e) =>
							setForm((f) => ({
								...f,
								category: e.target.value as CvCategory,
							}))
						}
						value={form.category}
					>
						{categories.map((c) => (
							<option key={c.value} value={c.value}>
								{c.label}
							</option>
						))}
					</AdminSelect>
				</AdminField>
				<AdminField
					className="sm:col-span-2"
					htmlFor="title"
					label={labels.title}
				>
					<AdminInput
						id="title"
						onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
						value={form.title}
					/>
				</AdminField>
				<AdminField
					hint={
						isCertification ? "Certificates are grouped by issuer" : undefined
					}
					htmlFor="organization"
					label={labels.organization}
				>
					<AdminInput
						id="organization"
						onChange={(e) =>
							setForm((f) => ({ ...f, organization: e.target.value }))
						}
						value={form.organization}
					/>
				</AdminField>
				{labels.location && (
					<AdminField htmlFor="location" label={labels.location}>
						<AdminInput
							id="location"
							onChange={(e) =>
								setForm((f) => ({ ...f, location: e.target.value }))
							}
							value={form.location}
						/>
					</AdminField>
				)}
				{(labels.note || row?.note) && (
					<AdminField
						className="sm:col-span-2"
						hint={
							form.category === "ACTIVITY" ? "Such as a sponsor" : undefined
						}
						htmlFor="note"
						label={labels.note ?? "Note"}
					>
						<AdminInput
							id="note"
							onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
							value={form.note}
						/>
					</AdminField>
				)}
			</AdminGroup>
			<AdminGroup title="Dates">
				<div className="sm:col-span-2">
					<AdminDateRange
						onChange={(dates) => setForm((f) => ({ ...f, dates }))}
						value={form.dates}
					/>
				</div>
			</AdminGroup>
		</AdminEditor>
	);
}

export default function AdminCvPage() {
	const utils = api.useUtils();
	const {
		data: entries,
		isLoading,
		isError,
		error: queryError,
	} = api.cvEntry.all.useQuery();
	const [editing, setEditing] = useState<CvEntry | "new" | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [saved, flash] = useFlash();
	const close = useCallback(() => setEditing(null), []);

	const deleteMutation = api.cvEntry.delete.useMutation({
		onSuccess: () => {
			utils.cvEntry.all.invalidate();
			flash("Deleted");
		},
		onError: (e) => setError(e.message),
	});

	if (editing) {
		return (
			<CvEditor
				key={editing === "new" ? "new" : editing.id}
				onClose={close}
				onSaved={flash}
				row={editing === "new" ? null : editing}
			/>
		);
	}

	return (
		<div>
			<AdminPageHeader
				action={
					<AdminButton onClick={() => setEditing("new")} variant="primary">
						New entry
					</AdminButton>
				}
				description="Your experience, education, activities, awards and certifications on the About page."
				title="CV"
			/>

			<AdminSaveStatus
				error={error}
				pending={deleteMutation.isPending}
				saved={saved}
			/>

			{isLoading && <AdminLoading />}
			{isError && !entries && (
				<AdminErrorState>
					Couldn't load CV entries - {queryError.message}
				</AdminErrorState>
			)}
			{!isLoading && entries?.length === 0 && (
				<AdminEmptyState>No CV entries yet.</AdminEmptyState>
			)}

			{!isLoading && entries && entries.length > 0 && (
				<div className="flex flex-col gap-8">
					{categories.map((c) => {
						const rows = entries.filter((e) => e.category === c.value);
						if (rows.length === 0) return null;
						return (
							<div key={c.value}>
								<AdminSectionLabel>
									{c.label} ({rows.length})
								</AdminSectionLabel>
								<AdminList>
									{rows.map((row) => (
										<AdminListRow
											actions={
												<AdminRowActions
													name={row.title}
													onDelete={() => {
														setError(null);
														deleteMutation.mutate({ id: row.id });
													}}
													onEdit={() => setEditing(row)}
												/>
											}
											key={row.id}
										>
											<div className="font-semibold text-ink text-sm">
												{row.title}
											</div>
											<div className="text-ink-muted text-xs">
												{[
													row.organization,
													row.location,
													row.note,
													formatDateRange(row),
												]
													.filter(Boolean)
													.join(" · ")}
											</div>
										</AdminListRow>
									))}
								</AdminList>
							</div>
						);
					})}
				</div>
			)}
		</div>
	);
}
