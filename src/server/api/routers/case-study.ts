import { revalidateTag } from "next/cache";
import { z } from "zod";

import { caseStudyInput } from "~/server/api/schemas/case-study";
import {
	adminProcedure,
	createTRPCRouter,
	publicProcedure,
} from "~/server/api/trpc";
import { fetchPreviewImage } from "~/server/link-preview";

/** The admin's image wins. Otherwise the link's og:image fills in. */
async function previewImageFor(
	url: string | null | undefined,
	previewImageUrl: string | null | undefined,
) {
	if (previewImageUrl || !url) return previewImageUrl;
	return fetchPreviewImage(url);
}

export const caseStudyRouter = createTRPCRouter({
	// Read straight from the database, not the data cache, so /admin never
	// lists a row that is already gone.
	all: publicProcedure.query(({ ctx }) =>
		ctx.db.caseStudy.findMany({ orderBy: { sortOrder: "asc" } }),
	),

	create: adminProcedure
		.input(caseStudyInput)
		.mutation(async ({ ctx, input }) => {
			const sortOrder = await ctx.db.caseStudy.count();
			const created = await ctx.db.caseStudy.create({
				data: {
					...input,
					sortOrder,
					previewImageUrl: await previewImageFor(
						input.url,
						input.previewImageUrl,
					),
				},
			});
			revalidateTag("case-studies");
			return created;
		}),

	update: adminProcedure
		.input(caseStudyInput.partial().extend({ id: z.string() }))
		.mutation(async ({ ctx, input: { id, ...data } }) => {
			const updated = await ctx.db.caseStudy.update({
				where: { id },
				data: {
					...data,
					previewImageUrl: await previewImageFor(
						data.url,
						data.previewImageUrl,
					),
				},
			});
			revalidateTag("case-studies");
			return updated;
		}),

	previewFromUrl: adminProcedure
		.input(z.object({ url: z.string().trim().url() }))
		.mutation(({ input }) => fetchPreviewImage(input.url)),

	reorder: adminProcedure
		.input(z.object({ ids: z.array(z.string()) }))
		.mutation(async ({ ctx, input }) => {
			await ctx.db.$transaction(
				input.ids.map((id, index) =>
					ctx.db.caseStudy.update({
						where: { id },
						data: { sortOrder: index },
					}),
				),
			);
			revalidateTag("case-studies");
		}),

	delete: adminProcedure
		.input(z.object({ id: z.string() }))
		.mutation(async ({ ctx, input }) => {
			// deleteMany, not delete: a row that is already gone is not an error,
			// and the cache below still gets cleared.
			await ctx.db.caseStudy.deleteMany({ where: { id: input.id } });
			revalidateTag("case-studies");
		}),
});
