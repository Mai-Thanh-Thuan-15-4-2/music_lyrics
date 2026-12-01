"""Cross-check the first two original vocal lines with medium known-text alignment."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def main():
    from faster_whisper import WhisperModel
    from faster_whisper.tokenizer import Tokenizer
    from faster_whisper.audio import decode_audio,pad_or_trim
    lines=(OUT/'lyrics-provided-clean.txt').read_text(encoding='utf-8').splitlines()[:2]
    text=' '.join(lines).replace('echo','e c\u00f4')
    audio=decode_audio(str(OUT/'audio.m4a'),sampling_rate=16000)
    model=WhisperModel('medium',device='cpu',compute_type='int8',cpu_threads=3,local_files_only=True)
    tokenizer=Tokenizer(model.hf_tokenizer,model.model.is_multilingual,task='transcribe',language='vi')
    results=[]
    for lo in [16.8,17.08]:
        features=model.feature_extractor(audio[int(lo*16000):int(24.65*16000)])
        marks=model.find_alignment(tokenizer,[tokenizer.encode(' '+text)],model.encode(pad_or_trim(features)),features.shape[-1])[0]
        words=[dict(word=w['word'].strip(),start=round(lo+float(w['start']),3),end=round(lo+float(w['end']),3),probability=round(float(w['probability']),3)) for w in marks if any(c.isalnum() for c in w['word'])]
        results.append(dict(window=[lo,24.65],words=words));print(json.dumps(results[-1],ensure_ascii=False),flush=True)
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(OUT/'opening-medium-forced-check.json'),'--stdin'],input=json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8',check=True)
    bad=OUT/'opening-independent-asr.json'
    if bad.exists() and bad.stat().st_size:
        rows=json.loads(bad.read_text(encoding='utf-8'))
        report=dict(status='rejected',reason='Unprompted ASR hallucination unrelated to supplied song lyrics; not used for timing.',raw=rows)
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(bad),'--stdin'],input=json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8',check=True)
if __name__=='__main__':main()
