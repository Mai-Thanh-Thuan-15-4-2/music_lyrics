
from pathlib import Path
import json,subprocess,sys,unicodedata,copy,shutil,datetime
root=Path(__file__).resolve().parents[1];cache=root/'.studio_cache';out=root/'exports/tet-nay-co-nhau-air-remix'
safe=Path.home()/'.codex/skills/safe-utf8-write/scripts';writer=Path.home()/'AppData/Local/Programs/Python/Python314/python.exe'
def write(p,t):subprocess.run([str(writer),str(safe/'safe_write_file.py'),'--path',str(p),'--stdin'],input=t,encoding='utf8',check=True,stdout=subprocess.DEVNULL)
def save(p,d):write(p,json.dumps(d,ensure_ascii=False,indent=2)+'\n')
norm=lambda s:''.join(c for c in unicodedata.normalize('NFD',s.lower().replace('đ','d')) if c.isalnum())
rows=json.loads((cache/'tet-nay-co-nhau-forced.json').read_text('utf8'));assert len(rows)==32
caps=[]
for e in json.loads((cache/'IzMzdTVk5O8.vi-orig.json3').read_text('utf8'))['events']:
 for s in e.get('segs',[]):
  word=s.get('utf8','').strip()
  if word and '[' not in word:caps.append(dict(word=word,start=(e['tStartMs']+s.get('tOffsetMs',0))/1000))
adjust=[]
for r in rows:
 words=r['words'];first=words[0]
 near=[w for w in caps if r['window'][0]-.2<=w['start']<=first['end']+.2 and norm(w['word'])==norm(first['word'])]
 if first['end']-first['start']>.6 and near:
  start=min(near,key=lambda w:abs(w['start']-(first['end']-.3)))['start']-.04
  if start>first['start']+.1:
   adjust.append(dict(line=r['id'],word=first['word'],old=first['start'],start=round(start,3),method='caption onset bounds crop-edge attention'))
   first['start']=round(min(start,first['end']-.06),3)
 if r['id'] in [13,29]:
  onset={13:46.68,29:131.80}[r['id']]
  adjust.append(dict(line=r['id'],word=first['word'],old=first['start'],start=onset,method='caption near-homophone onset bound for crop-edge first word'))
  first['start']=min(onset,first['end']-.06)
 for j,w in enumerate(words):
  if w['end']<=w['start']:
   following=words[j+1]['start'] if j+1<len(words) else None
   if following is not None and following>w['start']+.02:w['end']=min(following,w['start']+.08)
   else:
    prev=words[j-1]['start'] if j else r['window'][0]
    original=w['start'];w['start']=round(max(prev+.025,original-.12),3);w['end']=original
   adjust.append(dict(line=r['id'],word=w['word'],start=w['start'],method='zero-duration attention recovery between adjacent syllables'))
# Recover a crop-edge first syllable that incorrectly precedes the prior group's final word.
for previous,row in zip(rows,rows[1:]):
 first=row['words'][0];last=previous['words'][-1]
 if first['start']<=last['start'] and first['end']>last['end']+.04:
  onset=max(last['end'],first['end']-.35)
  onset=min(onset,first['end']-.06)
  adjust.append(dict(line=row['id'],word=first['word'],old=first['start'],start=round(onset,3),method='cross-group crop-edge recovery between known neighboring syllables'))
  first['start']=round(onset,3)
flat=[w for r in rows for w in r['words']]
for i,w in enumerate(flat[:-1]):
 nxt=flat[i+1]
 assert w['start']<nxt['start'],(i,w,nxt)
 w['end']=min(w['end'],nxt['start'])
 assert w['end']>w['start'],(i,w,nxt)
splits="Tích tịch tình tang|em trải chiếu ra sân|ngồi đàn\nCầm mi cà rô|chỉnh echo rồi thữ ALO\nBánh tét bánh chưng|nhà ai nấu|mà hương thơm lừng\nTiếng pháo tưng bừng|nào cùng rộn ràng|đón chào mùa xuân.\nBa má nói năm nay|em phải đưa chàng rể|về cùng\nChơi cho nó hết mấy mùng|rồi thì ngồi xuống|tính chuyện trầu cau\nCon gái con lứa gì đâu|mà ta nói|30 tuổi đầu\nẾ chằng ế chịt bao lâu,|thiệt cái tình|là ổng bả quá rầu.\nAnh đi theo em về,|tết nay sát đôi vai kề\nKết duyên mối phu thê,|qua năm cháu con đề huề\nAnh theo em đi về,|nghe câu hò|điệu lý xàng xê\nAnh là trai miền quê|còn em thủy chung|sắc son hẹn thề.\nXắn tay đặt bút xin thề|ba năm mẫu giáo|chưa hề yêu ai\nThương anh bảo đảm|la không sai|đẹp trai vui tính|dễ thương lại lắm tài\nHoa hồng nào|mà chẳng có gai|lỡ có đứt tay|thì anh cũng cứ hái\nCưới anh chắc chắn|là có lãi|lời được củ khoai,|cuốc đất chăm mỗi ngày.\nXuân đã về rồi|anh ơi\nNào lên xe nhanh|em đèo về quê|chơi nà\nTết nay mình mang|tấm chiếu mới ra phơi\nTừ đây sắp tới,|yên vui cả đời.\nBa má nói năm nay|em phải đưa chàng rể|về cùng\nChơi cho nó hết mấy mùng|rồi thì ngồi xuống|tính chuyện trầu cau\nCon gái con lứa gì đâu|mà ta nói|30 tuổi đầu\nẾ chằng ế chịt bao lâu,|thiệt cái tình|là ổng bả quá rầu.\nAnh đi theo em về,|tết nay sát đôi vai kề\nKết duyên mối phu thê,|qua năm cháu con đề huề\nAnh theo em đi về,|nghe câu hò|điệu lý xàng xê\nAnh là trai miền quê|còn em thủy chung|sắc son hẹn thề.\nTích tịch tích tịch tình tang,|ai ơi lắng nghe em đàn\nEm mà cưới được chàng|là em như đào được hũ vàng\nTích tịch tích tịch tình tang,|ai ơi lắng nghe em đàn\nNăm năm cưới được chàng|là em sướng như|lên thiên đàng.".splitlines();assert len(splits)==len(rows)
cues=[]
for i,(r,split) in enumerate(zip(rows,splits)):
 parts=split.split('|');assert ' '.join(parts)==r['text'],(r['text'],parts)
 pos=0
 for text in parts:
  n=len(text.split());seq=copy.deepcopy(r['words'][pos:pos+n]);pos+=n
  end=seq[-1]['end']+.04
  if pos<len(r['words']):end=min(end,r['words'][pos]['start'])
  elif i+1<len(rows):end=min(end,rows[i+1]['words'][0]['start'])
  assert end>seq[0]['start']
  cues.append(dict(id=len(cues)+1,sourceRow=r['id'],text=text,start=seq[0]['start'],end=round(end,3),words=seq,mode='soft'))
template=json.loads((root/'exports/tet-dong-day/project.json').read_text('utf8'))
p={k:copy.deepcopy(v) for k,v in template.items() if k not in ['sourceNotes','lyrics','backingVocals','lyricTitle']}
duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(out/'audio.m4a')]).decode().strip())
p.update(songTitle='Tết Này Có Nhau (AIR Remix)',artist='PinKy Vanh × Hoa Vũ',youtubeId='IzMzdTVk5O8',youtubeUrl='https://youtu.be/IzMzdTVk5O8',_ytUrl='https://youtu.be/IzMzdTVk5O8',duration=duration,audioUrl='/exports/tet-nay-co-nhau-air-remix/audio.m4a',audioFile='audio.m4a',backgroundUrl='/exports/tet-nay-co-nhau-air-remix/background.png',backgroundFile='background.png',media=dict(audio='/exports/tet-nay-co-nhau-air-remix/audio.m4a',background='/exports/tet-nay-co-nhau-air-remix/background.png',backgroundName='Tết sum vầy dưới ánh đèn lồng',stickers=[]),lyrics=cues,stickers=[],textOverlays=[])
beat=json.loads((out/'beat-map.json').read_text('utf8'));p['battlefieldLyrics']['balanceBeatTimes']=[b['time'] for b in beat['beats']];p['battlefieldLyrics']['balanceBpm']=beat['bpm']
p['instrumentalWaves']['audioDataUrl']='/exports/tet-nay-co-nhau-air-remix/instrumental-waves-audio.json'
p['lyricTitle']=dict(enabled=True,start=.15,end=4.35,title='TẾT NÀY CÓ NHAU',subtitle='PINKY VANH × HOA VŨ · AIR REMIX')
p['timingStatus']='Known-text small Whisper attention alignment; crop-edge onset checked with source captions; zero-duration repairs. Full manual listening review not performed.'
p['sourceNotes']=dict(lyrics='User supplied replacement lyrics, chord marks removed, wording retained.',providedLines=32,replacesProject='tet-dong-day',oldProjectDeleted=False,estimatedTimingAdjustments=adjust,textReview=['Original user text thữ, la không sai and Năm năm retained as supplied. Source description spells thử, là không sai and Năm nay.'],unprovidedOutro='Instrumental/outro chopped adlibs not expanded into invented lines.')
assert all(a['end']<=b['start'] for a,b in zip(cues,cues[1:]))
assert all(c['text'].split()==[w['word'] for w in c['words']] for c in cues)
save(out/'project.json',p);save(root/'exports/tet-nay-co-nhau-air-remix.json',p)
shutil.copy2(cache/'workspace_state.json',cache/'backups'/('workspace-before-replace-tet-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S')+'.json'))
save(cache/'workspace_state.json',p)
info=json.loads((cache/'IzMzdTVk5O8.info.json').read_text('utf8'))
save(out/'source.json',dict(title=info['title'],channel=info['channel'],channelUrl=info['channel_url'],youtubeUrl=p['youtubeUrl'],originalMV='https://youtu.be/XTkFb0ZXpp8',duration=duration,lyrics='User supplied',background='Reused generated Tet courtyard from prior draft.'))
save(out/'alignment.json',dict(rows=rows,adjustments=adjust))
save(out/'alignment-qa.json',dict(providedLines=32,displayCues=len(cues),wordCount=len(flat),noOverlaps=True,firstVocal=cues[0]['start'],lastVocal=cues[-1]['end'],manualListeningReview=False,adjustments=adjust))
def lrc(t):
 n=round(t*100);return f'[{n//6000:02}:{n//100%60:02}.{n%100:02}]'
def srt(t):
 n=round(t*1000);return f'{n//3600000:02}:{n//60000%60:02}:{n//1000%60:02},{n%1000:03}'
lr=['[ti:Tết Này Có Nhau (AIR Remix)]','[ar:PinKy Vanh × Hoa Vũ]']
for i,c in enumerate(cues):
 lr.append(lrc(c['start'])+c['text'])
 if i==len(cues)-1 or cues[i+1]['start']-c['end']>.5:lr.append(lrc(c['end']))
write(out/'lyrics.lrc','\n'.join(lr)+'\n');write(out/'lyrics.srt','\n\n'.join(str(i+1)+'\n'+srt(c['start'])+' --> '+srt(c['end'])+'\n'+c['text'] for i,c in enumerate(cues))+'\n')
write(out/'source-credits.txt','Tết Này Có Nhau (AIR Remix) – PinKy Vanh × Hoa Vũ\nNguồn nhạc: https://youtu.be/IzMzdTVk5O8\nKênh: Air Remix\nMV gốc: https://youtu.be/XTkFb0ZXpp8\n')
for target in [out/'project.json',out/'lyrics.lrc',out/'lyrics.srt',cache/'workspace_state.json']:
 subprocess.run([str(writer),str(safe/'check_mojibake.py'),'--path',str(target)],check=True)
print('PROJECT',len(cues),len(flat),duration,flush=True)
