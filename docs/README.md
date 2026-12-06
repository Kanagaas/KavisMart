# Documentation Index

This directory contains operational, deployment, quality and maintenance documentation for the KavisMart web platform.

## Source layout
- apps/automation/ — automation interface and admin/reset pages.
- apps/market/ — marketplace Pages output.
- apps/planner-factory/ — planner factory application.
- apps/studio/ — creator studio Pages output.
- functions/ — Cloudflare Pages API and download handlers.
- supabase/ — migrations, edge functions, security notes and SQL tests.
- scripts/ — smoke checks and API validation scripts.
- tools/ — standalone browser utilities.

## Legacy documentation
Root-level audit, checklist, setup and deployment Markdown files remain at their existing paths for backward compatibility. Relocate them only after checking links and automation references.

## Deployment safety
Keep the root website and existing Pages output paths unchanged. Do not move deployed HTML, _headers, service-worker, Functions, or Supabase migration files without a separate compatibility review.