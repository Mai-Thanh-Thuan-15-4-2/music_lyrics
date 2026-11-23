/* Beat envelope comes from the original audio. No wall-clock animation state. */
window.SongPulse=(()=>{
  'use strict';
  const W=1600,H=900,R=1.25;
  const unit=v=>Math.max(0,Math.min(1,v));
  const ease=v=>{v=unit(v);return v*v*(3-2*v)};
  let titleCache;
  document.fonts?.addEventListener('loadingdone',()=>{titleCache=null});
  function level(p,t){
    const a=p.audioPulse;if(!a?.values?.length)return 0;
    const f=Math.max(0,t*a.fps),i=Math.min(a.values.length-1,Math.floor(f)),j=Math.min(i+1,a.values.length-1);
    return (a.values[i]+(a.values[j]-a.values[i])*(f-Math.floor(f)))/255;
  }
  function titleArt(g,p,fallback){
    const label=(p.intro?.title||p.songTitle).toLocaleUpperCase('vi-VN');
    const family=p.font==='oswald'?'"Studio Oswald", sans-serif':fallback;
    const key=[label,family,p.intro?.finish,JSON.stringify(p.intro?.blueChromeStops||null)].join('|');
    if(titleCache?.key===key)return titleCache;
    g.font='700 154px '+family;
    const size=Math.min(154,154*1410/g.measureText(label).width),font='700 '+size+'px '+family;
    const h=320,mask=document.createElement('canvas'),base=document.createElement('canvas'),wave=document.createElement('canvas');
    for(const c of [mask,base,wave]){c.width=W*R;c.height=h*R}
    const m=mask.getContext('2d');m.scale(R,R);m.font=font;m.textAlign='center';m.textBaseline='middle';m.fillStyle='#fff';m.fillText(label,W/2,h/2);
    const b=base.getContext('2d');b.scale(R,R);b.font=font;b.textAlign='center';b.textBaseline='middle';
    b.lineJoin='round';b.lineWidth=4.5;b.strokeStyle='#10243e';
    b.shadowColor='rgba(0,0,0,.72)';b.shadowBlur=8;b.shadowOffsetY=4;
    b.strokeText(label,W/2,h/2);b.shadowBlur=0;b.shadowOffsetY=0;
    b.fillStyle='#17395c';b.fillText(label,W/2,h/2+3.2);
    const blue=b.createLinearGradient(0,45,0,278);
    (p.intro?.blueChromeStops||[[0,'#f4fbff'],[.16,'#9ad0ed'],[.35,'#6badd6'],[.47,'#d2f0ff'],[.495,'#ffffff'],[.515,'#609ac3'],[.60,'#8ac7ed'],[.77,'#d9f3ff'],[.92,'#8bbddf'],[1,'#e9f9ff']]).forEach(([s,c])=>blue.addColorStop(s,c));
    b.save();b.beginPath();b.moveTo(0,0);b.lineTo(W/2+148,0);b.lineTo(W/2-108,h);b.lineTo(0,h);b.closePath();b.clip();
    b.fillStyle="#ffffff";b.fillText(label,W/2,h/2);b.restore();
    b.save();b.beginPath();b.moveTo(W/2+148,0);b.lineTo(W,0);b.lineTo(W,h);b.lineTo(W/2-108,h);b.closePath();b.clip();
    b.fillStyle=blue;b.fillText(label,W/2,h/2);b.restore();
    b.globalCompositeOperation='source-over';b.lineWidth=1.05;b.strokeStyle='rgba(239,251,255,.8)';
    b.strokeText(label,W/2,h/2-.7);
    const a=wave.getContext('2d');a.scale(R,R);
    titleCache={key,mask,base,wave,ctx:a,h,size};return titleCache;
  }
  function title(g,p,t,fallback){
    const intro=p.intro;
    if(!intro?.enabled||t<intro.start||t>=intro.end)return;
    const art=titleArt(g,p,fallback),a=art.ctx,local=t-intro.start;
    a.clearRect(0,0,W,art.h);a.globalCompositeOperation='source-over';
    const x=((local*175)%(W+700))-350;
    const blue=a.createLinearGradient(x-285,40,x+285,280);
    blue.addColorStop(0,'rgba(255,255,255,0)');
    blue.addColorStop(.36,'rgba(255,255,255,.04)');
    blue.addColorStop(.5,'rgba(255,255,255,.55)');
    blue.addColorStop(.66,'rgba(255,255,255,.08)');
    blue.addColorStop(1,'rgba(255,255,255,0)');
    a.fillStyle=blue;a.fillRect(0,0,W,art.h);
    a.globalCompositeOperation='destination-in';a.drawImage(art.mask,0,0,W,art.h);a.globalCompositeOperation='source-over';
    const entry=ease(local/.65),alpha=entry*ease((intro.end-t)/.65);
    g.save();g.globalAlpha=alpha;g.translate(W/2,H/2+(1-entry)*14);
    const scale=.99+.01*entry;g.scale(scale,scale);
    g.drawImage(art.base,-W/2,-art.h/2,W,art.h);
    g.drawImage(art.wave,-W/2,-art.h/2,W,art.h);
    g.restore();
    g.save();g.globalAlpha=alpha*.92;
    g.font='500 26px '+(p.font==='oswald'?'"Studio Oswald", sans-serif':fallback);
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=p.accentColor||'#c1e1ff';
    g.fillText(intro.subtitle||p.subtitle||p.artist||'',W/2,H/2+133);
    g.restore();
  }
  return {level,title};
})();
