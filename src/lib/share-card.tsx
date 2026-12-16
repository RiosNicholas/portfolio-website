import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Dark-theme hero tokens as hex: CSS custom properties from globals.css
// aren't available in this isolated render, and Satori can't parse oklch.
const hero = "#0d0d10"; // zinc-950, a quarter of the way to zinc-900
const ink = "#f4f4f5";
const subtle = "#90a1b9";
const glyphColor = "#51a2ff";
export const pop = "#ffd230";
export const muted = "#9f9fa9";

// The hero's ASCII field, frozen, with the amber pointer lens resting on it.
// Monospace text rows, so every glyph lands on the grid.
const GLYPHS = " .·:-=+*#%@";
const FONT_SIZE = 14;
const CELL = FONT_SIZE * 0.6; // JetBrains Mono's advance width
const ROW = 16;
const cols = Math.ceil(size.width / CELL);
const rows = Math.ceil(size.height / ROW);
const ALPHA_LEVELS = 5;
const LENS = { x: size.width * 0.79, y: size.height * 0.44, radius: 150 };
// Any moment of the animation works; this one puts a crest behind the lens.
const T = 4200;

const smoothstep = (edge0: number, edge1: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
	return t * t * (3 - 2 * t);
};

// One text layer per color and opacity step, since a text run can't vary them.
const layers = new Map<string, string[][]>();
for (let y = 0; y < rows; y++) {
	for (let x = 0; x < cols; x++) {
		const nx = x / cols;
		const ny = y / rows;
		// Same field as ascii-field.tsx, written out per cell.
		const wave =
			(Math.sin(nx * 7 + T * 0.00055) +
				Math.sin(ny * 5.5 - T * 0.0004) +
				Math.sin((nx + ny) * 4.2 + T * 0.0003) +
				Math.sin(Math.hypot(nx - 0.72, ny - 0.42) * 14 - T * 0.0011) +
				4) /
			8;
		const lens = Math.max(
			0,
			1 -
				Math.hypot((x + 0.5) * CELL - LENS.x, (y + 0.5) * ROW - LENS.y) /
					LENS.radius,
		);
		const v = Math.min(1, wave * wave * 1.1 + lens * 0.5);
		const glyph = Math.floor(v * (GLYPHS.length - 1));
		// Quiet on the left where the text sits, fuller to the right.
		const alpha = Math.min(
			1,
			(0.12 + v * 0.6) * (0.06 + 0.94 * smoothstep(0.3, 0.92, nx)) + lens * 0.5,
		);
		const level = Math.ceil(alpha * ALPHA_LEVELS);
		if (glyph === 0 || alpha < 0.04) continue;
		const key = `${lens > 0.15 ? pop : glyphColor}|${level / ALPHA_LEVELS}`;
		const grid =
			layers.get(key) ??
			Array.from({ length: rows }, () => Array<string>(cols).fill(" "));
		layers.set(key, grid);
		(grid[y] as string[])[x] = GLYPHS[glyph] ?? "";
	}
}

const font = (file: string) =>
	readFile(join(process.cwd(), "src/app/fonts", file));

export async function shareCard(children: ReactNode) {
	// Static TTFs: Satori can't read next/font's woff2 or a variable font, so
	// each weight the card uses ships as its own file.
	const fonts = [
		...(await Promise.all(
			([500, 600, 700] as const).map(async (weight) => ({
				name: "Schibsted Grotesk",
				data: await font(`schibsted-grotesk-${weight}.ttf`),
				weight,
				style: "normal" as const,
			})),
		)),
		{
			name: "JetBrains Mono",
			data: await font("jetbrains-mono-400.ttf"),
			weight: 400 as const,
			style: "normal" as const,
		},
	];
	return new ImageResponse(
		<div
			style={{
				width: "100%",
				height: "100%",
				display: "flex",
				position: "relative",
				background: hero,
				color: ink,
				fontFamily: "Schibsted Grotesk",
				fontWeight: 500,
			}}
		>
			{Array.from(layers, ([key, grid]) => {
				const [color, opacity] = key.split("|");
				return (
					<div
						key={key}
						style={{
							position: "absolute",
							display: "flex",
							flexDirection: "column",
							fontFamily: "JetBrains Mono",
							fontSize: FONT_SIZE,
							lineHeight: `${ROW}px`,
							color,
							opacity: Number(opacity),
							whiteSpace: "pre",
						}}
					>
						{grid.map((row, y) => (
							// rows are positional and never reorder
							<div key={y} style={{ display: "flex", height: ROW }}>
								{row.join("")}
							</div>
						))}
					</div>
				);
			})}
			<div
				style={{
					display: "flex",
					flexDirection: "column",
					justifyContent: "space-between",
					width: "100%",
					padding: "60px 72px 64px",
				}}
			>
				<div
					style={{
						display: "flex",
						alignItems: "center",
						gap: 12,
						fontFamily: "JetBrains Mono",
						fontSize: 22,
						color: subtle,
					}}
				>
					{/* The nav's logo mark, in the hero's amber. */}
					<div
						style={{ width: 14, height: 14, borderRadius: 4, background: pop }}
					/>
					nrios.dev
				</div>
				{children}
			</div>
		</div>,
		{ ...size, fonts },
	);
}
