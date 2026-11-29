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
	useFlash,
} from "~/components/admin/admin-ui";
import { AdminEditor, AdminGroup } from "~/components/admin/editor";
import { SortableList, SortableRow } from "~/components/admin/sortable-list";
import { api } from "~/trpc/react";

type LanguageRow = {
	id: string;
	name: string;
	level: string;
	published: boolean;
	sortOrder: number;
};

type FormState = {
	name: string;
	level: string;
	published: boolean;
};

const emptyForm: FormState = {
	name: "",
	level: "",
	published: true,
};

export default function AdminLanguagesPage() {
	const utils = api.useUtils();
	const {
		data: languages,
		isLoading,
		isError,
		error: queryError,
	} = api.language.all.useQuery();
	const [editing, setEditing] = useState<LanguageRow | "new" | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [saved, flash] = useFlash();

	const close = useCallback(() => setEditing(null), []);

	const reorderMutation = api.language.reorder.useMutation({
		onMutate: () => setError(null),
		onSuccess: () => flash("Order saved"),
		onSettled: () => utils.language.all.invalidate(),
		onError: (e) => setError(e.message),
	});
	const deleteMutation = api.language.delete.useMutation({
		onMutate: () => setError(null),
		onSuccess: () => {
			utils.language.all.invalidate();
			flash("Deleted");
		},
		onError: (e) => setError(e.message),
	});

	function reorder(ids: string[]) {
		utils.language.all.setData(undefined, (prev) =>
			prev
				?.map((r) => ({ ...r, sortOrder: ids.indexOf(r.id) }))
				.sort((a, b) => a.sortOrder - b.sortOrder),
		);
		reorderMutation.mutate({ ids });
	}

	if (editing) {
		return (
			<LanguageEditor
				key={editing === "new" ? "new" : editing.id}
				onClose={close}
				onSaved={(message) => {
					close();
					flash(message);
				}}
				row={editing === "new" ? undefined : editing}
			/>
		);
	}

	return (
		<div>
			<AdminPageHeader
				action={
					<AdminButton onClick={() => setEditing("new")} variant="primary">
						New language
					</AdminButton>
				}
				description="The languages on the home page. Drag to change their order. Turn off Published to hide one."
				title="Languages"
			/>

			<div className="mb-4">
				<AdminSaveStatus
					error={error}
					pending={deleteMutation.isPending}
					saved={saved}
				/>
			</div>

			{isLoading && <AdminLoading />}

			{isError && !languages && (
				<AdminErrorState>
					Couldn't load languages - {queryError.message}
				</AdminErrorState>
			)}

			{!isLoading && languages?.length === 0 && (
				<AdminEmptyState>No languages yet.</AdminEmptyState>
			)}

			{!isLoading && languages && languages.length > 0 && (
				<SortableList ids={languages.map((r) => r.id)} onReorder={reorder}>
					<AdminList>
						{languages.map((row) => (
							<SortableRow id={row.id} key={row.id}>
								<AdminListRow
									actions={
										<AdminRowActions
											name={row.name}
											onDelete={() => deleteMutation.mutate({ id: row.id })}
											onEdit={() => setEditing(row)}
										/>
									}
								>
									<span className="font-semibold text-ink text-sm">
										{row.name}
									</span>
									<span className="ml-2 text-ink-muted text-sm">
										{row.level}
									</span>
									{!row.published && <AdminBadge>Unpublished</AdminBadge>}
								</AdminListRow>
							</SortableRow>
						))}
					</AdminList>
				</SortableList>
			)}
		</div>
	);
}

function LanguageEditor({
	row,
	onClose,
	onSaved,
}: {
	row?: LanguageRow;
	onClose: () => void;
	onSaved: (message: string) => void;
}) {
	const utils = api.useUtils();
	const [initial] = useState<FormState>(
		row
			? { name: row.name, level: row.level, published: row.published }
			: emptyForm,
	);
	const [form, setForm] = useState(initial);
	const [error, setError] = useState<string | null>(null);

	const done = async (message: string) => {
		await utils.language.all.invalidate();
		onSaved(message);
	};
	const create = api.language.create.useMutation({
		onSuccess: () => done("Added"),
		onError: (e) => setError(e.message),
	});
	const update = api.language.update.useMutation({
		onSuccess: () => done("Saved"),
		onError: (e) => setError(e.message),
	});

	function submit() {
		setError(null);
		const payload = {
			name: form.name.trim(),
			level: form.level.trim(),
			published: form.published,
		};
		if (!payload.name || !payload.level) {
			setError("Add a name and level.");
			return;
		}
		if (row) {
			update.mutate({ id: row.id, ...payload });
		} else {
			// New rows go to the end of the list.
			const last = utils.language.all.getData()?.at(-1);
			create.mutate({
				...payload,
				sortOrder: (last?.sortOrder ?? -1) + 1,
			});
		}
	}

	return (
		<AdminEditor
			dirty={JSON.stringify(form) !== JSON.stringify(initial)}
			error={error}
			onClose={onClose}
			onSave={submit}
			pending={create.isPending || update.isPending}
			saveLabel={row ? undefined : "Add language"}
			title={row ? "Edit language" : "New language"}
		>
			<AdminGroup title="Details">
				<AdminField htmlFor="name" label="Name">
					<AdminInput
						id="name"
						onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
						placeholder="English"
						value={form.name}
					/>
				</AdminField>
				<AdminField htmlFor="level" label="Level">
					<AdminInput
						id="level"
						onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))}
						placeholder="Native"
						value={form.level}
					/>
				</AdminField>
				<AdminField label="Published">
					<AdminCheckbox
						checked={form.published}
						label="Visible on the public site"
						onChange={(checked) =>
							setForm((f) => ({ ...f, published: checked }))
						}
					/>
				</AdminField>
			</AdminGroup>
		</AdminEditor>
	);
}
