import type { SkillGroup } from "../../generated/prisma";

export const SKILL_GROUP_HEADINGS: Record<SkillGroup, string> = {
	FRONTEND: "Frontend",
	AI: "AI + agents",
	BACKEND: "Backend",
	PLATFORM: "Platform",
};

/** Buckets skills in heading order. Ungrouped skills come last with no
 * heading, and empty buckets are dropped. */
export function groupSkills<T extends { group: SkillGroup | null }>(
	skills: T[],
) {
	const groups = [
		...Object.entries(SKILL_GROUP_HEADINGS).map(([group, heading]) => ({
			heading,
			skills: skills.filter((s) => s.group === group),
		})),
		{ heading: null, skills: skills.filter((s) => !s.group) },
	];
	return groups.filter((g) => g.skills.length > 0);
}

/** Puts one group's new order into the full id list, keeping every other
 * id in place. Lets a per-group drag save a single consistent sortOrder. */
export function spliceGroupOrder(
	allIds: string[],
	groupIds: string[],
	nextGroupIds: string[],
) {
	const inGroup = new Set(groupIds);
	const queue = [...nextGroupIds];
	return allIds.map((id) => (inGroup.has(id) ? (queue.shift() ?? id) : id));
}
