"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import {
	AdminBadge,
	AdminButton,
	AdminCard,
	AdminCheckbox,
	AdminEmptyState,
	AdminErrorState,
	AdminField,
	AdminInput,
	AdminList,
	AdminListRow,
	AdminLoading,
	AdminPageHeader,
	AdminSaveStatus,
	AdminTextarea,
	useFlash,
} from "~/components/admin/admin-ui";
import { AdminDateRange } from "~/components/admin/date-range";
import { SortableList, SortableRow } from "~/components/admin/sortable-list";
import {
	type DateFields,
	type DateForm,
	formatDateRange,
	fromDateForm,
	toDateForm,
} from "~/lib/dates";
import { useAnimationsEnabled } from "~/lib/use-animations-enabled";
import { caseStudyInput } from "~/server/api/schemas/case-study";
import { api } from "~/trpc/react";

type StatForm = { k: string; v: string };

type CaseStudyRow = DateFields & {
	id: string;
	num: string;
	title: string;
	titleEm: string | null;
	titleSuffix: string | null;
	role: string;
	org: string;
	description: string;
	url: string | null;
	tags: string[];
	stats: unknown;
	featured: boolean;
};

type FormState = {
	id: string; // slug - also acts as create/edit discriminator via `originalId`
	originalId: string | null;
	num: string;
	date: DateForm;
	title: string;
	titleEm: string;
	titleSuffix: string;
	role: string;
	org: string;
	description: string;
	url: string;
	tags: string;
	stats: [StatForm, StatForm, StatForm];
	featured: boolean;
};

const emptyForm: FormState = {
	id: "",
	originalId: null,
	num: "",
	date: {
		startYear: "",
		startMonth: "",
		endYear: "",
		endMonth: "",
		present: false,
	},
	title: "",
	titleEm: "",
	titleSuffix: "",
	role: "",
	org: "",
	description: "",
	url: "",
	tags: "",
	stats: [
		{ k: "", v: "" },
		{ k: "", v: "" },
		{ k: "", v: "" },
	],
	featured: false,
};

export default function AdminCaseStudiesPage() {
	const utils = api.useUtils();
	const {
		data: cases,
		isLoading,
		isError,
		error: queryError,
	} = api.caseStudy.all.useQuery();
	const [form, setForm] = useState<FormState>(emptyForm);
	const [error, setError] = useState<string | null>(null);
	const [saved, flash] = useFlash();
	const formRef = useRef<HTMLDivElement>(null);
	const animationsEnabled = useAnimationsEnabled();

	const invalidate = () => utils.caseStudy.all.invalidate();

	function startEdit(row: CaseStudyRow) {
		const stats = row.stats as unknown as StatForm[];
		setForm({
			id: row.id,
			originalId: row.id,
			num: row.num,
			date: toDateForm(row),
			title: row.title,
			titleEm: row.titleEm ?? "",
			titleSuffix: row.titleSuffix ?? "",
			role: row.role,
			org: row.org,
			description: row.description,
			url: row.url ?? "",
			tags: row.tags.join(", "),
			stats: [
				stats[0] ?? { k: "", v: "" },
				stats[1] ?? { k: "", v: "" },
				stats[2] ?? { k: "", v: "" },
			],
			featured: row.featured,
		});
		formRef.current?.scrollIntoView({
			behavior: animationsEnabled ? "smooth" : "auto",
			block: "start",
		});
	}

	const createMutation = api.caseStudy.create.useMutation({
		onSuccess: () => {
			invalidate();
			setForm(emptyForm);
			flash("Added");
		},
		onError: (e) => setError(e.message),
	});
	const updateMutation = api.caseStudy.update.useMutation({
		onSuccess: () => {
			invalidate();
			setForm(emptyForm);
			flash("Saved");
		},
		onError: (e) => setError(e.message),
	});
	const deleteMutation = api.caseStudy.delete.useMutation({
		onSuccess: (_data, variables) => {
			if (variables.id === form.originalId) setForm(emptyForm);
			invalidate();
			flash("Deleted");
		},
		onError: (e) => setError(e.message),
	});
	const reorderMutation = api.caseStudy.reorder.useMutation({
		onSuccess: () => flash("Order saved"),
		onSettled: invalidate,
		onError: (e) => setError(e.message),
	});

	const pending =
		createMutation.isPending ||
		updateMutation.isPending ||
		deleteMutation.isPending;

	function updateStat(index: 0 | 1 | 2, key: "k" | "v", value: string) {
		setForm((f) => {
			const stats = [...f.stats] as [StatForm, StatForm, StatForm];
			stats[index] = { ...stats[index], [key]: value };
			return { ...f, stats };
		});
	}

	function reorder(ids: string[]) {
		utils.caseStudy.all.setData(
			undefined,
			(prev) =>
				prev && [...prev].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)),
		);
		reorderMutation.mutate({ ids });
	}

	function submit() {
		setError(null);
		const dates = fromDateForm(form.date);
		if (dates.startYear === null) {
			setError("Start year is required.");
			return;
		}
		const payload = {
			id: form.id.trim(),
			num: form.num.trim(),
			...dates,
			startYear: dates.startYear,
			title: form.title,
			titleEm: form.titleEm.trim() || null,
			titleSuffix: form.titleSuffix.trim() || null,
			role: form.role.trim(),
			org: form.org.trim(),
			description: form.description.trim(),
			url: form.url.trim() || null,
			tags: form.tags
				.split(",")
				.map((t) => t.trim())
				.filter(Boolean),
			stats: form.stats.map((s) => ({ k: s.k.trim(), v: s.v.trim() })),
			featured: form.featured,
		};
		if (!payload.id || !payload.role || !payload.org || !payload.description) {
			setError("Slug (id), role, org, and description are required.");
			return;
		}
		if (payload.stats.some((s) => !s.k || !s.v)) {
			setError("All 3 stats need both a label and a value.");
			return;
		}
		if (!caseStudyInput.shape.url.safeParse(payload.url).success) {
			setError("Link must be a full http(s) URL.");
			return;
		}
		if (form.originalId) {
			updateMutation.mutate({ ...payload, id: form.originalId });
		} else {
			createMutation.mutate(payload);
		}
	}

	return (
		<div>
			<AdminPageHeader
				description="The projects on the Projects page. Drag to change their order. The ID is part of each project's link, so don't change it once a project is live."
				title="Case studies"
			/>

			<AdminCard className="mb-8" ref={formRef}>
				<h2 className="m-0 mb-4 font-display font-semibold text-foreground text-lg">
					{form.originalId
						? `Edit case study - ${form.title}`
						: "Add case study"}
				</h2>
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
					<AdminField
						hint="Slug - load-bearing as /projects#<id>, e.g. accountabuddy"
						htmlFor="id"
						label="ID"
					>
						<AdminInput
							disabled={!!form.originalId}
							id="id"
							onChange={(e) => setForm((f) => ({ ...f, id: e.target.value }))}
							value={form.id}
						/>
					</AdminField>
					<AdminField htmlFor="num" label="Number">
						<AdminInput
							id="num"
							onChange={(e) => setForm((f) => ({ ...f, num: e.target.value }))}
							placeholder="1"
							value={form.num}
						/>
					</AdminField>
					<div className="sm:col-span-2">
						<AdminDateRange
							onChange={(date) => setForm((f) => ({ ...f, date }))}
							value={form.date}
						/>
					</div>
					<AdminField
						hint="Leading plain text before the accent"
						htmlFor="title"
						label="Title"
					>
						<AdminInput
							id="title"
							onChange={(e) =>
								setForm((f) => ({ ...f, title: e.target.value }))
							}
							value={form.title}
						/>
					</AdminField>
					<AdminField
						hint="Accent word rendered inside the title"
						htmlFor="titleEm"
						label="Title accent"
					>
						<AdminInput
							id="titleEm"
							onChange={(e) =>
								setForm((f) => ({ ...f, titleEm: e.target.value }))
							}
							value={form.titleEm}
						/>
					</AdminField>
					<AdminField htmlFor="titleSuffix" label="Title suffix">
						<AdminInput
							id="titleSuffix"
							onChange={(e) =>
								setForm((f) => ({ ...f, titleSuffix: e.target.value }))
							}
							value={form.titleSuffix}
						/>
					</AdminField>
					<AdminField htmlFor="role" label="Role">
						<AdminInput
							id="role"
							onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
							placeholder="Platform · Lead UI"
							value={form.role}
						/>
					</AdminField>
					<AdminField className="sm:col-span-2" htmlFor="org" label="Org">
						<AdminInput
							id="org"
							onChange={(e) => setForm((f) => ({ ...f, org: e.target.value }))}
							value={form.org}
						/>
					</AdminField>
					<AdminField
						className="sm:col-span-2"
						htmlFor="description"
						label="Description"
					>
						<AdminTextarea
							id="description"
							onChange={(e) =>
								setForm((f) => ({ ...f, description: e.target.value }))
							}
							value={form.description}
						/>
					</AdminField>
					<AdminField
						className="sm:col-span-2"
						hint="Optional. Links the project title."
						htmlFor="url"
						label="Link"
					>
						<AdminInput
							id="url"
							onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
							placeholder="https://"
							type="url"
							value={form.url}
						/>
					</AdminField>
					<AdminField
						className="sm:col-span-2"
						hint="Comma-separated"
						htmlFor="tags"
						label="Tags"
					>
						<AdminInput
							id="tags"
							onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
							placeholder="Next.js, shadcn/ui, MCP"
							value={form.tags}
						/>
					</AdminField>

					<div className="sm:col-span-2">
						<AdminLabelRow />
						<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
							{form.stats.map((stat, i) => (
								<div className="flex gap-2" key={i}>
									<AdminInput
										aria-label={`Stat ${i + 1} label`}
										onChange={(e) =>
											updateStat(i as 0 | 1 | 2, "k", e.target.value)
										}
										placeholder="Label"
										value={stat.k}
									/>
									<AdminInput
										aria-label={`Stat ${i + 1} value`}
										onChange={(e) =>
											updateStat(i as 0 | 1 | 2, "v", e.target.value)
										}
										placeholder="Value"
										value={stat.v}
									/>
								</div>
							))}
						</div>
					</div>

					<div className="flex items-end">
						<AdminCheckbox
							checked={form.featured}
							label="Featured (shown in home page teaser)"
							onChange={(featured) => setForm((f) => ({ ...f, featured }))}
						/>
					</div>
				</div>
				<div className="mt-5 flex gap-2">
					<AdminButton disabled={pending} onClick={submit} variant="primary">
						{form.originalId ? "Save changes" : "Add"}
					</AdminButton>
					{form.originalId && (
						<AdminButton onClick={() => setForm(emptyForm)}>Cancel</AdminButton>
					)}
					<AdminSaveStatus error={error} pending={pending} saved={saved} />
				</div>
			</AdminCard>

			{isLoading && <AdminLoading />}
			{isError && !cases && (
				<AdminErrorState>
					Couldn't load case studies - {queryError.message}
				</AdminErrorState>
			)}
			{!isLoading && cases?.length === 0 && (
				<AdminEmptyState>No case studies yet.</AdminEmptyState>
			)}

			{!isLoading && cases && cases.length > 0 && (
				<SortableList ids={cases.map((row) => row.id)} onReorder={reorder}>
					<AdminList>
						{cases.map((row) => (
							<SortableRow id={row.id} key={row.id}>
								<AdminListRow
									actions={
										<>
											<AdminButton onClick={() => startEdit(row)} size="sm">
												<Pencil className="size-3.5" />
												Edit
											</AdminButton>
											<AdminButton
												onClick={() => {
													if (confirm(`Delete "${row.id}"?`))
														deleteMutation.mutate({ id: row.id });
												}}
												size="sm"
												variant="danger"
											>
												<Trash2 className="size-3.5" />
												Delete
											</AdminButton>
										</>
									}
								>
									<div className="flex items-center gap-2">
										<span className="font-display font-semibold text-foreground text-sm">
											{row.title}
											{row.titleEm}
											{row.titleSuffix}
										</span>
										{row.featured && (
											<AdminBadge tone="accent">Featured</AdminBadge>
										)}
									</div>
									<div className="font-mono text-(--ink-3) text-xs">
										{row.id} · {row.role} · {formatDateRange(row)}
									</div>
								</AdminListRow>
							</SortableRow>
						))}
					</AdminList>
				</SortableList>
			)}
		</div>
	);
}

function AdminLabelRow() {
	return (
		<span className="mb-1.5 block font-medium font-mono text-(--ink-3) text-xs uppercase tracking-wider">
			Stats (exactly 3)
		</span>
	);
}
