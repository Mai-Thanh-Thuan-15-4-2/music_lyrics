"""Replace text hops with a few timed yellow apricot blossoms over each sung word."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        p['lyricPerformance']['wordBounce']['enabled']=False
        p['lyricPerformance']['wordFlowers']=dict(enabled=True,kind='yellow-apricot-blossom',radius=11,petals=5,count=3,trigger='sung word onset',fadeAfterWord=.14)
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'lyric-scroll.js';s=path.read_text(encoding='utf-8')
    s=s.replace('words.push({mark,canvas:texture,origin,left,advance:bounds.width,duration,height});', 'words.push({mark,canvas:texture,origin,left,advance:bounds.width,top:baseline-canvas.height/2-bounds.actualBoundingBoxAscent,duration,height});')
    s=s.replace("size,words,bounce,canvas,", "size,words,bounce,flowers:p.lyricPerformance?.wordFlowers||{},canvas,")
    anchor=' function dustArt(plan,cue){'
    functions=r''' function bloomState(plan,word,index,t){
  if(!plan.flowers?.enabled||t<word.mark.start||t>=word.mark.end+.14)return [];
  const count=word.advance<125?2:3,result=[];
  for(let k=0;k<count;k++){
   const age=t-word.mark.start-k*.02;if(age<=0)continue;
   const alpha=smooth(age/.06)*(1-smooth((t-word.mark.end)/.14));if(alpha<.001)continue;
   const seed=((index+1)*137+k*73)%997/997;
   result.push({x:word.left-plan.cx+word.advance*(.18+.64*k/(count-1)),y:word.top+(k%2?17:6)-9*smooth(age/.35),radius:(Number(plan.flowers.radius)||11)*(.82+seed*.24)*smooth(age/.14),alpha,angle:seed*Math.PI*2+.12*smooth(age/.3)});
  }
  return result;
 }
 function blossoms(g,plan,t){
  for(const [index,word] of plan.words.entries())for(const flower of bloomState(plan,word,index,t)){
   g.save();g.globalAlpha*=flower.alpha;g.translate(flower.x,flower.y);g.rotate(flower.angle);
   const r=flower.radius;
   for(let petal=0;petal<5;petal++){
    g.save();g.rotate(petal*Math.PI*2/5);g.beginPath();g.ellipse(0,-r*.48,r*.37,r*.62,0,0,Math.PI*2);g.fillStyle=petal%2?'#ffda55':'#ffd03b';g.fill();g.strokeStyle='rgba(220,139,17,.48)';g.lineWidth=.55;g.stroke();g.restore();
   }
   g.beginPath();g.arc(0,0,r*.24,0,Math.PI*2);g.fillStyle='#e8a020';g.fill();
   g.fillStyle='#fff0a2';for(let k=0;k<5;k++){const a=k*Math.PI*2/5;g.beginPath();g.arc(Math.cos(a)*r*.13,Math.sin(a)*r*.13,Math.max(.55,r*.055),0,Math.PI*2);g.fill();}
   g.restore();
  }
 }
'''+anchor
    if ' function bloomState(' not in s:s=s.replace(anchor,functions)
    old='for(const word of plan.words)g.drawImage(word.canvas,word.left-plan.cx-word.origin,-plan.cy+wordOffset(plan,word,t));g.restore();'
    new='for(const word of plan.words)g.drawImage(word.canvas,word.left-plan.cx-word.origin,-plan.cy+wordOffset(plan,word,t));blossoms(g,plan,t);g.restore();'
    if old not in s and new not in s:raise ValueError('Word draw changed')
    s=s.replace(old,new).replace('wordOffset,shadowState,dustArt,inspect};','wordOffset,shadowState,bloomState,dustArt,inspect};');write(path,s)
    path=ROOT/'tools/render_tet_original.cjs';s=path.read_text(encoding='utf-8')
    a=s.index("   if(LyricScroll.wordOffset(plan,word,word.mark.start-.01)");b=s.index('   for(let j=0;j<=8;j++)',a)
    checks=r'''   if(LyricScroll.wordOffset(plan,word,word.mark.start+word.duration*.5)!==0)throw Error('Sung text still bounces');
   const index=plan.words.indexOf(word),flowers=LyricScroll.bloomState(plan,word,index,word.mark.start+.10);
   if(flowers.length<2||flowers.length>3||flowers.some(f=>f.radius<=0||f.alpha<=0))throw Error('Mai blossoms do not bloom on sung word');
   if(LyricScroll.bloomState(plan,word,index,word.mark.start-.01).length||LyricScroll.bloomState(plan,word,index,word.mark.end+.2).length)throw Error('Mai blossoms start early or linger');
'''
    s=s[:a]+checks+s[b:]
    s=s.replace('bounceWordCount','flowerWordCount')
    s=s.replace('continuous tail-to-head ribbon timed to vocal words; high hops, shadows and trailing dust','continuous lyric ribbon; stationary-size text; word-timed yellow mai blossoms; trailing Hoa Lac Loi dust')
    s=s.replace('Tet Nay Co Nhau - Continuous Ribbon Preview.mp4','Tet Nay Co Nhau - Mai Ribbon Preview.mp4')
    s=s.replace("['high-bounce',19.04]", "['mai-word',18.98],['mai-next-word',19.24]")
    write(path,s)
    for name in ['lyric-scroll.js','tools/render_tet_original.cjs','tools/sung_apricot_blooms.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
