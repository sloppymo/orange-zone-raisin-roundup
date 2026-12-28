import sys; sys.path[:0]=['tools','art']
from pix import *; import importlib
names=sys.argv[1].split(',');S='/tmp/claude-1000/s/740153259537/scratchpad/'
acts=[getattr(importlib.import_module(n),n) for n in names]
bg={'k':(0,0,0),'s':NES['0C'],'b':NES['06']}
contact(acts,S+'prev.png',int(sys.argv[2]) if len(sys.argv)>2 else 8,[bg[c] for c in (sys.argv[3] if len(sys.argv)>3 else 'k')],int(sys.argv[4]) if len(sys.argv)>4 else 5,only=sys.argv[5].split(',') if len(sys.argv)>5 else None)
