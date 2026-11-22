#!/usr/bin/env bash
set -u
ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
cd "$ROOT"
OUT="KM-CODESPACES-V1/reports/audit-$(date -u +%Y%m%d-%H%M%S).txt"
mkdir -p KM-CODESPACES-V1/reports
{
 echo "KavisMart Read-only Audit"; date -u; echo "Repository: $ROOT"
 echo "=== Git status ==="; git status --short --branch 2>&1 || true
 echo "=== File inventory (bounded) ==="; find . -type f -not -path './.git/*' -not -path './node_modules/*' | head -300
 echo "=== Potential secret filenames ==="; find . -type f -not -path './.git/*' | grep -Ei '(^|/)(\.env|.*secret.*|.*credential.*|.*private.*key.*)$' || true
 echo "=== Secret-pattern scan (best effort; review hits manually) ==="
 grep -RInE 'sk-[A-Za-z0-9]{20,}|service_role|-----BEGIN (RSA|EC|OPENSSH) PRIVATE KEY-----' --exclude-dir=.git --exclude-dir=node_modules . 2>/dev/null | head -100 || true
 echo "=== TODO/FIXME markers ==="; grep -RInE 'TODO|FIXME|XXX' --exclude-dir=.git --exclude-dir=node_modules . 2>/dev/null | head -100 || true
 echo "=== JavaScript risk markers ==="; grep -RInE 'eval\(|innerHTML|document\.write\(' --include='*.js' --include='*.html' --exclude-dir=.git --exclude-dir=node_modules . 2>/dev/null | head -100 || true
 echo "=== package.json ==="; test -f package.json && cat package.json || echo "No package.json found"
} | tee "$OUT"
echo "Audit saved: $OUT"
