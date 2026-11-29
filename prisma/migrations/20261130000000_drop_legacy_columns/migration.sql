-- DropIndex
DROP INDEX "CaseStudy_featured_idx";

-- AlterTable
ALTER TABLE "CaseStudy" DROP COLUMN "num",
DROP COLUMN "year",
DROP COLUMN "titleEm",
DROP COLUMN "titleSuffix",
DROP COLUMN "org",
DROP COLUMN "stats",
DROP COLUMN "featured";

-- AlterTable
ALTER TABLE "CvEntry" DROP COLUMN "years",
DROP COLUMN "where";
