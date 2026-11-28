import { lookup } from "node:dns/promises";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fetchPreviewImage, resolveUrl } from "./link-preview";

vi.mock("server-only", () => ({}));
vi.mock("node:dns/promises", () => ({ lookup: vi.fn() }));

const dnsTable: Record<string, string[]> = {
	"example.com": ["93.184.216.34"],
	"cdn.example.com": ["93.184.216.35"],
	"internal.test": ["10.0.0.7"],
	"loopback.test": ["127.0.0.1"],
	"metadata.test": ["169.254.169.254"],
	"mapped.test": ["::ffff:10.0.0.5"],
	"v6-internal.test": ["fd00::1"],
	"split.test": ["93.184.216.34", "192.168.1.10"],
};

const lookupMock = vi.mocked(lookup);

function resolveDns() {
	lookupMock.mockImplementation(
		async (host) =>
			(dnsTable[String(host)] ?? []).map((address) => ({
				address,
				family: address.includes(":") ? 6 : 4,
			})) as never,
	);
}

function serve(routes: Record<string, () => Response>) {
	return vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
		const href = new URL(String(input)).href;
		const route = routes[href];
		if (!route) throw new Error(`unexpected request to ${href}`);
		return route();
	});
}

const html = (head: string) =>
	new Response(
		`<!doctype html><html><head>${head}</head><body></body></html>`,
		{
			headers: { "content-type": "text/html; charset=utf-8" },
		},
	);

const redirect = (location: string, status = 302) =>
	new Response(null, { status, headers: { location } });

afterEach(() => {
	vi.restoreAllMocks();
	lookupMock.mockReset();
});

describe("fetchPreviewImage", () => {
	beforeEach(resolveDns);

	it("returns the og:image", async () => {
		serve({
			"https://example.com/post": () =>
				html(
					'<meta property="og:image" content="https://cdn.example.com/hero.png">',
				),
		});

		await expect(fetchPreviewImage("https://example.com/post")).resolves.toBe(
			"https://cdn.example.com/hero.png",
		);
	});

	it("falls back to twitter:image when there is no og:image", async () => {
		serve({
			"https://example.com/post": () =>
				html(
					'<meta name="twitter:image" content="https://cdn.example.com/t.jpg">',
				),
		});

		await expect(fetchPreviewImage("https://example.com/post")).resolves.toBe(
			"https://cdn.example.com/t.jpg",
		);
	});

	it("reads tags whose attributes are in any order and quoted either way", async () => {
		serve({
			"https://example.com/post": () =>
				html(
					"<meta content='https://cdn.example.com/a.jpg' property='og:image'>",
				),
		});

		await expect(fetchPreviewImage("https://example.com/post")).resolves.toBe(
			"https://cdn.example.com/a.jpg",
		);
	});

	it("resolves a relative image against the page URL and decodes &amp;", async () => {
		serve({
			"https://example.com/post": () =>
				html('<meta property="og:image" content="/img/card.jpg?w=1&amp;h=2">'),
		});

		await expect(fetchPreviewImage("https://example.com/post")).resolves.toBe(
			"https://example.com/img/card.jpg?w=1&h=2",
		);
	});

	it("returns null for an image that is plain http, since next/image rejects it", async () => {
		serve({
			"https://example.com/post": () =>
				html(
					'<meta property="og:image" content="http://cdn.example.com/a.jpg">',
				),
		});

		await expect(
			fetchPreviewImage("https://example.com/post"),
		).resolves.toBeNull();
	});

	it("returns null for an SVG image", async () => {
		serve({
			"https://example.com/post": () =>
				html(
					'<meta property="og:image" content="https://cdn.example.com/logo.svg">',
				),
		});

		await expect(
			fetchPreviewImage("https://example.com/post"),
		).resolves.toBeNull();
	});

	it("returns null for a response that is not HTML", async () => {
		serve({
			"https://example.com/file": () =>
				new Response("%PDF", {
					headers: { "content-type": "application/pdf" },
				}),
		});

		await expect(
			fetchPreviewImage("https://example.com/file"),
		).resolves.toBeNull();
	});

	it.each([
		["a loopback host", "https://loopback.test/"],
		["a private host", "https://internal.test/"],
		["a cloud metadata address", "http://metadata.test/latest/meta-data/"],
		["an IPv4-mapped private address", "https://mapped.test/"],
		["a unique-local IPv6 address", "https://v6-internal.test/"],
		["a host that also resolves to a private address", "https://split.test/"],
		["a host that does not resolve", "https://nowhere.test/"],
	])("never fetches %s", async (_label, url) => {
		const fetchMock = serve({});

		await expect(fetchPreviewImage(url)).resolves.toBeNull();
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it("returns null for a non-http protocol", async () => {
		const fetchMock = serve({});

		await expect(
			fetchPreviewImage("ftp://example.com/file"),
		).resolves.toBeNull();
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it("checks each redirect hop, so a public page cannot bounce to a private one", async () => {
		const fetchMock = serve({
			"https://example.com/start": () =>
				redirect("http://internal.test/secret"),
		});

		await expect(
			fetchPreviewImage("https://example.com/start"),
		).resolves.toBeNull();
		expect(fetchMock).toHaveBeenCalledTimes(1);
	});

	it("follows a redirect to another public page", async () => {
		const fetchMock = serve({
			"https://example.com/old": () => redirect("/new", 301),
			"https://example.com/new": () =>
				html(
					'<meta property="og:image" content="https://cdn.example.com/hero.png">',
				),
		});

		await expect(fetchPreviewImage("https://example.com/old")).resolves.toBe(
			"https://cdn.example.com/hero.png",
		);
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});

	it("gives up on a redirect loop", async () => {
		serve({
			"https://example.com/a": () => redirect("https://example.com/b"),
			"https://example.com/b": () => redirect("https://example.com/a"),
		});

		await expect(
			fetchPreviewImage("https://example.com/a"),
		).resolves.toBeNull();
	});

	it("returns null when the request fails", async () => {
		vi.spyOn(globalThis, "fetch").mockRejectedValue(
			new TypeError("fetch failed"),
		);

		await expect(
			fetchPreviewImage("https://example.com/post"),
		).resolves.toBeNull();
	});
});

describe("resolveUrl", () => {
	beforeEach(resolveDns);

	it("follows an lnkd.in redirect and drops the LinkedIn query string", async () => {
		const post =
			"https://www.linkedin.com/posts/someone-activity-7123456789012345678-AbCd";
		const fetchMock = serve({
			"https://lnkd.in/abc123": () => redirect(`${post}?rcm=tracking`, 301),
		});

		await expect(resolveUrl("https://lnkd.in/abc123")).resolves.toBe(post);
		expect(fetchMock).toHaveBeenCalledTimes(1);
	});

	it("keeps the query string on a non-LinkedIn destination", async () => {
		serve({
			"https://lnkd.in/abc123": () =>
				redirect("https://example.com/article?ref=feed", 301),
		});

		await expect(resolveUrl("https://lnkd.in/abc123")).resolves.toBe(
			"https://example.com/article?ref=feed",
		);
	});

	it("keeps the last URL reached when the lookup fails", async () => {
		vi.spyOn(globalThis, "fetch").mockRejectedValue(
			new TypeError("fetch failed"),
		);

		await expect(resolveUrl("https://lnkd.in/abc123")).resolves.toBe(
			"https://lnkd.in/abc123",
		);
	});

	it("strips LinkedIn query and hash without fetching a non-short link", async () => {
		const fetchMock = serve({});

		await expect(
			resolveUrl(
				"https://www.linkedin.com/posts/someone-activity-7123456789012345678-AbCd/?rcm=abc#comments",
			),
		).resolves.toBe(
			"https://www.linkedin.com/posts/someone-activity-7123456789012345678-AbCd/",
		);
		expect(fetchMock).not.toHaveBeenCalled();
	});
});
