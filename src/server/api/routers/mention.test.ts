import type { Session } from "next-auth";
import { describe, expect, it, vi } from "vitest";
import { createCallerFactory } from "~/server/api/trpc";
import { ADMIN_USER_ID } from "~/server/auth/config";
import { mentionRouter } from "./mention";

const { findMany } = vi.hoisted(() => ({ findMany: vi.fn(async () => []) }));

vi.mock("server-only", () => ({}));
vi.mock("~/server/auth", () => ({ auth: vi.fn() }));
vi.mock("~/server/db", () => ({ db: { mention: { findMany } } }));

const callerAs = (userId: string | null) => {
	const session =
		userId === null
			? null
			: ({
					user: { id: userId },
					expires: "2999-01-01T00:00:00.000Z",
				} as Session);
	return createCallerFactory(mentionRouter)({
		db: { mention: { findMany } } as never,
		session,
		headers: new Headers(),
	});
};

describe("mention.all", () => {
	it("is hidden from anonymous callers, so unpublished rows never leak", async () => {
		await expect(callerAs(null).all()).rejects.toMatchObject({
			code: "UNAUTHORIZED",
		});
		expect(findMany).not.toHaveBeenCalled();
	});

	it("is hidden from signed-in users who are not the admin", async () => {
		await expect(callerAs("someone-else").all()).rejects.toMatchObject({
			code: "FORBIDDEN",
		});
		expect(findMany).not.toHaveBeenCalled();
	});

	it("returns rows to the admin", async () => {
		await expect(callerAs(ADMIN_USER_ID).all()).resolves.toEqual([]);
		expect(findMany).toHaveBeenCalledTimes(1);
	});
});
