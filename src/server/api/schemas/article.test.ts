import { describe, expect, it } from "vitest";

import { articleInput } from "./article";

const base = {
	slug: "hello-world",
	title: "Hello",
	summary: "A summary.",
	body: "Body.",
};

describe("articleInput", () => {
	it.each([
		"hello",
		"hello-world",
		"post-2024",
	])("accepts the slug %s", (slug) => {
		expect(articleInput.safeParse({ ...base, slug }).success).toBe(true);
	});

	it.each([
		"Hello",
		"hello world",
		"-hello",
		"hello-",
		"hello--world",
		"hello_world",
		"",
	])("rejects the slug %j", (slug) => {
		expect(articleInput.safeParse({ ...base, slug }).success).toBe(false);
	});

	it("defaults to a draft", () => {
		expect(articleInput.parse(base).published).toBe(false);
	});
});
