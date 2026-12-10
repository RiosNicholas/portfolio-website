import { pop, shareCard } from "~/lib/share-card";

export { contentType, size } from "~/lib/share-card";

export const alt =
	"Nicholas Rios - Software Engineer. Product Engineering, Frontend Architecture, Design Systems & Agentic AI.";

export default function OpengraphImage() {
	return shareCard(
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
				Product Engineering, Frontend Architecture, Design Systems &amp; Agentic
				AI
			</div>
		</div>,
	);
}
