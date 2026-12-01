"""Transcribe the trimmed original source to locate its vocal sections."""
from pathlib import Path
import os,json,subprocess,sys
os.environ['OMP_NUM_THREADS']='3'
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def main():
    from faster_whisper import WhisperModel
    from faster_whisper.audio import decode_audio
    audio=decode_audio(str(OUT/'audio.m4a'),sampling_rate=16000)
    model=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=3,local_files_only=True)
    prompt=' '.join((OUT/'lyrics-provided-clean.txt').read_text(encoding='utf-8').splitlines()[:4])
    rows=[]
    segments,_=model.transcribe(audio,language='vi',initial_prompt=prompt,beam_size=3,word_timestamps=True,condition_on_previous_text=False,vad_filter=False)
    for seg in segments:
        row=dict(start=round(seg.start,3),end=round(seg.end,3),text=seg.text,words=[dict(word=w.word.strip(),start=round(w.start,3),end=round(w.end,3),probability=round(w.probability,3)) for w in seg.words or []])
        rows.append(row);print(json.dumps(row,ensure_ascii=False),flush=True)
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(OUT/'original-asr.json'),'--stdin'],input=json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8',check=True,stdout=subprocess.DEVNULL)
    print('COMPLETE',len(rows),flush=True)
if __name__=='__main__':main()
