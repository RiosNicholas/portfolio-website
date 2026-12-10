import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import type { NextRequest } from "next/server";

import { appRouter } from "~/server/api/root";
import { createTRPCContext } from "~/server/api/trpc";

/**
 * This wraps the `createTRPCContext` helper and provides the required context for the tRPC API when
 * handling a HTTP request (e.g. when you make requests from Client Components).
 */
const createContext = async (req: NextRequest) => {
	return createTRPCContext({
		headers: req.headers,
	});
};

// The header forces a CORS preflight, so other sites can't send mutations.
const handler = (req: NextRequest) =>
	req.method === "POST" && !req.headers.has("x-trpc-source")
		? new Response(null, { status: 403 })
		: fetchRequestHandler({
				endpoint: "/api/trpc",
				req,
				router: appRouter,
				createContext: () => createContext(req),
				onError: ({ path, error }) =>
					console.error(
						`❌ tRPC failed on ${path ?? "<no-path>"}: ${error.code}`,
					),
			});

export { handler as GET, handler as POST };
