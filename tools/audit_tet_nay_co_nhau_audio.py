
"""Independent source-audio transcription to audit the full lyric timing."""
from pathlib import Path
import os,json,subprocess,sys,argparse
ROOT=Path(__file__).resolve().parents[1]
os.environ.setdefault("OMP_NUM_THREADS","3")
from faster_whisper import WhisperModel
from faster_whisper.audio import decode_audio
def main():
    parser=argparse.ArgumentParser();parser.add_argument("--model",default="medium");args=parser.parse_args()
    folder=ROOT/"exports/tet-nay-co-nhau-air-remix"
    audio=decode_audio(str(folder/"audio.m4a"),sampling_rate=16000)
    model=WhisperModel(args.model,device="cpu",compute_type="int8",cpu_threads=4,local_files_only=True)
    prompt="Tết Này Có Nhau. Tích tịch tình tang. Ba má nói năm nay em phải đưa chàng rể về cùng. Kết duyên mối phu thê. PinKy Vanh Hoa Vũ."
    rows=[]
    for lo,hi in [(3.8,32.4),(31.6,61.4),(90.8,118.5),(117.6,147.5)]:
        segments,_=model.transcribe(audio[int(lo*16000):int(hi*16000)],language="vi",initial_prompt=prompt,beam_size=4,word_timestamps=True,condition_on_previous_text=False,vad_filter=False)
        for s in segments:
            row=dict(start=round(lo+s.start,3),end=round(lo+s.end,3),text=s.text,words=[dict(word=w.word.strip(),start=round(lo+w.start,3),end=round(lo+w.end,3),probability=round(w.probability,3)) for w in s.words or []])
            rows.append(row);print(row["start"],row["end"],row["text"],flush=True)
        subprocess.run([sys.executable,str(ROOT/"tools/safe_utf8.py"),"write","--path",str(folder/"timing-audit-asr.json"),"--stdin"],input=json.dumps(rows,ensure_ascii=False,indent=2),encoding="utf-8",cwd=ROOT,check=True,stdout=subprocess.DEVNULL)
    print("COMPLETE",len(rows),flush=True)
    return 0
if __name__=="__main__":raise SystemExit(main())
