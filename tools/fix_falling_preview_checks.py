"""Use float tolerance when checking transparent exit endpoints."""
from pathlib import Path
import subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
def main():
    path=ROOT/'tools/render_tet_falling.cjs';s=path.read_text(encoding='utf-8').replace('end.alpha!==0','end.alpha>1e-6').replace("throw Error('Phrase drop or exit is wrong');","throw Error('Phrase drop or exit is wrong '+JSON.stringify({cue:cue.id,start,center,end,size:plan.q.size,width:plan.q.canvas.width}));")
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=s,encoding='utf-8',check=True)
if __name__=='__main__':main()
