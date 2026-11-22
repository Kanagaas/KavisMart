#!/usr/bin/env python3
from pathlib import Path
root=Path(".")
ignore={".git","node_modules"}
files=[p for p in root.rglob("*") if p.is_file() and not any(x in ignore for x in p.parts)]
print(f"Files: {len(files)}")
for p in sorted(files)[:500]:
 print(p)
