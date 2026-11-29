-- Expand step: add one column per fact and copy the old values across. org,
-- where, stats and num are left untouched. Titles, endorsement roles and two
-- project roles are rewritten in place. Before rolling back to the old code,
-- restore those roles:
--   UPDATE "Endorsement" SET "role" = "role" || ' · ' || "company" WHERE coalesce("company", '') <> '';
--   UPDATE "CaseStudy" SET "role" = "role" || ' · Capstone' WHERE "id" = 'accountabuddy' AND "context" = 'Capstone';
--   UPDATE "CaseStudy" SET "role" = 'Solo · Full-stack' WHERE "id" = 'groove-exchange' AND "context" = 'Solo';
ALTER TABLE "CaseStudy" ADD COLUMN "organization" TEXT,
ADD COLUMN "context" TEXT,
ADD COLUMN "highlightValue" TEXT,
ADD COLUMN "highlightLabel" TEXT,
ALTER COLUMN "num" SET DEFAULT '',
ALTER COLUMN "org" SET DEFAULT '',
ALTER COLUMN "stats" SET DEFAULT '[]';

ALTER TABLE "CvEntry" ADD COLUMN "organization" TEXT,
ADD COLUMN "location" TEXT,
ADD COLUMN "note" TEXT,
ALTER COLUMN "where" SET DEFAULT '';

ALTER TABLE "Endorsement" ADD COLUMN "company" TEXT;

-- One title instead of three parts. A suffix the title already ends with is
-- dropped rather than repeated.
UPDATE "CaseStudy" SET
	"title" = trim(CASE
		WHEN coalesce("titleSuffix", '') <> ''
			AND right(rtrim("title" || coalesce("titleEm", '')), length(trim("titleSuffix"))) = trim("titleSuffix")
		THEN "title" || coalesce("titleEm", '')
		ELSE "title" || coalesce("titleEm", '') || coalesce("titleSuffix", '')
	END),
	"titleEm" = NULL,
	"titleSuffix" = NULL;

-- The highlight is the stat the site already showed: the first value with a
-- number that is not a date.
UPDATE "CaseStudy" c SET "highlightValue" = s.v, "highlightLabel" = s.k
FROM (
	SELECT DISTINCT ON (c2."id") c2."id", e.value->>'v' AS v, e.value->>'k' AS k
	FROM "CaseStudy" c2, jsonb_array_elements(c2."stats") WITH ORDINALITY AS e(value, n)
	WHERE e.value->>'v' ~ '\d'
		AND e.value->>'v' !~ '[''’]\d{2}\y|\y(19|20)\d{2}\y(?!\s*[+%]|\s+(?!(to|onwards?)\y)[a-z])'
	ORDER BY c2."id", e.n
) s
WHERE c."id" = s."id";

-- Any project not listed below keeps its old line as the organization.
UPDATE "CaseStudy" SET "organization" = nullif("org", '');

UPDATE "CaseStudy" SET "organization" = NULL
WHERE "id" = 'accountabuddy' AND "org" = 'Habit pairing app · React · Supabase';
UPDATE "CaseStudy" SET "organization" = NULL,
	"tags" = CASE WHEN 'Express' = ANY("tags") THEN "tags" ELSE array_append("tags", 'Express') END
WHERE "id" = 'groove-exchange' AND "org" = 'Anonymous music forum · React · Node · Express';
UPDATE "CaseStudy" SET "organization" = 'Rutgers University–Newark', "context" = 'National Science Foundation GS-LSAMP'
WHERE "id" = 'gslsamp' AND "org" = 'Rutgers University–Newark · National Science Foundation GS-LSAMP';
UPDATE "CaseStudy" SET "organization" = 'Wellfare', "context" = 'NYC food nonprofit'
WHERE "id" = 'datawell' AND "org" = 'Wellfare · NYC food nonprofit · React · Tailwind';
UPDATE "CaseStudy" SET "organization" = 'Rutgers University', "context" = 'Data Science minor'
WHERE "id" = 'spotify-valence' AND "org" = 'Rutgers University · Data Science minor · Spotify Web API · Python';

-- "Solo · X" and "X · Capstone" move the context word out of the role.
UPDATE "CaseStudy" SET "context" = 'Capstone', "role" = split_part("role", ' · ', 1)
WHERE "id" = 'accountabuddy' AND "role" LIKE '% · Capstone';
UPDATE "CaseStudy" SET "context" = 'Solo', "role" = 'Full-stack'
WHERE "id" = 'groove-exchange' AND "role" = 'Solo · Full-stack';

-- CV: certifications name only an issuer. Other entries follow the split the
-- About page already used: organization first, the rest as location.
UPDATE "CvEntry" SET "organization" = nullif("where", '') WHERE "category" = 'CERTIFICATION';
UPDATE "CvEntry" SET
	"organization" = nullif(split_part("where", ' · ', 1), ''),
	"location" = CASE WHEN strpos("where", ' · ') > 0
		THEN substr("where", strpos("where", ' · ') + 3) END
WHERE "category" <> 'CERTIFICATION';
UPDATE "CvEntry" SET "note" = "location", "location" = NULL
WHERE "where" IN ('Rutgers University · Magna Cum Laude', '#ChangeMakers Summit · Wells Fargo');
UPDATE "CvEntry" SET "location" = "organization", "organization" = NULL
WHERE "where" = 'Elizabeth, NJ';

UPDATE "Endorsement" SET
	"company" = substr("role", strpos("role", ' · ') + 3),
	"role" = split_part("role", ' · ', 1)
WHERE strpos("role", ' · ') > 0;
