"""Prepare the existing WebCodecs preview harness for the original source."""
from pathlib import Path
import subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    s=(ROOT/'tools/render_tet_confetti.cjs').read_text(encoding='utf-8').replace('tet-nay-co-nhau-air-remix','tet-nay-co-nhau-original')
    s=s.replace('const start=full?0:4.3,duration=full?project.duration:14','const start=0,duration=full?project.duration:32')
    a=s.index(' for(const [name,t] of [');b=s.index(']){',a)
    s=s[:a]+" for(const [name,t] of [['title-enter',.45],['title-rising',1.2],['title',3],['title-exit',7.9],['read-ahead',15.8],['first-flight',17.9],['first-explosion',18.5],['microphone-read',20.1],['microphone-flight',20.6],['echo-flight',21.9],['ALO-big',23.5],['chorus',49],['rap',68],['second-verse',94],['instrumental',82],['last-chorus',174]"+s[b:]
    s=s.replace('const waves=window.inspectWaves(75)','const waves=window.inspectWaves(82)')
    s=s.replace('assert.equal(qa.cues,89);assert.equal(qa.wordsChecked,384);','assert.equal(qa.cues,100);assert.equal(qa.wordsChecked,434);')
    s=s.replace("[7.3,11.4,11.98,54,95,140]",'[.45,1.2,18.8,21.5,24.1,68,94,174]')
    s=s.replace('window.renderFrame(11.8+i/120)','window.renderFrame(22.8+i/120)')
    s=s.replace("full?'Tet Nay Co Nhau - AIR Remix 1080p60.mp4':'Tet Nay Co Nhau - Read Ahead Fireworks Preview.mp4'", "full?'Tet Nay Co Nhau - Original 1080p60.mp4':'Tet Nay Co Nhau - Original Preview 1080p60.mp4'")
    s=s.replace('tet-nay-co-nhau-word-flight-preview.h264','tet-nay-co-nhau-original-preview.h264').replace('tet-nay-co-nhau-full.h264','tet-nay-co-nhau-original-full.h264')
    s=s.replace('word-flight-','original-')
    write(ROOT/'tools/render_tet_original.cjs',s)
    write(ROOT/'tools/render_tet_original.py','"""Render the original-source preview or run its animation checks."""\nfrom pathlib import Path\nimport subprocess,sys\nROOT=Path(__file__).resolve().parents[1]\nif __name__=="__main__":raise SystemExit(subprocess.run(["node",str(ROOT/"tools/render_tet_original.cjs"),*sys.argv[1:]],cwd=ROOT).returncode)\n')
if __name__=='__main__':main()
