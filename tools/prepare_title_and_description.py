"""Extract the exported title frame and save ready-to-copy publishing text."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'exports/tet-nay-co-nhau-original'
DATA=json.loads(r'''{"title":"T\u1ebeT N\u00c0Y C\u00d3 NHAU \u2013 PinKy Vanh \u00d7 Hoa V\u0169 | Lyrics Video \u2022 1080p60","description":"T\u1ebeT N\u00c0Y C\u00d3 NHAU \u2013 PinKy Vanh \u00d7 Hoa V\u0169\n\nVideo l\u1eddi b\u00e0i h\u00e1t v\u1edbi h\u00ecnh \u1ea3nh v\u00e0 hi\u1ec7u \u1ee9ng ch\u1eef \u0111\u01b0\u1ee3c th\u1ef1c hi\u1ec7n ri\u00eang.\n\nNgu\u1ed3n nh\u1ea1c / MV ch\u00ednh th\u1ee9c: https://youtu.be/XTkFb0ZXpp8\nK\u00eanh ph\u00e1t h\u00e0nh: 1988s ENTERTAINMENT\nS\u00e1ng t\u00e1c: Hoa V\u0169\nCa s\u0129: PinKy Vanh\nRap: Hoa V\u0169\nMusic producer: Truzg\nRecord & Mix Master: MD Studio\n\n\ud83d\udc49T\u1ea5t c\u1ea3  Video n\u00e0y ch\u1ec9 mang t\u00ednh ch\u1ea5t \u0111\u00f3ng g\u00f3p v\u00e0 qu\u1ea3ng b\u00e1 cho s\u1ea3n ph\u1ea9m ch\u00ednh th\u1ee9c. M\u1ecdi ng\u01b0\u1eddi h\u00e3y \u1ee7ng h\u1ed9 b\u1ea3n g\u1ed1c!\n\nB\u1ea3n quy\u1ec1n \u00e2m nh\u1ea1c thu\u1ed9c v\u1ec1 c\u00e1c t\u00e1c gi\u1ea3 v\u00e0 ch\u1ee7 s\u1edf h\u1eefu t\u01b0\u01a1ng \u1ee9ng.\n\n#TetNayCoNhau #PinKyVanh #HoaVu #Lyrics #NhacTet\n"}''')
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(path)],check=True)
def main():
    video=OUT/'Tet Nay Co Nhau - Original 1080p60.mp4'
    frame=OUT/'Tet Nay Co Nhau - Title Frame.png'
    subprocess.run(['ffmpeg','-v','error','-y','-ss','2','-i',str(video),'-frames:v','1','-update','1',str(frame)],check=True,cwd=ROOT)
    write(OUT/'youtube-title.txt',DATA['title']+'\n')
    write(OUT/'youtube-description.txt',DATA['description'])
    write(OUT/'youtube-publishing-text.txt',DATA['title']+'\n\n'+DATA['description'])
    print(str(frame),flush=True)
if __name__=='__main__':main()

