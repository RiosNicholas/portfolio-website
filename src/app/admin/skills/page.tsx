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
import { AdminEditor, AdminGroup } from "~/components/admin/editor";
import { SortableList, SortableRow } from "~/components/admin/sortable-list";
import {
	groupSkills,
	SKILL_GROUP_HEADINGS,
	spliceGroupOrder,
} from "~/lib/skill-groups";
import { skillInput } from "~/server/api/schemas/skill";
import { api } from "~/trpc/react";

type SkillKind = "SKILL" | "TOOL";
type SkillGroup = "FRONTEND" | "AI" | "BACKEND" | "PLATFORM";

type SkillRow = {
	id: string;
	kind: SkillKind;
	label: string;
	group: SkillGroup | null;
	sortOrder: number;
};

type FormState = {
	kind: SkillKind;
	label: string;
	group: SkillGroup | null;
};

const emptyForm: FormState = {
	kind: "SKILL",
	label: "",
	group: null,
};

const groupOptions = (
	Object.entries(SKILL_GROUP_HEADINGS) as [SkillGroup, string][]
).map(([group, heading]) => (
	<option key={group} value={group}>
		{heading}
	</option>
));

export default function AdminSkillsPage() {
	const utils = api.useUtils();
	const {
		data: skills,
		isLoading,
		isError,
		error: queryError,
	} = api.skill.all.useQuery();
	const [editing, setEditing] = useState<SkillRow | "new" | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [saved, flash] = useFlash();

	const close = useCallback(() => setEditing(null), []);

	const reorderMutation = api.skill.reorder.useMutation({
		onMutate: () => setError(null),
		onSuccess: () => flash("Order saved"),
		onSettled: () => utils.skill.all.invalidate(),
		onError: (e) => setError(e.message),
	});
	const deleteMutation = api.skill.delete.useMutation({
		onMutate: () => setError(null),
		onSuccess: () => {
			utils.skill.all.invalidate();
			flash("Deleted");
		},
		onError: (e) => setError(e.message),
	});
	const groupMutation = api.skill.update.useMutation({
		onMutate: () => setError(null),
		onSuccess: () => flash("Group saved"),
		onSettled: () => utils.skill.all.invalidate(),
		onError: (e) => setError(e.message),
	});

	// Only the dragged kind's ids are renumbered; the other kind keeps its order.
	function reorder(ids: string[]) {
		utils.skill.all.setData(undefined, (prev) =>
			prev
				?.map((s) =>
					ids.includes(s.id) ? { ...s, sortOrder: ids.indexOf(s.id) } : s,
				)
				.sort((a, b) => a.sortOrder - b.sortOrder),
		);
		reorderMutation.mutate({ ids });
	}

	if (editing) {
		return (
			<SkillEditor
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

	const skillRows = skills?.filter((s) => s.kind === "SKILL") ?? [];
	const toolRows = skills?.filter((s) => s.kind === "TOOL") ?? [];
	const skillGroups = groupSkills(skillRows);
	const skillIds = skillGroups.flatMap((g) => g.skills.map((s) => s.id));

	return (
		<div>
			<AdminPageHeader
				action={
					<AdminButton onClick={() => setEditing("new")} variant="primary">
						New skill or tool
					</AdminButton>
				}
				description="Your skills and favorite tools on the home page. Drag to change their order within a group."
				title="Skills & tools"
			/>

			<div className="mb-4">
				<AdminSaveStatus
					error={error}
					pending={deleteMutation.isPending || groupMutation.isPending}
					saved={saved}
				/>
			</div>

			{isLoading && <AdminLoading />}

			{isError && !skills && (
				<AdminErrorState>
					Couldn't load skills/tools - {queryError.message}
				</AdminErrorState>
			)}

			{!isLoading && skills?.length === 0 && (
				<AdminEmptyState>No skills or tools yet.</AdminEmptyState>
			)}

			{!isLoading && skills && skills.length > 0 && (
				<div className="flex flex-col gap-8">
					{skillGroups.map((section) => (
						<SkillGroup
							key={section.heading ?? "ungrouped"}
							label={section.heading ?? "Ungrouped"}
							onDelete={(id) => deleteMutation.mutate({ id })}
							onEdit={setEditing}
							onGroupChange={(id, next) =>
								groupMutation.mutate({ id, group: next })
							}
							onReorder={(ids) =>
								// The server sets sortOrder from the ids it gets, so send every
								// skill in display order, with only this section's slots changed.
								reorder(
									spliceGroupOrder(
										skillIds,
										section.skills.map((s) => s.id),
										ids,
									),
								)
							}
							rows={section.skills}
						/>
					))}
					<SkillGroup
						label="Tools"
						onDelete={(id) => deleteMutation.mutate({ id })}
						onEdit={setEditing}
						onReorder={reorder}
						rows={toolRows}
					/>
				</div>
			)}
		</div>
	);
}

function SkillEditor({
	row,
	onClose,
	onSaved,
}: {
	row?: SkillRow;
	onClose: () => void;
	onSaved: (message: string) => void;
}) {
	const utils = api.useUtils();
	const [initial] = useState<FormState>(
		row ? { kind: row.kind, label: row.label, group: row.group } : emptyForm,
	);
	const [form, setForm] = useState(initial);
	const [error, setError] = useState<string | null>(null);

	const done = async (message: string) => {
		await utils.skill.all.invalidate();
		onSaved(message);
	};
	const create = api.skill.create.useMutation({
		onSuccess: () => done("Added"),
		onError: (e) => setError(e.message),
	});
	const update = api.skill.update.useMutation({
		onSuccess: () => done("Saved"),
		onError: (e) => setError(e.message),
	});

	function submit() {
		setError(null);
		const payload = {
			kind: form.kind,
			label: form.label.trim(),
			group: form.kind === "SKILL" ? form.group : null,
		};
		if (!payload.label) {
			setError("Add a name.");
			return;
		}
		const check = skillInput.safeParse(payload);
		if (!check.success) {
			setError(check.error.issues[0]?.message ?? "Check the form.");
			return;
		}
		if (row) {
			update.mutate({ id: row.id, ...payload });
		} else {
			// New rows go to the end of their list.
			const last = utils.skill.all
				.getData()
				?.filter((s) => s.kind === form.kind)
				.at(-1);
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
			saveLabel={row ? undefined : "Add skill or tool"}
			title={row ? "Edit skill or tool" : "New skill or tool"}
		>
			<AdminGroup title="Details">
				<AdminField htmlFor="kind" label="Type">
					<AdminSelect
						id="kind"
						onChange={(e) =>
							setForm((f) => ({ ...f, kind: e.target.value as SkillKind }))
						}
						value={form.kind}
					>
						<option value="SKILL">Skill</option>
						<option value="TOOL">Tool</option>
					</AdminSelect>
				</AdminField>
				{form.kind === "SKILL" && (
					<AdminField htmlFor="group" label="Group">
						<AdminSelect
							id="group"
							onChange={(e) =>
								setForm((f) => ({
									...f,
									group: (e.target.value || null) as SkillGroup | null,
								}))
							}
							value={form.group ?? ""}
						>
							{!form.group && (
								<option disabled value="">
									Choose a group
								</option>
							)}
							{groupOptions}
						</AdminSelect>
					</AdminField>
				)}
				<AdminField htmlFor="label" label="Name">
					<AdminInput
						id="label"
						onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
						placeholder="React · Next.js"
						value={form.label}
					/>
				</AdminField>
			</AdminGroup>
		</AdminEditor>
	);
}

function SkillGroup({
	label,
	rows,
	onEdit,
	onDelete,
	onGroupChange,
	onReorder,
}: {
	label: string;
	rows: SkillRow[];
	onEdit: (row: SkillRow) => void;
	onDelete: (id: string) => void;
	onGroupChange?: (id: string, group: SkillGroup) => void;
	onReorder: (ids: string[]) => void;
}) {
	return (
		<div>
			<AdminSectionLabel>
				{label} ({rows.length})
			</AdminSectionLabel>
			<SortableList ids={rows.map((row) => row.id)} onReorder={onReorder}>
				<AdminList>
					{rows.map((row) => (
						<SortableRow id={row.id} key={row.id}>
							<AdminListRow
								actions={
									<AdminRowActions
										name={row.label}
										onDelete={() => onDelete(row.id)}
										onEdit={() => onEdit(row)}
									/>
								}
							>
								<div className="flex flex-wrap items-center gap-x-4 gap-y-2">
									<span className="font-semibold text-ink text-sm">
										{row.label}
									</span>
									{onGroupChange && (
										<AdminSelect
											aria-label={`Group for ${row.label}`}
											className="w-44 py-1.5 text-sm"
											onChange={(e) =>
												onGroupChange(row.id, e.target.value as SkillGroup)
											}
											value={row.group ?? ""}
										>
											{!row.group && (
												<option disabled value="">
													Choose a group
												</option>
											)}
											{groupOptions}
										</AdminSelect>
									)}
								</div>
							</AdminListRow>
						</SortableRow>
					))}
				</AdminList>
			</SortableList>
		</div>
	);
}
