"""Subtle active-word enlargement and restrained ivory/champagne karaoke coloring."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    path=ROOT/'falling-lyrics.js';s=path.read_text(encoding='utf-8')
    s=s.replace("JSON.stringify(cue.words),cue.preferredLineBreak].join", "JSON.stringify(cue.words),cue.preferredLineBreak,JSON.stringify(p.lyricPerformance?.fallingPhrase?.karaoke)].join")
    old="    white.fillStyle=p.textColor||'#ffffff';white.fillText(text,x,baseline);const gradient=color.createLinearGradient(x,0,x+metric.width,0);gradient.addColorStop(0,'#ffd14a');gradient.addColorStop(.5,'#ff79ad');gradient.addColorStop(1,'#c59aff');color.fillStyle=gradient;color.fillText(text,x,baseline);\n    words.push({mark:cue.words[i],left:x,advance:metric.width,top,bottom,row:rowIndex});prefix+=text+' ';"
    new=r'''    const palette=p.lyricPerformance?.fallingPhrase?.karaoke||{},base=palette.base||'#f4eee4',sung=palette.sung||'#e4c99f';
    white.fillStyle=base;white.fillText(text,x,baseline);color.fillStyle=sung;color.fillText(text,x,baseline);
    const whiteWord=document.createElement('canvas'),goldWord=document.createElement('canvas'),textureWidth=Math.ceil(metric.width)+64,textureHeight=size*2;
    whiteWord.width=goldWord.width=textureWidth;whiteWord.height=goldWord.height=textureHeight;
    for(const [art,fill] of [[whiteWord,base],[goldWord,sung]]){const ink=art.getContext('2d');ink.font=font;ink.textBaseline='alphabetic';ink.fillStyle=fill;ink.fillText(text,32,textureHeight/2+size*.36);}
    const maxScale=1+Math.min(.10,g.measureText(' ').width*.82/Math.max(1,metric.width));
    words.push({mark:cue.words[i],left:x,advance:metric.width,top,bottom,row:rowIndex,whiteWord,goldWord,wordCenterY:baseline-size*.36,maxScale});prefix+=text+' ';'''
    if old not in s and new not in s:raise ValueError('Lyric paint hook changed')
    s=s.replace(old,new)
    a=s.index(' function colorArt(');b=s.index(' function flowerPose(',a)
    s=s[:a]+r''' function wordScale(word,t){
  if(t<=word.mark.start||t>=word.mark.end)return 1;
  const duration=word.mark.end-word.mark.start,attack=Math.min(.11,duration*.28),release=Math.min(.14,duration*.32);
  return 1+(word.maxScale-1)*smooth((t-word.mark.start)/attack)*smooth((word.mark.end-t)/release);
 }
 function colorArt(plan,t){
  const q=plan.q;if(!plan.ink){plan.ink=document.createElement('canvas');plan.ink.width=q.canvas.width;plan.ink.height=q.canvas.height;}
  const g=plan.ink.getContext('2d');g.clearRect(0,0,q.canvas.width,q.canvas.height);
  for(const word of q.words){
   const k=wordProgress(word,t),scale=wordScale(word,t),texture=word.whiteWord;
   if(!word.paint){word.paint=document.createElement('canvas');word.paint.width=texture.width;word.paint.height=texture.height;}
   const ink=word.paint.getContext('2d');ink.clearRect(0,0,texture.width,texture.height);ink.drawImage(texture,0,0);
   if(k>0){const cut=29+(word.advance+6)*k;ink.save();ink.beginPath();ink.rect(0,0,cut,texture.height);ink.clip();ink.clearRect(0,0,texture.width,texture.height);ink.drawImage(word.goldWord,0,0);ink.restore();}
   g.save();g.translate(word.left+word.advance/2,word.wordCenterY);g.scale(scale,scale);g.drawImage(word.paint,-32-word.advance/2,-texture.height/2);g.restore();
  }
  return plan.ink;
 }
'''+s[b:]
    s=s.replace('return {layout,pose,wordProgress,flowerPose,draw};','return {layout,pose,wordProgress,wordScale,flowerPose,draw};');write(path,s)
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        p['lyricPerformance']['fallingPhrase'].update(karaoke=dict(base='#f4eee4',sung='#e4c99f',gradient=False,activeWordScale=1.10,scaleAttack=.11,scaleRelease=.14,retainSungColor=True),colorMode='ivory to solid champagne progressive wipe')
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_falling.cjs';s=path.read_text(encoding='utf-8')
    anchor='   sungWordsChecked++;'
    extra="   if(FallingLyrics.wordScale(word,word.mark.start-.01)!==1||FallingLyrics.wordScale(word,word.mark.end+.01)!==1||FallingLyrics.wordScale(word,(word.mark.start+word.mark.end)/2)<=1)throw Error('Active word enlargement timing wrong');\n"+anchor
    if 'Active word enlargement timing wrong' not in s:s=s.replace(anchor,extra)
    s=s.replace('Tet Nay Co Nhau - Two Line Karaoke Preview.mp4','Tet Nay Co Nhau - Elegant Karaoke Preview.mp4')
    s=s.replace('Training Season progressive word wipe; fixed blooms; no text overlap','solid ivory/champagne word wipe and subtle enlargement; fixed blooms; no text overlap')
    write(path,s)
    for name in ['falling-lyrics.js','tools/render_tet_falling.cjs','tools/elegant_active_words.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
