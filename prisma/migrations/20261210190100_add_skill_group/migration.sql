-- CreateEnum
CREATE TYPE "SkillGroup" AS ENUM ('FRONTEND', 'AI', 'BACKEND', 'PLATFORM');

-- AlterTable
ALTER TABLE "Skill" ADD COLUMN "group" "SkillGroup";

-- Backfill existing skills by exact label. Labels that no longer exist match nothing.
UPDATE "Skill" SET "group" = 'FRONTEND' WHERE "kind" = 'SKILL' AND "label" IN (
  'React · Next.js', 'TypeScript', 'Design Tokens · Component Libraries', 'Radix UI · shadcn/ui',
  'Tailwind · Sass', 'Framer Motion', 'Storybook', 'Figma', 'Microfrontends', 'Web Accessibility (WCAG)'
);
UPDATE "Skill" SET "group" = 'AI' WHERE "kind" = 'SKILL' AND "label" IN (
  'Agents · LLM UX', 'Context Engineering', 'Multi-agent Orchestration', 'Model Context Protocol (MCP)',
  'Agent Observability', 'Token-Cost Optimization', 'Claude Code'
);
UPDATE "Skill" SET "group" = 'BACKEND' WHERE "kind" = 'SKILL' AND "label" IN (
  'Node · Python', 'Postgres · Supabase', 'Prisma · tRPC', 'GraphQL', 'Zod', 'Pandas · NumPy',
  'Matplotlib', 'SQLite'
);
UPDATE "Skill" SET "group" = 'PLATFORM' WHERE "kind" = 'SKILL' AND "label" IN (
  'Platform engineering', 'CI / CD', 'Nx · Module Federation', 'Vite · Webpack', 'Biome · ESLint',
  'Docker', 'Vercel', 'Playwright · Vitest', 'Jest · Cypress'
);
