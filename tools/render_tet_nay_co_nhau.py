"""Render the current AIR Remix project through the established Canvas/WebCodecs exporter."""
from pathlib import Path
import subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
if __name__=="__main__":
    raise SystemExit(subprocess.run(["node",str(ROOT/"tools/render_tet_nay_co_nhau.cjs"),*sys.argv[1:]],cwd=ROOT).returncode)
