import { beforeEach, describe, expect, it, vi } from "vitest";

import { allowLoginAttempt, clientIp } from "./attempt-limit";

type Row = { key: string; count: number; expiresAt: Date };

// An in-memory stand-in for the AuthAttempt table: `upsert` creates a row
// with count 1 or increments it, the way Prisma's native upsert does.
const { rows, authAttempt } = vi.hoisted(() => {
	const rows = new Map<string, Row>();
	return {
		rows,
		authAttempt: {
			deleteMany: vi.fn(async () => ({ count: 0 })),
			upsert: vi.fn(
				async ({
					where,
					create,
					update,
				}: {
					where: { key: string };
					create: { key: string; expiresAt: Date };
					update: { count: { increment: number } };
				}) => {
					const row = rows.get(where.key);
					const next = row
						? { ...row, count: row.count + update.count.increment }
						: { ...create, count: 1 };
					rows.set(where.key, next);
					return next;
				},
			),
		},
	};
});

vi.mock("~/server/db", () => ({ db: { authAttempt } }));

const at = (minutes: number) => new Date(minutes * 60 * 1000);

async function attempt(ip: string, now = at(0)) {
	return allowLoginAttempt(ip, now);
}

beforeEach(() => rows.clear());

describe("allowLoginAttempt", () => {
	it("allows the first attempt", async () => {
		await expect(attempt("203.0.113.1")).resolves.toBe(true);
	});

	it("allows the tenth attempt from one IP and rejects the eleventh", async () => {
		for (let i = 0; i < 9; i++) await attempt("203.0.113.1");
		await expect(attempt("203.0.113.1")).resolves.toBe(true);
		await expect(attempt("203.0.113.1")).resolves.toBe(false);
	});

	it("keeps a separate IP budget for each address", async () => {
		for (let i = 0; i < 10; i++) await attempt("203.0.113.1");
		await expect(attempt("203.0.113.2")).resolves.toBe(true);
	});

	it("rejects the 31st attempt across all IPs", async () => {
		for (let i = 0; i < 30; i++) await attempt(`198.51.100.${i}`);
		await expect(attempt("192.0.2.200")).resolves.toBe(false);
	});

	it("starts a new window after 15 minutes", async () => {
		for (let i = 0; i < 10; i++) await attempt("203.0.113.1");
		await expect(attempt("203.0.113.1", at(15))).resolves.toBe(true);
	});

	it("deletes rows that expired before now", async () => {
		await attempt("203.0.113.1", at(0));
		expect(authAttempt.deleteMany).toHaveBeenCalledWith({
			where: { expiresAt: { lt: at(0) } },
		});
	});

	it("names the row after the window it counts in", async () => {
		await attempt("203.0.113.1", at(0));
		expect(rows.get("login:ip:203.0.113.1:0")).toMatchObject({
			expiresAt: at(15),
		});
		expect(rows.get("login:admin:0")).toBeDefined();
	});
});

describe("clientIp", () => {
	it("prefers x-real-ip, then the first x-forwarded-for entry", () => {
		expect(
			clientIp(
				new Headers({
					"x-real-ip": "203.0.113.9",
					"x-forwarded-for": "1.1.1.1",
				}),
			),
		).toBe("203.0.113.9");
		expect(
			clientIp(new Headers({ "x-forwarded-for": "198.51.100.4, 10.0.0.1" })),
		).toBe("198.51.100.4");
		expect(clientIp(new Headers())).toBe("unknown");
	});
});
