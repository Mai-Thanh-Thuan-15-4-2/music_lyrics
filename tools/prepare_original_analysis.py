"""Reuse the studio's verified beat and spectrum analysers for the original source."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(OUT/'audio.m4a')]).decode().strip())
    rows=json.loads((OUT/'caption-map.json').read_text(encoding='utf-8'))
    scope=dict(duration=duration,lyrics=[dict(start=r['first'],end=min(r['last']+.4,duration)) for r in rows])
    write(OUT/'analysis-scope.json',json.dumps(scope,ensure_ascii=False,indent=2))
    beats=(ROOT/'.studio_cache/analyze-tet-nay-co-nhau-beats.py').read_text(encoding='utf-8').replace("root=Path.cwd();folder=root/'exports/tet-nay-co-nhau-air-remix'", "root=Path(__file__).resolve().parents[1];folder=root/'exports/tet-nay-co-nhau-original'")
    write(ROOT/'tools/analyze_tet_original_beats.py',beats)
    spectrum=(ROOT/'tools/analyze_tet_nay_co_nhau_spectrum.py').read_text(encoding='utf-8').replace('exports/tet-nay-co-nhau-air-remix','exports/tet-nay-co-nhau-original')
    write(ROOT/'tools/analyze_tet_original_spectrum.py',spectrum)
if __name__=='__main__':main()
