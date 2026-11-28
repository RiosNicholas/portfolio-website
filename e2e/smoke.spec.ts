import { expect, test } from "@playwright/test";

const username = process.env.ADMIN_USERNAME;
const password = process.env.E2E_ADMIN_PASSWORD;
if (!username || !password) {
	throw new Error("Set ADMIN_USERNAME and E2E_ADMIN_PASSWORD to run e2e.");
}

const seeded = [
	{ path: "/", text: "Matthew Baker" },
	{ path: "/about", text: "B.A. Computer Science, Minor in Data Science" },
	{ path: "/projects", text: "Accountabuddy" },
];

for (const { path, text } of seeded) {
	test(`${path} shows seeded content without an error page`, async ({
		page,
	}) => {
		const response = await page.goto(path);
		expect(response?.ok()).toBe(true);
		await expect(page.getByText(text).first()).toBeVisible();
		await expect(
			page.getByRole("heading", { name: "Something broke" }),
		).toHaveCount(0);
	});
}

test("signed-out /admin redirects to sign in", async ({ page }) => {
	await page.goto("/admin");
	await expect(page).toHaveURL(/\/auth\/login/);
	await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("correct password reaches /admin", async ({ page }) => {
	await page.goto("/auth/login");
	await page.getByLabel("Username").fill(username);
	await page.getByLabel("Password").fill(password);
	await page.getByRole("button", { name: "Sign in" }).click();
	await expect(page).toHaveURL(/\/admin$/);
	await expect(
		page.getByRole("heading", { name: "Admin", exact: true }),
	).toBeVisible();
});

test("wrong username stays on sign in", async ({ page }) => {
	await page.goto("/auth/login");
	await page.getByLabel("Username").fill("not-the-admin");
	await page.getByLabel("Password").fill(password);
	await page.getByRole("button", { name: "Sign in" }).click();
	await expect(page.getByText("Invalid username or password.")).toBeVisible();
	await expect(page).toHaveURL(/\/auth\/login/);
});

test("wrong password stays on sign in", async ({ page }) => {
	await page.goto("/auth/login");
	await page.getByLabel("Username").fill(username);
	await page.getByLabel("Password").fill("wrong-password");
	await page.getByRole("button", { name: "Sign in" }).click();
	await expect(page.getByText("Invalid username or password.")).toBeVisible();
	await expect(page).toHaveURL(/\/auth\/login/);
});

test.describe("phone viewport", () => {
	test.use({ viewport: { width: 390, height: 844 } });

	for (const { path } of seeded) {
		test(`${path} has no horizontal page scroll`, async ({ page }) => {
			await page.goto(path);
			await expect(page.getByRole("heading").first()).toBeVisible();
			// globals.css clips html/body overflow, which hides scrollWidth overflow.
			await page.addStyleTag({
				content: "html, body { overflow-x: visible !important; }",
			});
			const overflow = await page.evaluate(
				() =>
					document.documentElement.scrollWidth -
					document.documentElement.clientWidth,
			);
			expect(overflow).toBeLessThanOrEqual(0);
		});
	}
});
