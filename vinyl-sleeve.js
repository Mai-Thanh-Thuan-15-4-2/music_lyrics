/* Canvas artwork for the vinyl-sleeve project. All positions use the studio's 1600 x 900 space. */
window.VinylSleeve = (() => {
  const tau = Math.PI * 2;
  const limit = n => Math.max(0, Math.min(1, n));
  const ease = n => { const x = limit(n); return x * x * (3 - 2 * x); };
  let record;
  let paper;

  function surface(w, h, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    paint(canvas.getContext('2d'));
    return canvas;
  }

  function circle(g, x, y, r, color, stroke = false) {
    g.beginPath();
    g.arc(x, y, r, 0, tau);
    if (stroke) { g.strokeStyle = color; g.stroke(); }
    else { g.fillStyle = color; g.fill(); }
  }

  function paperGrain() {
    return surface(192, 192, g => {
      const pixels = g.createImageData(192, 192);
      let seed = 8701;
      for (let i = 0; i < pixels.data.length; i += 4) {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        const v = seed >>> 24;
        pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = v;
        pixels.data[i + 3] = 18;
      }
      g.putImageData(pixels, 0, 0);
    });
  }

  function makeRecord() {
    return surface(900, 900, g => {
      g.translate(450, 450);
      circle(g, 0, 0, 443, '#130f11');
      const lacquer = g.createConicGradient(-0.25, 0, 0);
      for (const [at, c] of [[0,'#161316'],[.10,'#21191e'],[.16,'#978687'],[.21,'#403137'],[.29,'#0e0c0e'],[.47,'#1c171a'],[.60,'#31262b'],[.66,'#8a767a'],[.72,'#392f32'],[.82,'#0d0c0e'],[1,'#161316']]) lacquer.addColorStop(at,c);
      circle(g, 0, 0, 440, lacquer);
      for (let r = 145; r < 439; r += 2.55) {
        g.lineWidth = r % 17 < 2.6 ? 1.7 : 0.7;
        circle(g, 0, 0, r, r % 9 < 4 ? '#fff0dc30' : '#100b12a3', true);
      }
      g.lineWidth = 1.8;
      for (const r of [174,218,263,321,382,436]) circle(g,0,0,r,'#100d11aa',true);
      circle(g, 0, 0, 144, '#a12c40');
      g.save(); g.beginPath(); g.arc(0,0,142,0,tau); g.clip();
      g.fillStyle = '#f2c3aa'; g.fillRect(-144,-144,288,88);
      g.fillStyle = '#e9a58f'; g.fillRect(-144,75,288,74);
      g.restore();
      g.fillStyle = '#651e30'; g.font = 'bold 19px Georgia'; g.textAlign = 'center';
      g.fillText('DUA LIPA',0,-79);
      g.fillStyle = '#f7dac1'; g.font = 'italic 27px Georgia'; g.fillText('Training Season',0,49);
      circle(g, 0, 0, 21, '#c55159'); circle(g,0,0,7,'#24161b');
    });
  }

  function background(g, p, t, chorus) {
    paper ??= paperGrain();
    record ??= makeRecord();
    const grad = g.createLinearGradient(0, 80, 1600, 840);
    grad.addColorStop(0,'#361723'); grad.addColorStop(.59,'#6c2033'); grad.addColorStop(1,'#a94348');
    g.fillStyle = grad; g.fillRect(0,0,1600,900);
    if (chorus > 0) { g.fillStyle = 'rgba(202,52,50,' + (chorus * .36) + ')'; g.fillRect(0,0,1600,900); }
    g.fillStyle = g.createPattern(paper,'repeat'); g.fillRect(0,0,1600,900);
    const x = 1292, y = 444;
    g.save(); g.translate(x,y); g.scale(1.18,1.18);
    const shadow = g.createRadialGradient(0,10,431,0,10,461);
    shadow.addColorStop(0,'#120813aa'); shadow.addColorStop(1,'#190b1200');
    circle(g,0,10,461,shadow);
    // The groove highlights stay in the light while the printed label rotates.
    g.drawImage(record,-450,-450);
    g.save(); g.rotate(t * .46); g.beginPath(); g.arc(0,0,143,0,tau); g.clip();
    g.drawImage(record,-450,-450); g.restore();
    const spin = t * .46;
    g.lineWidth = 1.1;
    for (let i = 0; i < 11; i++) {
      const phase = spin + i * 2.41;
      g.strokeStyle = 'rgba(255,225,205,' + (.04 + .12 * Math.max(0,Math.cos(phase - 1.1))) + ')';
      g.beginPath(); g.arc(0,0,169+i*25,phase,phase+.05+(i%3)*.042); g.stroke();
    }
    g.restore();
    const shade = g.createLinearGradient(696,0,1055,0);
    shade.addColorStop(0,'#511c2c00'); shade.addColorStop(.6,'#42172542'); shade.addColorStop(1,'#42172500');
    g.fillStyle = shade; g.fillRect(696,0,359,900);
    g.strokeStyle = '#f5ddc574'; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(66,112); g.lineTo(894,112); g.stroke();
    g.fillStyle = '#f2cfb9'; g.textAlign = 'left'; g.font = '600 23px Bahnschrift, Arial';
    g.fillText(p.artist.toUpperCase(),68,86);
    g.textAlign = 'right'; g.font = 'italic 24px Georgia'; g.fillText(p.songTitle,893,87);
    const duration = p.vinylLayout.duration;
    const levels = p.vinylLayout.levels || [];
    const index = Math.floor(t * 20);
    g.save();
    for (let i = 0; i < 76; i++) {
      const level = (levels[Math.max(0,index - (75-i)*2)] || 0) / 255;
      const h = 2 + 20 * level * level;
      g.fillStyle = i > 60 ? '#f6b590a8' : '#f1c7b47a';
      g.fillRect(68 + i * 4.3, 799 - h, 2, h);
    }
    g.restore();
    g.fillStyle='#e8c6b65c'; g.fillRect(68,816,711,2);
    g.fillStyle='#ffe3c2'; g.fillRect(68,815,711*limit(t/duration),4);
    g.textAlign='right'; g.font='19px Consolas,monospace';
    g.fillText(Math.floor(t/60).toString().padStart(2,'0')+':'+Math.floor(t%60).toString().padStart(2,'0'),892,824);
  }

  function blocks(g, words, available) {
    const rows = [[]]; let width = 0;
    const space = g.measureText(' ').width;
    for (const mark of words) {
      const w = g.measureText(mark.word).width;
      if (width && width + space + w > available) { rows.push([]); width = 0; }
      rows.at(-1).push({mark, w}); width += w + space;
    }
    return rows;
  }

  function getWords(cue) {
    const supplied = cue.text.trim().split(/\s+/);
    if (cue.words?.length === supplied.length && supplied.every((s,i) => s === cue.words[i].word)) return cue.words;
    return supplied.map((word,i) => ({word,start:cue.start+(cue.end-cue.start)*i/supplied.length,end:cue.start+(cue.end-cue.start)*(i+1)/supplied.length}));
  }

  function lyrics(g, p, cue, t) {
    const marks = getWords(cue);
    let size = p.fontSize || 80, rows;
    const family = p.font === 'modern' ? 'Arial' : 'Georgia';
    do {
      g.font = 'italic ' + size + 'px ' + family;
      rows = blocks(g,marks,754);
      if (rows.length <= 3 || size <= 43) break;
      size -= 3;
    } while (true);
    const step = size * 1.14, space = g.measureText(' ').width;
    const incoming = ease((t-cue.start+.075)/.23);
    const outgoing = ease((cue.end-t+.07)/.21);
    const center = p.position==='lower' ? 555 : p.position==='upper' ? 314 : 449;
    const top = center - (rows.length-1)*step/2 + size*.29;
    g.save(); g.globalAlpha = Math.min(incoming,outgoing);
    g.translate(0,(1-incoming)*14-(1-outgoing)*6);
    g.textAlign = 'left';
    rows.forEach((row,j) => {
      let x = 74;
      for (const {mark,w} of row) {
        const y = top + j*step;
        g.fillStyle = p.textColor; g.fillText(mark.word,x,y);
        const k = limit((t-mark.start+.035)/Math.max(.10,mark.end-mark.start));
        if (k > 0) {
          g.save(); g.beginPath(); g.rect(x-size*.15,y-size*1.2,(w+size*.30)*k,size*1.55); g.clip();
          g.fillStyle = p.accentColor; g.fillText(mark.word,x,y); g.restore();
        }
        x += w+space;
      }
    });
    g.restore();
  }

  function title(g, p, opacity, elapsed) {
    g.save(); g.globalAlpha = opacity; g.textAlign = 'left';
    const parts=p.songTitle.split(/\s+/), first=parts.shift();
    g.fillStyle='#f7d7c1'; g.font='italic 142px Georgia';
    const reveal = ease((elapsed + .08)/.9);
    g.save(); g.beginPath(); g.rect(30,239,775 * reveal,217); g.clip();
    g.fillText(first,67,428 + (1 - reveal)*27,735); g.restore();
    g.font='italic 145px Georgia'; g.fillStyle=p.accentColor; const second = ease((elapsed - .2)/1.05);
    g.save(); g.beginPath(); g.rect(49,444,745 * second,174); g.clip();
    g.fillText(parts.join(' '),118,565 + (1-second)*22,670); g.restore();
    g.restore();
  }

  function draw(g,p,t,behind) {
    const layout=p.vinylLayout;
    const chorus=Math.max(0,...layout.choruses.map(([a,b])=>ease((t-a)/1.2)*ease((b-t)/1.2)));
    background(g,p,t,chorus);
    behind();
    const cue=p.lyrics.find(c=>c.start<=t && t<c.end);
    if (cue) lyrics(g,p,cue,t);
    else if ((p.intro?.enabled && t< p.intro.end) || t>=layout.outro) {
      const a=t < p.intro.end ? Math.min(ease((t+.12)/.65),ease((p.intro.end-t)/.48)) : ease((t-layout.outro)/.6);
      title(g,p,a,t>=layout.outro ? t-layout.outro : t);
    }
    const back=layout.backing?.find(b=>b.start<=t && t<b.end);
    if (back) {
      g.save(); g.textAlign='left'; g.fillStyle='#f2c4b1'; g.font='italic 32px Georgia';
      g.globalAlpha=Math.min(ease((t-back.start+.05)/.18),ease((back.end-t+.05)/.18));
      g.fillText(back.text,76,689,742); g.restore();
    }
  }
  return { draw };
})();