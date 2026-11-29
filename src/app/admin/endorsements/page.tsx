"use client";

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
	AdminTextarea,
	useFlash,
} from "~/components/admin/admin-ui";
import { AdminEditor, AdminGroup } from "~/components/admin/editor";
import { SortableList, SortableRow } from "~/components/admin/sortable-list";
import { TestimonialCard } from "~/components/ui/testimonial-card";
import { api } from "~/trpc/react";
import type { Endorsement } from "../../../../generated/prisma";

type EndorsementForm = {
	name: string;
	role: string;
	company: string;
	quote: string;
	linkedinUrl: string;
	avatarUrl: string;
	published: boolean;
};

const blankForm: EndorsementForm = {
	name: "",
	role: "",
	company: "",
	quote: "",
	linkedinUrl: "",
	avatarUrl: "",
	published: true,
};

function toForm(row: Endorsement | null): EndorsementForm {
	if (!row) return blankForm;
	return {
		name: row.name,
		role: row.role,
		company: row.company ?? "",
		quote: row.quote,
		linkedinUrl: row.linkedinUrl,
		avatarUrl: row.avatarUrl ?? "",
		published: row.published,
	};
}

function EndorsementEditor({
	row,
	nextSortOrder,
	onClose,
	onSaved,
}: {
	row: Endorsement | null;
	nextSortOrder: number;
	onClose: () => void;
	onSaved: (message: string) => void;
}) {
	const utils = api.useUtils();
	const initial = toForm(row);
	const [form, setForm] = useState(initial);
	const [error, setError] = useState<string | null>(null);

	const done = async (message: string) => {
		await utils.endorsement.all.invalidate();
		onSaved(message);
		onClose();
	};
	const createMutation = api.endorsement.create.useMutation({
		onSuccess: () => done("Added"),
		onError: (e) => setError(e.message),
	});
	const updateMutation = api.endorsement.update.useMutation({
		onSuccess: () => done("Saved"),
		onError: (e) => setError(e.message),
	});
	const pending = createMutation.isPending || updateMutation.isPending;

	const avatarUrl = form.avatarUrl.trim();
	const data = {
		name: form.name.trim(),
		role: form.role.trim(),
		company: form.company.trim() || null,
		quote: form.quote.trim(),
		linkedinUrl: form.linkedinUrl.trim(),
		avatarUrl: avatarUrl || null,
		published: form.published,
	};

	function submit() {
		setError(null);
		if (
			!data.name ||
			!data.role ||
			!data.quote ||
			!URL.canParse(data.linkedinUrl) ||
			(data.avatarUrl && !URL.canParse(data.avatarUrl))
		) {
			setError(
				"Add a name, job title, quote, and LinkedIn URL. Links need the full address, starting with https://.",
			);
			return;
		}
		if (row) {
			updateMutation.mutate({ id: row.id, ...data });
		} else {
			createMutation.mutate({ ...data, sortOrder: nextSortOrder });
		}
	}

	return (
		<AdminEditor
			dirty={JSON.stringify(form) !== JSON.stringify(initial)}
			error={error}
			onClose={onClose}
			onSave={submit}
			pending={pending}
			preview={
				<TestimonialCard
					avatarUrl={URL.canParse(avatarUrl) ? avatarUrl : undefined}
					name={data.name}
					profileUrl={data.linkedinUrl}
					quote={data.quote}
					role={[data.role, data.company].filter(Boolean).join(" · ")}
				/>
			}
			saveLabel={row ? undefined : "Add endorsement"}
			title={row ? "Edit endorsement" : "New endorsement"}
		>
			<AdminGroup title="Person">
				<AdminField htmlFor="name" label="Name">
					<AdminInput
						id="name"
						onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
						value={form.name}
					/>
				</AdminField>
				<AdminField htmlFor="role" label="Job title">
					<AdminInput
						id="role"
						onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
						value={form.role}
					/>
				</AdminField>
				<AdminField htmlFor="company" label="Company (optional)">
					<AdminInput
						id="company"
						onChange={(e) =>
							setForm((f) => ({ ...f, company: e.target.value }))
						}
						value={form.company}
					/>
				</AdminField>
				<AdminField htmlFor="linkedinUrl" label="LinkedIn URL">
					<AdminInput
						id="linkedinUrl"
						onChange={(e) =>
							setForm((f) => ({ ...f, linkedinUrl: e.target.value }))
						}
						placeholder="https://www.linkedin.com/in/..."
						value={form.linkedinUrl}
					/>
				</AdminField>
				<AdminField
					className="sm:col-span-2"
					hint="Initials show without one"
					htmlFor="avatarUrl"
					label="Avatar URL (optional)"
				>
					<AdminInput
						id="avatarUrl"
						onChange={(e) =>
							setForm((f) => ({ ...f, avatarUrl: e.target.value }))
						}
						value={form.avatarUrl}
					/>
				</AdminField>
			</AdminGroup>
			<AdminGroup title="Recommendation">
				<AdminField className="sm:col-span-2" htmlFor="quote" label="Quote">
					<AdminTextarea
						id="quote"
						onChange={(e) => setForm((f) => ({ ...f, quote: e.target.value }))}
						value={form.quote}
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
		</AdminEditor>
	);
}

export default function AdminEndorsementsPage() {
	const utils = api.useUtils();
	const {
		data: endorsements,
		isLoading,
		isError,
		error: queryError,
	} = api.endorsement.all.useQuery();
	const [editing, setEditing] = useState<Endorsement | "new" | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [saved, flash] = useFlash();
	const close = useCallback(() => setEditing(null), []);

	const invalidate = () => utils.endorsement.all.invalidate();

	const reorderMutation = api.endorsement.reorder.useMutation({
		onSuccess: () => flash("Order saved"),
		onSettled: invalidate,
		onError: (e) => setError(e.message),
	});
	const deleteMutation = api.endorsement.delete.useMutation({
		onSuccess: () => {
			invalidate();
			flash("Deleted");
		},
		onError: (e) => setError(e.message),
	});

	function reorder(ids: string[]) {
		utils.endorsement.all.setData(undefined, (prev) =>
			prev
				?.map((r) => ({ ...r, sortOrder: ids.indexOf(r.id) }))
				.sort((a, b) => a.sortOrder - b.sortOrder),
		);
		reorderMutation.mutate({ ids });
	}

	if (editing) {
		return (
			<EndorsementEditor
				key={editing === "new" ? "new" : editing.id}
				nextSortOrder={(endorsements?.at(-1)?.sortOrder ?? -1) + 1}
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
						New endorsement
					</AdminButton>
				}
				description="The recommendations on the home page. Paste them in from LinkedIn and drag to change their order. Turn off Published to hide one until it's ready."
				title="Endorsements"
			/>

			<AdminSaveStatus
				error={error}
				pending={reorderMutation.isPending || deleteMutation.isPending}
				saved={saved}
			/>

			{isLoading && <AdminLoading />}
			{isError && !endorsements && (
				<AdminErrorState>
					Couldn't load endorsements - {queryError.message}
				</AdminErrorState>
			)}
			{!isLoading && endorsements?.length === 0 && (
				<AdminEmptyState>
					No endorsements yet. Add one from LinkedIn.
				</AdminEmptyState>
			)}

			{!isLoading && endorsements && endorsements.length > 0 && (
				<SortableList ids={endorsements.map((r) => r.id)} onReorder={reorder}>
					<AdminList>
						{endorsements.map((row) => (
							<SortableRow id={row.id} key={row.id}>
								<AdminListRow
									actions={
										<AdminRowActions
											name={row.name}
											onDelete={() => {
												setError(null);
												deleteMutation.mutate({ id: row.id });
											}}
											onEdit={() => setEditing(row)}
										/>
									}
								>
									<div className="flex items-center gap-2">
										<span className="font-semibold text-ink text-sm">
											{row.name}
										</span>
										{!row.published && <AdminBadge>Draft</AdminBadge>}
									</div>
									<div className="text-ink-muted text-xs">
										{[row.role, row.company].filter(Boolean).join(" · ")}
									</div>
									<div className="max-w-md truncate text-ink-muted text-xs">
										&ldquo;{row.quote}&rdquo;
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
