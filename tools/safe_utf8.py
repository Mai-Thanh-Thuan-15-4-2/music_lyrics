"""Call the user's mandatory safe UTF-8 scripts with a Python >=3.12 interpreter."""
from pathlib import Path
import argparse, subprocess, sys
ROOT=Path(__file__).resolve().parents[1]
SCRIPTS=Path.home()/".codex/skills/safe-utf8-write/scripts"
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("action",choices=["write","replace","check"])
    args,rest=parser.parse_known_args()
    python=Path.home()/"AppData/Local/Programs/Python/Python314/python.exe"
    if not python.is_file():
        if sys.version_info<(3,12): parser.error("Safe writer needs Python >=3.12.")
        python=Path(sys.executable)
    script=SCRIPTS/{"write":"safe_write_file.py","replace":"safe_replace_text.py","check":"check_mojibake.py"}[args.action]
    if not script.is_file(): parser.error(f"Missing required safe UTF-8 script: {script}")
    return subprocess.run([str(python),"-X","utf8",str(script),*rest],cwd=ROOT).returncode
if __name__=="__main__": raise SystemExit(main())
