import { type HandleUploadBody, handleUpload } from "@vercel/blob/client";

import { isAdminUserId } from "~/server/api/trpc";
import { auth } from "~/server/auth";

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export async function POST(request: Request) {
	const body = (await request.json()) as HandleUploadBody;
	const json = await handleUpload({
		body,
		request,
		onBeforeGenerateToken: async () => {
			const session = await auth();
			if (!session?.user || !isAdminUserId(session.user.id)) {
				throw new Error("Only the admin can upload images");
			}
			return {
				allowedContentTypes: ["image/png", "image/jpeg", "image/webp"],
				maximumSizeInBytes: MAX_IMAGE_BYTES,
				addRandomSuffix: true,
			};
		},
	});
	return Response.json(json);
}
