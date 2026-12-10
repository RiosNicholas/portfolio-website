import { BlobError } from "@vercel/blob";
import { type HandleUploadBody, handleUpload } from "@vercel/blob/client";

import { isAdminUserId } from "~/server/api/trpc";
import { auth } from "~/server/auth";

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const NOT_ADMIN = "Only the admin can upload images";

export async function POST(request: Request) {
	let body: HandleUploadBody;
	try {
		body = (await request.json()) as HandleUploadBody;
	} catch {
		return new Response(null, { status: 400 });
	}
	try {
		const json = await handleUpload({
			body,
			request,
			onBeforeGenerateToken: async () => {
				const session = await auth();
				if (!session?.user || !isAdminUserId(session.user.id)) {
					throw new Error(NOT_ADMIN);
				}
				return {
					allowedContentTypes: ["image/png", "image/jpeg", "image/webp"],
					maximumSizeInBytes: MAX_IMAGE_BYTES,
					addRandomSuffix: true,
				};
			},
		});
		return Response.json(json);
	} catch (error) {
		if (error instanceof Error && error.message === NOT_ADMIN)
			return new Response(null, { status: 403 });
		if (error instanceof BlobError) return new Response(null, { status: 400 });
		throw error;
	}
}
