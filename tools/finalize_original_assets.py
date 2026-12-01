"""Refresh original-source text artifacts and verify the exact source trim."""
from pathlib import Path
import json,hashlib,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    import numpy as np
    from scipy.signal import correlate,correlation_lags
    source=ROOT/'.studio_cache/XTkFb0ZXpp8.m4a';audio=OUT/'audio.m4a'
    def decode(path,offset):return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-ss',str(offset),'-t','12','-ac','1','-ar','8000','-f','f32le','-']),np.float32)
    a,b=decode(source,3),decode(audio,0);a=a-a.mean();b=b-b.mean();n=min(len(a),len(b));a=a[:n];b=b[:n]
    c=correlate(b,a,mode='full',method='fft');lags=correlation_lags(len(b),len(a));mask=abs(lags)<=128;lag=int(lags[mask][np.argmax(c[mask])]);similarity=float(c[mask].max()/np.sqrt(np.dot(a,a)*np.dot(b,b)))
    if similarity<.985 or abs(lag)>16:raise ValueError(f'Trim mismatch: {similarity}, lag {lag}')
    p=json.loads((OUT/'project.json').read_text(encoding='utf-8'))
    report=dict(source='https://youtu.be/XTkFb0ZXpp8',trimSeconds=3,comparisonSeconds=12,sampleRate=8000,normalizedCorrelation=similarity,sampleLag=lag,duration=p['duration'],audioSha256=hashlib.sha256(audio.read_bytes()).hexdigest())
    write(OUT/'source-audio-verification.json',json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    def stamp(t,kind):
        n=round(t*(100 if kind=='lrc' else 1000));return f'[{n//6000:02}:{n//100%60:02}.{n%100:02}]' if kind=='lrc' else f'{n//3600000:02}:{n//60000%60:02}:{n//1000%60:02},{n%1000:03}'
    write(OUT/'lyrics.lrc','[ti:'+p['songTitle']+']\n[ar:'+p['artist']+']\n'+'\n'.join(stamp(c['start'],'lrc')+c['text'] for c in p['lyrics'])+'\n')
    write(OUT/'lyrics.srt','\n\n'.join(str(i+1)+'\n'+stamp(c['start'],'srt')+' --> '+stamp(c['end'],'srt')+'\n'+c['text'] for i,c in enumerate(p['lyrics']))+'\n')
    write(OUT/'source-credits.txt',p['songTitle']+'\n'+p['artist']+'\nSource: https://youtu.be/XTkFb0ZXpp8\nChannel: 1988s ENTERTAINMENT\nSource audio begins at 00:03.000.\n')
    path=ROOT/'tools/README.md';s=path.read_text(encoding='utf-8');note='\n## Current original recording\n\n- Active source: XTkFb0ZXpp8, first 3 seconds removed.\n- Preview/check: `python tools/render_tet_original.py` / `--check`.\n- Validate current project: `python tools/check_project.py exports/tet-nay-co-nhau-original/project.json`.\n- Refresh subtitles and verify trim: `python tools/run_python.py --env audio finalize_original_assets.py`.\n- Activate current prepared original: `python tools/build_tet_original.py --activate`.\n- The latest motion launches a word when it is sung, then explodes at the apex. Older effect helpers represent previous iterations.\n'
    if '## Current original recording' not in s:write(path,s+note)
    print(json.dumps(report),flush=True)
if __name__=='__main__':main()
