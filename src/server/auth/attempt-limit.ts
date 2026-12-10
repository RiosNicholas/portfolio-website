import { db } from "~/server/db";

const IP_LIMIT = 10;
const ADMIN_LIMIT = 30;
const WINDOW_MS = 15 * 60 * 1000;

// Counts every attempt before the password check, so parallel requests can't race past the limit.
export async function allowLoginAttempt(ip: string, now = new Date()) {
	const window = Math.floor(now.getTime() / WINDOW_MS);
	const expiresAt = new Date((window + 1) * WINDOW_MS);
	await db.authAttempt.deleteMany({ where: { expiresAt: { lt: now } } });
	const upsert = (key: string) =>
		db.authAttempt.upsert({
			where: { key },
			create: { key, expiresAt },
			update: { count: { increment: 1 } },
		});
	const [byIp, total] = await Promise.all([
		upsert(`login:ip:${ip}:${window}`),
		upsert(`login:admin:${window}`),
	]);
	return byIp.count <= IP_LIMIT && total.count <= ADMIN_LIMIT;
}

export function clientIp(headers: Headers) {
	return (
		headers.get("x-real-ip") ??
		headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
		"unknown"
	);
}
