import numpy as np, subprocess, os, glob
from scipy.io import wavfile
S='/tmp/w/fps-asset-kit/sfx/firearm_sfx/Prepared SFX Library/'; R='/home/claude/front/res/'; T='/tmp/w/son/'; os.makedirs(T,exist_ok=True)
def lire(p):
    o=T+'x.wav'; subprocess.run(['ffmpeg','-v','error','-y','-i',p,'-ac','1','-ar','44100','-c:a','pcm_s16le',o],check=True); return wavfile.read(o)[1].astype(np.float32)/32768
def sauver(a,n,br=80):
    a=a/max(1e-4,np.abs(a).max())*.92; wavfile.write(T+n+'.wav',44100,(a*32767).astype(np.int16)); subprocess.run(['ffmpeg','-v','error','-y','-i',T+n+'.wav','-ac','1','-b:a',f'{br}k',R+n+'.mp3'],check=True)
def coups(p,n,d,k=2):
    a=lire(p); e=np.abs(a); pk=e.max(); out=[]; i=0
    while i<len(a) and len(out)<k:
        j=np.argmax(e[i:]>pk*.45)
        if e[i+j]<=pk*.45: break
        j+=i; s=a[max(0,j-120):j+int(d*44100)].copy(); 
        if len(s)>int(.5*44100): f=min(len(s),int(.35*44100)); s[-f:]*=np.linspace(1,0,f)**2; out.append(s)
        i=j+int(max(d,.9)*44100)
    for q,s in enumerate(out): sauver(s,f'{n}{q+1}')
    print(n,len(out))
coups(S+'Tikka/W_29P.wav','garand',1.3); coups(S+'Mosin Nagant/M_21P.wav','kar',1.4); coups(S+'Carl Gustav M45/G_31P.wav','thompson',.8); coups(S+'PPSh/P_30P.wav','mp40',.8)
coups(S+'Savage 10 .300 Blackout/T_17P.wav','savage',1.1); coups(S+'1917/B_24P.wav','m1917',1.4)
coups(S+'1917/B_16P.wav','loin',1.8,2); coups(S+'Carl Gustav M45/G_20P.wav','loinpm',1.1,1)
for m,n in (('Sand','terre'),('Stone','pierre')):
    for q,f in enumerate(sorted(glob.glob('/tmp/w/fps-asset-kit/sfx/footsteps/Fantozzi-footsteps/ogg/Fantozzi-'+m+'*.ogg'))[:6:2] ): sauver(lire(f)[:int(.5*44100)],f'pas_{n}{q+1}',64)
