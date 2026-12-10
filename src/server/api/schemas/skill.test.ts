import { describe, expect, it } from "vitest";

import { skillInput, skillUpdate } from "./skill";

const base = { kind: "SKILL", label: "Zod" };

describe("skillInput group", () => {
	it.each([
		"FRONTEND",
		"AI",
		"BACKEND",
		"PLATFORM",
	])("accepts a skill in group %j", (group) => {
		expect(skillInput.safeParse({ ...base, group }).success).toBe(true);
	});

	it("rejects a skill without a group", () => {
		expect(skillInput.safeParse({ ...base, group: null }).success).toBe(false);
	});

	it("rejects an unknown group", () => {
		expect(skillInput.safeParse({ ...base, group: "DESIGN" }).success).toBe(
			false,
		);
	});

	it("accepts a tool without a group", () => {
		expect(
			skillInput.safeParse({ kind: "TOOL", label: "Figma", group: null })
				.success,
		).toBe(true);
	});

	it("rejects a tool with a group", () => {
		expect(
			skillInput.safeParse({ kind: "TOOL", label: "Figma", group: "FRONTEND" })
				.success,
		).toBe(false);
	});
});

describe("skillUpdate", () => {
	it("accepts a group-only change", () => {
		expect(skillUpdate.safeParse({ id: "a", group: "AI" }).success).toBe(true);
	});

	it("accepts a label-only change", () => {
		expect(skillUpdate.safeParse({ id: "a", label: "Zod" }).success).toBe(true);
	});

	it("rejects a skill that is made ungrouped", () => {
		expect(
			skillUpdate.safeParse({ id: "a", kind: "SKILL", group: null }).success,
		).toBe(false);
	});
});
