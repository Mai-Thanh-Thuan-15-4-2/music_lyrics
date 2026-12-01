
from pathlib import Path
import os,sys,subprocess,json,hashlib
os.environ['OMP_NUM_THREADS']='2';os.environ['OPENBLAS_NUM_THREADS']='2'
import numpy as np
from scipy.ndimage import gaussian_filter1d
root=Path(__file__).resolve().parents[1];folder=root/'exports/tet-nay-co-nhau-air-remix'
p=json.loads((folder/'project.json').read_text('utf8'));cues=p['lyrics'];ranges=[];previous=0
for c in cues:
 if c['start']-previous>=3:ranges.append([previous,c['start']])
 previous=max(previous,c['end'])
if p['duration']-previous>=3:ranges.append([previous,p['duration']])
sr=22050;fps=30;nfft=4096;bands=48
audio=folder/'audio.m4a'
y=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(audio),'-ac','1','-ar',str(sr),'-f','f32le','-']),np.float32)
freq=np.fft.rfftfreq(nfft,1/sr);edges=np.geomspace(40,10000,bands+1)
masks=[]
for i in range(bands):
 indices=np.flatnonzero((freq>=edges[i])&(freq<edges[i+1]))
 if not len(indices):indices=np.array([int(np.argmin(abs(freq-np.sqrt(edges[i]*edges[i+1]))))])
 masks.append(indices)
window=np.hanning(nfft);segments=[];all_values=[]
for start,end in ranges:
 times=np.arange(start,end+1/fps,1/fps);values=[];envelopes=[]
 for t in times:
  center=round(t*sr);lo=center-nfft//2;hi=lo+nfft
  clip=np.zeros(nfft,np.float32);a=max(0,lo);b=min(len(y),hi);clip[a-lo:b-lo]=y[a:b]
  spectrum=np.abs(np.fft.rfft(clip*window))
  values.append([float(np.sqrt(np.mean(spectrum[m]**2))) for m in masks])
  envelopes.append(float(np.sqrt(np.mean(clip*clip))))
 values=np.array(values);all_values.append(values);segments.append(dict(start=start,end=end,raw=values,rms=np.array(envelopes)))
reference=float(np.percentile(np.concatenate(all_values),98))
rms_reference=float(np.percentile(np.concatenate([s['rms'] for s in segments]),97))
for s in segments:
 a=np.clip((20*np.log10(np.maximum(s.pop('raw')/reference,1e-5))+48)/48,0,1)**1.25
 a=gaussian_filter1d(a,.7,axis=0)
 energy=np.clip(s.pop('rms')/max(1e-7,rms_reference),0,1)
 s['values']=np.rint(a*255).astype(int).tolist()
 s['energy']=np.rint(gaussian_filter1d(energy,.65)*255).astype(int).tolist()
data=dict(version=1,fps=fps,bands=bands,frequencyRange=[40,10000],source='audio.m4a',sourceSha256=hashlib.sha256(audio.read_bytes()).hexdigest(),method='4096-sample FFT; logarithmic band RMS; 48dB normalization; temporal smoothing; original source clock',segments=segments)
safe=Path.home()/'.codex/skills/safe-utf8-write/scripts/safe_write_file.py'
writer=Path.home()/'AppData/Local/Programs/Python/Python314/python.exe'
subprocess.run([str(writer),str(safe),'--path',str(folder/'instrumental-waves-audio.json'),'--stdin'],input=json.dumps(data,separators=(',',':')),encoding='utf8',check=True)
print(json.dumps(dict(ranges=ranges,totalFrames=sum(len(s['values']) for s in segments),bands=bands,fps=fps,reference=reference)),flush=True)
