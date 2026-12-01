"""Keep Vietnamese diacritics intact when glyphs rotate around the arc."""
from pathlib import Path
import subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    path=ROOT/'lyric-arc.js';s=path.read_text(encoding='utf-8')
    if 'const textures=new Map()' not in s:
        s=s.replace(" 'use strict';", " 'use strict';\n const textures=new Map();")
        old="   if(char.trim())glyphs.push({char,left,right,center,u,theta,x:radius*Math.sin(theta),curveY:radius*(1-Math.cos(theta))});"
        new="""   if(char.trim()){
    const full=g.measureText(text),baseline=q.canvas.height/2+(full.actualBoundingBoxAscent-full.actualBoundingBoxDescent)/2,key=[g.font,char,baseline,p.textColor].join('|');
    let ink=textures.get(key);
    if(!ink){const bounds=g.measureText(char),origin=12+Math.max(0,bounds.actualBoundingBoxLeft),canvas=document.createElement('canvas');canvas.width=Math.ceil(origin+Math.max(bounds.width,bounds.actualBoundingBoxRight)+12);canvas.height=q.canvas.height;
     const a=canvas.getContext('2d');a.font=g.font;a.textBaseline='alphabetic';a.fillStyle=p.textColor||'#ffffff';a.fillText(char,origin,baseline);ink={canvas,origin};textures.set(key,ink);}
    glyphs.push({char,left,right,center,u,theta,ink,x:radius*Math.sin(theta),curveY:radius*(1-Math.cos(theta))});
   }"""
        if s.count(old)!=1:raise ValueError('Arc layout changed')
        s=s.replace(old,new)
        old='g.drawImage(plan.q.canvas,glyph.left,0,glyph.right-glyph.left,plan.q.canvas.height,glyph.left-glyph.center,-plan.q.cy,glyph.right-glyph.left,plan.q.canvas.height);g.restore();'
        new='g.drawImage(glyph.ink.canvas,-(glyph.right-glyph.left)/2-glyph.ink.origin,-plan.q.cy);g.restore();'
        if s.count(old)!=1:raise ValueError('Arc paint changed')
        s=s.replace(old,new);write(path,s)
    path=ROOT/'tools/render_tet_original.cjs';s=path.read_text(encoding='utf-8').replace("['arc-center-exit',19.5]","['arc-center-exit',19.75]");write(path,s)
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/'lyric-arc.js')],check=True)
if __name__=='__main__':main()
