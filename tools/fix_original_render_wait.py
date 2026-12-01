"""Apply Playwright's timeout argument correctly for the original audio/font load."""
from pathlib import Path
import subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
def main():
    path=ROOT/'tools/render_tet_original.cjs';s=path.read_text(encoding='utf-8')
    old="window.renderStatus().background,{timeout:60000});"
    new="window.renderStatus().background,null,{timeout:90000});"
    if old in s:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'replace','--path',str(path),'--old',old,'--new',new],check=True)
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(path)],check=True)
if __name__=='__main__':main()
