"""Make the explosion originate in the ink of the flying word."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def rep(s,old,new):
    if new in s:return s
    if s.count(old)!=1:raise ValueError('Expected unique snippet: '+old[:80])
    return s.replace(old,new)
def main():
    path=ROOT/'lyric-confetti.js';s=path.read_text(encoding='utf-8')
    s=rep(s," const unit=v=>", " const palettes=[['#c084fc','#f472b6','#4ade80'],['#a855f7','#fb7185','#34d399'],['#818cf8','#f43f5e','#fbbf24']];\n const unit=v=>")
    s=rep(s,"  a.fillText(text,16,baseline);", "  a.fillText(text,16,baseline);\n  const ink=a.getImageData(0,0,canvas.width,canvas.height).data;")
    s=rep(s,'sweep=0,startY=', 'sweep=.12,startY=')
    a=s.index('   bursts.push({wordIndex:index,')
    b=s.index('\n  }\n  const q=',a)
    s=s[:a]+'''   const paletteIndex=Math.floor(rng()*palettes.length),palette=palettes[paletteIndex],center=(left+right)/2,apexY=canvas.height/2+startY-height;
   bursts.push({wordIndex:index,birth:burst,x:center+drift,y:apexY,scale:.44+rng()*.16,palette:paletteIndex,rotation:rng()*Math.PI*2});
   // Sample actual letter ink, not the empty rectangular word bounds.
   const candidates=[];
   for(let y=3;y<canvas.height;y+=7)for(let x=left+2;x<right;x+=7)if(ink[(y*canvas.width+x)*4+3]>160)candidates.push({x,y});
   candidates.sort((a,b)=>a.x-b.x||a.y-b.y);
   const count=Math.min(48,candidates.length);
   for(let j=0;j<count;j++){
    const source=candidates[Math.min(candidates.length-1,Math.floor((j+rng())*candidates.length/count))],progress=unit((source.x-left)/(right-left));
    const dx=(source.x-center)*.9,dy=(source.y-canvas.height/2)*.9,angle=Math.atan2(dy,dx)+(rng()-.5)*.6,speed=110+rng()*90;
    const color=palette[Math.floor(rng()*palette.length)],value=parseInt(color.slice(1),16);
    pieces.push({wordIndex:index,x:center+drift+dx,y:apexY+dy,sourceX:source.x,sourceY:source.y,glyph:true,
     birth:burst+sweep*progress,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-30,color,rgb:[value>>16,(value>>8)&255,value&255],
     life:.95+rng()*.5,size:3+rng()*2.4,spin:(rng()-.5)*8,phase:rng()*Math.PI*2,kind:['star','curl','fleck','circle'][Math.floor(rng()*4)],seed:rng()});
   }'''+s[b:]
    s=rep(s,"g.fillStyle=piece.color;g.strokeStyle=piece.color;", """const tint=piece.glyph?smooth(age/.16):1,rgb=piece.rgb;
  const color=piece.glyph?'rgb('+rgb.map(v=>Math.round(255+(v-255)*tint)).join(',')+')':piece.color;
  g.fillStyle=color;g.strokeStyle=color;""")
    s=rep(s,'  const r=piece.size;\n  if(piece.kind', "  const r=piece.size,kind=piece.glyph&&age<.055?'fleck':piece.kind;\n  if(kind")
    s=s.replace("else if(piece.kind==='curl')", "else if(kind==='curl')").replace("else if(piece.kind==='circle')", "else if(kind==='circle')")
    s=rep(s,"  const palettes=[['#c084fc','#f472b6','#4ade80'],['#a855f7','#fb7185','#34d399'],['#818cf8','#f43f5e','#fbbf24']],palette=palettes[burst.palette];", '  const palette=palettes[burst.palette];')
    s=rep(s,'const u=(age-delay)/1.4;', 'const u=(age-delay-.045)/.90;')
    s=rep(s,'dist*burst.scale*e,len=length*burst.scale*(.2+.8*e)', 'dist*burst.scale*e,len=length*burst.scale*(.15+.55*e)')
    s=rep(s,'if(t<word.launch||t>=word.burst)continue;', 'if(t<word.launch||t>=word.burst+word.sweep)continue;')
    s=rep(s,'    g.drawImage(q.canvas,word.left,0,word.right-word.left,q.canvas.height,word.left-center,-q.cy,word.right-word.left,q.canvas.height);', '''    const cut=word.left+(word.right-word.left)*unit((t-word.burst)/word.sweep);
    if(cut<word.right)g.drawImage(q.canvas,cut,0,word.right-cut,q.canvas.height,cut-center,-q.cy,word.right-cut,q.canvas.height);''')
    s=s.replace("style:'bottom-edge-word-launch-then-apex-confetti'", "style:'bottom-launch-ink-shatter-shared-palette-fireworks'")
    write(path,s)
    path=ROOT/'tools/render_tet_confetti.cjs';s=path.read_text(encoding='utf-8')
    s=rep(s,'length>12)', 'length>48)')
    anchor='  for(const spark of a.pieces)if(spark.birth<a.words[spark.wordIndex].burst)throw Error(\'Spark appears early\');'
    s=rep(s,anchor,anchor+'''
  const pixels=a.canvas.getContext('2d').getImageData(0,0,a.canvas.width,a.canvas.height).data;
  for(const shard of a.pieces){
   const w=a.words[shard.wordIndex],ring=a.bursts[shard.wordIndex],center=(w.left+w.right)/2;
   if(!shard.glyph||pixels[(shard.sourceY*a.canvas.width+shard.sourceX)*4+3]<=160)throw Error('Shard does not originate in letter ink');
   if(Math.abs(shard.x-(center+w.drift+(shard.sourceX-center)*.9))>1e-6||Math.abs(shard.y-(a.cy+w.startY-w.height+(shard.sourceY-a.cy)*.9))>1e-6)throw Error('Word and explosion positions do not match');
   if(shard.birth>w.burst+w.sweep||Math.abs(ring.x-(center+w.drift))>1e-6||Math.abs(ring.y-(a.cy+w.startY-w.height))>1e-6)throw Error('Burst timing or center detached from word');
  }''')
    s=s.replace('Bottom Launch Fireworks Preview','Blended Word Fireworks Preview')
    s=s.replace("['apex-burst',6.65]", "['apex-burst',6.65],['ink-shatter',6.025],['ink-to-color',6.10]")
    s=s.replace('motion:"each word launches below the bottom edge, rises, then explodes at the apex"', 'motion:"bottom launch, ink fragments and fireworks share exact word apex, timing and palette"')
    write(path,s)
    folder=ROOT/'exports/tet-nay-co-nhau-air-remix'
    for path in [folder/'project.json',ROOT/'exports/tet-nay-co-nhau-air-remix.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='IzMzdTVk5O8':raise ValueError('Wrong active song')
        p['lyricConfetti'].update(maxPiecesPerWord=48,transition='letter-ink-to-particles',sharedWordBurstCenter=True,sharedWordBurstPalette=True,inkReleaseSeconds=.12,whiteToColorSeconds=.16,ringDelaySeconds=.045)
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    for name in ['lyric-confetti.js','tools/render_tet_confetti.cjs','tools/blend_word_fireworks.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
