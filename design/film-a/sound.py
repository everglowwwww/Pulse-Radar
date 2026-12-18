"""PulseRadar / One glance. An original 16- or 18-second stereo cue, no audio samples."""
import os
from pathlib import Path
import wave
import numpy as np

sr=48000
studio=os.getenv("PR_STUDIO")=="1"
extra=2 if studio else 0
length=(16+extra)*sr
rng=np.random.default_rng(1436)
tau=2*np.pi
dry=np.zeros((length,2))
send=np.zeros_like(dry)
def time(d):
    return np.arange(round(d*sr))/sr
def env(t,attack,release):
    return np.minimum(t/attack,1.)**1.2*np.minimum(np.maximum((t[-1]-t)/release,0.),1.)**1.3
def osc(t,f,phase=0):
    return np.sin(tau*f*t+phase)
def noise(t,lo,hi):
    f=np.fft.rfftfreq(t.size,1/sr)
    spec=np.fft.rfft(rng.normal(size=t.size))
    result=np.fft.irfft(spec*(1-np.exp(-(f/lo)**4))*np.exp(-(f/hi)**4),n=len(t))
    return result/(np.std(result)+1e-9)
def put(at,x,pan=0.,wet=.15):
    # The studio cut inserts one bar after the confirmation click.
    at+=offset
    a=round(at*sr)
    angle=(np.asarray(pan)+1)*np.pi/4
    lr=np.column_stack((x*np.cos(angle),x*np.sin(angle)))
    idx=(np.arange(len(x))+a)%length
    dry[idx]+=lr
    send[idx]+=lr*wet
def key(n):
    return 440*2**((n-69)/12)
def piano(at,midi,amp,dur=1.3,pan=0.,tail=1.):
    t=time(dur);f=key(midi)
    x=osc(t,f,.1*np.exp(-60*t))+.39*osc(t,f*2.002)*np.exp(-6*t)+.158*osc(t,f*3.007)*np.exp(-10*t)
    x+=.06*noise(t,330,2200)*np.exp(-115*t)
    put(at,x*amp*env(t,.009,dur*.27)*np.exp(-3.7*t/tail),pan,.4)
def motor(at,midi,amp,dur):
    t=time(dur)
    f=key(midi)
    x=osc(t,f)+.37*osc(t,f*2.002)*np.exp(-1.4*t)+.125*osc(t,3*f)*np.exp(-5*t)
    x*=1+.08*np.cos(t*tau*4)
    put(at,amp*x*env(t,.057,.20)*np.exp(-.74*t),0,.08)
def beat(at,amp):
    t=time(.46)
    x=np.sin(tau*(50*t+112*(1-np.exp(-32*t))/32))
    x+=.2*osc(t,102)*np.exp(-28*t)+.08*noise(t,400,2800)*np.exp(-100*t)
    put(at,x*amp*np.exp(-10*t)*env(t,.003,.03),0,.1)
def tap(at,amp=.06,pan=0,pitch=1.0):
    # Downstroke followed by the softer return of the switch.
    for dt,vol,hz in [(0,1.,1.),(.040,.52,1.16)]:
        t=time(.094)
        x=noise(t,730,6600)*np.exp(-445*t)*.74+noise(t,110,1550)*np.exp(-105*t)*.59
        x+=osc(t,442*hz*pitch)*np.exp(-125*t)*.99+osc(t,2210*hz*pitch)*np.exp(-220*t)*.25
        put(at+dt,amp*vol*x*env(t,.00065,.008),pan,.2)
def passby(at,pre,post,amp,band,pan):
    t=time(pre+post);dt=t-pre
    a=np.where(dt<0,dt/pre,dt/post)
    mod=np.exp(-4.7*a*a)*env(t,.02,.045)
    airy=noise(t,band*.24,band)*.65+noise(t,band*.11,band*.41)
    x=airy*(.45+.20*osc(t,1.13))+.52*np.sin(tau*band*(.25*t-.035*t*t))
    put(at-pre,x*mod*amp,pan*np.sin(np.pi*.5*a),.34)
def friction(at,duration,amp,pan):
    t=time(duration)
    texture=.38+noise(t,7,63)*.136+.24*np.sin(11*t)**2
    x=noise(t,1600,8300)*.35+noise(t,340,2050)*.6
    put(at,x*amp*env(t,.085,.11)*texture,np.linspace(-pan,pan,len(t)),.2)
# Two-second bars. The tails wrap onto the downbeat for looping.
offset=0
chords=[(0,[50,57,64,65]),(2,[46,53,57,62]),(4,[53,57,60,67]),(6,[48,55,62,64]),(8,[50,57,64,69]),(10,[46,53,57,62]),(12,[53,60,65,69]),(14,[48,55,62,67])]
if studio:
    chords.insert(2,(4,[48,55,62,67]))
for jbar,(start,chord) in enumerate(chords):
    offset=extra if jbar>=3 else 0
    t=time(3.25)
    for j,note in enumerate(chord):
        f=key(note)
        a=(.028 if start in (4,10,12) else .040)*[1,.7,.57,.46][j]
        for sign in (-1,1):
            vibrato=.24*np.sin(t*2.15+note)
            sound=osc(t,f+sign*.35,vibrato)+.16*osc(t,f*2+.22,vibrato)
            put(start-.43,a*sound*env(t,.76,1.29)*(.94+.06*np.sin(t*tau*2)),sign*.64,.32)
    motor(start,chord[0]-12,.14 if start in (0,6,8,14) else .088,1.87)
for at,gain in [(0,.285),(1.48,.14),(2.01,.235),(2.76,.12),(3.62,.18),(4,.135),(5.5,.081),(6.31,.34),(7.32,.24),(7.8,.105),(8.51,.205),(9.56,.12),(11.49,.104),(12.99,.145),(14.69,.29),(15.5,.125)]:
    offset=extra if at>=4 else 0
    beat(at,gain)
for j,(at,note,gain,duration) in enumerate([
    (.04,62,.123,1.15),(.75,69,.103,.94),(1.29,64,.084,1.24),(2,60,.109,1.3),(2.75,65,.072,1),
    (3.5,57,.094,.76),(4.01,69,.124,1.67),(4.77,65,.058,1.26),(5.48,60,.075,1.3),
    (6.32,55,.117,1.42),(6.81,60,.098,1.16),(7.32,64,.113,1.0),(7.69,67,.086,.82),
    (8.08,69,.116,1.1),(8.51,74,.083,1.0),
    (11.25,65,.067,1.38),(11.75,62,.07,.8),(12,60,.084,1.04),(12.99,57,.111,1.49),
    (13.77,65,.082,1.15),(14.7,60,.115,1.06),(15.25,67,.081,.96)]):
    offset=extra if at>=4 else 0
    piano(at,note,gain,1.5*duration,.23*np.sin(j*2.3),duration)
offset=0
# Tiny bearings, detents and metal iris.
for start in (-1.2,1.47):
    for j in range(13):
        t=time(.044)
        f=1450+90*(j%3)
        x=noise(t,2600,8400)*.6+osc(t,f)+osc(t,405)*.6
        put(start+.023*j+.00095*j*j,x*(.021+.031*np.sin(j*.26))*np.exp(-212*t)*env(t,.00045,.01),.38-j*.033,.21)
passby(.11,.48,.54,.038,1520,.56)
passby(1.98,.72,.31,.105,775,.67)
passby(1.935,.46,.25,.052,3800,.78)
tap(2.01,.102,.12,.78)
tap(2.474,.083,-.21,.86)
tap(2.678,.092,-.13,1.05)
tap(3.615,.167,.26,.77)
passby(3.925,.21,.48,.045,1300,-.44)
if studio:
    beat(4.0,.117)
    piano(4.04,67,.082,1.6,-.18,1.43)
    piano(4.76,62,.071,1.18,.14,1.17)
    piano(5.51,64,.06,.95,.22,1.1)
    passby(4.025,.20,.30,.064,920,.66)
    tap(4.652,.106,-.51,1.18)
    tap(5.158,.098,-.38,.85)
    friction(5.20,.73,.046,.33)
    tap(5.94,.088,-.18,1.12)
    friction(5.99,.52,.046,.31)
    tap(6.464,.054,-.13,1.21)
    friction(6.67,.89,.034,.28)
else:
    friction(4.03,1.68,.038,.46)
    tap(4.45,.035,-.15,.62)
    tap(4.65,.021,-.08,.91)
offset=extra
# From the tooth of the paper through a bright edge, landing on brushed metal.
passby(6.32,.89,.54,.143,521,.73)
passby(6.31,.48,.45,.060,4500,.8)
t=time(1.55)
put(5.58,.034*np.sin(tau*(116*t+215*t*t)+1.4*osc(t,12))*env(t,.68,.77),np.linspace(-.52,.59,len(t)),.2)
for j in range(19):
    t=time(.07)
    k=j/19
    x=.6*noise(t,1650,5750)+osc(t,761+501*k)
    put(6.34+.065*j,env(t,.001,.01)*x*np.exp(-174*t)*.032*(1-k),-.35+.69*k,.30)
passby(7.32,.38,.26,.049,1530,.55)
t=time(1.26)
put(7.3,env(t,.32,.4)*(.024*noise(t,720,2550)+.023*np.sin(tau*(141*t+118*t*t))),t*.4,.23)
passby(8.51,.32,.51,.052,618,.54)
passby(9.62,.42,.28,.078,1600,-.52)
# One identification sound, layered glass and a soft resonant body.
t=time(1.57)
for i,(note,vol,rate,delay) in enumerate([(86,.161,4.9,0),(81,.139,3.62,.046),(74,.142,4.8,0),(98,.059,10,.004)]):
    hz=key(note)
    x=osc(t,hz,.055*np.exp(-62*t))+.144*osc(t,hz*2.007)*np.exp(-9*t)
    put(9.791+delay,vol*x*env(t,.007,.28)*np.exp(-rate*t),.12+.099*i,.4)
tap(9.789,.059,.29,1.27)
passby(13.15,.26,.29,.036,1850,.55)
tap(13.33,.061,-.12,.68)
friction(13.39,1.16,.044,-.3)
passby(14.715,.52,.53,.118,510,-.8)
passby(14.82,.46,.38,.065,2600,-.73)
# Damped stereo room, early reflections followed by a diffuse tail.
mix=dry.copy()
for i in range(2):
    t=time(1.5)
    ir=noise(t,155,4450)*np.exp(-5.48*t)*env(t,.048,.25)
    ir[:900]=0.
    ir*=.43/np.sqrt(np.sum(ir*ir))
    for delay,level in [(.026,.29),(.059,.23),(.127,.21),(.248,.156),(.373,.085)]:
        ir[round((delay+i*.006)*sr)]+=level
    mix[:,i]+=np.fft.irfft(np.fft.rfft(ir,n=length)*np.fft.rfft(send[:,i]+send[:,1-i]*.44))
# Leave a pocket of quiet just before the single alert.
u=time(16+extra)
mix*=1.-.46*np.exp(-((u-(9.34+extra))/.29)**2)[:,None]
mix-=mix.mean(axis=0)
mix=np.tanh(1.29*mix)
mix*=.816/np.max(abs(mix))
with wave.open(str(Path('build/film-b/stereo.wav' if studio else 'build/film-a/stereo.wav')),'wb') as w:
    w.setparams((2,2,sr,0,'NONE',''))
    w.writeframes((mix*32767).astype('<i2').tobytes())
print('Stereo peak and RMS (dBFS)',20*np.log10([abs(mix).max(),np.sqrt((mix*mix).mean())]))
