# Rollback

The site as it was before the Astro migration (Next.js 15, static export) is saved twice:

| Backup                       | Where                                                                         |
| ---------------------------- | ----------------------------------------------------------------------------- |
| Git tag                      | `pre-astro-migration-20261114` (also the branch `backup/pre-astro-migration`) |
| Zip of every tracked file    | `../backups/maplibre-org-pre-astro-20261114.zip` (outside the repo)           |
| Built site from that version | `../backups/baseline-out/` (the `out/` folder, for comparison)                |

## One command (git)

```bash
git checkout pre-astro-migration-20261114 && npm ci && npm run check
```

This leaves you on a detached HEAD at the pre-migration code. To keep working from there:

```bash
git switch -c restore-from-backup pre-astro-migration-20261114
```

To make `main` match the backup again without rewriting history:

```bash
git switch main && git restore --source=pre-astro-migration-20261114 --staged --worktree . && git commit -m "Restore the pre-migration site"
```

## From the zip (no git needed)

```bash
mkdir ../maplibre-org-restored && cd ../maplibre-org-restored
unzip ../backups/maplibre-org-pre-astro-20261114.zip
npm ci
npm run check
```

## Tested

On 2026-11-14 the zip was unpacked into an empty folder, then `npm ci` and `npm run check` were run there:

- the type check, lint and build passed;
- 216 of 216 tests passed;
- the link checker reported "Checked 407 pages. No broken links, anchors or assets."

That build is kept as `../backups/baseline-out/`.
