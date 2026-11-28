import { describe, expect, it } from "vitest";

import { hashPassword, verifyPassword } from "./password";

describe("hashPassword", () => {
	it("produces the scrypt:<salt>:<key> format that env.js validates", async () => {
		const hash = await hashPassword("correct horse");

		expect(hash).toMatch(/^scrypt:[0-9a-f]{32}:[0-9a-f]{128}$/);
	});

	it("salts each hash, so the same password never yields the same string", async () => {
		const first = await hashPassword("correct horse");
		const second = await hashPassword("correct horse");

		expect(first).not.toBe(second);
	});
});

describe("verifyPassword", () => {
	it("accepts the password that produced the hash", async () => {
		const hash = await hashPassword("correct horse");

		await expect(verifyPassword("correct horse", hash)).resolves.toBe(true);
	});

	it("rejects a different password", async () => {
		const hash = await hashPassword("correct horse");

		await expect(verifyPassword("battery staple", hash)).resolves.toBe(false);
	});

	it("rejects a password that differs only by case or trailing whitespace", async () => {
		const hash = await hashPassword("correct horse");

		await expect(verifyPassword("Correct horse", hash)).resolves.toBe(false);
		await expect(verifyPassword("correct horse ", hash)).resolves.toBe(false);
	});

	it.each([
		["an empty string", ""],
		["too few parts", "scrypt:abcd"],
		["an unknown scheme", "bcrypt:00112233445566778899aabbccddeeff:00"],
		["a missing salt", `scrypt::${"ab".repeat(64)}`],
		["a key that is too short", `scrypt:${"00".repeat(16)}:${"ab".repeat(32)}`],
		["a key that is not hex", `scrypt:${"00".repeat(16)}:${"zz".repeat(64)}`],
		[
			"an odd-length key",
			`scrypt:${"00".repeat(16)}:${"ab".repeat(64).slice(1)}`,
		],
	])("returns false instead of throwing for %s", async (_label, stored) => {
		await expect(verifyPassword("correct horse", stored)).resolves.toBe(false);
	});
});
