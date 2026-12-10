"use client";

import {
	closestCenter,
	DndContext,
	MouseSensor,
	TouchSensor,
	useSensor,
	useSensors,
} from "@dnd-kit/core";
import {
	arrayMove,
	rectSortingStrategy,
	SortableContext,
	useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { X } from "lucide-react";
import { useState } from "react";
import { AdminInput } from "~/components/admin/admin-ui";

/** One tag at a time with suggestions from existing tags. A tag that matches
 * an existing one case-insensitively takes its casing. Tags reorder by
 * dragging their label, or with the arrow keys once it has focus. */
export function AdminTopicTagInput({
	id,
	value,
	onChange,
	suggestions,
}: {
	id: string;
	value: string[];
	onChange: (tags: string[]) => void;
	suggestions: string[];
}) {
	const [draft, setDraft] = useState("");
	const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
	const sensors = useSensors(
		useSensor(MouseSensor),
		// A touch must hold still briefly before it drags, so the page still scrolls.
		useSensor(TouchSensor, {
			activationConstraint: { delay: 250, tolerance: 5 },
		}),
	);

	function commit() {
		const typed = draft.trim();
		const tag = suggestions.find((s) => same(s, typed)) ?? typed;
		if (tag && !value.some((t) => same(t, tag))) onChange([...value, tag]);
		setDraft("");
	}

	return (
		<div>
			{value.length > 0 && (
				<DndContext
					collisionDetection={closestCenter}
					onDragEnd={({ active, over }) => {
						if (!over || active.id === over.id) return;
						onChange(
							arrayMove(
								value,
								value.indexOf(String(active.id)),
								value.indexOf(String(over.id)),
							),
						);
					}}
					sensors={sensors}
				>
					<SortableContext items={value} strategy={rectSortingStrategy}>
						<ul className="m-0 mb-2 flex list-none flex-wrap gap-1.5 p-0">
							{value.map((tag) => (
								<SortableTag
									key={tag}
									onMove={(step) => {
										const from = value.indexOf(tag);
										const to = from + step;
										if (to >= 0 && to < value.length)
											onChange(arrayMove(value, from, to));
									}}
									onRemove={() => onChange(value.filter((t) => t !== tag))}
									tag={tag}
								/>
							))}
						</ul>
					</SortableContext>
				</DndContext>
			)}
			<AdminInput
				id={id}
				list={`${id}-suggestions`}
				onBlur={commit}
				onChange={(e) => setDraft(e.target.value)}
				onKeyDown={(e) => {
					if (e.key === "Enter" || e.key === ",") {
						e.preventDefault();
						commit();
					}
				}}
				placeholder="Type a tag, then Enter"
				value={draft}
			/>
			<datalist id={`${id}-suggestions`}>
				{suggestions
					.filter((s) => !value.some((t) => same(t, s)))
					.map((s) => (
						<option key={s} value={s} />
					))}
			</datalist>
		</div>
	);
}

// dnd-kit's keyboard sensor picks targets by geometry, which misplaces pills
// of different widths across wrapped rows, so arrow keys move one place.
function SortableTag({
	tag,
	onMove,
	onRemove,
}: {
	tag: string;
	onMove: (step: -1 | 1) => void;
	onRemove: () => void;
}) {
	const {
		listeners,
		setActivatorNodeRef,
		setNodeRef,
		transform,
		transition,
		isDragging,
	} = useSortable({ id: tag });
	return (
		<li
			className="relative inline-flex items-center gap-1 rounded-full bg-surface-hover pr-1 font-medium text-ink text-sm data-dragging:z-10 data-dragging:shadow-pop"
			data-dragging={isDragging || undefined}
			ref={setNodeRef}
			// Translate, not Transform: the rect strategy scales items to the
			// target's size, which would stretch pills of different widths.
			style={{ transform: CSS.Translate.toString(transform), transition }}
		>
			<button
				className="cursor-grab touch-manipulation py-1 pl-3 active:cursor-grabbing"
				ref={setActivatorNodeRef}
				{...listeners}
				aria-keyshortcuts="ArrowLeft ArrowRight"
				aria-label={`Reorder ${tag}`}
				onKeyDown={(e) => {
					if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
					e.preventDefault();
					onMove(e.key === "ArrowLeft" ? -1 : 1);
				}}
				type="button"
			>
				{tag}
			</button>
			<button
				aria-label={`Remove ${tag}`}
				className="rounded-full p-1 hover:text-destructive"
				onClick={onRemove}
				type="button"
			>
				<X className="size-3" />
			</button>
		</li>
	);
}
