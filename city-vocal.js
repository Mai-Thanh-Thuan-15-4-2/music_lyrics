/* All animation follows song time, including scrubbing and offline exports. */
window.CityVocal = (() => {
  const unit = n => Math.min(1, Math.max(0, n));
  const ease = n => { const v = unit(n); return v * v * (3 - 2 * v); };
  const localFamily = '"Studio Oswald", sans-serif';

  function lettering(g, str, y, size, tracking, color, t, delay, rise, family) {
    g.font = '700 ' + size + 'px ' + family;
    const chars = Array.from(str);
    const widths = chars.map(c => g.measureText(c).width);
    const width = widths.reduce((a,b) => a+b, 0) + Math.max(0,chars.length-1)*tracking;
    let x = 800 - width/2;
    for (let i=0;i<chars.length;i++) {
      const entry = ease((t-delay-i*.045)/.54);
      g.save();
      g.globalAlpha *= entry;
      g.fillStyle = color;
      g.fillText(chars[i],x,y+(1-entry)*rise);
      g.restore();
      x += widths[i]+tracking;
    }
  }

  function title(g, p, t, family) {
    const intro = p.intro;
    const local = t - intro.start;
    if (!intro.enabled || local < 0 || t >= intro.end) return;
    const lines = intro.lines || [intro.title || p.songTitle];
    g.save();
    g.globalAlpha = ease((local+.05)/.38)*ease((intro.end-t)/.8);
    g.textAlign='left'; g.textBaseline='alphabetic';
    g.shadowColor='rgba(8,13,32,.84)'; g.shadowBlur=14; g.shadowOffsetY=3;
    lettering(g,(intro.subtitle || p.artist || '').toUpperCase(),279,28,9,'#ffe4bb',local,.12,8,family);
    lines.forEach((line,i) => {
      lettering(g,line.toUpperCase(),437+i*136,i===0?152:134,i===0?2.4:12,
        i===0?p.textColor:p.accentColor,local,.28+i*.28,i===0?33:-23,family);
    });
    g.restore();
  }

  function marksFor(cue) {
    const tokens = cue.text.trim().split(/\s+/);
    if (cue.words?.length === tokens.length && tokens.every((s, i) => s === cue.words[i].word)) return cue.words;
    const step = (cue.end - cue.start) / tokens.length;
    return tokens.map((word, i) => ({word, start: cue.start + i * step, end: cue.start + (i + 1) * step}));
  }

  const layouts = new WeakMap();
  const paper = '#fff4df';
  const lilac = '#f1dfff';

  // Keep the outlines and shadows sharp without rerasterizing the same glyphs on every frame.
  function sprite(text, font, width, size, color, shadow) {
    const pad = 13, w = Math.ceil(width + pad * 2), h = Math.ceil(size * 1.75 + pad * 2);
    const canvas = document.createElement('canvas');
    const resolution = 1.25;
    canvas.width = Math.ceil(w * resolution);
    canvas.height = Math.ceil(h * resolution);
    const ctx = canvas.getContext('2d');
    ctx.scale(resolution, resolution);
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (shadow) {
      ctx.shadowColor = '#101428';
      ctx.shadowBlur = 4.5;
      ctx.shadowOffsetY = 2;
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(1.8, size * .031);
      ctx.strokeStyle = '#28263c';
      ctx.strokeText(text, w / 2, h / 2);
    }
    ctx.fillStyle = color;
    ctx.fillText(text, w / 2, h / 2);
    return {canvas, w, h};
  }

  function layout(g, cue, p, backing, family) {
    const requested = p.fontSize * (backing ? .55 : 1);
    const key = [cue.text, family, requested, p.accentColor, p.textColor, p.singleLine].join('|');
    const cached = layouts.get(cue);
    if (cached?.key === key && cached.source === cue.words) return cached.items;
    const marks = marksFor(cue);
    const labels = marks.map(m => m.word.replace(/[()]/g, '').toUpperCase());
    const width = backing ? 1230 : 1410;
    let size = requested;
    g.font = '700 ' + size + 'px ' + family;
    const measured = labels.map(s => g.measureText(s).width);
    let gap = g.measureText(' ').width;
    const natural = measured.reduce((a,b) => a+b, 0) + gap * (labels.length-1);
    let split = labels.length;
    // Favor a musical pause or punctuation near the middle over shrinking a whole phrase.
    if (!p.singleLine && !backing && labels.length >= 7 && natural > width * 1.26) {
      let best = Infinity, sum = 0;
      for (let i = 1; i < labels.length; i++) {
        sum += measured[i-1] + gap;
        if (i < 2 || labels.length-i < 2) continue;
        const pause = Math.min(.45, Math.max(0, marks[i].start - marks[i-1].end));
        const cost = Math.abs(2 * sum - natural) / natural - pause*.18 - (/[,?!]$/.test(labels[i-1]) ? .16 : 0);
        if (cost < best) { best = cost; split = i; }
      }
    }
    const spans = split < labels.length ? [[0,split],[split,labels.length]] : [[0,labels.length]];
    const rowWidths = spans.map(([a,b]) => measured.slice(a,b).reduce((x,y)=>x+y,0) + (b-a-1)*gap);
    const ratio = Math.min(1, width / Math.max(1,...rowWidths));
    size *= ratio; gap *= ratio;
    const font = '700 ' + size + 'px ' + family;
    const items = [];
    spans.forEach(([a,b], row) => {
      let left = 800 - rowWidths[row]*ratio/2;
      for (let i=a; i<b; i++) {
        const w = measured[i]*ratio, label = labels[i];
        items.push({
          mark:marks[i], x:left+w/2, y:(row-(spans.length-1)/2)*size*1.10, width:w, size,
          base:sprite(label,font,w,size,p.textColor || paper,true),
          gold:sprite(label,font,w,size,p.accentColor || '#ffcc89',false),
          air:sprite(label,font,w,size,lilac,false)
        });
        left += w + gap;
      }
    });
    layouts.set(cue,{key,source:cue.words,items});
    return items;
  }

  function paintWord(g, item, t, y, phrase, backing) {
    const {mark,base,width} = item;
    const airy = (mark.delivery || phrase) === 'air';
    const duration = Math.max(.06, mark.end - mark.start);
    const age = t - mark.start;
    // Ramp progressively at the consonant and hold through the vowel.
    const rise = ease((age + .042) / Math.min(.13, duration*.45 + .035));
    const tail = airy ? .28 : .16;
    const release = ease((age-duration)/tail);
    const active = rise * (1-release);
    const sweep = unit((age+.025) / (duration+.032));
    const done = ease((age+.035)/.14);
    const amount = backing ? .65 : 1;
    const lift = airy ? 8*active + 3*Math.sin(Math.PI*sweep)*active : 5*active;
    const dy = y+item.y-lift*amount;
    const left = item.x-base.w/2, top = dy-base.h/2;
    const alpha = g.globalAlpha;
    g.globalAlpha = alpha * (.69 + .31 * done);
    g.drawImage(base.canvas,left,top,base.w,base.h);
    g.globalAlpha = alpha;
    if (active < .001) return;
    const ink = airy ? item.air : item.gold;
    g.globalAlpha = alpha * active * .30;
    g.drawImage(ink.canvas,left,top,ink.w,ink.h);
    const colored = Math.min(ink.w, (ink.w-width)/2 + width*sweep + 2);
    const sx = colored / ink.w * ink.canvas.width;
    g.globalAlpha = alpha*active;
    g.drawImage(ink.canvas,0,0,sx,ink.canvas.height,left,top,colored,ink.h);
    if (airy && duration>.30) {
      g.globalAlpha = alpha * active * .12 * Math.sin(Math.PI*sweep);
      g.drawImage(ink.canvas,left,top-4-4*sweep,ink.w,ink.h);
    }
    g.globalAlpha = alpha;
  }

  let glint;
  function lightTip(g, x, y, opacity, width) {
    if (!glint) {
      glint = document.createElement('canvas');
      glint.width = 64; glint.height = 32;
      const ctx = glint.getContext('2d');
      ctx.scale(2,1);
      const light = ctx.createRadialGradient(16,16,0,16,16,16);
      light.addColorStop(0,'#fff5d9'); light.addColorStop(.14,'rgba(255,229,185,.9)');
      light.addColorStop(.43,'rgba(255,194,144,.32)'); light.addColorStop(1,'rgba(255,194,144,0)');
      ctx.fillStyle=light; ctx.fillRect(0,0,32,32);
    }
    g.save(); g.globalAlpha *= opacity;
    g.drawImage(glint,x-width/2,y-width/4,width,width/2); g.restore();
  }

  function phraseTrace(g, items, t, y) {
    // Neighboring words share the midpoint of the space; the light travels without snapping.
    let i=0;
    while(i+1<items.length && t>=items[i+1].mark.start) i++;
    const item=items[i], m=item.mark, next=items[i+1], previous=items[i-1];
    const sameRow=next && next.y===item.y;
    const stop=sameRow ? next.mark.start : m.end;
    const u=unit((t-m.start)/Math.max(.05,stop-m.start));
    const left=previous && previous.y===item.y
      ? (previous.x+previous.width/2+item.x-item.width/2)/2 : item.x-item.width/2;
    const right=sameRow ? (item.x+item.width/2+next.x-next.width/2)/2 : item.x+item.width/2;
    const x=left+(right-left)*(.74*u+.26*ease(u));
    const at=y+item.y+item.size*.66;
    const alpha=ease((t-m.start+.04)/.16);
    const exit=sameRow ? 1 : 1-ease((t-stop+.15)/.19);
    const entry=previous && previous.y===item.y ? 1 : alpha;
    const a=entry*exit;
    if(a<=.001)return;
    const first=items.find(w=>w.y===item.y);
    const rowLeft=first.x-first.width/2;
    const len=Math.min(58,Math.max(1,x-rowLeft));
    g.save(); g.globalAlpha*=a;
    const trail=g.createLinearGradient(x-len,at,x,at);
    trail.addColorStop(0,'rgba(255,210,158,0)');trail.addColorStop(1,'rgba(255,222,177,.72)');
    g.fillStyle=trail;g.fillRect(x-len,at,len,1.6);
    lightTip(g,x,at,.89,23);g.restore();
  }

  function lyrics(g,p,t,family) {
    const beats=p.beatEffect;
    const beat=(t-(beats?.beats?.[0]?.time || 0))*(beats?.bpm || 123)/60;
    const bob=beats?.enabled ? (.5-.5*Math.cos(Math.PI*beat))*(p.lyricBeatLift ?? 12)*(beats.amount ?? .75) : 0;
    const cy=p.centeredLyrics?450:p.position==='lower'?558:p.position==='upper'?325:431;
    for (let i=0; i<p.lyrics.length; i++) {
      const cue=p.lyrics[i];
      const lead=.20, after=.12;
      if (t<cue.start-lead || t>=cue.end+after) continue;
      const backing=cue.text.trim().startsWith('(');
      const phrase=backing?'air':(p.vocalPhrases?.[cue.id] || 'full');
      const incoming=ease((t-cue.start+lead)/lead);
      let exit=cue.end+after;
      for (let j=i+1; j<p.lyrics.length && p.lyrics[j].start<exit+lead; j++) {
        if (p.lyrics[j].text.trim().startsWith('(')===backing) {
          exit=Math.min(exit,p.lyrics[j].start-(p.singleLine ? .20 : .055));
          break;
        }
      }
      const outgoing=ease((t-exit+.19)/.19);
      const alpha=incoming*(1-outgoing);
      if (alpha<.002) continue;
      g.save();
      g.globalAlpha=alpha*(backing ? .94 : 1);
      const y=cy+(backing?144:0)-bob*(backing ? .48 : 1)+(1-incoming)*34-outgoing*32;
      const items=layout(g,cue,p,backing,family);
      for (const item of items) paintWord(g,item,t,y,phrase,backing);
      if (!backing && items.length) phraseTrace(g,items,t,y);
      g.restore();
    }
  }

  function family(p, fallback) { return p.font==='oswald' ? localFamily : fallback; }
  return {
    title(g,p,t,fallback){ title(g,p,t,family(p,fallback)); },
    lyrics(g,p,t,fallback){ lyrics(g,p,t,family(p,fallback)); }
  };
})();