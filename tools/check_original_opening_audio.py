"""Independent focused transcription of the newly selected original opening."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def main():
    from faster_whisper import WhisperModel
    from faster_whisper.audio import decode_audio
    audio=decode_audio(str(OUT/'audio.m4a'),sampling_rate=16000)
    model=WhisperModel('medium',device='cpu',compute_type='int8',cpu_threads=3,local_files_only=True)
    segments,_=model.transcribe(audio[int(16.4*16000):int(24.9*16000)],language='vi',beam_size=3,word_timestamps=True,condition_on_previous_text=False,vad_filter=False)
    rows=[]
    for seg in segments:
        row=dict(text=seg.text,words=[dict(word=w.word.strip(),start=round(16.4+w.start,3),end=round(16.4+w.end,3)) for w in seg.words or []]);rows.append(row);print(json.dumps(row,ensure_ascii=False),flush=True)
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(OUT/'opening-independent-asr.json'),'--stdin'],input=json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8',check=True)
if __name__=='__main__':main()
