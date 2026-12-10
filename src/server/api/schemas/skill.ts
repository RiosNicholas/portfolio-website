import { z } from "zod";

import { SkillGroup, SkillKind } from "../../../../generated/prisma";

const skillFields = z.object({
	kind: z.nativeEnum(SkillKind),
	label: z.string().min(1),
	group: z.nativeEnum(SkillGroup).nullish(),
	sortOrder: z.number().int().default(0),
});

// Runs only when `kind` is sent, so a partial `{ id, group }` update passes.
function checkGroup(
	data: { kind?: SkillKind; group?: SkillGroup | null },
	ctx: z.RefinementCtx,
) {
	if (data.kind === SkillKind.SKILL && !data.group) {
		ctx.addIssue({
			code: "custom",
			path: ["group"],
			message: "Pick a group for this skill.",
		});
	}
	if (data.kind === SkillKind.TOOL && data.group) {
		ctx.addIssue({
			code: "custom",
			path: ["group"],
			message: "Tools don't have a group.",
		});
	}
}

/** Shared between `skill.ts` (server mutation input) and the `/admin/skills`
 * form (client-side validation). */
export const skillInput = skillFields.superRefine(checkGroup);

export const skillUpdate = skillFields
	.partial()
	.extend({ id: z.string() })
	.superRefine(checkGroup);

export type SkillInput = z.infer<typeof skillInput>;
