import { describe, expect, it } from "vitest";

import { headlineSize } from "./headline-size";

describe("headlineSize", () => {
	it("keeps the full display size for a short title", () => {
		expect(headlineSize("Hello world")).toBe(112);
	});

	it("steps down as the title gets longer", () => {
		const sizes = [10, 30, 50, 90, 200].map((n) => headlineSize("a".repeat(n)));

		expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
		expect(new Set(sizes).size).toBeGreaterThan(1);
	});

	it("never goes below the readable floor", () => {
		expect(headlineSize("a".repeat(500))).toBeGreaterThanOrEqual(44);
	});
});
