
"""Verify the AIR Remix preview's decode, frame rate, source audio window and lyric project."""
from pathlib import Path
import json,subprocess,sys,array,math
ROOT=Path(__file__).resolve().parents[1]
FOLDER=ROOT/"exports/tet-nay-co-nhau-air-remix"
def pcm(path,seek):
    cmd=["ffmpeg","-v","error"]
    if seek:cmd+=["-ss",str(seek)]
    cmd+=["-i",str(path),"-t","24","-vn","-ac","1","-ar","8000","-f","f32le","-"]
    data=array.array("f");data.frombytes(subprocess.check_output(cmd));return data
def main():
    project=FOLDER/"project.json"
    result=subprocess.run([sys.executable,str(ROOT/"tools/check_project.py"),str(project)],cwd=ROOT)
    if result.returncode:return result.returncode
    video=FOLDER/"Tet Nay Co Nhau - AIR Remix Preview.mp4"
    probe=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-show_format","-of","json",str(video)]))
    stream=next(s for s in probe["streams"] if s["codec_type"]=="video")
    if (stream["width"],stream["height"],stream["r_frame_rate"],int(stream["nb_frames"]))!=(1920,1080,"60/1",1440):raise ValueError("Unexpected video dimensions / fps / frame count")
    if not any(s["codec_type"]=="audio" for s in probe["streams"]):raise ValueError("Missing audio")
    subprocess.run(["ffmpeg","-v","error","-i",str(video),"-f","null","-"],check=True)
    a=pcm(FOLDER/"audio.m4a",18);b=pcm(video,0);lo=800;hi=min(len(a),len(b))-800
    corr=sum(a[i]*b[i] for i in range(lo,hi))/math.sqrt(sum(a[i]*a[i] for i in range(lo,hi))*sum(b[i]*b[i] for i in range(lo,hi)))
    if corr<.99:raise ValueError(f"Audio source window mismatch: {corr}")
    qa=json.loads((FOLDER/"animation-qa.json").read_text(encoding="utf-8"))
    if not qa["deterministic"] or qa["checkedWords"]!=384 or qa["browserErrors"]:raise ValueError("Animation QA incomplete")
    report=dict(video=video.name,width=1920,height=1080,fps=60,frames=1440,duration=24,sourceWindow=[18,42],fullDecode=True,audioCorrelation=corr,displayCues=88,timedWords=384,wordOnsetsChecked=384,wholeProjectDuration=190.101769,fullSongExport=False,manualFullListeningReview=False,timingLimitations="Known-text automatic alignment with caption boundary checks; several crop-edge and zero-duration syllable recoveries recorded in alignment.json.")
    writer=ROOT/"tools/safe_utf8.py"
    subprocess.run([sys.executable,str(writer),"write","--path",str(FOLDER/"preview-verification.json"),"--stdin"],input=json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8",cwd=ROOT,check=True)
    print(json.dumps(report,ensure_ascii=False))
    return 0
if __name__=="__main__":raise SystemExit(main())
