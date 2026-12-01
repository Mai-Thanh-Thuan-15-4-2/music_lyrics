"""Keep horizontal sung lines fixed-size while each sung word makes one gentle hop."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def rep(s,old,new):
    if new in s:return s
    if s.count(old)!=1:raise ValueError('Expected unique snippet: '+old[:85])
    return s.replace(old,new)
def main():
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        p['lyricPerformance']['wordBounce']=dict(enabled=True,height=12,minSeconds=.20,maxSeconds=.30,riseFraction=.40,scale=False,angle=False,trigger='each sung word onset')
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'lyric-scroll.js';s=path.read_text(encoding='utf-8')
    anchor="  const plan={key,kind:'scroll',size,canvas,"
    new="""  const words=[],bounce=p.lyricPerformance?.wordBounce||{};let prefix='';
  const baseline=canvas.height/2+(measure.actualBoundingBoxAscent-measure.actualBoundingBoxDescent)/2;
  for(let i=0;i<cue.words.length;i++){
   const mark=cue.words[i],word=mark.word.toLocaleUpperCase('vi-VN'),left=16+g.measureText(prefix).width,bounds=g.measureText(word),origin=12+Math.max(0,bounds.actualBoundingBoxLeft),texture=document.createElement('canvas');
   texture.width=Math.ceil(origin+Math.max(bounds.width,bounds.actualBoundingBoxRight)+12);texture.height=canvas.height;
   const ink=texture.getContext('2d');ink.font=font;ink.fillStyle=p.textColor||'#ffffff';ink.textBaseline='alphabetic';ink.fillText(word,origin,baseline);
   const next=cue.words[i+1]?.start??cue.end,gap=Math.max(.08,next-mark.start),duration=Math.min(Math.max(.08,cue.end-mark.start),Math.min(Number(bounce.maxSeconds)||.30,Math.max(Number(bounce.minSeconds)||.20,gap*1.2)));
   words.push({mark,canvas:texture,origin,left,duration});prefix+=word+' ';
  }
  const plan={key,kind:'scroll',size,words,bounce,canvas,"""
    s=rep(s,anchor,new)
    anchor=' function centeredAlo(g,cue,plan,t){'
    fn=""" function wordOffset(plan,word,t){
  if(!plan.bounce?.enabled)return 0;
  const u=(t-word.mark.start)/word.duration;if(u<=0||u>=1)return 0;
  const split=Number(plan.bounce.riseFraction)||.4,lift=u<split?smooth(u/split):1-smooth((u-split)/(1-split));
  return -(Number(plan.bounce.height)||12)*lift;
 }
"""+anchor
    s=rep(s,anchor,fn)
    old="if(t>=cue.start&&t<cue.end){const a=pose(plan,cue,t);g.save();g.globalAlpha=a.alpha;g.translate(a.x,a.y);g.scale(a.scale,a.scale);g.drawImage(plan.canvas,-plan.cx,-plan.cy);g.restore();}"
    new="if(t>=cue.start&&t<cue.end){const a=pose(plan,cue,t);g.save();g.globalAlpha=a.alpha;g.translate(a.x,a.y);g.scale(a.scale,a.scale);for(const word of plan.words)g.drawImage(word.canvas,word.left-plan.cx-word.origin,-plan.cy+wordOffset(plan,word,t));g.restore();}"
    s=rep(s,old,new)
    s=rep(s,'return {draw,layout,pose,inspect};','return {draw,layout,pose,wordOffset,inspect};');write(path,s)
    path=ROOT/'tools/render_tet_original.cjs';s=path.read_text(encoding='utf-8')
    s=rep(s,'let scrollCueCount=0,aloCueCount=0,lastDirection=0;', 'let scrollCueCount=0,aloCueCount=0,bounceWordCount=0,lastDirection=0;')
    anchor="  scrollCueCount++;if(lastDirection"
    new="""  for(const word of plan.words){
   if(LyricScroll.wordOffset(plan,word,word.mark.start-.01)!==0||LyricScroll.wordOffset(plan,word,word.mark.start+word.duration+.01)!==0)throw Error('Word hop starts early or fails to settle');
   if(Math.abs(LyricScroll.wordOffset(plan,word,word.mark.start+word.duration*.4)+12)>1e-5)throw Error('Word hop is missing or too strong');
   bounceWordCount++;
  }
  scrollCueCount++;if(lastDirection"""
    s=rep(s,anchor,new)
    s=s.replace('scrollCueCount,aloCueCount,titleAccents:', 'scrollCueCount,aloCueCount,bounceWordCount,titleAccents:')
    s=rep(s,'assert.equal(qa.aloCueCount,1);', 'assert.equal(qa.aloCueCount,1);assert.equal(qa.bounceWordCount,371);')
    s=s.replace('alternating large sung lines; centered ALOOO burst; unchanged rap fireworks','fixed-size horizontal lines with sung-word domino hops; centered ALOOO; unchanged rap fireworks')
    s=s.replace('Tet Nay Co Nhau - Alternating Scroll Preview.mp4','Tet Nay Co Nhau - Domino Scroll Preview.mp4')
    s=s.replace("['scroll-right',17.8]", "['domino-first-word',18.68],['domino-next-word',18.97],['scroll-right',17.8]")
    write(path,s)
    path=ROOT/'tools/README.md';body=path.read_text(encoding='utf-8');note='\n- Sung scroll words make one 12px hop at their vocal onset, then settle. The font remains 118px and scale stays 1. ALOOO and rap retain their separate firework behavior.\n'
    if note not in body:write(path,body+note)
    for name in ['lyric-scroll.js','tools/render_tet_original.cjs','tools/add_sung_word_bounce.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
