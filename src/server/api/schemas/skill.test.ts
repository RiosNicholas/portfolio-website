import { describe, expect, it } from "vitest";

import { skillInput } from "./skill";

const base = { kind: "SKILL", label: "Zod" };

describe("skillInput group", () => {
	it.each([
		"FRONTEND",
		"AI",
		"BACKEND",
		"PLATFORM",
		null,
	])("accepts group %j", (group) => {
		expect(skillInput.safeParse({ ...base, group }).success).toBe(true);
	});

	it("rejects an unknown group", () => {
		expect(skillInput.safeParse({ ...base, group: "DESIGN" }).success).toBe(
			false,
		);
	});
});
