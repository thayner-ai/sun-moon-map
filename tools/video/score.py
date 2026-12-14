# Original ambient score for the 60 s video, synthesized from scratch (no samples).
# python3 score.py out.wav [duration] [chord change times, comma-separated]
import sys, numpy as np, wave
SR=48000; T=float(sys.argv[2]) if len(sys.argv)>2 else 60.0; n=int(SR*T); t=np.arange(n)/SR
def hz(m): return 440*2**((m-69)/12)
# one chord per scene (MIDI notes), scene start times match anim.html
CH=[[45,52,57,60,64],[41,48,53,57,64],[43,50,55,59,62],[40,47,52,55,59],[41,48,57,60,65],[45,52,57,61,64]]
TIMES=[float(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else [0,8,18,30,44,54]
scenes=[(tt,CH[i%len(CH)]) for i,tt in enumerate(TIMES)]
out=np.zeros(n)
for i,(s,notes) in enumerate(scenes):
    e=scenes[i+1][0] if i+1<len(scenes) else T
    a,b=s-1.5 if s>0 else 0,e+1.5          # 1.5 s crossfades between chords
    env=np.clip((t-a)/3,0,1)*np.clip((b-t)/3,0,1)
    for k,m in enumerate(notes):
        f=hz(m); det=1+0.0015*np.sin(2*np.pi*0.07*t+k)
        v=np.sin(2*np.pi*f*det*t)+0.35*np.sin(2*np.pi*2*f*t+k)+0.15*np.sin(2*np.pi*3*f*t)
        out+=env*v*(0.5 if k==0 else 0.22)
    # soft bass pulse, one per 2 s
    ph=((t-s)%2.0); pulse=np.exp(-ph*2.2)*(t>=s)*(t<e)
    out+=0.5*pulse*np.sin(2*np.pi*hz(notes[0]-12)*t)
    # shimmer chime at each scene change
    if s>0:
        d=t-s; m=d>=0
        out[m]+=0.25*np.exp(-d[m]*1.2)*np.sin(2*np.pi*hz(notes[-1]+12)*d[m])
# gentle slow tremolo + fade in/out, normalize
out*=1+0.08*np.sin(2*np.pi*0.25*t)
out*=np.clip(t/2,0,1)*np.clip((T-t)/3,0,1)
# simple stereo: delayed copy for width
L=out; R=np.concatenate([np.zeros(int(0.012*SR)),out])[:n]
st=np.stack([L,R],1); st=st/np.abs(st).max()*0.6
w=wave.open(sys.argv[1],'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((st*32767).astype(np.int16).tobytes()); w.close()
