#!/usr/bin/env python3
"""Create a review-only GitHub Pages directory from an exact committed revision.
Fails if destination already exists. No GitHub access, publication, or upload.
Only runtime files are exported; public readme excludes internal project/source notes.
"""
import argparse, hashlib, pathlib, subprocess
parser=argparse.ArgumentParser()
parser.add_argument('destination',type=pathlib.Path)
parser.add_argument('--ref',default='HEAD')
args=parser.parse_args()
root=pathlib.Path(__file__).resolve().parents[1]
def git(*x):return subprocess.check_output(['git','-C',str(root),*x])
commit=git('rev-parse',args.ref+'^{commit}').decode().strip()
files=['index.html','src/core.js','src/render.js','src/main.js','src/scenery.js','assets/oz-art.js','assets/oz-scenery.js','assets/palette.json']
dest=args.destination.resolve()
dest.mkdir(parents=True,exist_ok=False)
for f in files:
    target=dest/f
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_bytes(git('show',commit+':'+f))
(dest/'.nojekyll').write_bytes(b'')
(dest/'README.md').write_text("""# Orange Zone: Farmyard Raid

Collect three raisin stashes, defeat the Scalie and reach the exit. Normal is one raid; Endless gets harder each clear.

**Keyboard:** Arrows move/climb/crouch; X/Space jump; Z attack; Up+Z special; Enter start/pause; F fullscreen; M mute.

**Standard controller:** D-pad or left stick; bottom face button jumps; left or top face button attacks; Up+attack special; Start/Options pauses/confirms. If browser audio is blocked, click Enable sound on the title.

**Phone/tablet:** Touch controls appear automatically. D-pad moves/climbs/crouches; B attacks, A jumps, Special uses the hero ability, Start/Pause confirms or pauses. Hold direction while tapping the right-side buttons; landscape is recommended. Use `?touch=0` for a paired controller without touch controls.

Switch living survivors in the pause menu. On Endless clear, Start continues; Down then Start ends the run; Up cancels.

Open index.html locally or serve this directory as a static site. No accounts, external libraries or network services are required.
""")
for f in sorted(p for p in dest.rglob('*') if p.is_file()):
    print(hashlib.sha256(f.read_bytes()).hexdigest(),f.relative_to(dest))
print('Exact source commit:',commit)
