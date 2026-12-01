"""Use lightly translucent white/jade text rather than opaque champagne."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        p['lyricPerformance']['fallingPhrase']['karaoke'].update(base='rgba(246,250,249,0.74)',sung='rgba(134,231,205,0.88)',gradient=False,colorName='translucent jade',activeWordScale=1.10)
        p['lyricPerformance']['fallingPhrase']['colorMode']='slightly translucent white and jade progressive wipe'
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_falling.cjs';s=path.read_text(encoding='utf-8').replace('Tet Nay Co Nhau - Elegant Karaoke Preview.mp4','Tet Nay Co Nhau - Jade Karaoke Preview.mp4').replace('solid ivory/champagne word wipe and subtle enlargement','translucent white/jade word wipe and subtle enlargement');write(path,s)
    path=ROOT/'tools/README.md';body=path.read_text(encoding='utf-8').replace('in solid champagne, on ivory text','in lightly translucent jade (88% opacity), on translucent white text (74% opacity)').replace('retain the solid color','retain the jade color');write(path,body)
    for name in ['tools/translucent_jade_karaoke.py','tools/render_tet_falling.cjs','tools/README.md']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
