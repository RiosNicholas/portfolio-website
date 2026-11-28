import type { Session } from "next-auth";
import { describe, expect, it, vi } from "vitest";

import { ADMIN_USER_ID } from "~/server/auth/config";
import {
	adminProcedure,
	createCallerFactory,
	createTRPCRouter,
	protectedProcedure,
	publicProcedure,
} from "./trpc";

vi.mock("~/server/auth", () => ({ auth: vi.fn() }));
vi.mock("~/server/db", () => ({ db: {} }));

const router = createTRPCRouter({
	open: publicProcedure.query(() => "open"),
	signedIn: protectedProcedure.query(() => "signed-in"),
	admin: adminProcedure.mutation(() => "admin"),
});

const callerAs = (userId: string | null) => {
	const session =
		userId === null
			? null
			: ({
					user: { id: userId },
					expires: "2999-01-01T00:00:00.000Z",
				} as Session);
	return createCallerFactory(router)({
		db: {} as never,
		session,
		headers: new Headers(),
	});
};

describe("publicProcedure", () => {
	it("allows an anonymous caller", async () => {
		await expect(callerAs(null).open()).resolves.toBe("open");
	});
});

describe("protectedProcedure", () => {
	it("rejects an anonymous caller", async () => {
		await expect(callerAs(null).signedIn()).rejects.toMatchObject({
			code: "UNAUTHORIZED",
		});
	});

	it("allows any signed-in user", async () => {
		await expect(callerAs("someone-else").signedIn()).resolves.toBe(
			"signed-in",
		);
	});
});

describe("adminProcedure", () => {
	it("rejects an anonymous caller as unauthorized, not forbidden", async () => {
		await expect(callerAs(null).admin()).rejects.toMatchObject({
			code: "UNAUTHORIZED",
		});
	});

	it("rejects a signed-in user who is not the admin", async () => {
		await expect(callerAs("someone-else").admin()).rejects.toMatchObject({
			code: "FORBIDDEN",
		});
	});

	it("fails closed on a session with an empty user id", async () => {
		await expect(callerAs("").admin()).rejects.toMatchObject({
			code: "FORBIDDEN",
		});
	});

	it("allows the admin identity", async () => {
		await expect(callerAs(ADMIN_USER_ID).admin()).resolves.toBe("admin");
	});
});
