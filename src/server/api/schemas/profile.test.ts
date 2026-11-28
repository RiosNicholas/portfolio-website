import { describe, expect, it } from "vitest";

import { profileInput } from "./profile";

const base = {
	intro: "Hi.",
	summary: "About me.",
	status: "Open to work",
	city: "Auckland",
	region: "NZ",
	employer: "Acme",
	team: "Platform",
	projectsLede: "Projects.",
	writingLede: "Writing.",
	contactLede: "Contact.",
};

describe("profileInput", () => {
	it("trims surrounding whitespace from every field", () => {
		expect(profileInput.parse({ ...base, city: "  Auckland  " }).city).toBe(
			"Auckland",
		);
	});

	it("rejects a blank field, even one that is only spaces", () => {
		expect(profileInput.safeParse({ ...base, city: "   " }).success).toBe(
			false,
		);
	});

	it("enforces the length limit on each field", () => {
		expect(
			profileInput.safeParse({ ...base, intro: "x".repeat(280) }).success,
		).toBe(true);
		expect(
			profileInput.safeParse({ ...base, intro: "x".repeat(281) }).success,
		).toBe(false);
	});
});
