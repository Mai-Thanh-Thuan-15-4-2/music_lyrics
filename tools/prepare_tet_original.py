"""Prepare an isolated original-recording project, trimmed by exactly three seconds."""
from pathlib import Path
import json,shutil,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    OUT.mkdir(exist_ok=True)
    old=ROOT/'exports/tet-nay-co-nhau-air-remix'
    if '--captions-only' not in sys.argv:
        shutil.copy2(old/'background.png',OUT/'background.png')
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(ROOT/'.studio_cache/XTkFb0ZXpp8.m4a'),'-ss','3','-vn','-c:a','aac','-b:a','192k',str(OUT/'audio.m4a')],check=True)
    info=json.loads((ROOT/'.studio_cache/XTkFb0ZXpp8.info.json').read_text(encoding='utf-8'))
    print('DESCRIPTION',info['description'][:5000],flush=True)
    caption={**(info.get('automatic_captions') or {}),**(info.get('subtitles') or {})}
    print('CAPTION LANGUAGES',list(caption)[:15],flush=True)
    tracks=caption.get('vi-orig') or caption.get('vi') or []
    chosen=next((x for x in tracks if x.get('ext')=='json3'),None)
    if chosen:
        import yt_dlp
        try:
            with yt_dlp.YoutubeDL({'quiet':True}) as ydl:
                data=ydl.urlopen(chosen['url']).read().decode('utf-8')
            write(OUT/'source-captions.json3',data)
            raw=json.loads(data);words=[]
            for event in raw.get('events',[]):
                for seg in event.get('segs',[]):
                    text=seg.get('utf8','').strip()
                    if text and '[' not in text:words.append(dict(word=text,start=round((event['tStartMs']+seg.get('tOffsetMs',0))/1000-3,3)))
            write(OUT/'source-caption-words.json',json.dumps(words,ensure_ascii=False,indent=2))
            print('CAPTION WORDS',len(words),json.dumps(words[:30],ensure_ascii=False),flush=True)
        except Exception as error:print('CAPTION UNAVAILABLE',str(error),flush=True)
    clean=(old/'lyrics-provided-clean.txt').read_text(encoding='utf-8').replace('\u0074\u0068\u1eef','\u0074\u0068\u1eed')
    write(OUT/'lyrics-provided-clean.txt',clean)
    print('PREPARED',str(OUT),flush=True)
if __name__=='__main__':main()
