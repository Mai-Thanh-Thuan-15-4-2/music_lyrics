"""Add an opt-in smooth rising title to the existing lyric scenery renderer."""
from pathlib import Path
import subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
def main():
    path=ROOT/'battlefield-scene.js';s=path.read_text(encoding='utf-8')
    old="""   g.save();g.globalAlpha=alpha;g.textAlign='center';g.textBaseline='middle';
   g.font='700 132px '+family;g.fillStyle='#fff2c9';g.fillText(title.title||p.songTitle.toLocaleUpperCase('vi-VN'),800,395);
   g.font='500 27px '+family;g.fillStyle='#f6d293';g.fillText(title.subtitle||p.artist,800,505);g.restore();"""
    new="""   const soft=title.motion==='soft-rise',enter=smooth(age/1.45),exit=smooth(remaining/.85);
   g.save();g.textAlign='center';g.textBaseline='middle';
   g.translate(800,450+(soft?32*(1-enter)-12*(1-exit):0));
   const scale=soft?.93+.07*enter+.018*smooth((age-1.45)/Math.max(1,title.end-title.start-1.45)):1;g.scale(scale,scale);
   g.globalAlpha=soft?smooth(age/1.05)*exit:alpha;
   g.font='700 132px '+family;g.fillStyle='#fff2c9';g.fillText(title.title||p.songTitle.toLocaleUpperCase('vi-VN'),0,-55);
   g.globalAlpha=soft?smooth((age-.24)/1.10)*exit:alpha;
   g.font='500 27px '+family;g.fillStyle='#f6d293';g.fillText(title.subtitle||p.artist,0,55+(soft?8*(1-enter):0));g.restore();"""
    if new not in s:
        if s.count(old)!=1:raise ValueError('Title snippet changed')
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'replace','--path',str(path),'--old',old,'--new',new],check=True)
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(path)],check=True)
if __name__=='__main__':main()
