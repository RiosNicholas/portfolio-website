import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt =
	"Nicholas Rios - Software Engineer. Product Engineering, Frontend Architecture, Design Systems & Agentic AI.";

// Light-theme hero tokens as hex: CSS custom properties from globals.css
// aren't available in this isolated render, and Satori can't parse oklch.
const hero = "#1447e6";
const subtle = "#bedbff";
const pop = "#ffd230";

// The New York skyline in ASCII, drawn behind the text. The font isn't
// monospace, so each glyph sits in its own fixed cell.
const CELL = 10;
const ROW = 14;
const rows = size.height / ROW;

type Tier = [center: number, halfWidth: number, topRow: number];
// Each tier runs down to the street, and later ones draw in front.
const CITY: Tier[] = [
	[4, 4, 34],
	[12, 3, 30],
	[21, 5, 36],
	[30, 3, 32],
	[39, 5, 37],
	[48, 4, 29],
	[56, 3, 33],
	[75, 4, 27],
	[97, 4, 25],
	[116, 4, 28],
];
const LANDMARKS: Tier[] = [
	// One World Trade Center
	[66, 0, 3],
	[66, 2, 10],
	[66, 3, 17],
	[66, 4, 25],
	[66, 5, 33],
	// Empire State Building
	[87, 0, 5],
	[87, 1, 11],
	[87, 3, 14],
	[87, 5, 19],
	[87, 8, 31],
	// Chrysler Building
	[107, 0, 9],
	[107, 1, 15],
	[107, 2, 18],
	[107, 3, 21],
	[107, 5, 25],
];

const skyline = new Map<string, { glyph: string; landmark: boolean }>();
for (const [i, [center, half, top]] of [...CITY, ...LANDMARKS].entries()) {
	const landmark = i >= CITY.length;
	for (let row = top; row < rows; row++) {
		for (let dx = -half; dx <= half; dx++) {
			const key = `${center + dx},${row}`;
			let glyph = "";
			if (half === 0 || Math.abs(dx) === half) glyph = "|";
			else if (row === top) glyph = "_";
			else if (row % 2 === 0 && dx % 2 === 0) glyph = ":"; // windows
			// A blank cell still hides whatever stands behind it.
			skyline.set(key, { glyph, landmark });
		}
	}
}

export default async function OpengraphImage() {
	// The site's own face, as static TTFs: Satori can't read next/font's woff2 or
	// a variable font, so each weight the card uses ships as its own file.
	const fonts = await Promise.all(
		([500, 600, 700] as const).map(async (weight) => ({
			name: "Schibsted Grotesk",
			data: await readFile(
				join(process.cwd(), `src/app/fonts/schibsted-grotesk-${weight}.ttf`),
			),
			weight,
			style: "normal" as const,
		})),
	);
	return new ImageResponse(
		<div
			style={{
				width: "100%",
				height: "100%",
				display: "flex",
				position: "relative",
				background: hero,
				color: "#fff",
				fontFamily: "Schibsted Grotesk",
				fontWeight: 500,
			}}
		>
			{Array.from(skyline, ([key, { glyph, landmark }]) => {
				const [col = 0, row = 0] = key.split(",").map(Number);
				return (
					glyph && (
						<div
							key={key}
							style={{
								position: "absolute",
								left: col * CELL,
								top: row * ROW,
								width: CELL,
								display: "flex",
								justifyContent: "center",
								fontSize: ROW,
								color: subtle,
								// Faint enough that the text stays in front, and fainter
								// still in the bottom 10 rows, behind the focus line.
								opacity: (landmark ? 0.5 : 0.25) * (row < rows - 10 ? 1 : 0.5),
							}}
						>
							{glyph}
						</div>
					)
				);
			})}
			<div
				style={{
					display: "flex",
					flexDirection: "column",
					justifyContent: "space-between",
					width: "100%",
					padding: "72px 80px",
				}}
			>
				<div
					style={{
						display: "flex",
						alignItems: "center",
						gap: 14,
						fontSize: 30,
						color: subtle,
					}}
				>
					{/* The nav's logo mark, in the hero's amber so it reads on cobalt. */}
					<div
						style={{
							width: 22,
							height: 22,
							borderRadius: 6,
							background: pop,
						}}
					/>
					Nicholas Rios
				</div>
				<div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
					<div
						style={{
							fontSize: 112,
							fontWeight: 700,
							lineHeight: 1.05,
							letterSpacing: -3, // tight display tracking, px at this size
						}}
					>
						Software Engineer
					</div>
					{/* 29px is sized so the focus areas fit on one line. */}
					<div style={{ fontSize: 29, fontWeight: 600, color: pop }}>
						Product Engineering, Frontend Architecture, Design Systems &amp;
						Agentic AI
					</div>
				</div>
			</div>
		</div>,
		{ ...size, fonts },
	);
}
