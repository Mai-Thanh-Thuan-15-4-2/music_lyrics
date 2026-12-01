"""Keep the current effect commands and behavior clear after the lyric iterations."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
def main():
    path=ROOT/'tools/README.md';text=path.read_text(encoding='utf-8');prefix=text.split('## Current original recording')[0]
    p=json.loads((ROOT/'exports/tet-nay-co-nhau-original/project.json').read_text(encoding='utf-8'))
    notes='''## Current original recording

- Source: XTkFb0ZXpp8, first 3 seconds removed; original audio and per-word timing preserved.
- Singing: five-row cylindrical wheel rolling continuously downward, short two-to-four-word phrases, Oswald 104px at center. A shared monotone cubic phase removes stops at cue boundaries.
- Selected row stays full-size. Adjacent rows shrink with distance; upper/lower rows wrap into the cylinder rims.
- Colors accumulate word by word; already sung words retain their gold/rose/violet gradient in a single text pass.
- Small sparks and mini fireworks orbit the active word. ALOOO is a normal wheel row with stronger sparks.
- Flowers and individual text hops are disabled. Rap rows 13-16 retain their approved confetti effect.
- Preview: python tools/render_tet_wheel.py --scroll
- Animation checks: python tools/render_tet_wheel.py --check
- Project validation: python tools/check_project.py exports/tet-nay-co-nhau-original/project.json
- Activate the prepared project: python tools/build_tet_original.py --activate
- Older mutation helpers describe previous iterations; do not rerun them to regenerate the current design.
'''
    notes+='- Current cues: '+str(len(p['lyrics']))+'; words: '+str(sum(len(c['words']) for c in p['lyrics']))+'.\n'
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=prefix+notes,encoding='utf-8',check=True)
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(path)],check=True)
if __name__=='__main__':main()
