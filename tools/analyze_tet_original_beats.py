
from pathlib import Path
import os,json,subprocess,sys,hashlib
os.environ['OMP_NUM_THREADS']='2';os.environ['OPENBLAS_NUM_THREADS']='2'
import numpy as np
from scipy.signal import butter,sosfiltfilt,find_peaks,correlate
from scipy.ndimage import uniform_filter1d,gaussian_filter1d
root=Path(__file__).resolve().parents[1];folder=root/'exports/tet-nay-co-nhau-original'
writer=Path.home()/'AppData/Local/Programs/Python/Python314/python.exe'
safe=Path.home()/'.codex/skills/safe-utf8-write/scripts/safe_write_file.py'
audio=folder/'audio.m4a';sr=16000;hop=64
y=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(audio),'-ac','1','-ar',str(sr),'-f','f32le','-']),np.float32)
bass=sosfiltfilt(butter(3,[38,180],btype='bandpass',fs=sr,output='sos'),y).astype(np.float32)
env=np.sqrt(np.maximum(0,uniform_filter1d(bass*bass,size=int(sr*.012))[::hop]))
energy=env/max(float(np.percentile(env,96)),1e-8)
novel=np.maximum(0,energy-gaussian_filter1d(energy,.07*sr/hop))
novel/=max(float(np.percentile(novel,98)),1e-8)
rate=sr/hop
acf=correlate(novel,novel,mode='full',method='fft')[len(novel)-1:]
lo,hi=int(rate*60/165),int(rate*60/100)
lag=lo+int(np.argmax(acf[lo:hi]))
a,b,c=acf[lag-1:lag+2];lag+=float(.5*(a-c)/(a-2*b+c))
bpm=60*rate/lag;period=60/bpm
print('ACF',bpm,'period',period,flush=True)
import librosa
tempo,frames=librosa.beat.beat_track(onset_envelope=novel,sr=sr,hop_length=hop,bpm=bpm,tightness=140,trim=False)
times=librosa.frames_to_time(frames,sr=sr,hop_length=hop)
# Refine the beat tracker to local kick attacks, allowing only a small timing correction.
flux=np.maximum(0,np.diff(np.log(np.maximum(env,1e-5)),prepend=np.log(max(env[0],1e-5))))
peaks,_=find_peaks(novel,prominence=.06,distance=int(.20*rate))
beats=[];errors=[]
for t in times:
 near=peaks[np.abs(peaks/rate-t)<.055]
 if len(near):
  k=int(near[np.argmax(novel[near])]);lo2=max(0,k-int(.025*rate));hi2=min(len(flux),k+int(.008*rate)+1)
  attack=lo2+int(np.argmax(flux[lo2:hi2]));time=attack/rate
  strength=float(np.clip(novel[k],.15,1));onset=k/rate;errors.append(abs(time-t))
 else:
  time=float(t);strength=float(np.clip(np.interp(t*rate,np.arange(len(novel)),novel),.15,1));onset=None
 if beats and time-beats[-1]['time']<.22:continue
 beats.append(dict(time=round(time,4),strength=round(strength,3),detectedOnset=round(onset,4) if onset is not None else None,refined=onset is not None))
project=json.loads((folder/'analysis-scope.json').read_text('utf8'))
ranges=[];cues=project['lyrics']
if cues[0]['start']>.8:ranges.append([0,cues[0]['start']])
for a,b in zip(cues,cues[1:]):
 if b['start']-a['end']>.8:ranges.append([a['end'],b['start']])
if project['duration']-cues[-1]['end']>.8:ranges.append([cues[-1]['end'],project['duration']])
for start,end in ranges:
 chosen=[b for b in beats if start<b['time']<end]
 intervals=np.diff([b['time'] for b in chosen])
 print('RANGE',start,end,'beats',len(chosen),'median interval',round(float(np.median(intervals)),4) if len(intervals) else None,flush=True)
data=dict(version=1,bpm=round(float(np.asarray(tempo).flat[0]),3),duration=len(y)/sr,source='audio.m4a',sourceSha256=hashlib.sha256(audio.read_bytes()).hexdigest(),method='Bass onset envelope; dynamic-programming quarter-note tracking; local kick attack refinement.',beats=beats,instrumentalRanges=ranges,refinedBeats=sum(b['refined'] for b in beats),nominalPeriod=round(float(np.median(np.diff(times))),4))
subprocess.run([str(writer),'-X','utf8',str(safe),'--path',str(folder/'beat-map.json'),'--stdin'],input=json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8',check=True)
print(json.dumps({k:v for k,v in data.items() if k not in ['beats','sourceSha256']},ensure_ascii=False),flush=True)
