"""Generate eight short, deterministic arcade sound effects at the mixer rate."""
import math
from pathlib import Path
from random import Random
import struct
import wave

rate = 44100
rng = Random(901)


def render(name, length, layers):
    samples = [0.] * round(rate*length)
    for start, duration, low, high, gain, noise in layers:
        phase = 0
        smoothed = 0
        for i in range(round(rate*duration)):
            t = i / (rate*duration)
            idx = i + round(rate*start)
            if idx >= len(samples):
                break
            phase += math.tau * (low + (high-low)*t) / rate
            smoothed = .64*smoothed + .36*rng.uniform(-1, 1)
            tone = math.sin(phase) + .16*math.sin(phase*2)
            env = min(i/100, 1)*(1-t)**2
            samples[idx] += gain*env*((1-noise)*tone + noise*smoothed)
    with wave.open(str(Path('web/audio') / (name+'.wav')), 'wb') as out:
        out.setparams((1, 2, rate, 0, 'NONE', 'not compressed'))
        out.writeframes(b''.join(struct.pack('<h', round(math.tanh(v)*29000)) for v in samples))


# Initial time, duration, frequency sweep, gain and noise mix.
render('wing', .112, [(0,.085,410,920,.32,.1),(.018,.094,320,180,.17,.63)])
render('point', .26, [(0,.22,162,61,.89,.06),(.01,.175,328,127,.43,.02),(.012,.075,885,1360,.22,0)])
render('bite', .16, [(0,.138,196,82,.72,.09),(0,.042,982,448,.54,.46),(.023,.042,580,220,.31,.3)])
render('hit', .235, [(0,.17,240,43,.9,.35),(0,.21,150,40,.45,.92),(.03,.09,740,270,.22,.39),
                     (.09,.115,350,720,.26,.05)])
render('die', .42, [(0,.28,536,74,.38,.08),(.28,.118,564,1080,.26,.04)])
render('swoosh', .18, [(0,.17,180,260,.42,.89),(.036,.13,294,581,.24,.21)])

# A thicker pulse and sharper clack once the run reaches its first wax seal.
render('rush', .32, [(0,.29,171,53,1.05,.04),(.012,.19,361,110,.52,.03),
                     (.013,.08,885,1420,.25,0),(.088,.18,116,56,.52,.01)])
render('snap', .215, [(0,.195,212,69,.95,.09),(0,.042,1130,448,.69,.4),
                      (.023,.075,605,181,.46,.27),(.051,.15,142,62,.37,.04)])
