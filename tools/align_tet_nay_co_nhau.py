
from pathlib import Path
import json,subprocess,unicodedata,shutil
from faster_whisper import WhisperModel
from faster_whisper.tokenizer import Tokenizer
from faster_whisper.audio import decode_audio,pad_or_trim
root=Path(__file__).resolve().parents[1];cache=root/'.studio_cache';out=root/'exports/tet-nay-co-nhau-air-remix'
shutil.copy2(cache/'IzMzdTVk5O8.m4a',out/'audio.m4a')
lines=(out/'lyrics-provided-clean.txt').read_text('utf8').splitlines()
# Supplied lines are aligned to the linked AIR remix in original order.
groups=[
 (4.7,18.8,lines[0:4]),
 (18.5,32.3,lines[4:8]),
 (31.9,46.7,lines[8:12]),
 (46.45,61.2,lines[12:16]),
 (91.2,104.5,lines[16:20]),
 (104.1,118.3,lines[20:24]),
 (117.9,132.0,lines[24:28]),
 (131.5,146.8,lines[28:32])
]

writer=Path.home()/'AppData/Local/Programs/Python/Python314/python.exe';safe=Path.home()/'.codex/skills/safe-utf8-write/scripts/safe_write_file.py'
def save(path,data):
 subprocess.run([str(writer),str(safe),'--path',str(path),'--stdin'],input=json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8',check=True,stdout=subprocess.DEVNULL)
save(cache/'tet-nay-co-nhau-groups.json',[dict(window=[a,b],texts=text) for a,b,text in groups])
audio=decode_audio(str(out/'audio.m4a'),sampling_rate=16000)
model=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=3,local_files_only=True)
tok=Tokenizer(model.hf_tokenizer,model.model.is_multilingual,task='transcribe',language='vi')
norm=lambda s:''.join(c for c in unicodedata.normalize('NFD',s.lower().replace('đ','d')) if c.isalnum())
rows=[]
for gi,(lo,hi,texts) in enumerate(groups):
 feats=model.feature_extractor(audio[int(lo*16000):int(hi*16000)]);frames=feats.shape[-1]
 encoded=model.encode(pad_or_trim(feats));text=' '.join(texts)
 marks=model.find_alignment(tok,[tok.encode(' '+text)],encoded,frames)[0]
 words=[dict(word=w['word'].strip(),start=round(lo+float(w['start']),3),end=round(lo+float(w['end']),3),probability=round(float(w['probability']),3)) for w in marks if norm(w['word'])]
 expected=text.split()
 assert [norm(w['word']) for w in words]==[norm(w) for w in expected],(gi,words,expected)
 pos=0
 for line in texts:
  seq=words[pos:pos+len(line.split())]
  for w,t in zip(seq,line.split()):w['word']=t
  rows.append(dict(id=len(rows)+1,text=line,group=gi,window=[lo,hi],words=seq))
  pos+=len(seq)
  print(rows[-1]['id'],seq[0]['start'],seq[-1]['end'],line,flush=True)
 save(cache/'tet-nay-co-nhau-forced.json',rows)
print('COMPLETE',len(rows),flush=True)
