/*
 * A whole phrase falls into a fixed reading position. Each sung word then
 * leaves its position in a fan of letter-ink particles.
 */
const RisingPhrase = (() => {
  'use strict';

  const width = 1600, height = 900, centerX = width / 2, centerY = height / 2;
  const releaseDuration = .82, floatingDuration = 1.13, strandCount = 14;
  const plans = new WeakMap();
  const spectrumSamples = new WeakMap();
  const beatPeaks = new WeakMap();
  const clamp = value => Math.max(0, Math.min(1, value));
  const smooth = value => { const p = clamp(value); return p * p * (3 - 2 * p); };
  const lift = value => 1 - Math.pow(1 - clamp(value), 3);
  const ease = value => {const p = clamp(value); return p ** 3 * (10 + p * (-15 + 6 * p));};

  function backdrop(g, t) {
    const wash = g.createLinearGradient(0, 0, width, height);
    wash.addColorStop(0, '#101019');
    wash.addColorStop(.52, '#261821');
    wash.addColorStop(1, '#100d15');
    g.fillStyle = wash;
    g.fillRect(0, 0, width, height);
    const x = 1010 + Math.sin(t * .16) * 70;
    const light = g.createRadialGradient(x, 250, 10, x, 250, 710);
    light.addColorStop(0, 'rgba(155,90,68,.30)');
    light.addColorStop(.55, 'rgba(101,52,55,.14)');
    light.addColorStop(1, 'rgba(101,52,55,0)');
    g.fillStyle = light;
    g.fillRect(0, 0, width, height);
  }

  function spectrumFrame(audio, time) {
    if (!audio?.samples || !audio.frames || !audio.bands) return null;
    let samples = spectrumSamples.get(audio);
    if (!samples) {
      samples = Uint8Array.from(atob(audio.samples), char => char.charCodeAt(0));
      spectrumSamples.set(audio, samples);
    }

    const frame = Math.max(0, Math.min(audio.frames - 1, time * audio.fps));
    const index = Math.floor(frame), mix = frame - index;
    const first = index * audio.bands, next = Math.min(index + 1, audio.frames - 1) * audio.bands;
    return {bands: audio.bands, value: band => ((1 - mix) * samples[first + band] + mix * samples[next + band]) / 255};
  }

  function spectrum(g, project, time, pulse) {
    const audio = spectrumFrame(project.ricoSpectrum, time);
    if (!audio) return;
    const fade = smooth(time / .4) * smooth((project.duration - time) / .75);
    g.save();
    g.globalCompositeOperation = 'screen';
    for (const side of [1, -1]) {
      const start = side === 1 ? 54 : width - 54;
      const bandStep = 11.6;
      const light = g.createLinearGradient(start, 0, start + side * audio.bands * bandStep, 0);
      light.addColorStop(0, side === 1 ? '#ff994c' : '#ff4cef');
      light.addColorStop(.64, '#f443ad');
      light.addColorStop(1, '#ffb178');

      g.fillStyle = light;
      for (let band = 0; band < audio.bands; band++) {
        const value = audio.value(band);
        const across = band / (audio.bands - 1);
        const taper = 1 - across * .67;
        const x = start + side * band * bandStep - 2;
        const y = 812 + 24 * across * across;
        const barHeight = 3 + taper * (54 * value + 24 * pulse * (1 - across));
        g.globalAlpha = fade * (.057 + .12 * value);
        g.fillRect(x - 2, y - barHeight - 2, 8, barHeight + 7);
        g.globalAlpha = fade * (.21 + .55 * value);
        g.fillRect(x, y - barHeight, 4, barHeight);
        g.globalAlpha = fade * value * .21;
        g.fillRect(x, y + 5, 4, barHeight * .25);
      }
    }
    g.restore();
  }

  function strandEnergy(audio, index) {
    const band = Math.min(audio.bands - 1, index + Math.floor(index * .45) + 1);
    return audio.value(band) * .72 + audio.value(Math.max(0, band - 1)) * .28;
  }

  function strandY(u, index, time, energy, pulse) {
    const taper = Math.sin(Math.PI * u) ** .72;
    const phase = time * (1.75 + index * .084) + index * .65;
    const amplitude = 24 + energy * 57 + pulse * (27 - index * .8);
    const main = Math.sin(u * (10.35 + index * .47) - phase);
    const harmonics = .30 * Math.sin(u * (19.8 + index * .57) + phase * .77 + index);
    return 694 + taper * (amplitude * (main + harmonics) + (index - (strandCount - 1) / 2) * 1.7);
  }

  function floatingPair(g, x, y, age, id, strength, opacity) {
    const seed = ((Math.imul(id, 1664525) + 1013904223) >>> 0) / 4294967296;
    const drift = (seed - .5) * 76;
    const baseAlpha = g.globalAlpha * opacity;
    for (let icon = 0; icon < 2; icon++) {
      const elapsed = age - (icon ? .085 : .018);
      const life = (icon ? .93 : .83) + .11 * seed;
      if (elapsed <= 0 || elapsed >= life) continue;
      const progress = elapsed / life;
      const rise = (108 + strength * 48) * progress * (1.44 - .44 * progress);
      const side = icon ? 1 : -1;
      const px = x + side * (11 + progress * 31) + drift * progress +
                 Math.sin(progress * Math.PI * 1.4 + seed * 5) * progress * 10;
      const py = y - rise + (icon ? 2 : 0);
      const color = icon ? ['#f6b8ff', '#97e7ff', '#ffd69a'][id % 3] : ['#ffd18c', '#ff8fca', '#a6cfff'][id % 3];
      g.save();
      g.globalAlpha = baseAlpha * (.66 + strength * .28) * smooth(elapsed / .12) *
                      (1 - ease((progress - .50) / .50));
      g.fillStyle = color;
      g.shadowColor = color;
      g.shadowBlur = 8;
      if (icon) {
        const size = (22 + strength * 9) * (.66 + smooth(elapsed / .21) * .34);
        HorizonWaves.drawNote(g, { x: px, y: py, age: elapsed, seed, size, color });
      } else {
        g.translate(px, py);
        g.rotate((seed - .5) * .9 + side * progress * .65);
        LyricConfetti.drawStar(g, (8 + strength * 4) * (.66 + smooth(elapsed / .19) * .34));
      }
      g.restore();
    }
  }

  function waveBeats(audio) {
    if (!audio?.values?.length || !audio.fps) return [];
    const stored = beatPeaks.get(audio);
    if (stored) return stored;
    const peaks = [];
    for (let i = 1; i < audio.values.length - 1; i++) {
      const value = audio.values[i];
      if (value < 104 || value <= audio.values[i - 1] || value < audio.values[i + 1]) continue;
      const time = i / audio.fps;
      const beat = { time, strength: value / 255, id: i };
      const last = peaks.at(-1);
      if (!last || time - last.time >= .21) peaks.push(beat);
      else if (beat.strength > last.strength) peaks[peaks.length - 1] = beat;
    }
    beatPeaks.set(audio, peaks);
    return peaks;
  }

  function waveAccents(g, project, time, gapStart, opacity) {
    const beats = waveBeats(project.audioPulse);
    for (let index = beats.findLastIndex(beat => beat.time <= time); index >= 0; index--) {
      const beat = beats[index];
      const age = time - beat.time;
      if (age >= floatingDuration || beat.time < gapStart) break;
      const audio = spectrumFrame(project.ricoSpectrum, beat.time);
      if (!audio) continue;
      const strand = beat.id % strandCount;
      const seed = ((Math.imul(beat.id + 41, 1597334677) >>> 0) / 4294967296);
      const u = (index % 2 ? .52 : .15) + seed * .31;
      const x = 59 + (width - 118) * u;
      const y = strandY(u, strand, beat.time, strandEnergy(audio, strand), beat.strength);
      floatingPair(g, x, y, age, beat.id, beat.strength, opacity);
    }
  }

  function instrumentalWaves(g, project, time, pulse) {
    if (!project.ricoInstrumentalWaves) return;
    const cues = project.lyrics;
    const nextIndex = cues.findIndex(cue => cue.start > time);
    const previous = nextIndex < 0 ? cues.at(-1) : cues[nextIndex - 1];
    const start = previous ? previous.end + .25 : .25;
    const end = nextIndex < 0 ? project.duration : entryTime(cues, nextIndex) - .06;
    if (end - start < 1.4 || time <= start || time >= end) return;
    const audio = spectrumFrame(project.ricoSpectrum, time);
    if (!audio) return;
    const opacity = ease((time - start) / .70) * ease((end - time) / .46);
    const colors = ['#ffad65', '#ff548b', '#ff6fca', '#e45eff', '#a980ff', '#71a6ff', '#6bdfff', '#ff7b9c'];
    const nodes = 112;
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.globalCompositeOperation = 'screen';
    for (let i = 0; i < strandCount; i++) {
      const energy = strandEnergy(audio, i);
      g.beginPath();
      for (let n = 0; n <= nodes; n++) {
        const u = n / nodes;
        const x = 59 + (width - 118) * u;
        const y = strandY(u, i, time, energy, pulse);
        if (n === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.strokeStyle = colors[i % colors.length];
      g.globalAlpha = opacity * (.027 + energy * .082);
      g.lineWidth = i % 4 === 0 ? 9 : 5.5;
      g.stroke();
      g.globalAlpha = opacity * (.27 + energy * .60);
      g.lineWidth = i % 4 === 0 ? 2.5 : 1.18;
      g.stroke();
    }
    g.globalAlpha = 1;
    if (project.ricoFloatingAccents) waveAccents(g, project, time, start, opacity);
    g.restore();
  }

  function hornWaves(g, project, time) {
    const cues = project.ricoHornWaves;
    if (!cues?.hits?.length || time >= cues.end) return;
    const fadeAtEnd = smooth((cues.end - time) / .24);
    g.save();
    g.globalCompositeOperation = 'screen';
    g.lineCap = 'round';

    for (const hit of cues.hits) {
      const elapsed = time - hit.time;
      if (elapsed <= 0 || elapsed >= .99) continue;
      for (let trail = 0; trail < 3; trail++) {
        const phase = (elapsed - trail * .105) / .78;
        if (phase <= 0 || phase >= 1) continue;
        const travel = phase * (1.22 - .22 * phase);
        const alpha = fadeAtEnd * hit.strength * (1 - trail * .21) *
                      smooth(phase / .17) * (1 - smooth((phase - .47) / .53));
        const fromEdge = -86 + travel * 830;
        const span = 106 + travel * 94;
        const bend = 183 - travel * 25;
        for (const side of [1, -1]) {
          const x = side === 1 ? fromEdge : width - fromEdge;
          const light = g.createLinearGradient(0, 471 - span, 0, 471 + span);
          const tint = side === 1 ? '255,168,88' : '255,100,205';
          light.addColorStop(0, 'rgba(' + tint + ',0)');
          light.addColorStop(.24, 'rgba(' + tint + ',.74)');
          light.addColorStop(.50, side === 1 ? '#ffdda8' : '#ffd0f5');
          light.addColorStop(.76, 'rgba(' + tint + ',.74)');
          light.addColorStop(1, 'rgba(' + tint + ',0)');
          g.beginPath();
          g.moveTo(x, 471 - span);
          g.quadraticCurveTo(x + side * bend, 471, x, 471 + span);
          g.strokeStyle = light;
          g.lineWidth = 15 - trail * 3;
          g.globalAlpha = alpha * .18;
          g.stroke();
          g.lineWidth = 3.6 - trail * .75;
          g.globalAlpha = alpha * .85;
          g.stroke();
        }
      }
    }
    g.restore();
  }

  function drawTitle(g, project, t) {
    const alpha = smooth((t - .55) / .85) * (1 - smooth((t - 5.2) / .9));
    if (alpha <= 0 || !project.songTitle) return;
    g.save();
    g.globalAlpha = alpha;
    g.translate(centerX, 416 + (1 - lift((t - .55) / 1.0)) * 33);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = 'rgba(0,0,0,.68)';
    g.shadowBlur = 24;
    g.fillStyle = project.textColor || '#fff5e9';
    g.font = '600 114px "Studio Oswald", sans-serif';
    g.letterSpacing = '4px';
    g.fillText(project.songTitle.toLocaleUpperCase('vi-VN'), 0, 0, 1330);
    g.letterSpacing = '1px';
    if (project.artist) {
      g.fillStyle = project.accentColor || '#ffc38f';
      g.font = '500 25px "Studio Oswald", sans-serif';
      g.fillText(project.artist, 0, 86, 1330);
    }
    g.restore();
  }

  function getPlan(g, cue, project, fallback) {
    const size = Math.max(32, Math.min(110, Number(project.fontSize) || 92));
    const family = project.font === 'oswald' ? '"Studio Oswald", sans-serif' : fallback;
    const text = cue.text.trim().replace(/\s+/g, ' ').toLocaleUpperCase('vi-VN');
    const font = '600 ' + size + 'px ' + family;
    const key = [font, text].join('|');
    const cached = plans.get(cue);
    if (cached?.key === key) return cached;
    g.font = font;
    const width = g.measureText(text).width;
    let prefix = '';
    const words = text.split(' ').map(token => {
      const left = g.measureText(prefix).width - width / 2;
      prefix += token;
      const advance = g.measureText(prefix).width - left - width / 2;
      prefix += ' ';
      const x = left + advance / 2;
      return { token, x, advance, bias: x / Math.max(1, width / 2), particles: null };
    });
    const plan = { key, font, size, words, scale: Math.min(1, 1275 / Math.max(1, width)) };
    plans.set(cue, plan);
    return plan;
  }

  function entryTime(cues, index) {
    const cue = cues[index];
    if (cue.smoothDrop) return Math.max(0, cue.start + (cue.dropDelay ?? 0) - (cue.dropLead ?? .44));
    const previous = cues[index - 1];
    const last = previous?.words?.at(-1);
    const clear = last ? Math.min(previous.end, last.start + .06) : previous?.end ?? 0;
    return Math.max(0, cue.start - .50, Math.min(clear, cue.start - .26));
  }

  function wordTime(cue, i, count) {
    const onset = cue.words?.[i]?.start ?? cue.start + (cue.end - cue.start) * i / count;
    return Math.max(onset, cue.start + (cue.dropDelay ?? 0));
  }

  function makeParticles(cue, word, index, plan) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(word.advance) + 32;
    canvas.height = Math.ceil(plan.size * 1.75) + 24;
    const g = canvas.getContext('2d', {willReadFrequently: true});
    g.font = plan.font;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(word.token, canvas.width / 2, canvas.height / 2);
    const ink = g.getImageData(0, 0, canvas.width, canvas.height).data;
    let seed = ((Number(cue.id) || 1) * 7607) ^ (index + 1) * 12037;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const particles = [];
    for (let y = 2; y < canvas.height; y += 6) {
      for (let x = 2; x < canvas.width; x += 5) {
        if (ink[(y * canvas.width + x) * 4 + 3] < 190) continue;
        const angle = word.bias * .44 + (random() - .5) * 1.92;
        const length = 38 + random() * 122;
        particles.push({
          x: x - canvas.width / 2, y: y - canvas.height / 2,
          dx: Math.sin(angle) * length, dy: Math.cos(angle) * length,
          life: .64 + random() * .36, size: 1.1 + random() * 1.65, warm: random() < .57
        });
      }
    }
    return particles;
  }

  function drawWord(g, project, cue, plan, word, index, age, handoff) {
    if (age >= releaseDuration) return;
    const flight = ease((age - .035) / .49);
    const solid = (1 - ease((age - .13) / .34)) * handoff;
    const accent = smooth(age / .09);
    const ink = project.textColor || '#fff5e9';
    const gold = project.accentColor || '#ffc38f';
    g.save();
    g.translate(word.x + word.bias * 71 * flight, (68 + 36 * (1 - Math.abs(word.bias))) * flight);
    g.rotate(-word.bias * .17 * flight);

    const visibility = g.globalAlpha;
    if (age > .14) {
      word.particles ??= makeParticles(cue, word, index, plan);
      const progress = clamp((age - .14) / (releaseDuration - .14));
      const reveal = smooth((age - .14) / .15);
      const scatter = 1 - (1 - progress) * (1 - progress);
      for (const p of word.particles) {
        g.globalAlpha = visibility * reveal * (1 - smooth(progress / p.life)) * .86;
        if (g.globalAlpha < .008) continue;
        g.fillStyle = p.warm ? gold : ink;
        const size = p.size * (1 - progress * .45);
        g.fillRect(p.x + p.dx * scatter, p.y + p.dy * scatter, size, size);
      }
    }
    if (solid > .002) {
      g.globalAlpha = visibility * solid;
      g.lineWidth = Math.max(3, plan.size * .049);
      g.lineJoin = 'round';
      g.strokeStyle = 'rgba(20,12,19,.86)';
      g.shadowColor = 'rgba(9,5,12,.80)';
      g.shadowBlur = 12;
      g.shadowOffsetY = 3;
      g.strokeText(word.token, 0, 0);
      g.fillStyle = ink;
      g.fillText(word.token, 0, 0);
      if (accent > 0) {
        g.shadowColor = 'transparent';
        g.shadowBlur = 0;
        g.shadowOffsetY = 0;
        g.globalAlpha = visibility * solid * accent;
        g.fillStyle = gold;
        g.fillText(word.token, 0, 0);
      }
    }
    g.restore();
  }

  function draw(g, project, time, fallback) {
    drawTitle(g, project, time);
    const cues = project.lyrics;
    const tail = project.ricoFloatingAccents ? floatingDuration : releaseDuration;
    for (let index = 0; index < cues.length; index++) {
      const cue = cues[index];
      if (!cue.text.trim() || time >= cue.end + tail) continue;
      const start = entryTime(cues, index);
      if (time <= start) continue;
      const plan = getPlan(g, cue, project, fallback);
      const landingTime = cue.start + (cue.dropDelay ?? 0);
      const dropDuration = landingTime - start;
      const arrival = (time - start) / Math.max(.12, dropDuration);
      const landing = ease(arrival);
      const next = cues[index + 1];
      const fade = next?.smoothDrop ? .22 : .13;
      const lastWord = cue.words?.at(-1);
      const fadeStart = next?.smoothDrop ? Math.min(next.start - .08, Math.max(next.start - fade, lastWord?.start ?? 0)) : (next?.start ?? 0) - fade;
      const handoff = next ? ease((next.start - time) / (next.start - fadeStart)) : 1;
      const scale = plan.scale * (cue.smoothDrop ? .89 + landing * .11 : .78 + landing * .22);
      const height = cue.smoothDrop ? 92 * Math.min(1, dropDuration / .44) : 132;
      g.save();
      g.translate(centerX, centerY - (1 - landing) * height);
      g.scale(scale, scale);
      g.globalAlpha = ease((arrival - .10) / .88);
      g.font = plan.font;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      if (project.ricoFloatingAccents) {
        for (let i = 0; i < plan.words.length; i++) {
          const age = time - wordTime(cue, i, plan.words.length);
          if (age <= 0 || age >= floatingDuration) continue;
          const id = Math.max(1, (Number(cue.id) || index + 1) * 61 + i * 13);
          floatingPair(g, plan.words[i].x, -plan.size * .52, age, id, .62, .86);
        }
      }
      for (let wordIndex = 0; wordIndex < plan.words.length; wordIndex++) {
        const age = time - wordTime(cue, wordIndex, plan.words.length);
        drawWord(g, project, cue, plan, plan.words[wordIndex], wordIndex, age, handoff);
      }
      g.restore();
    }
  }

  return { backdrop, draw, spectrum, hornWaves, instrumentalWaves };
})();
