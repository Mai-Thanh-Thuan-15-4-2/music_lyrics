"""Shorter separated word flights, a held first sentence, and gentle beat-driven title tilt."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def rep(s,old,new):
    if new in s:return s
    if s.count(old)!=1:raise ValueError('Expected unique snippet: '+old[:80])
    return s.replace(old,new)
def main():
    path=ROOT/'lyric-confetti.js';s=path.read_text(encoding='utf-8')
    s=rep(s,' function release(cue,word,p){return word.start;}', " function flightSeconds(cue,index,p){return cue===p.lyrics[0]&&index===0?.38:cue.emphasis==='microphone-call'?.72:.54;}\n function release(cue,word,p){return word.start;}")
    s=rep(s,"release(previous,previousLast,p)-(previous.emphasis==='microphone-call'?1.12:.82)+.04", 'release(previous,previousLast,p)-flightSeconds(previous,previous.words.length-1,p)+.04')
    s=rep(s,"  const words=[],pieces=[],bursts=[],rng=", "  const sequenceIndex=p.lyrics.slice(0,cueIndex).reduce((sum,c)=>sum+c.words.length,0),spread=Math.min(1.30,1410/Math.max(1,measure.width));\n  const words=[],pieces=[],bursts=[],rng=")
    s=rep(s,"const flight=cue.emphasis==='microphone-call'?1.12:.82,", 'const flight=flightSeconds(cue,index,p),')
    s=rep(s,'endScale=1.16,startY=', 'endScale=Math.min(1.08,spread*.88),startY=')
    s=rep(s,'height=startY+145+rng()*65,drift=(rng()-.5)*46,tilt=(rng()-.5)*.12;', 'height=startY+450-(255+((sequenceIndex+index)%2)*125+(rng()-.5)*12),drift=((left+right)/2-canvas.width/2)*(spread-1)+(rng()-.5)*6,tilt=(rng()-.5)*.045;')
    s=rep(s,'position,paper,radial,wordPose};','position,paper,radial,wordPose,flightSeconds};')
    write(path,s)
    path=ROOT/'battlefield-scene.js';s=path.read_text(encoding='utf-8')
    anchor='   g.globalAlpha=soft?smooth(age/1.05)*exit:alpha;'
    inserted="""   if(soft&&title.beatTilt){
    const beats=p.battlefieldLyrics?.balanceBeatTimes||[],period=60/(p.battlefieldLyrics?.balanceBpm||130);
    const beatAt=time=>{let lo=0,hi=beats.length;while(lo<hi){const m=(lo+hi)>>1;if(beats[m]<=time)lo=m+1;else hi=m;}const i=Math.max(0,lo-1),a=beats[i]??0,b=beats[i+1]??(a+period);return i+(time-a)/Math.max(.05,b-a);};
    const phase=(beatAt(t)-beatAt(title.start))/8,envelope=smooth(age/1.2)*smooth((2-phase)*8*period/1.2);
    if(phase>=0&&phase<2)g.rotate(Math.sin(phase*Math.PI*2)*.013*envelope);
   }
"""+anchor
    s=rep(s,anchor,inserted);write(path,s)
    path=OUT/'project.json';p=json.loads(path.read_text(encoding='utf-8'))
    p['lyricTitle'].update(beatTilt=True,tiltCycles=2,tiltDegrees=.745,tiltBeatsPerCycle=8)
    p['lyricConfetti'].update(flightSeconds=[.38,.54,.72],lanes=2,laneCenters=[255,380],spreadWords=True,endScale='fit-width-with-spacing')
    # The opening caption misses the first two syllables. Anchor them to the first
    # observed syllable using the original track's eighth-note interval.
    first=p['lyrics'][0];captions=json.loads((OUT/'caption-map.json').read_text(encoding='utf-8'))[0]['words'];period=60/p['battlefieldLyrics']['balanceBpm']/2
    third=captions[2]['caption']['start'];first['words'][0]['start']=round(third-period*2,3);first['words'][1]['start']=round(third-period,3)
    for i in [0,1]:first['words'][i]['end']=min(first['words'][i]['end'],first['words'][i+1]['start']);first['words'][i]['timingSource']='opening missing-caption syllable estimated from adjacent original caption and eighth-note beat'
    first['start']=first['words'][0]['start']
    p['sourceNotes']['openingMissingCaptionSyllables']='First two opening syllables bounded by the first observed caption and eighth-note beat; preview listening confirmation pending.'
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json']:write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_original.cjs';s=path.read_text(encoding='utf-8')
    s=rep(s,'w.flight<.82||w.flight>1.12','w.flight<.38||w.flight>.72')
    s=rep(s,'Math.abs(apex.scale-1.16)>1e-6','Math.abs(apex.scale-w.endScale)>1e-6')
    write(path,s)
    for name in ['lyric-confetti.js','battlefield-scene.js','tools/render_tet_original.cjs','tools/polish_original_motion.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
