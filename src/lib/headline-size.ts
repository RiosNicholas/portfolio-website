// Each step is the size for titles up to that many characters, so the headline
// steps down and stays within three lines at the card's 1040px text width.
const HEADLINE_STEPS: [maxLength: number, fontSize: number][] = [
	[24, 112],
	[40, 88],
	[64, 72],
	[90, 60],
	[110, 52],
];
const HEADLINE_FLOOR = 44;
export const headlineSize = (title: string) =>
	HEADLINE_STEPS.find(([max]) => title.length <= max)?.[1] ?? HEADLINE_FLOOR;
