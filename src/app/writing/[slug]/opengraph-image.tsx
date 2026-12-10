import OpengraphImage from "~/app/opengraph-image";
import { headlineSize } from "~/lib/headline-size";
import { contentType, pop, shareCard, size } from "~/lib/share-card";
import { getArticleBySlug } from "~/server/data/writing";

type Props = { params: Promise<{ slug: string }> };

export async function generateImageMetadata({ params }: Props) {
	const { slug } = await params;
	const article = await getArticleBySlug(slug);
	return [
		{ id: slug, alt: article?.title ?? "Nicholas Rios", size, contentType },
	];
}

export default async function ArticleOpengraphImage({ params }: Props) {
	const { slug } = await params;
	const article = await getArticleBySlug(slug);
	if (!article) return OpengraphImage();

	const date = new Date(article.publishedAt).toLocaleDateString("en-US", {
		year: "numeric",
		month: "long",
		day: "numeric",
		timeZone: "UTC",
	});
	const fontSize = headlineSize(article.title);
	return shareCard(
		<div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
			<div
				style={{
					fontSize,
					fontWeight: 700,
					lineHeight: 1.05,
					letterSpacing: -3,
					// Three lines at 1.05 leading. Clips anything longer rather than
					// pushing the date off the card.
					maxHeight: fontSize * 3.15,
					overflow: "hidden",
				}}
			>
				{article.title}
			</div>
			<div style={{ fontSize: 29, fontWeight: 600, color: pop }}>{date}</div>
		</div>,
	);
}
