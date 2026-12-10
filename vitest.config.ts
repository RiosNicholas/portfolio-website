import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
	resolve: {
		alias: { "~": fileURLToPath(new URL("./src", import.meta.url)) },
	},
	test: {
		environment: "node",
		clearMocks: true,
		include: ["src/**/*.test.ts"],
		env: { SKIP_ENV_VALIDATION: "1" },
		// next-auth imports "next/server" without an extension, which only a bundler resolves.
		server: { deps: { inline: ["next-auth"] } },
	},
});
