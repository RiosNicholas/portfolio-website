import { describe, expect, it } from "vitest";

import { isSessionValid } from "./session-lifetime";

const DAY_MS = 24 * 60 * 60 * 1000;
const now = Date.parse("2026-12-10T12:00:00Z");

describe("isSessionValid", () => {
	it("keeps a session until seven days after sign-in", () => {
		const authTime = now - 7 * DAY_MS;
		expect(isSessionValid({ authTime }, { now })).toBe(true);
		expect(isSessionValid({ authTime: authTime - 1 }, { now })).toBe(false);
	});

	it("starts the clock for a token issued before authTime existed", () => {
		expect(isSessionValid({}, { now })).toBe(true);
	});

	it("rejects a token whose epoch differs from the current one", () => {
		expect(isSessionValid({ epoch: "1" }, { now, epoch: "2" })).toBe(false);
	});

	it("rejects an epoch-less token once an epoch is set", () => {
		expect(isSessionValid({}, { now, epoch: "2" })).toBe(false);
	});

	it("accepts a token whose epoch matches, or when no epoch is set", () => {
		expect(isSessionValid({ epoch: "2" }, { now, epoch: "2" })).toBe(true);
		expect(isSessionValid({}, { now })).toBe(true);
	});
});
