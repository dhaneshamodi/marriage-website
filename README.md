# Two Souls, One Journey

Manan & Dhanesha · 22 February 2027 · Grand Qaraar Banquet

A Next.js App Router project using TypeScript and Tailwind CSS. The first screen reads local preview data. No credentials are needed.

## Start in VS Code

On the original Ubuntu workstation run `./scripts/project run dev` from the project root. Open http://localhost:3000. Stop with Ctrl+C. The launcher picks the ignored local Node 22 copy when present. That copy depends on the absolute workspace path and is specific to this older system. Use a supported modern Linux environment for a fresh checkout.

On a fresh checkout with nvm installed run

```sh
nvm use
npm ci
npm run dev
```

Install Node 22 with `nvm install 22` if needed. Use npm consistently and commit package-lock.json. On the original workstation replace npm with ./scripts/project in commands.

## Where to work

| Path | Purpose |
| --- | --- |
| src/app/layout.tsx | Root HTML and search engine metadata |
| src/app/page.tsx | Public landing page and ceremony schedule |
| src/app/globals.css | Tailwind import and shared visual rules |
| src/components | Reusable presentation elements |
| src/modules/wedding/preview.json | Local fixture with public sample content |
| PRD.md | Product scope and release checks |
| ARCHITECTURE.md | Deployment and service boundaries |
| DATABASE_DESIGN.md | Draft and publication rules |
| API_DESIGN.md | Proposed HTTP contract |
| AGENTS.md | Instructions for Codex in this workspace |

## Development loop

Run `npm run check` for lint and strict types, then `npm run build` for production compilation. Check the page on a narrow phone and desktop. Review `git status` before committing.

Suggested next slice is a tested countdown in Asia/Kolkata with date-only, timed, wedding-day and memories states. Then add the published wedding read service, owner authentication, draft editing and direct S3 uploads. Add src/app/api/v1 and src/app/admin when those features exist.

Before implementing the cinematic venue hero, optional music and featured photos, reconcile those newer design choices with the four planning documents. The placeholder uses CSS and an original SVG. Confirm media visibility before publishing. Search engine exclusion does not restrict access.
