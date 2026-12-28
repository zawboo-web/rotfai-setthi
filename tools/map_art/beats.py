# หาจังหวะของเพลงพื้นหลังแต่ละเพลง แล้วพิมพ์ค่า BEATS สำหรับ index.html (ต้องมี numpy และ ffmpeg)
# เปลี่ยนไฟล์เพลงแล้วให้แก้ความเร็วโดยประมาณ (BPM) ใน T แล้วรันใหม่
import pathlib,subprocess
import numpy as np
R=str(pathlib.Path(__file__).resolve().parents[2])+"/"
T=dict(main=("bgm.mp3",94.65),title=("music/title.mp3",93.33),ghost=("music/ghost.mp3",100),last=("music/lastmonths.mp3",152.1),ending=("music/ending.mp3",71.1))
sr=11025;hop=128;N=512
def onset(p):
    y=np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",R+p,"-ac","1","-ar",str(sr),"-f","f32le","-"],capture_output=True).stdout,np.float32)
    n=(len(y)-N)//hop;w=np.hanning(N).astype(np.float32);S=[]
    for a in range(0,n,4096): S.append(np.log1p(50*np.abs(np.fft.rfft(y[np.arange(a,min(n,a+4096))[:,None]*hop+np.arange(N)]*w,axis=1))).astype(np.float32))
    d=np.maximum(0,np.diff(np.vstack(S),axis=0,prepend=S[0][:1])); f=lambda x:(lambda z:z/z.std())(x-np.convolve(x,np.ones(86)/86,'same'))
    return len(y)/sr,f(d.mean(1)),f(d[:,:7].mean(1))
def track(o,per,tight):
    g=np.convolve(o,np.exp(-.5*(np.arange(-4,5)/1.6)**2),'same');n=len(g);C=np.zeros(n);B=-np.ones(n,int)
    lag=np.arange(int(per*.6),int(per*1.6));pen=-tight*np.log(lag/per)**2
    for i in range(n):
        j=i-lag;m=j>=0
        if m.any():
            v=C[j[m]]+pen[m];q=v.argmax()
            if v[q]>0 or i>per*2: C[i]=g[i]+v[q];B[i]=j[m][q];continue
        C[i]=g[i]
    i=n-int(per)+C[-int(per):].argmax();b=[]
    while i>=0: b.append(i);i=B[i]
    return np.array(b[::-1])
D="0123456789abcdefghijklmnopqrstuvwxyz"
for k,(p,bpm) in T.items():
    dur,o,lo=onset(p);fr=sr/hop;b=track(o+lo,60/bpm*fr,120)
    c=[round((j*hop+N/2)/sr*100) for j in b];d=[c[0]]+[y-x for x,y in zip(c,c[1:])]
    print(k+':"'+"".join(D[v//36]+D[v%36] for v in d)+'",')
