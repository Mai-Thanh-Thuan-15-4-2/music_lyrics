"""Run a tools script with a selected Python interpreter, UTF-8, and project cwd."""
from pathlib import Path
import argparse, os, subprocess, sys
ROOT = Path(__file__).resolve().parents[1]
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--env", choices=["default","audio"], default="default")
    parser.add_argument("script")
    args, rest=parser.parse_known_args()
    script=Path(args.script)
    if not script.is_absolute():
        local=ROOT/script
        script=local if local.exists() else ROOT/"tools"/script
    script=script.resolve()
    if not script.is_file(): parser.error(f"Script not found: {script}")
    python=ROOT/".studio_cache/transcribe-env/Scripts/python.exe" if args.env=="audio" else Path(sys.executable)
    if not python.is_file(): parser.error(f"Interpreter not found: {python}")
    env=dict(os.environ, PYTHONUTF8="1", PYTHONIOENCODING="utf-8")
    return subprocess.run([str(python),"-X","utf8",str(script),*rest],cwd=ROOT,env=env).returncode
if __name__=="__main__": raise SystemExit(main())
