"""Fetch the approved original recording without changing the active project."""
from pathlib import Path
import json,subprocess,sys
import yt_dlp
ROOT=Path(__file__).resolve().parents[1]
def main():
    cache=ROOT/'.studio_cache';video='XTkFb0ZXpp8'
    opts=dict(format='bestaudio[ext=m4a]/bestaudio/best',outtmpl=str(cache/(video+'.%(ext)s')),noplaylist=True,quiet=True,no_warnings=False)
    with yt_dlp.YoutubeDL(opts) as ydl:
        info=ydl.extract_info('https://www.youtube.com/watch?v='+video,download=True)
    keys=['id','title','duration','channel','channel_url','uploader','description','webpage_url','automatic_captions','subtitles']
    metadata={k:info.get(k) for k in keys}
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(cache/(video+'.info.json')),'--stdin'],input=json.dumps(metadata,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',check=True)
    print(json.dumps({k:info.get(k) for k in ['id','title','duration','channel','channel_url']},ensure_ascii=False),flush=True)
if __name__=='__main__':main()
