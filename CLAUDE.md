# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Start dev server (Next.js + Turbo)
npm run build        # Production build
npm run preview      # Build, then serve the build
npm run verify       # lint + typecheck + unit tests (run before finishing)
npm run lint         # lint:code (Biome) + lint:prose (Vale)
npm run lint:fix     # Auto-fix Biome lint/format issues
npm run typecheck    # TypeScript type check (no emit)
npm test             # Vitest unit tests, no database needed
npm run test:watch   # Vitest in watch mode
npm run test:e2e     # Playwright tests, setup in README "Testing"

npm run db:start          # Start the local Postgres container (Docker/Podman)
npm run db:push           # Push Prisma schema changes to DB
npm run db:migrate:dev    # Create and apply a migration in dev
npm run db:migrate:deploy # Apply committed migrations
npm run db:seed           # Load sample content (empty DB only)
npm run db:studio         # Open Prisma Studio GUI
npm run auth:hash    # Hash an admin password
```

Unit tests sit next to their source as `src/**/*.test.ts`. Browser tests live in `e2e/`. CI (`.github/workflows/ci.yml`) runs on pull requests and pushes to `main`.

## Architecture

This is a **T3 Stack** portfolio site (Next.js 15 App Router, React 19, tRPC 11, Prisma 6, NextAuth v5, Tailwind v4), deployed on Vercel with Neon Postgres at https://nrios.dev.

### Routing & Pages

Pages live in `src/app/` and follow Next.js App Router conventions. Public routes: `/`, `/about`, `/projects` (`/work` redirects there), `/writing`, `/writing/[slug]`. The resume opens as a dialog on `/about` (`/resume` redirects there). Admin: `/admin/**` (gated) and `/auth/login`.

### Component Hierarchy

```
src/components/
  admin/      # /admin form primitives, login form, session controls
  features/   # Full page sections (HeroSection, BentoGrid, CaseStudy, Endorsements, ContactCta, etc.)
  layout/     # Structural wrappers (SiteNav, SiteFooter, HeroField, JsonLd, SkipToContent)
  theme/      # Light/dark theme toggle
  ui/         # Primitives - shadcn/ui + custom (Globe, Marquee, Reveal, CustomCursor, NumberTicker)
```

Features are composed in pages; layout components provide scaffolding; UI components are stateless primitives.

### Content

Case studies, endorsements, CV entries, skills, languages, articles, mentions and the profile are Prisma models in Postgres, read through `unstable_cache`-wrapped functions in `src/server/data/` and edited via `/admin`. Mutations call `revalidateTag()`. Only low-churn config (nav/profile links, `siteUrl`, JSON-LD) lives in `src/lib/site-links.ts` and `src/lib/structured-data.ts`.

### API Layer

tRPC routers are in `src/server/api/routers/` (one per content model), with shared Zod input schemas in `src/server/api/schemas/`. Procedure types: `publicProcedure`, `protectedProcedure` (requires authenticated session), and `adminProcedure` (requires the admin identity). The tRPC context (`src/server/api/trpc.ts`) injects `db`, `session`, and request headers. Dev mode adds artificial latency (100–500ms) to surface waterfall issues.

### Auth

NextAuth v5 with a Credentials (username/password) provider (`src/server/auth/`), JWT sessions, no adapter. Single hardcoded admin identity (`ADMIN_USER_ID` in `src/server/auth/config.ts`) - password is scrypt-hashed via `src/server/auth/password.ts`. Session data flows into tRPC context via `auth()`.

### Styling

Tailwind CSS v4 via PostCSS. Global styles and CSS variables are in `src/styles/globals.css` using OKLch color tokens. Use the `cn()` utility from `src/lib/utils.ts` (clsx + tailwind-merge) for conditional classes. No CSS Modules.

### Path Alias

`~/` resolves to `src/` - use this for all internal imports.

### Environment Variables

Validated at build time via `src/env.js` (`@t3-oss/env-nextjs`). Required vars: `AUTH_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, `DATABASE_URL`, `DIRECT_URL`. Adding new env vars requires updating `src/env.js`.

### Design System

`DESIGN.md` is the source of truth for tokens, the type scale, motion and component patterns. Components use semantic utilities only (`bg-surface`, `text-ink-muted`, `bg-brand`...), never raw palette classes.

## Code Quality

Biome handles both formatting and linting (not ESLint/Prettier). The `useSortedClasses` rule enforces Tailwind class ordering in `cn()`, `clsx()`, and `cva()` calls. Run `npm run lint:fix` to auto-fix.

- Avoid magic numbers. Use tokens, the Tailwind scale, or one named variable that other values derive from. If a number has to stay, say what it means in a short comment.
- Mobile first. Check every change at phone widths (360-430px), not just desktop.
- Keep it simple. Do what the task needs, no extra abstractions or gold plating.

## Writing Style

Applies to code comments, docs, commit messages and PR descriptions.

- American spelling (color, center, behavior, favorite).
- No em dashes. Use a regular hyphen with spaces (` - `), a comma, or a new sentence.
- Plain and direct. Short sentences, no filler, no buzzwords.
- Never mention AI, Claude or an AI redesign.

## Commits & PRs

- Commits are authored as Nicholas Rios only. Never add a `Co-Authored-By` trailer or any Claude/AI attribution to commit messages or PR descriptions.
- Prefix is one of: `feat`, `fix`, `refactor`, `docs`, `test`, `chore`.
- Subject line: `type: verb + what + why + emoji`, max 72 characters. Starts with a lowercase verb, says what changed and why it matters, ends with a relevant emoji. Example: `fix: resolve cart rounding to stop overcharging users 🐛`.
- Body: a blank line, then 2-4 bullets starting with `-`. Each starts with a lowercase verb and covers what specifically changed, why it was necessary, and any side effects or context worth noting.
- Design changes go on a feature branch and a PR with before/after screenshots. Never commit straight to `main`.
