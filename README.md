# Nicholas Rios - Portfolio

The source for [nrios.dev](https://nrios.dev). Content lives in Postgres, not
in code. The admin edits it at `/admin`, and changes show up without a
redeploy. Built with Next.js 15, React 19, Prisma, and NextAuth v5.

## Features

- **Home**: hero, skills grid, languages, globe, and recommendations.
- **About**: bio and CV.
- **Projects**: case studies with an optional highlight figure.
- **Writing**: Markdown articles and links to posts elsewhere, filterable by tag.
- **Resume**: a dialog on `/about` (`/resume` redirects there) with a PDF download.
- **Admin**: login-gated editing for all of the above.
- **Site basics**: themes, SEO metadata, JSON-LD, sitemap.

## Quick start

You need Node.js 24 (see `.nvmrc`) and Docker or Podman.

```bash
git clone https://github.com/RiosNicholas/portfolio-website.git
cd portfolio-website
cp .env.example .env
npm run db:start
npm install
```

`npm run db:start` reads `DATABASE_URL` from `.env`, so run it after the copy.
It offers to replace the example password with a random one.

Fill in these values in `.env`:

- `AUTH_SECRET`: run `openssl rand -base64 32` and paste the output.
- `ADMIN_USERNAME`: any non-empty name.
- `ADMIN_PASSWORD_HASH`: run `npm run auth:hash`, type a password, and paste
  the printed `scrypt:...` value. The plaintext password never goes in `.env`.

Create the tables and load the sample content:

```bash
npm run db:migrate:deploy
npm run db:seed
```

Run the seed once, on an empty database. It deletes and recreates CV entries,
skills, and endorsements, and overwrites the seeded case studies, languages,
and profile. Re-running it wipes admin edits to all of them.

Start the dev server with `npm run dev`. Sign in at
<http://localhost:3000/auth/login> with `ADMIN_USERNAME` and the password you
hashed. `npm run dev` and `npm run build` check every variable in `src/env.js`.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with Turbopack on port 3000 |
| `npm run build` | Production build. Needs all required env vars |
| `npm start` | Serve the build. Needs `AUTH_TRUST_HOST=true` or sign-in fails |
| `npm run preview` | Build, then serve the build |
| `npm run lint` | Run `lint:code` (Biome) and `lint:prose` (Vale). `lint:fix` fixes code issues. Run `vale sync` once after installing Vale |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit tests. See Testing for e2e |
| `npm run verify` | Lint, typecheck, and unit tests. The same checks CI runs first |
| `npm run db:start` | Start the local Postgres container |
| `npm run db:migrate:deploy` | Apply committed migrations |
| `npm run db:migrate:dev` | Create and apply a migration from schema changes |
| `npm run db:seed` | Load the sample content. Empty databases only |
| `npm run auth:hash` | Hash an admin password for `ADMIN_PASSWORD_HASH` |

## Project layout

- `src/app/` routes, `src/components/` UI, `src/server/` tRPC, data, and auth.
- `prisma/` schema, migrations, and `seed.ts`. `e2e/` Playwright tests.
- `DESIGN.md` covers the visual system. `GLOSSARY.md` defines domain terms.

## Content & admin

Each admin section edits one kind of content, read through `src/server/data/`.

| Admin section | Shows up on |
| --- | --- |
| `/admin/profile` | Intro, summary, status, location, and the intro line on each page |
| `/admin/projects` | Projects page |
| `/admin/endorsements` | Recommendations on the home page |
| `/admin/cv` | Experience, education, activities, awards, and certifications on About |
| `/admin/skills` | Skills and favorite tools on the home page |
| `/admin/languages` | Languages on the home page |
| `/admin/articles` | Articles on the Writing page |
| `/admin/mentions` | Links to work on other sites, on the Writing page |

Every admin write calls `revalidateTag()` for the affected tag, so the next
request shows the change.

The admin is one fixed identity, checked against `ADMIN_USERNAME` and the
scrypt hash in `ADMIN_PASSWORD_HASH`. Access is enforced in
`src/app/admin/layout.tsx` and in `adminProcedure` (`src/server/api/trpc.ts`).

Nav links, profile URLs, `siteUrl`, and structured data live in code, in
`src/lib/site-links.ts` and `src/lib/structured-data.ts`.

## Testing

`npm test` needs no database. `npm run test:e2e` runs the Playwright tests in
`e2e/` against `next start`, so first:

- Run `npm run build` against a seeded database, and run
  `npx playwright install chromium` once.
- Set `AUTH_TRUST_HOST=true`, `ADMIN_USERNAME`, and `E2E_ADMIN_PASSWORD`, the
  plaintext for `ADMIN_PASSWORD_HASH`. The run fails at startup if one is unset.
- Stop `npm run dev`. Outside CI, Playwright reuses any server already on port
  3000, so the tests would hit dev instead of the build.

`.github/workflows/ci.yml` runs `verify` (lint, typecheck,
tests), then migrations, seed, build, and e2e on every pull request and push to `main`.

## Deploying

The site runs on Vercel with a Neon Postgres database, connected through the
Vercel Marketplace integration. Set these variables in the Vercel project. All
are required at build time.

### Environment variables

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Neon's `DATABASE_URL` (pooled) |
| `DIRECT_URL` | Neon's `DATABASE_URL_UNPOOLED` (direct) |
| `AUTH_SECRET` | A random string from `openssl rand -base64 32` |
| `ADMIN_USERNAME` | The admin username |
| `ADMIN_PASSWORD_HASH` | Output of `npm run auth:hash`, for a password that differs from your local one |
| `ADMIN_SESSION_EPOCH` | Optional. Change the value and redeploy to sign out every admin session |

The integration sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED` for you. Map
`DIRECT_URL` to the unpooled value by hand, as shown above. Migrations use
`DIRECT_URL`. The app uses `DATABASE_URL`.

### What the build does

`vercel-build` runs `scripts/vercel-build.sh` instead of `build`, then
`next build`. Its behavior depends on the Vercel environment:

- **Production**: runs `prisma migrate deploy`, then
  `scripts/seed-if-empty.ts`. The seed step fills only tables that are still
  empty, so it never overwrites admin edits.
- **Preview**: runs migrations against the preview's own Neon branch, only
  when `DATABASE_URL_UNPOOLED` is on a different host than `DIRECT_URL`.
  Otherwise it skips them. Previews never seed.

### Domain

`siteUrl` in `src/lib/site-links.ts` (`https://nrios.dev`) sets canonical URLs,
Open Graph metadata, `robots.txt`, and `sitemap.xml`.
