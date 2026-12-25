# Hoops Coach

A parent-operated, iPhone-friendly basketball coaching web app for a young player, covering all-around basketball fundamentals.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

_Populate as you build — short repo map plus pointers to the source-of-truth file for DB schema, API contracts, theme files, etc._

## Architecture decisions

- Keep the app parent-operated and local-first: footage is not stored on the server. Silent compressed video segments and a marked reference picture go to Gemini; observations, reference pictures and notes go to OpenAI for the final report. Photos use OpenAI. Do not imply AI providers have zero retention.
- Reports and practice history belong to the browser, not a shared account. Do not add a public media gallery.
- Video reviews use consecutive video segments, not a still-frame fallback. Model temporal sampling and compression still limit fast-motion accuracy. No continuous live analysis, audio, precise biomechanical measurement, or medical advice.

## Product

The user requested all-around basketball coaching tailored to age 9: shooting, dribbling, passing, footwork, and defense. Support photo/video uploads and iPhone camera clips, encouraging corrections, and short practice drills.

## User preferences

The app must work on an iPhone. Build a responsive website rather than a native mobile binary for this version.

After every upload, ask the parent which kid to coach before analysis. Do not assume the subject is the only child, the ball handler, or a child selected in a previous upload.

The user wants actual video analysis and memory for the same player, highlighting/counting repeated coaching feedback. Player identity is explicitly selected by the parent, never inferred from faces. Counts mean distinct saved reviews with a similar coaching correction, not individual mistakes.

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
