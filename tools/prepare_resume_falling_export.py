"""Resume a stopped raw H264 render by appending from its verified frame count."""
from pathlib import Path
import subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
def main():
    path=ROOT/'tools/render_tet_falling.cjs';s=path.read_text(encoding='utf-8')
    old="stream=fs.createWriteStream(raw);"
    new="""let resumeFrame=0;
 if(full&&process.argv.includes('--resume')&&fs.existsSync(raw)){
  const probe=spawnSync('ffprobe',['-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=nb_read_frames','-of','json',raw],{encoding:'utf8',windowsHide:true});
  if(probe.status)throw Error(probe.stderr);resumeFrame=Number(JSON.parse(probe.stdout).streams[0].nb_read_frames);
  if(!Number.isInteger(resumeFrame)||resumeFrame<0||resumeFrame>frames||resumeFrame%240!==0)throw Error('Raw render did not stop at a complete batch: '+resumeFrame);
  console.log('RESUMING',resumeFrame,'frames',resumeFrame/fps,'seconds');
 }
 stream=fs.createWriteStream(raw,{flags:resumeFrame?'a':'w'});"""
    if new not in s:
        if s.count(old)!=1:raise ValueError('Stream hook changed')
        s=s.replace(old,new).replace('for(let i=0;i<frames;i+=240)', 'for(let i=resumeFrame;i<frames;i+=240)')
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=s,encoding='utf-8',check=True)
    s=path.read_text(encoding='utf-8')
    old="const probe=spawnSync('ffprobe',['-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=nb_read_frames','-of','json',raw],{encoding:'utf8',windowsHide:true});"
    new="const supplied=process.argv.find(a=>a.startsWith('--resume-frame='));const probe=supplied?{status:0,stdout:JSON.stringify({streams:[{nb_read_frames:Number(supplied.split('=')[1])}]})}:spawnSync('ffprobe',['-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=nb_read_frames','-of','json',raw],{encoding:'utf8',windowsHide:true});"
    if old in s:
        s=s.replace(old,new)
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=s,encoding='utf-8',check=True)
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(path)],check=True)
if __name__=='__main__':main()
