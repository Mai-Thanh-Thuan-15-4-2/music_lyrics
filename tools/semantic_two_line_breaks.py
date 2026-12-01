"""Prefer natural phrase boundaries over purely equal visual line lengths."""
from pathlib import Path
import subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
def main():
    path=ROOT/'falling-lyrics.js';s=path.read_text(encoding='utf-8')
    old="+(k===cue.preferredLineBreak?-90:0)"
    new="+(k===cue.preferredLineBreak&&Math.max(w1,w2)<=1450?-10000:0)"
    if old in s:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'replace','--path',str(path),'--old',old,'--new',new],check=True)
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(path)],check=True)
if __name__=='__main__':main()
