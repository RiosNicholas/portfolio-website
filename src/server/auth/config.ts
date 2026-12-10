import { createHash, timingSafeEqual } from "node:crypto";
import {
	CredentialsSignin,
	type DefaultSession,
	type NextAuthConfig,
} from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { z } from "zod";

import { env } from "~/env";
import { isSessionValid, sessionMaxAge } from "~/lib/session-lifetime";
import { allowLoginAttempt, clientIp } from "./attempt-limit";
import { verifyPassword } from "./password";

/**
 * Module augmentation for `next-auth` types. Allows us to add custom properties to the `session`
 * object and keep type safety.
 *
 * @see https://next-auth.js.org/getting-started/typescript#module-augmentation
 */
declare module "next-auth" {
	interface Session extends DefaultSession {
		user: {
			id: string;
			// ...other properties
			// role: UserRole;
		} & DefaultSession["user"];
	}

	// interface User {
	//   // ...other properties
	//   // role: UserRole;
	// }
}

declare module "@auth/core/jwt" {
	interface JWT {
		// ms timestamp of the sign-in; re-signing resets `iat`, so it can't date the session.
		authTime?: number;
		epoch?: string;
	}
}

/** The only identity this app can ever mint. `authorize()` returns it and
 * `isAdminUserId()` (src/server/api/trpc.ts) checks against it - one
 * constant, two consumers, so they cannot drift. Credentials sessions are
 * JWT-only, so this is never a database row. */
export const ADMIN_USER_ID = "admin";

const credentialsSchema = z.object({
	username: z.string(),
	password: z.string().max(256),
});

// The form reads `code`, so the message never says whether the account exists.
class RateLimited extends CredentialsSignin {
	code = "rate_limited";
}

const digest = (value: string) => createHash("sha256").update(value).digest();

/**
 * Options for NextAuth.js used to configure adapters, providers, callbacks, etc.
 *
 * @see https://next-auth.js.org/configuration/options
 */
export const authConfig = {
	providers: [
		CredentialsProvider({
			name: "Admin",
			credentials: {
				username: { label: "Username", type: "text" },
				password: { label: "Password", type: "password" },
			},
			async authorize(credentials, request) {
				const parsed = credentialsSchema.safeParse(credentials);
				if (!parsed.success) return null;
				const { username, password } = parsed.data;
				const ip = clientIp(request.headers);
				if (!(await allowLoginAttempt(ip))) {
					console.warn("[auth] sign-in failed", { ip, reason: "rate limited" });
					throw new RateLimited();
				}
				// Always run the KDF, even on a username miss, so the response
				// time doesn't distinguish the two cases.
				const passwordOk = await verifyPassword(
					password,
					env.ADMIN_PASSWORD_HASH,
				);
				const usernameOk = timingSafeEqual(
					digest(username),
					digest(env.ADMIN_USERNAME),
				);
				if (usernameOk && passwordOk)
					return { id: ADMIN_USER_ID, name: "Admin" };
				console.warn("[auth] sign-in failed", {
					ip,
					reason: "bad credentials",
				});
				return null;
			},
		}),
	],
	// No adapter: Auth.js does not persist Credentials logins to the database
	// under any adapter - Credentials auth is JWT-only by design.
	session: { strategy: "jwt", maxAge: sessionMaxAge },
	// Custom-branded login page (src/app/auth/login/page.tsx) instead of
	// Auth.js's default unstyled page. This also becomes the target Auth.js
	// redirects to on a credentials failure (harmless here - the login form
	// uses `redirect: false` and never navigates to it).
	pages: { signIn: "/auth/login" },
	callbacks: {
		jwt: ({ token, user }) => {
			const epoch = env.ADMIN_SESSION_EPOCH;
			if (user) return { ...token, authTime: Date.now(), epoch };
			if (!isSessionValid(token, { now: Date.now(), epoch })) return null;
			// Tokens from before authTime existed start the clock now, so the deploy doesn't sign the admin out.
			return { ...token, authTime: token.authTime ?? Date.now() };
		},
		// JWT strategy: `token`, not `user`. Auth.js copies authorize()'s
		// `user.id` onto `token.sub` at sign-in. Falling back to "" rather than
		// ADMIN_USER_ID keeps this fail-closed.
		session: ({ session, token }) => ({
			...session,
			user: { ...session.user, id: token.sub ?? "" },
		}),
	},
} satisfies NextAuthConfig;
