"""Compare opening lyric timing with focused medium-model forced alignment."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'exports/tet-nay-co-nhau-air-remix'
def main():
    from faster_whisper import WhisperModel
    from faster_whisper.tokenizer import Tokenizer
    from faster_whisper.audio import decode_audio,pad_or_trim
    p=json.loads((OUT/'project.json').read_text(encoding='utf-8'))
    for c in p['lyrics'][:9]:print('CURRENT',c['id'],c['text'],json.dumps(c['words'],ensure_ascii=False),flush=True)
    audio=decode_audio(str(OUT/'audio.m4a'),sampling_rate=16000)
    model=WhisperModel('medium',device='cpu',compute_type='int8',cpu_threads=4,local_files_only=True)
    tokenizer=Tokenizer(model.hf_tokenizer,model.model.is_multilingual,task='transcribe',language='vi')
    groups=[('first-line',4.8,9.12,[c for c in p['lyrics'] if c['id'] in [1,2,3]]),('microphone-line',8.9,12.5,[c for c in p['lyrics'] if c['id'] in [4,5,6]])]
    results=[]
    for label,lo,hi,cues in groups:
        text=' '.join(c['text'] for c in cues).replace('\u1eef','\u1eed')
        for padding in [0,.28]:
            start=lo-padding
            features=model.feature_extractor(audio[int(start*16000):int(hi*16000)])
            encoded=model.encode(pad_or_trim(features))
            marks=model.find_alignment(tokenizer,[tokenizer.encode(' '+text)],encoded,features.shape[-1])[0]
            words=[dict(word=w['word'].strip(),start=round(start+float(w['start']),3),end=round(start+float(w['end']),3),probability=round(float(w['probability']),3)) for w in marks if w['word'].strip()]
            row=dict(label=label,window=[start,hi],text=text,words=words)
            results.append(row);print('ALIGNED',json.dumps(row,ensure_ascii=False),flush=True)
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(OUT/'opening-focused-alignment.json'),'--stdin'],input=json.dumps(results,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',check=True)
if __name__=='__main__':main()
