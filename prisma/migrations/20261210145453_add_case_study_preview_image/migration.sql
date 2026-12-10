-- AlterTable
ALTER TABLE "CaseStudy" ADD COLUMN     "previewImageAlt" TEXT,
ADD COLUMN     "previewImageUrl" TEXT;

-- Starting data for the two projects with a live site. Guarded so a re-run
-- or an admin edit already in the database is never overwritten.
UPDATE "CaseStudy" SET "url" = 'https://accountabuddy-peach.vercel.app' WHERE "id" = 'accountabuddy' AND "url" IS NULL;
UPDATE "CaseStudy" SET "previewImageUrl" = '/projects/accountabuddy.png' WHERE "id" = 'accountabuddy' AND "previewImageUrl" IS NULL;
UPDATE "CaseStudy" SET "url" = 'https://grooveexchange.netlify.app' WHERE "id" = 'groove-exchange' AND "url" IS NULL;
UPDATE "CaseStudy" SET "previewImageUrl" = '/projects/groove-exchange.png' WHERE "id" = 'groove-exchange' AND "previewImageUrl" IS NULL;
