"""Render/check the flat falling phrase with a single travelling flower."""
from pathlib import Path
import subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
if __name__=="__main__":raise SystemExit(subprocess.run(["node",str(ROOT/"tools/render_tet_falling.cjs"),*sys.argv[1:]],cwd=ROOT).returncode)
