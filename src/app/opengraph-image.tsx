import { muted, shareCard } from "~/lib/share-card";

export { contentType, size } from "~/lib/share-card";

export const alt =
	"Nicholas Rios - Software Engineer. Product Engineering, Frontend Architecture, Design Systems & Agentic AI.";

const NAME_SIZE = 120;

export default function OpengraphImage() {
	return shareCard(
		<div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
			<div
				style={{
					display: "flex",
					flexDirection: "column",
					fontSize: NAME_SIZE,
					fontWeight: 700,
					lineHeight: 0.92,
					letterSpacing: -NAME_SIZE * 0.04, // tight display tracking
				}}
			>
				<div>Nicholas</div>
				<div>Rios</div>
			</div>
			<div style={{ fontSize: 34, color: muted }}>Software Engineer</div>
		</div>,
	);
}
