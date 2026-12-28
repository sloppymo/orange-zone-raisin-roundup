#!/usr/bin/env python3
"""Rebuild review-only bundles from local source. Never overwrites game assets."""
import hashlib, os, pathlib, subprocess
HERE=pathlib.Path(__file__).resolve().parent
GAME=HERE.parent
env={**os.environ,"PYTHONDONTWRITEBYTECODE":"1"}
subprocess.run(["python3","tools/build.py"],cwd=HERE/"characters",env=env,check=True)
raw=(HERE/"characters/dist/oz-art.js").read_text()
accepted=(GAME/"assets/oz-art.js").read_text()
# Preserve the game's original accepted sound block exactly, as in Claudette's handoff.
new=raw.split(',"sfx":',1)[0]+',"sfx":'+accepted.split(',"sfx":',1)[1].split('\n')[0]+'\n'
out=HERE/"characters/dist/oz-art-with-sounds.js"
out.write_text(new)
subprocess.run(["python3","build.py"],cwd=HERE/"scenery",env=env,check=True)
for label, path, target in (
  ("characters",out,GAME/"assets/oz-art.js"),
  ("scenery",HERE/"scenery/dist/oz-scenery.js",GAME/"assets/oz-scenery.js"),
):
    b=path.read_bytes()
    print(label,hashlib.sha256(b).hexdigest(),"EXACT" if b==target.read_bytes() else "DIFFERENT (review before use)")
