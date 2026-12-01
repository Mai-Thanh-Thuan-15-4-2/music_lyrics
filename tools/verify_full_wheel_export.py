"""Verify the complete 1080p60 export, its decoded streams and unchanged AAC payload."""
from pathlib import Path
from fractions import Fraction
import hashlib,json,math,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
VIDEO=OUT/'Tet Nay Co Nhau - Original 1080p60.mp4'
def command(args):return subprocess.check_output(args,cwd=ROOT).decode('utf-8')
def probe(path,count=False):
    return json.loads(command(['ffprobe','-v','error',*(['-count_frames'] if count else []),'-show_streams','-show_format','-of','json',str(path)]))
def main():
    p=json.loads((OUT/'project.json').read_text(encoding='utf-8'));data=probe(VIDEO)
    video=next(s for s in data['streams'] if s['codec_type']=='video');audio=next(s for s in data['streams'] if s['codec_type']=='audio')
    expected=math.ceil(p['duration']*60);container_frames=int(video.get('nb_frames',0))
    if (video['width'],video['height'])!=(1920,1080) or Fraction(video['avg_frame_rate'])!=60 or container_frames and container_frames!=expected:raise ValueError('Video geometry, rate or frame count differs')
    if video['codec_name']!='h264' or audio['codec_name']!='aac':raise ValueError('Unexpected codecs')
    duration=float(data['format']['duration'])
    if abs(duration-p['duration'])>.035:raise ValueError('Full export duration differs from project')
    print('VERIFY decoding complete video and audio',flush=True)
    decoded=subprocess.run(['ffmpeg','-v','error','-i',str(VIDEO),'-map','0:v:0','-map','0:a:0','-progress','pipe:1','-nostats','-f','null','-'],cwd=ROOT,check=True,capture_output=True,encoding='utf-8')
    actual=int([line.split('=',1)[1].strip() for line in decoded.stdout.splitlines() if line.startswith('frame=')][-1])
    if actual!=expected:raise ValueError('Decoded frame count differs from complete project')
    def audio_hash(path):return command(['ffmpeg','-v','error','-i',str(path),'-map','0:a:0','-c:a','copy','-f','hash','-hash','sha256','-']).strip()
    source_hash,export_hash=audio_hash(OUT/'audio.m4a'),audio_hash(VIDEO)
    if source_hash!=export_hash:raise ValueError('AAC packet payload differs from source audio')
    shots=[]
    for name,time in [('title',2),('lyrics',19.6),('alo',23.82),('rap',64),('second-verse',108),('outro',181.8)]:
        path=OUT/(globals().get('SAMPLE_PREFIX','final-export-')+name+'.jpg')
        subprocess.run(['ffmpeg','-v','error','-y','-ss',str(time),'-i',str(VIDEO),'-frames:v','1','-q:v','2','-update','1',str(path)],cwd=ROOT,check=True)
        shots.append(dict(name=name,time=time,path=str(path)))
    report=dict(passAll=True,path=str(VIDEO),songTitle=p['songTitle'],width=video['width'],height=video['height'],fps=str(Fraction(video['avg_frame_rate'])),frames=actual,expectedFrames=expected,duration=duration,videoCodec=video['codec_name'],pixelFormat=video['pix_fmt'],audioCodec=audio['codec_name'],audioChannels=audio['channels'],audioSampleRate=audio['sample_rate'],audioPayloadUnchanged=True,audioHash=export_hash,fullDecodePassed=True,bytes=VIDEO.stat().st_size,MiB=round(VIDEO.stat().st_size/1024/1024,2),sha256=hashlib.sha256(VIDEO.read_bytes()).hexdigest(),sourceTrimSeconds=p.get('sourceTrimSeconds'),visualSamples=shots,manualFullListeningReview=False)
    target=OUT/globals().get('REPORT_NAME','final-export-verification.json')
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(target),'--stdin'],input=json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',cwd=ROOT,check=True)
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(target)],cwd=ROOT,check=True)
    print(json.dumps({k:v for k,v in report.items() if k not in ['visualSamples','sha256','audioHash']},ensure_ascii=False),flush=True)
if __name__=='__main__':main()
