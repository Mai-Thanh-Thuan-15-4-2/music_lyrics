"""Show both one-line and two-line lyrics in a single useful preview segment."""
from pathlib import Path
import subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
def main():
    path=ROOT/'tools/render_tet_falling.cjs';s=path.read_text(encoding='utf-8')
    s=s.replace("const variant=process.argv.includes('--phrases')", "const variant=process.argv.includes('--natural')?'natural':process.argv.includes('--phrases')")
    s=s.replace("const start=variant==='phrases'?30", "const start=variant==='natural'?91:variant==='phrases'?30")
    s=s.replace("duration=full?project.duration:variant==='phrases'?10", "duration=full?project.duration:variant==='natural'?15:variant==='phrases'?10")
    s=s.replace("variant==='title'?'Tet Nay Co Nhau - Gradient Title Preview.mp4'", "variant==='natural'?'Tet Nay Co Nhau - Mixed Line Jade Preview.mp4':variant==='title'?'Tet Nay Co Nhau - Gradient Title Preview.mp4'")
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=s,encoding='utf-8',check=True)
if __name__=='__main__':main()
