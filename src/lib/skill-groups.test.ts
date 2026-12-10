import { describe, expect, it } from "vitest";

import { groupSkills, spliceGroupOrder } from "./skill-groups";

const skill = (
	label: string,
	group: "FRONTEND" | "AI" | "BACKEND" | "PLATFORM" | null,
) => ({ label, group });

describe("groupSkills", () => {
	it("orders groups frontend, AI, backend, platform, then ungrouped", () => {
		const groups = groupSkills([
			skill("Docker", "PLATFORM"),
			skill("Mystery", null),
			skill("Zod", "BACKEND"),
			skill("Context Engineering", "AI"),
			skill("Figma", "FRONTEND"),
		]);

		expect(groups.map((g) => g.heading)).toEqual([
			"Frontend",
			"AI + agents",
			"Backend",
			"Platform",
			null,
		]);
	});

	it("keeps the incoming order inside each group", () => {
		const groups = groupSkills([
			skill("Vite", "PLATFORM"),
			skill("Docker", "PLATFORM"),
			skill("Biome", "PLATFORM"),
		]);

		expect(groups[0]?.skills.map((s) => s.label)).toEqual([
			"Vite",
			"Docker",
			"Biome",
		]);
	});

	it("drops groups with no skills", () => {
		const groups = groupSkills([
			skill("TypeScript", "FRONTEND"),
			skill("Zod", "BACKEND"),
		]);

		expect(groups.map((g) => g.heading)).toEqual(["Frontend", "Backend"]);
	});

	it("returns nothing for an empty list", () => {
		expect(groupSkills([])).toEqual([]);
	});
});

describe("spliceGroupOrder", () => {
	it("puts the new order into the group's slots and keeps other groups", () => {
		expect(
			spliceGroupOrder(["f1", "a1", "a2", "b1"], ["a1", "a2"], ["a2", "a1"]),
		).toEqual(["f1", "a2", "a1", "b1"]);
	});

	it("keeps a group's slots when its ids are not contiguous", () => {
		expect(
			spliceGroupOrder(["a1", "b1", "a2", "b2"], ["a1", "a2"], ["a2", "a1"]),
		).toEqual(["a2", "b1", "a1", "b2"]);
	});
});
