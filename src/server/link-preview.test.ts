import type { LookupAddress } from "node:dns";
import { lookup } from "node:dns/promises";
import { EventEmitter } from "node:events";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { Readable } from "node:stream";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fetchPreviewImage, resolveUrl } from "./link-preview";

vi.mock("server-only", () => ({}));
vi.mock("node:dns/promises", () => ({ lookup: vi.fn() }));
vi.mock("node:http", () => ({ request: vi.fn() }));
vi.mock("node:https", () => ({ request: vi.fn() }));

const dnsTable: Record<string, string[]> = {
	"example.com": ["93.184.216.34"],
	"cdn.example.com": ["93.184.216.35"],
	"internal.test": ["10.0.0.7"],
	"loopback.test": ["127.0.0.1"],
	"metadata.test": ["169.254.169.254"],
	"mapped.test": ["::ffff:10.0.0.5"],
	"v6-internal.test": ["fd00::1"],
	"split.test": ["93.184.216.34", "192.168.1.10"],
	"ietf.test": ["192.0.0.9"],
	"benchmark.test": ["198.18.0.9"],
	"nat64.test": ["64:ff9b::a00:1"],
	"6to4.test": ["2002:c000:201::1"],
};

const lookupMock = vi.mocked(lookup);
const connections: { href: string; address: string }[] = [];

function resolveDns() {
	lookupMock.mockImplementation(
		async (host) =>
			(dnsTable[String(host)] ?? []).map((address) => ({
				address,
				family: address.includes(":") ? 6 : 4,
			})) as never,
	);
}

/** Stands in for node:http and node:https. Like Node, it asks the pinned lookup
 * for the address it connects to, and records that address. */
function serve(
	routes: Record<string, () => Reply | Error | null>,
	{ all = true }: { all?: boolean } = {},
) {
	const send = (
		url: URL,
		options: {
			lookup: (
				host: string,
				opts: { all: boolean },
				cb: (
					err: null,
					found: string | LookupAddress[],
					family?: number,
				) => void,
			) => void;
		},
		callback: (res: Reply) => void,
	) =>
		Object.assign(new EventEmitter(), {
			end(this: EventEmitter) {
				const href = url.href;
				options.lookup(url.hostname, { all }, (_err, found) => {
					const address =
						typeof found === "string" ? found : (found[0]?.address ?? "");
					connections.push({ href, address });
					const route = routes[href];
					if (!route) throw new Error(`unexpected request to ${href}`);
					// An Error fails the request, null closes it without a response.
					const res = route();
					if (res instanceof Error) this.emit("error", res);
					else if (res === null) this.emit("close");
					else callback(res);
				});
			},
		});
	vi.mocked(httpRequest).mockImplementation(send as never);
	vi.mocked(httpsRequest).mockImplementation(send as never);
}

function serveFetch(routes: Record<string, () => Response>) {
	return vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
		const href = new URL(String(input)).href;
		const route = routes[href];
		if (!route) throw new Error(`unexpected request to ${href}`);
		return route();
	});
}

const requests = () => [
	...vi.mocked(httpRequest).mock.calls,
	...vi.mocked(httpsRequest).mock.calls,
];

function reply(status: number, headers: Record<string, string>, body = "") {
	return Object.assign(Readable.from(body ? [Buffer.from(body)] : []), {
		statusCode: status,
		headers,
	});
}
type Reply = ReturnType<typeof reply>;

const html = (head: string) =>
	reply(
		200,
		{ "content-type": "text/html; charset=utf-8" },
		`<!doctype html><html><head>${head}</head><body></body></html>`,
	);

const redirect = (location: string, status = 302) =>
	reply(status, { location });

afterEach(() => {
	vi.restoreAllMocks();
	lookupMock.mockReset();
	vi.mocked(httpRequest).mockReset();
	vi.mocked(httpsRequest).mockReset();
	connections.length = 0;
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
				reply(200, { "content-type": "application/pdf" }, "%PDF"),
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
		["an IETF protocol assignment address", "https://ietf.test/"],
		["a benchmarking address", "https://benchmark.test/"],
		["a NAT64 address", "https://nat64.test/"],
		["a 6to4 address", "https://6to4.test/"],
		["a host that does not resolve", "https://nowhere.test/"],
	])("never fetches %s", async (_label, url) => {
		serve({});

		await expect(fetchPreviewImage(url)).resolves.toBeNull();
		expect(requests()).toHaveLength(0);
	});

	it("returns null for a non-http protocol", async () => {
		serve({});

		await expect(
			fetchPreviewImage("ftp://example.com/file"),
		).resolves.toBeNull();
		expect(requests()).toHaveLength(0);
	});

	it("checks each redirect hop, so a public page cannot bounce to a private one", async () => {
		serve({
			"https://example.com/start": () =>
				redirect("http://internal.test/secret"),
		});

		await expect(
			fetchPreviewImage("https://example.com/start"),
		).resolves.toBeNull();
		expect(requests()).toHaveLength(1);
	});

	it("follows a redirect to another public page", async () => {
		serve({
			"https://example.com/old": () => redirect("/new", 301),
			"https://example.com/new": () =>
				html(
					'<meta property="og:image" content="https://cdn.example.com/hero.png">',
				),
		});

		await expect(fetchPreviewImage("https://example.com/old")).resolves.toBe(
			"https://cdn.example.com/hero.png",
		);
		expect(requests()).toHaveLength(2);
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
		serve({ "https://example.com/post": () => new Error("socket hang up") });

		await expect(
			fetchPreviewImage("https://example.com/post"),
		).resolves.toBeNull();
	});

	it("returns null when the connection closes without a response", async () => {
		serve({ "https://example.com/post": () => null });

		await expect(
			fetchPreviewImage("https://example.com/post"),
		).resolves.toBeNull();
	});

	it("returns null for a URL with credentials", async () => {
		serve({});

		await expect(
			fetchPreviewImage("https://user:pw@example.com/post"),
		).resolves.toBeNull();
		expect(requests()).toHaveLength(0);
	});

	it("asks for an uncompressed body on a fresh connection", async () => {
		serve({ "https://example.com/post": () => html("") });

		await fetchPreviewImage("https://example.com/post");
		expect(requests()[0]?.[1]).toMatchObject({
			agent: false,
			headers: { "accept-encoding": "identity" },
		});
	});

	it.each([
		true,
		false,
	])("connects to the address it checked (all: %s)", async (all) => {
		lookupMock
			.mockResolvedValueOnce([{ address: "93.184.216.34", family: 4 }] as never)
			.mockResolvedValue([{ address: "10.0.0.7", family: 4 }] as never);
		serve(
			{
				"https://example.com/post": () =>
					html(
						'<meta property="og:image" content="https://cdn.example.com/hero.png">',
					),
			},
			{ all },
		);

		await expect(fetchPreviewImage("https://example.com/post")).resolves.toBe(
			"https://cdn.example.com/hero.png",
		);
		expect(connections).toEqual([
			{ href: "https://example.com/post", address: "93.184.216.34" },
		]);
		expect(lookupMock).toHaveBeenCalledTimes(1);
	});

	it("connects to the checked address on a redirect hop", async () => {
		lookupMock
			.mockResolvedValueOnce([{ address: "93.184.216.34", family: 4 }] as never)
			.mockResolvedValueOnce([{ address: "93.184.216.35", family: 4 }] as never)
			.mockResolvedValue([{ address: "10.0.0.7", family: 4 }] as never);
		serve({
			"https://example.com/old": () =>
				redirect("https://cdn.example.com/new", 301),
			"https://cdn.example.com/new": () =>
				html(
					'<meta property="og:image" content="https://cdn.example.com/hero.png">',
				),
		});

		await expect(fetchPreviewImage("https://example.com/old")).resolves.toBe(
			"https://cdn.example.com/hero.png",
		);
		expect(connections).toEqual([
			{ href: "https://example.com/old", address: "93.184.216.34" },
			{ href: "https://cdn.example.com/new", address: "93.184.216.35" },
		]);
		expect(lookupMock).toHaveBeenCalledTimes(2);
	});
});

describe("resolveUrl", () => {
	beforeEach(resolveDns);

	it("follows an lnkd.in redirect and drops the LinkedIn query string", async () => {
		const post =
			"https://www.linkedin.com/posts/someone-activity-7123456789012345678-AbCd";
		const fetchMock = serveFetch({
			"https://lnkd.in/abc123": () =>
				new Response(null, {
					status: 301,
					headers: { location: `${post}?rcm=tracking` },
				}),
		});

		await expect(resolveUrl("https://lnkd.in/abc123")).resolves.toBe(post);
		expect(fetchMock).toHaveBeenCalledTimes(1);
	});

	it("keeps the query string on a non-LinkedIn destination", async () => {
		serveFetch({
			"https://lnkd.in/abc123": () =>
				new Response(null, {
					status: 301,
					headers: { location: "https://example.com/article?ref=feed" },
				}),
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
		const fetchMock = serveFetch({});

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
