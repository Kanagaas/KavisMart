# KavisMart Automation Command Center

This repository's automation command library is maintained as project documentation.

## Safe project workflow
1. Inspect the current project and branch before making changes.
2. Create a feature or repair branch; do not commit directly to main.
3. Run static smoke checks and review diffs.
4. Keep secrets out of browser configuration and source control.
5. Test deployments on a staging URL before promoting to production.

## Useful audit command
Run the repository smoke checker from the repository root:

```bash
node scripts/kavismart-smoke-check.js
```

This checker validates expected project files and browser configuration patterns. It is not a live service, database, RLS, or browser integration test.
