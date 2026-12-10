import { profileLinks, siteUrl } from "~/lib/site-links";

const personId = `${siteUrl}/#person`;

export type PersonJsonLd = {
	"@context": "https://schema.org";
	"@type": "Person";
	"@id": string;
	name: string;
	jobTitle: string;
	url: string;
	sameAs: string[];
	worksFor: { "@type": "Organization"; name: string };
	address: { "@type": "PostalAddress"; addressLocality: string };
	subjectOf: {
		"@type": "DigitalDocument";
		name: string;
		url: string;
		encodingFormat: string;
	};
};

/** Rendered as a `<script type="application/ld+json">` in the root layout. */
export const personJsonLd: PersonJsonLd = {
	"@context": "https://schema.org",
	"@type": "Person",
	"@id": personId,
	name: "Nicholas Rios",
	jobTitle: "Software Engineer",
	url: siteUrl,
	sameAs: [profileLinks.github, profileLinks.linkedin],
	worksFor: { "@type": "Organization", name: "JPMorganChase" },
	address: { "@type": "PostalAddress", addressLocality: "Jersey City, NJ" },
	subjectOf: {
		"@type": "DigitalDocument",
		name: "Resume",
		url: `${siteUrl}${profileLinks.resume}`,
		encodingFormat: "application/pdf",
	},
};

/** Without `@context`, for embedding inside another JSON-LD node. */
export const { "@context": _context, ...person } = personJsonLd;

/** Home page only. Google uses it for the site name in results. */
export const websiteJsonLd = {
	"@context": "https://schema.org",
	"@type": "WebSite",
	name: "Nicholas Rios",
	url: `${siteUrl}/`,
	publisher: { "@id": personId },
};

export const profilePageJsonLd = {
	"@context": "https://schema.org",
	"@type": "ProfilePage",
	url: `${siteUrl}/about`,
	mainEntity: person,
};
