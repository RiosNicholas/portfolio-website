import type { Session } from "next-auth";
import { describe, expect, it, vi } from "vitest";
import { createCallerFactory } from "~/server/api/trpc";
import { ADMIN_USER_ID } from "~/server/auth/config";
import { caseStudyRouter } from "./case-study";

const { create, update, fetchPreviewImage } = vi.hoisted(() => ({
	create: vi.fn(async (args: { data: Record<string, unknown> }) => ({
		id: "x",
		...args.data,
	})),
	update: vi.fn(async (args: { data: Record<string, unknown> }) => ({
		id: "x",
		...args.data,
	})),
	fetchPreviewImage: vi.fn(
		async (_url: string) => "https://og.example/shot.png",
	),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
vi.mock("~/server/auth", () => ({ auth: vi.fn() }));
vi.mock("~/server/link-preview", () => ({ fetchPreviewImage }));

const caller = createCallerFactory(caseStudyRouter)({
	db: {
		caseStudy: {
			count: vi.fn(async () => 0),
			create,
			update,
		},
	} as never,
	session: {
		user: { id: ADMIN_USER_ID },
		expires: "2999-01-01T00:00:00.000Z",
	} as Session,
	headers: new Headers(),
});

const base = {
	id: "accountabuddy",
	startYear: 2023,
	startMonth: null,
	endYear: null,
	endMonth: null,
	present: true,
	featured: false,
	title: "Accountabuddy",
	role: "Solo",
	description: "A habit app.",
	tags: [],
};

describe("caseStudy.create Preview image", () => {
	it("fetches the og:image when a link is set and no image is given", async () => {
		await caller.create({ ...base, url: "https://example.com" });
		expect(fetchPreviewImage).toHaveBeenCalledWith("https://example.com");
		expect(create.mock.lastCall?.[0].data).toMatchObject({
			previewImageUrl: "https://og.example/shot.png",
		});
	});

	it("keeps the image the admin gave without fetching", async () => {
		await caller.create({
			...base,
			url: "https://example.com",
			previewImageUrl: "/projects/accountabuddy.png",
		});
		expect(fetchPreviewImage).not.toHaveBeenCalled();
	});

	it("does not fetch when there is no link", async () => {
		await caller.create({ ...base, url: null });
		expect(fetchPreviewImage).not.toHaveBeenCalled();
	});
});

describe("caseStudy.create featured", () => {
	it("saves the featured flag", async () => {
		await caller.create({ ...base, url: null, featured: true });
		expect(create.mock.lastCall?.[0].data).toMatchObject({ featured: true });
	});
});

describe("caseStudy.update Preview image", () => {
	it("fetches again when the image is cleared and a link is set", async () => {
		await caller.update({
			...base,
			url: "https://example.com",
			previewImageUrl: null,
		});
		expect(fetchPreviewImage).toHaveBeenCalledWith("https://example.com");
	});

	it("leaves the stored image alone when the input names no image or link", async () => {
		await caller.update({ id: "accountabuddy", title: "Renamed" });
		expect(fetchPreviewImage).not.toHaveBeenCalled();
		expect(update.mock.lastCall?.[0].data.previewImageUrl).toBeUndefined();
	});
});
