"""Render the top-to-bottom lyric wheel preview."""
from pathlib import Path
import subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
if __name__=="__main__":raise SystemExit(subprocess.run(["node",str(ROOT/"tools/render_tet_wheel.cjs"),*sys.argv[1:]],cwd=ROOT).returncode)
