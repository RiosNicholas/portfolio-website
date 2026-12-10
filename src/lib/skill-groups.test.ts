import { describe, expect, it } from "vitest";

import { groupSkills } from "./skill-groups";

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
