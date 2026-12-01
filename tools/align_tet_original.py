"""Align known lyrics directly to the trimmed original audio, in caption-bounded sections."""
from pathlib import Path
import os,json,subprocess,sys,time
os.environ['OMP_NUM_THREADS']='3';os.environ['OPENBLAS_NUM_THREADS']='2'
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def save(rows):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(OUT/'alignment-rows.json'),'--stdin'],input=json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8',check=True,stdout=subprocess.DEVNULL)
def main():
    from faster_whisper import WhisperModel
    from faster_whisper.tokenizer import Tokenizer
    from faster_whisper.audio import decode_audio,pad_or_trim
    rows=json.loads((OUT/'caption-map.json').read_text(encoding='utf-8'))
    windows=[(0,4,16.9,31.5),(4,8,31.2,46.15),(8,12,45.95,61.7),(12,16,61.4,77.15),(16,20,91.3,105.95),(20,24,105.7,120.15),(24,28,119.9,134.85),(28,33,134.5,151.3),(33,37,167.3,184.1)]
    audio=decode_audio(str(OUT/'audio.m4a'),sampling_rate=16000)
    model=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=3,local_files_only=True)
    print('MODEL READY',flush=True)
    tokenizer=Tokenizer(model.hf_tokenizer,model.model.is_multilingual,task='transcribe',language='vi')
    checkpoint=OUT/'alignment-rows.json'
    result=json.loads(checkpoint.read_text(encoding='utf-8')) if checkpoint.exists() and checkpoint.stat().st_size else []
    for group,(a,b,lo,hi) in enumerate(windows):
        if len(result)>=b:continue
        started=time.monotonic();expected=' '.join(r['text'] for r in rows[a:b]).split()
        spoken=[['e','c\u00f4'] if w.lower()=='echo' else [w] for w in expected]
        text=' '.join(t for seq in spoken for t in seq)
        features=model.feature_extractor(audio[int(lo*16000):int(hi*16000)])
        encoded=model.encode(pad_or_trim(features))
        marks=model.find_alignment(tokenizer,[tokenizer.encode(' '+text)],encoded,features.shape[-1])[0]
        raw=[dict(word=w['word'].strip(),start=round(lo+float(w['start']),3),end=round(lo+float(w['end']),3),probability=round(float(w['probability']),3),timingSource='original-audio-known-text-attention') for w in marks if any(c.isalnum() for c in w['word'])]
        if len(raw)!=sum(map(len,spoken)):raise ValueError(f'Unexpected tokenization group {group}: {len(raw)} vs {sum(map(len,spoken))}: {raw}')
        words=[];cursor=0
        for token,syllables in zip(expected,spoken):
            parts=raw[cursor:cursor+len(syllables)];cursor+=len(syllables)
            words.append(dict(word=token,start=parts[0]['start'],end=parts[-1]['end'],probability=round(sum(w['probability'] for w in parts)/len(parts),3),timingSource='original-audio-known-text-attention'+('; merged spoken e-co syllables' if len(parts)>1 else '')))
        pos=0
        for row in rows[a:b]:
            n=len(row['text'].split());seq=words[pos:pos+n];pos+=n
            for w,t in zip(seq,row['text'].split()):w['word']=t
            item=dict(id=row['id'],text=row['text'],window=[lo,hi],group=group,words=seq,captionWords=row['words'])
            result.append(item);print('ALIGNED',item['id'],seq[0]['start'],seq[-1]['end'],item['text'],flush=True)
        save(result);print('GROUP SECONDS',round(time.monotonic()-started,2),flush=True)
    print('COMPLETE',len(result),flush=True)
if __name__=='__main__':main()
