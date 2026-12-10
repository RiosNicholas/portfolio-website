"use client";

import { useCallback, useState } from "react";
import {
	AdminButton,
	AdminEmptyState,
	AdminErrorState,
	AdminList,
	AdminListRow,
	AdminLoading,
	AdminPageHeader,
	AdminRowActions,
	AdminSaveStatus,
	useFlash,
} from "~/components/admin/admin-ui";
import { ProjectEditor } from "~/components/admin/project-editor";
import { SortableList, SortableRow } from "~/components/admin/sortable-list";
import { formatDateRange } from "~/lib/dates";
import { api } from "~/trpc/react";
import type { CaseStudy } from "../../../generated/prisma";

export function ProjectsAdmin({ canUpload }: { canUpload: boolean }) {
	const utils = api.useUtils();
	const {
		data: cases,
		isLoading,
		isError,
		error: queryError,
	} = api.caseStudy.all.useQuery();
	const [editing, setEditing] = useState<CaseStudy | "new" | null>(null);
	const [saved, flash] = useFlash();
	const closeEditor = useCallback(() => setEditing(null), []);

	const invalidate = () => utils.caseStudy.all.invalidate();

	const deleteMutation = api.caseStudy.delete.useMutation({
		onSuccess: () => {
			invalidate();
			flash("Deleted");
		},
	});
	const reorderMutation = api.caseStudy.reorder.useMutation({
		onSuccess: () => flash("Order saved"),
		onSettled: invalidate,
	});

	function reorder(ids: string[]) {
		utils.caseStudy.all.setData(
			undefined,
			(prev) =>
				prev && [...prev].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)),
		);
		reorderMutation.mutate({ ids });
	}

	if (editing) {
		return (
			<ProjectEditor
				canUpload={canUpload}
				key={editing === "new" ? "new" : editing.id}
				onClose={closeEditor}
				onSaved={(message) => {
					flash(message);
					setEditing(null);
				}}
				project={editing === "new" ? null : editing}
				projects={cases ?? []}
			/>
		);
	}

	return (
		<div>
			<AdminPageHeader
				action={
					<AdminButton onClick={() => setEditing("new")} variant="primary">
						New project
					</AdminButton>
				}
				description="The projects on the Projects page. Drag to change their order."
				title="Projects"
			/>
			<AdminSaveStatus
				error={
					deleteMutation.error?.message ??
					reorderMutation.error?.message ??
					null
				}
				pending={deleteMutation.isPending || reorderMutation.isPending}
				saved={saved}
			/>

			{isLoading && <AdminLoading />}
			{isError && !cases && (
				<AdminErrorState>
					Couldn't load projects - {queryError.message}
				</AdminErrorState>
			)}
			{!isLoading && cases?.length === 0 && (
				<AdminEmptyState>No projects yet.</AdminEmptyState>
			)}

			{!isLoading && cases && cases.length > 0 && (
				<SortableList ids={cases.map((row) => row.id)} onReorder={reorder}>
					<AdminList>
						{cases.map((row) => (
							<SortableRow id={row.id} key={row.id}>
								<AdminListRow
									actions={
										<AdminRowActions
											name={row.title}
											onDelete={() => deleteMutation.mutate({ id: row.id })}
											onEdit={() => setEditing(row)}
										/>
									}
								>
									<p className="m-0 font-semibold text-ink">{row.title}</p>
									<p className="m-0 text-ink-muted text-sm">
										{row.role} · {formatDateRange(row)}
									</p>
								</AdminListRow>
							</SortableRow>
						))}
					</AdminList>
				</SortableList>
			)}
		</div>
	);
}
