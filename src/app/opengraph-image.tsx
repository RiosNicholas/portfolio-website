import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt =
	"Nicholas Rios - Software Engineer. Frontend Architecture, Design Systems & Agentic AI.";

// Light-theme hero tokens as hex: CSS custom properties from globals.css
// aren't available in this isolated render, and Satori can't parse oklch.
const hero = "#1447e6";
const glyphColor = "142, 197, 255";
const subtle = "#bedbff";
const pop = "#ffd230";

// A still frame of the hero's ASCII field (ascii-field.tsx at t = 0),
// mirrored so its densest patch sits right of the text. The font
// isn't monospace, so each glyph sits in its own fixed cell.
const GLYPHS = " .·:-=+*#%@";
const CELL = 20;
const ROW = 26;
const cols = size.width / CELL;
const rows = Math.ceil(size.height / ROW);
const field = Array.from({ length: rows * cols }, (_, i) => {
	const x = i % cols;
	const y = Math.floor(i / cols);
	const nx = x / cols;
	const mx = 1 - nx;
	const ny = y / rows;
	const radial = Math.hypot(mx - 0.72, ny - 0.42) * 14;
	const v =
		((Math.sin(mx * 7) +
			Math.sin(ny * 5.5) +
			Math.sin(mx * 4.2 + ny * 4.2) +
			Math.sin(radial) +
			4) /
			8) **
			2 *
		1.1;
	const glyph = GLYPHS[Math.floor(Math.min(1, v) * (GLYPHS.length - 1))];
	// Quiet on the left where the text sits, fuller to the right.
	const alpha = (0.12 + v * 0.6) * (0.12 + 0.88 * nx * nx);
	return { x, y, glyph, alpha };
}).filter((cell) => cell.glyph !== " " && cell.alpha > 0.06);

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
			{field.map(({ x, y, glyph, alpha }) => (
				<div
					key={`${x}-${y}`}
					style={{
						position: "absolute",
						left: x * CELL,
						top: y * ROW,
						width: CELL,
						display: "flex",
						justifyContent: "center",
						fontSize: 18,
						color: `rgba(${glyphColor}, ${Math.min(1, alpha)})`,
					}}
				>
					{glyph}
				</div>
			))}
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
					<div style={{ fontSize: 36, fontWeight: 600, color: pop }}>
						Frontend Architecture, Design Systems &amp; Agentic AI
					</div>
				</div>
			</div>
		</div>,
		{ ...size, fonts },
	);
}
