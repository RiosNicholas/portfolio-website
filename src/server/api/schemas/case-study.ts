import { z } from "zod";

import { dateFieldsSchema } from "~/server/api/schemas/dates";

/** Shared between `case-study.ts` (server mutation input) and the
 * `/admin/projects` form (client-side validation) so the two can't
 * drift. Only depends on `zod` - safe to import from a Client Component. */
export const caseStudyInput = z.object({
	id: z.string().min(1),
	...dateFieldsSchema.shape,
	title: z.string().min(1),
	role: z.string().min(1),
	organization: z.string().nullish(),
	context: z.string().nullish(),
	highlightValue: z.string().nullish(),
	highlightLabel: z.string().nullish(),
	description: z.string().min(1),
	featured: z.boolean(),
	url: z
		.string()
		.trim()
		.url()
		.regex(/^https?:\/\//i, "Use an http(s) link")
		.nullish(),
	previewImageUrl: z
		.string()
		.trim()
		.regex(
			/^(https:\/\/\S+|\/(?!\/)\S*)$/,
			"Use an https link or a /path in public",
		)
		.nullish(),
	previewImageAlt: z.string().trim().nullish(),
	tags: z.array(z.string()),
});

export type CaseStudyInput = z.infer<typeof caseStudyInput>;
