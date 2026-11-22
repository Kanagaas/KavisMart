#!/usr/bin/env bash
set -e
echo "Review only. This helper does not push or deploy."
git status --short --branch
git diff --stat
git diff
read -r -p "Create a local commit of reviewed changes? (y/N) " answer
if [[ "$answer" == "y" || "$answer" == "Y" ]]; then
 read -r -p "Commit message: " msg
 git add -A
 git commit -m "${msg:-Reviewed KavisMart changes}"
else echo "No commit made."; fi
