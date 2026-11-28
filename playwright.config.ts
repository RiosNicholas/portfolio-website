import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://localhost:3000";

export default defineConfig({
	testDir: "e2e",
	reporter: [["list"], ["html", { open: "never" }]],
	use: { baseURL, trace: "retain-on-failure" },
	projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
	webServer: {
		command: "npm run start",
		url: baseURL,
		reuseExistingServer: !process.env.CI,
	},
});
