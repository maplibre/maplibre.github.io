# History

Records kept for reference and not kept up to date. Nothing here is part of the built site, but one file is live test
input: `migration/baseline/pages-before.json`, read by `npm run test:routes`, `npm run test:visual` and
`scripts/screens.mjs`. Don't move or delete it without updating those.

| Folder                             | What it is                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [migration/](migration/)           | The Next.js to Astro migration (November 2026): the task, the stack report, the code review, the plan, the assumptions, the report and the rollback steps (`MIGRATION_ROLLBACK.md`). `baseline/` holds the head, text and Lighthouse captures of the old and new builds; `baseline/pages-before.json` is still read by the route tests (`tests/routes/routes.test.ts`) and by `scripts/screens.mjs` and `scripts/visual.mjs`, so keep it. |
| [colour-refresh/](colour-refresh/) | The colour refresh: the report, its resolved decisions and the before/after screenshot pairs (`pairs/`).                                                                                                                                                                                                                                                                                                                                  |
| [scripts/](scripts/)               | Scripts that are no longer used. They are not wired into `package.json`, and paths inside them are as they were.                                                                                                                                                                                                                                                                                                                          |

File names inside these records refer to where files were when the record was written (for example `baseline/` at the
repo root).
