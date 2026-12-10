// Auth.js re-signs an active token once a day, so the absolute cap is what ends a session.
export const sessionMaxAge = 24 * 60 * 60;
export const sessionAbsoluteMaxAge = 7 * 24 * 60 * 60;

export function isSessionValid(
	token: { authTime?: number; epoch?: string },
	{ now, epoch }: { now: number; epoch?: string },
) {
	if (token.epoch !== epoch) return false;
	return now - (token.authTime ?? now) <= sessionAbsoluteMaxAge * 1000;
}
