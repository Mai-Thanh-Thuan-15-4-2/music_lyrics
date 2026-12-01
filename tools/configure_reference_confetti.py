"""Port the supplied celebration effect into the deterministic lyric renderer."""
from pathlib import Path
import json, secrets, subprocess, sys

ROOT = Path(__file__).resolve().parents[1]

def write(path, body):
    subprocess.run([sys.executable, str(ROOT/'tools/safe_utf8.py'), 'write', '--path', str(path), '--stdin'], input=body, encoding='utf-8', check=True)

def replace(path, old, new):
    text = path.read_text(encoding='utf-8')
    if new in text:
        return
    if text.count(old) != 1:
        raise ValueError(f'Non-unique snippet: {path.name}: {old[:60]}')
    subprocess.run([sys.executable, str(ROOT/'tools/safe_utf8.py'), 'replace', '--path', str(path), '--old', old, '--new', new], check=True)

def main():
    path = ROOT/'lyric-confetti.js'
    s = path.read_text(encoding='utf-8')
    s = s.replace("colors=['#ffe09a','#ff9b81','#ecbdff','#b6eec4','#f4c46c']", "colors=['#a855f7','#ec4899','#3b82f6','#10b981','#f59e0b']")
    s = s.replace("JSON.stringify(cue.words),cue.emphasis", "JSON.stringify(cue.words),JSON.stringify(p.lyricConfetti),cue.emphasis")
    s = s.replace("const words=[],pieces=[],rng=random(817+Number(cue.id)*719),tokens=text.split(/s+/);", "const words=[],pieces=[],bursts=[],rng=random((p.lyricConfetti?.seed||817)^Math.imul(Number(cue.id),719)),tokens=text.split(/\\s+/);")
    if 'bursts.push({birth:burst' not in s:
        s = s.replace("   const count=Math.min(12,Math.max(6,Math.round((right-left)/14)));", """   if(index===0||(rng()<.32&&burst-bursts[bursts.length-1].birth>.62)){
    bursts.push({birth:burst,x:(left+right)/2+(rng()-.5)*50,y:canvas.height/2-35-rng()*55,scale:.55+rng()*.38,palette:Math.floor(rng()*3),rotation:rng()*Math.PI*2});
   }
   const count=Math.min(12,Math.max(6,Math.round((right-left)/14)));""")
    s = s.replace("vx:(rng()-.5)*165,vy:-105-rng()*100", "vx:(rng()-.5)*290,vy:-160-rng()*160")
    s = s.replace("life:.70+rng()*.45,size:5+rng()*4,spin:(rng()-.5)*6", "life:1.25+rng()*.65,size:3.5+rng()*3,spin:(rng()-.5)*10")
    s = s.replace("kind:j%3===0?'star':j%3===1?'curl':'fleck'", "kind:['star','curl','fleck','circle'][Math.floor(rng()*4)]")
    s = s.replace("canvas,words,pieces,size,", "canvas,words,pieces,bursts,size,")
    s = s.replace("y:piece.y+piece.vy*age+190*age*age", "y:piece.y+piece.vy*drag+135*age*age")
    if "else if(piece.kind==='circle')" not in s:
        s = s.replace("  }else g.fillRect", "  }else if(piece.kind==='circle'){g.beginPath();g.ellipse(0,0,r*.48,r*.38,0,0,Math.PI*2);g.fill();}else g.fillRect")
    anchor = ' function draw(g,p,t,fallback){'
    if ' function radial(g,burst,age){' not in s:
        s = s.replace(anchor, """ // Same three ring distances, ray counts, delays and palette as the supplied HTML.
 function radial(g,burst,age){
  const palettes=[['#c084fc','#f472b6','#4ade80'],['#a855f7','#fb7185','#34d399'],['#818cf8','#f43f5e','#fbbf24']],palette=palettes[burst.palette];
  g.save();g.translate(burst.x,burst.y);g.rotate(burst.rotation);g.lineWidth=1.6;g.lineCap='round';
  for(const [dist,length,count,delay,color] of [[35,12,32,0,palette[0]],[65,14,32,.08,palette[2]],[105,16,16,.15,palette[1]]]){
   const u=(age-delay)/1.4;if(u<0||u>=1)continue;
   // Solve cubic-bezier(.16,1,.3,1), matching burstAnim in the reference.
   let lo=0,hi=1,v=.5;for(let n=0;n<12;n++){v=(lo+hi)/2;const x=3*(1-v)*(1-v)*v*.16+3*(1-v)*v*v*.3+v*v*v;if(x<u)lo=v;else hi=v;}
   const e=1-Math.pow(1-v,3),alpha=u<.2?u/.2*.9:u<.7?.9-(u-.2)*.4:.7*(1-u)/.3;
   g.globalAlpha*=alpha;
   const r=dist*burst.scale*e,len=length*burst.scale*(.2+.8*e);
   g.strokeStyle=color;g.beginPath();for(let i=0;i<count;i++){const a=i*Math.PI*2/count,x=Math.cos(a),y=Math.sin(a);g.moveTo(x*r,y*r);g.lineTo(x*(r+len),y*(r+len));}g.stroke();
   g.globalAlpha/=alpha||1;
  }
  g.restore();
 }
"""+anchor)
    s = s.replace('t<c.end+1.25', 't<c.end+2')
    if 'for(const burst of q.bursts)' not in s:
        s = s.replace('   for(const piece of q.pieces){', '   for(const burst of q.bursts){const age=t-burst.birth;if(age>=0&&age<1.55){g.globalAlpha=pose.alpha*.85;radial(g,burst,age);}}\n   for(const piece of q.pieces){')
    s = s.replace("style:'word-timed-stars-curled-paper-confetti'", "style:'reference-confetti-three-ring-random-bursts'")
    if 'radialBursts:q.bursts.length' not in s:
        s = s.replace('livePieces:q.pieces.filter', 'radialBursts:q.bursts.length,livePieces:q.pieces.filter')
    s = s.replace('position,paper};', 'position,paper,radial};')
    write(path,s)
    replace(ROOT/'index.html','<script src="battlefield-scene.js"></script>','<script src="lyric-confetti.js"></script>\n<script src="battlefield-scene.js"></script>')
    replace(ROOT/'battlefield-scene.js',"  lyricExtras(g,p,t,fallback);", "  lyricExtras(g,p,t,fallback);\n  if(p.battlefieldLyrics?.exitEffect==='word-confetti'){LyricConfetti.draw(g,p,t,fallback);return;}")
    replace(ROOT/'horizon-waves.js',"(p.instrumentalWaves.beatAccents.fireworks?'firework':'bird')", "(p.instrumentalWaves.beatAccents.confetti?'confetti':p.instrumentalWaves.beatAccents.fireworks?'firework':'bird')")
    replace(ROOT/'horizon-waves.js',"   else if(item.kind==='firework'){", """   else if(item.kind==='confetti'){
    g.save();g.shadowBlur=0;g.translate(item.x,item.y);
    for(let k=0;k<5;k++)LyricConfetti.paper(g,{x:0,y:0,vx:(k-2)*32,vy:-65,color:item.color,life:item.life+.2,size:4+item.seed*2,phase:item.seed*12+k,spin:(k-2)*2,kind:['star','curl','fleck','circle','fleck'][k]},item.age);
    g.restore();
   }
   else if(item.kind==='firework'){""")
    replace(ROOT/'horizon-waves.js',"beatFireworks:flying.filter(a=>a.kind==='firework').length,", "beatFireworks:flying.filter(a=>a.kind==='firework').length,beatConfetti:flying.filter(a=>a.kind==='confetti').length,")
    folder=ROOT/'exports/tet-nay-co-nhau-air-remix'
    base=json.loads((folder/'project.json').read_text(encoding='utf-8'))
    seed=base.get('lyricConfetti',{}).get('seed',secrets.randbits(32))
    for path in [folder/'project.json',ROOT/'exports/tet-nay-co-nhau-air-remix.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='IzMzdTVk5O8':raise ValueError('Active song changed')
        p['battlefieldLyrics'].update(exitEffect='word-confetti',exitEngine='LyricConfetti.draw')
        p['lyricConfetti']=dict(enabled=True,seed=seed,reactionSeconds=.025,reference='user-supplied HTML celebration',radialRings=True,randomize=['palette','position','scale','shape','spin','velocity'],maxPiecesPerWord=12)
        p['instrumentalWaves']['beatAccents'].update(birds=False,fireworks=False,confetti=True)
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    # Reuse the proven local render harness with checks for the new effect.
    s=(ROOT/'tools/render_tet_fireworks.cjs').read_text(encoding='utf-8')
    s=s.replace('LyricFireworks','LyricConfetti').replace('a.sparks','a.pieces').replace('beatFireworks','beatConfetti').replace('fireworks-','confetti-').replace('fireworks-preview','confetti-preview').replace('Synced Fireworks Preview','Random Confetti Preview').replace('project.duration:26','project.duration:14')
    s=s.replace("  for(const spark of a.pieces)", "  if(a.words.length!==cue.words.length)throw Error('Word segmentation mismatch');\n  for(const w of a.words)if(a.pieces.filter(x=>x.wordIndex===w.index).length>12)throw Error('Too many pieces');\n  for(const spark of a.pieces)")
    write(ROOT/'tools/render_tet_confetti.cjs',s)
    write(ROOT/'tools/render_tet_confetti.py', '"""Render or check the reference confetti animation."""\nfrom pathlib import Path\nimport subprocess,sys\nROOT=Path(__file__).resolve().parents[1]\nif __name__=="__main__":raise SystemExit(subprocess.run(["node",str(ROOT/"tools/render_tet_confetti.cjs"),*sys.argv[1:]],cwd=ROOT).returncode)\n')
    readme=ROOT/'tools/README.md'
    docs='\n## Current AIR Remix confetti\n\n- Preview: `python tools/render_tet_confetti.py` (14 seconds, 1080p60).\n- Animation checks: `python tools/render_tet_confetti.py --check`.\n- Reapply reference effect: `python tools/configure_reference_confetti.py`.\n- Seeded variation changes colors, shapes, trajectories and ring positions between bursts while preserving consistent seeking and exports.\n- Older render helpers target earlier effect versions.\n'
    if '## Current AIR Remix confetti' not in readme.read_text(encoding='utf-8'):
        write(readme,readme.read_text(encoding='utf-8')+docs)
    for name in ['lyric-confetti.js','index.html','battlefield-scene.js','horizon-waves.js','tools/configure_reference_confetti.py','tools/render_tet_confetti.cjs','tools/render_tet_confetti.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)

if __name__=='__main__':main()
