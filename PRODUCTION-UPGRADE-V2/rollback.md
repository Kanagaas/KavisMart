# Rollback guidance

This audit package is isolated on `production-audit-v2`; it does not change main or live configuration.

## Package rollback
- Do not merge the branch if the package is unwanted.
- Delete the branch after review, or close any pull request without merging.
- This package contains diagnostics and documentation only; it has no production side effects.

## Future code changes
- Keep upgrades in a separate branch and review the diff before merging.
- Roll back application code through a reviewed revert commit or deployment of the last known-good commit.
- Avoid rollback-by-manual-editing when a commit revert is available.

## Database changes
- Never assume a schema migration is reversible.
- Export/backup and test restore before migration.
- Prepare a reviewed down-migration or forward-fix before applying a migration.
- Do not drop, truncate, or reset production tables to resolve an error.
- Use the Supabase dashboard and controlled maintenance window for production changes.

## DNS/payment rollback
- No DNS or payment changes are included in this audit package.
- Record previous DNS records and payment configuration before future changes.
