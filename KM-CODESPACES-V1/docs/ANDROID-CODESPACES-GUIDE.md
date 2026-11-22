# Android Codespaces Guide

1. Open the repository on GitHub in Chrome.
2. Switch to branch `km-codespaces-automation-v1`.
3. Tap Code > Codespaces > Create codespace on this branch (if available).
4. Wait for the editor to load; open Terminal.
5. Run `bash KM-CODESPACES-V1/scripts/km-audit.sh` from repository root.
6. Review the audit output under `KM-CODESPACES-V1/reports/`.
7. Paste an audit prompt from `KM-CODESPACES-V1/commands/KAVISMART-CODESPACES-PROMPTS.md` into your AI coding assistant.
8. Review every diff. Commit only reviewed changes.

Do not merge this branch or deploy from it until you explicitly approve.
