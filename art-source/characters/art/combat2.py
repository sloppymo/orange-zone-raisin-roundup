"""Combat 2 (Fable). Clyde's one-two: a quick jab that ends with the big hand cocked, then a committed haymaker.

Rules kept from combat.py
 - Damage lands on tick 0, so frame 0 of every strike is still the contact picture. The overhand contact is the accepted one;
   the first haymaker gets a new, wider hook in place of the crouched cross, so it cannot be mistaken for the jab.
 - The core moves Clyde for real during the haymaker (2,2,1,1 px on ticks 1-4). Nothing here shifts a sprite to fake it.
 - Three inks per layer; coordinates are offsets from the sole, right-facing.
"""
from choreography import B,b,boxer,parts,wideLeg,squat
import combat
from combat import B_LEAN,B_REAR,B_LUNGE,B_FOLLOW

# The right hand drawn back past the ear, elbow high: the haymaker is loaded.
COCK="""
.sss....
sssss...
ssssrr..
.kkrrrr.
...rrkrr
....rrrr
"""
# Lead hand up in front of the beard while the other is cocked.
LEAD="""
....ss.
rrr.sss
rkrrsss
rrrrrk.
.krrr..
"""
def cocked(bob):
    return [(wideLeg,-8,-7),(COCK,-15,-21+bob),(b.BODY,-11,-17+bob),(b.HEAD,-6,-24+bob),(LEAD,3,-18+bob)]
B.add('cocked',[(cocked(1),16),(cocked(2),16)],loop=True,cell=(56,40),anchor=(20,39))

# Both light punches now snap back into the cocked stance instead of an open guard.
for st in ('attack','attack-body'):
    f=B.states[st]['frames']
    f[2]=(cocked(1),4)

# Haymakers are longer than the jab: contact, drive through, a heavy finish, then the guard comes back up.
# The contact picture is still frame 0 on tick 0. The extra time is all follow-through, which is when he is open.
guard_up=boxer(wideLeg,b.ARM_WALK2,3,-14,0,2)
# First haymaker: a wide hook off the cocked hand. Whole body behind it, front knee bent, fist a third bigger than the jab's
# and three pixels further out. It then carries up and through into the accepted rising-cross pictures.
HOOK="""
..rrrrrrr........
rrrrkrrrrrrsssss.
rrkrrrrkrrsssssss
.rrrrrrrrksssssss
...kkkkkk.ksssss.
"""
hook=[(B_LUNGE,-9,-7),(B_LEAN,-7,-15),(B_REAR,-12,-13),(b.HEAD,-4,-22),(HOOK,4,-19)]
f=B.states['attack2']['frames']
B.states['attack2']['frames']=[(hook,4),(f[1][0],4),(f[2][0],5),(guard_up,6)]
B.states['attack2'].update(cell=(56,40),anchor=(20,39))
# Second haymaker: the accepted overhand, unchanged on contact, held longer on the way down.
f=B.states['attack2-over']['frames']
B.states['attack2-over']['frames']=[(f[0][0],4),(f[1][0],5),(f[2][0],7),(guard_up,5)]
