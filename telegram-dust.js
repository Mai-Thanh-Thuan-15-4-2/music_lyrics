/* A line drops from above into the center with soft echo shadows, then dissolves into fine, wind-blown dust. */
window.TelegramDust=(()=>{
  'use strict';
  const W=1600,H=900,layouts=new WeakMap(),titles=new WeakMap(),R=1.2;
  const unit=v=>Math.max(0,Math.min(1,v)),ease=v=>{v=unit(v);return v*v*(3-2*v)};
  let renderer,glUnavailable=false,fadeLayer;
  function random(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
  function gpu(){
    if(renderer||glUnavailable)return renderer;
    const canvas=document.createElement('canvas');canvas.width=W*R;canvas.height=H*R;
    const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true,antialias:false});
    if(!gl){glUnavailable=true;return null}
    const vert='attribute vec2 a_home;attribute vec2 a_motion;attribute vec4 a_color;attribute float a_birth;attribute float a_seed;uniform vec2 u_origin;uniform float u_angle;uniform float u_scale;uniform float u_elapsed;varying vec4 v_color;void main(){float age=u_elapsed-a_birth;float c=cos(u_angle),s=sin(u_angle);vec2 h=a_home*u_scale;vec2 p=vec2(c*h.x-s*h.y,s*h.x+c*h.y)+u_origin;float live=step(0.0,age)*(1.0-smoothstep(.46,.82,age));float a=max(0.0,age);p+=a_motion*a+vec2(48.0*a*a,-32.0*a*a)+vec2(sin(a_seed*13.0+a*9.0)*9.0,cos(a_seed*19.0+a*7.0)*6.0)*a;gl_Position=vec4(p.x/800.0-1.0,1.0-p.y/450.0,0,1);gl_PointSize=(2.8+fract(a_seed*43.0)*1.8)*1.2*max(.3,1.0-a*.65);v_color=vec4(a_color.rgb,a_color.a*live*exp(-a*2.3));}';
    const frag='precision mediump float;varying vec4 v_color;void main(){float r=length(gl_PointCoord-vec2(.5))*2.0;float a=v_color.a*(1.0-smoothstep(.25,1.0,r));gl_FragColor=vec4(v_color.rgb*a,a);}';
    function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
    const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vert));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    const attributes={};for(const key of ['a_home','a_motion','a_color','a_birth','a_seed'])attributes[key]=gl.getAttribLocation(program,key);
    const uniforms={};for(const key of ['u_origin','u_angle','u_scale','u_elapsed'])uniforms[key]=gl.getUniformLocation(program,key);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    renderer={canvas,gl,program,attributes,uniforms};return renderer;
  }
  function layout(g,cue,p,fallback){
    const family=p.font==='oswald'?'"Studio Oswald", sans-serif':fallback;
    const text=p.uppercase?cue.text.toLocaleUpperCase('vi-VN'):cue.text;
    const key=[text,family,p.fontSize,p.dustTitle?.fontSize,p.textColor,JSON.stringify(p.wordCracks)].join('|');
    const old=layouts.get(cue);if(old?.key===key)return old;
    let size=Number(cue.titleCard?p.dustTitle?.fontSize:p.fontSize)||84;g.font='700 '+size+'px '+family;
    size=Math.min(size,size*1380/Math.max(1,g.measureText(text).width));
    const font='700 '+size+'px '+family;g.font=font;
    const width=Math.ceil(g.measureText(text).width)+34,height=Math.ceil(size*1.95)+28;
    const art=document.createElement('canvas');art.width=width;art.height=height;
    const a=art.getContext('2d',{willReadFrequently:true});a.font=font;a.textAlign='center';a.textBaseline='middle';
    a.lineJoin='round';a.lineWidth=2;a.strokeStyle='#20202b';a.shadowColor='rgba(0,0,0,.6)';a.shadowBlur=4;a.shadowOffsetY=2;
    a.strokeText(text,width/2,height/2);a.fillStyle=p.textColor||'#fff9ef';a.fillText(text,width/2,height/2);
    const pixels=a.getImageData(0,0,width,height).data,rng=random(139+Number(cue.id)*719),vertices=[];
    for(let y=2;y<height;y+=3)for(let x=2;x<width;x+=3){
      const i=(y*width+x)*4,alpha=pixels[i+3]/255;
      if(alpha<.2||Math.max(pixels[i],pixels[i+1],pixels[i+2])<110)continue;
      const seed=rng(),birth=unit(x/width+(rng()-.5)*.035)*.22;
      vertices.push(x-width/2,y-height/2,40+rng()*115,-12-rng()*73,pixels[i]/255,pixels[i+1]/255,pixels[i+2]/255,alpha,birth,seed);
    }
    const words=[],tokens=text.split(/\s+/);
    let offset=0;
    tokens.forEach((token,i)=>{
      const left=width/2-g.measureText(text).width/2+g.measureText(tokens.slice(0,i).join(' ')+(i?' ':'')).width;
      const wordWidth=g.measureText(token).width,pad=4,cw=Math.ceil(wordWidth+pad*2),cx=Math.floor(left)-pad;
      const canvas=document.createElement('canvas');canvas.width=cw;canvas.height=height;
      const q=canvas.getContext('2d');q.drawImage(art,-cx,0);
      q.globalCompositeOperation='source-atop';
      q.lineJoin='round';q.lineCap='round';
      const randomCrack=random(941+Number(cue.id)*53+i*127);
      const paths=[];
      for(let j=0;j<Math.max(2,Math.ceil(wordWidth/29));j++){
        const x=pad+wordWidth*(j+.45)/Math.max(2,Math.ceil(wordWidth/29));
        const pts=[[x+(randomCrack()-.5)*7,height/2-size*.47]];
        for(let k=1;k<=5;k++)pts.push([x+(randomCrack()-.5)*19,height/2-size*.47+k*size*.19]);
        paths.push(pts);
        paths.push([pts[2],[pts[2][0]+(randomCrack()>.5?1:-1)*13,pts[2][1]+size*.14]]);
      }
      function trace(dx){
        q.beginPath();paths.forEach(pts=>pts.forEach(([x,y],k)=>k?q.lineTo(x+dx,y):q.moveTo(x+dx,y)));
      }
      trace(.7);q.strokeStyle='rgba(255,250,223,.85)';q.lineWidth=2.6;q.stroke();
      trace(0);q.strokeStyle='#4f302a';q.lineWidth=Math.max(1.15,size*.018);q.stroke();
      q.globalCompositeOperation='source-over';
      const mark=cue.words?.[i]||{start:cue.start,end:cue.end};
      words.push({canvas,x:cx-width/2,y:-height/2,start:mark.start,end:mark.end});
    });
    const result={key,art,words,width,height,size,vertices:new Float32Array(vertices),count:vertices.length/10,buffer:null};
    layouts.set(cue,result);return result;
  }
  function cues(p){
    if(!p.dustTitle?.enabled||p.dustTitle.style==='colored-letter-reveal')return p.lyrics;
    let title=titles.get(p.dustTitle);
    if(!title){title={id:-100,text:p.songTitle,start:p.dustTitle.start,end:p.dustTitle.end,titleCard:true};titles.set(p.dustTitle,title)}
    return [...p.lyrics,title].sort((a,b)=>a.start-b.start);
  }
  function pose(cue,t,p){
    const duration=Number(p.dustEffect?.entryDuration)||.25;
    const start=Math.max(0,cue.start-duration);
    const u=unit((t-start)/(cue.start<duration ? .20 : duration));
    const amount=1-Math.pow(1-u,2.2);
    const sway=p.dustEffect?.sway ? Math.sin(Math.max(0,t-cue.start)*1.85)*((Number(p.dustEffect?.swayDegrees)||1)*Math.PI/180)*ease(u) : 0;
    return {x:W/2,y:H/2-(1-amount)*205,scale:1,angle:sway,alpha:ease(u/.50),incoming:1-u};
  }
  function state(cue,t){
    const span=cue.end-cue.start,eraseStart=cue.end-Math.min(.30,span*.32);
    return {eraseStart,elapsed:t-eraseStart};
  }
  function remaining(g,art,s,elapsed,alpha=1,t=0,p={}){
    if(elapsed>=.255||s.alpha<.002)return;
    g.save();g.translate(s.x,s.y);g.rotate(s.angle);g.scale(s.scale,s.scale);g.globalAlpha=s.alpha*alpha;
    if(elapsed<0){
      const alpha=g.globalAlpha;
      const trail=s.incoming||0;
      if(trail>.01){
        for(let k=3;k>=1;k--){
          g.globalAlpha=alpha*.10*trail*(1-k*.18);
          g.drawImage(art.art,-art.width/2,-art.height/2-k*12,art.width,art.height);
        }
      }
      g.globalAlpha=alpha;g.drawImage(art.art,-art.width/2,-art.height/2);
    }
    else{
      if(!fadeLayer)fadeLayer=document.createElement('canvas');
      if(fadeLayer.width!==art.width)fadeLayer.width=art.width;
      if(fadeLayer.height!==art.height)fadeLayer.height=art.height;
      const a=fadeLayer.getContext('2d');a.globalCompositeOperation='source-over';a.clearRect(0,0,art.width,art.height);a.drawImage(art.art,0,0);
      const cut=unit(elapsed/.22)*art.width;
      const mask=a.createLinearGradient(cut-19,0,cut+19,0);mask.addColorStop(0,'rgba(0,0,0,0)');mask.addColorStop(1,'#000');
      a.globalCompositeOperation='destination-in';a.fillStyle=mask;a.fillRect(0,0,art.width,art.height);a.globalCompositeOperation='source-over';
      g.drawImage(fadeLayer,-art.width/2,-art.height/2);
    }
    if(p.wordCracks?.enabled&&elapsed<.14){
      for(const word of art.words||[]){
        if(t<word.start)continue;
        const active=t<word.end;
        const reveal=ease((t-word.start)/.055);
        g.globalAlpha=s.alpha*alpha*reveal*(active?1:.38)*(1-ease(Math.max(0,elapsed)/.14));
        g.drawImage(word.canvas,word.x,word.y);
      }
    }
    g.restore();
  }
  function gpuDust(r,art,s,elapsed){
    if(elapsed<0||elapsed>1.25)return;
    const {gl,program,attributes:a,uniforms:u}=r;gl.useProgram(program);
    if(!art.buffer){art.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,art.buffer);gl.bufferData(gl.ARRAY_BUFFER,art.vertices,gl.STATIC_DRAW)}
    gl.bindBuffer(gl.ARRAY_BUFFER,art.buffer);
    const attrs=[['a_home',2,0],['a_motion',2,8],['a_color',4,16],['a_birth',1,32],['a_seed',1,36]];
    for(const [name,size,offset] of attrs){gl.enableVertexAttribArray(a[name]);gl.vertexAttribPointer(a[name],size,gl.FLOAT,false,40,offset)}
    gl.uniform2f(u.u_origin,s.x,s.y);gl.uniform1f(u.u_angle,s.angle);gl.uniform1f(u.u_scale,s.scale);gl.uniform1f(u.u_elapsed,elapsed);
    gl.drawArrays(gl.POINTS,0,art.count);
  }
  function canvasDust(g,art,s,elapsed){
    if(elapsed<0||elapsed>1.25)return;
    g.save();g.translate(s.x,s.y);g.rotate(s.angle);g.scale(s.scale,s.scale);
    const v=art.vertices;
    for(let j=0;j<art.count;j+=2){
      const i=j*10,age=elapsed-v[i+8];if(age<0||age>.82)continue;
      const x=v[i]+v[i+2]*age+48*age*age+Math.sin(v[i+9]*13+age*9)*9*age;
      const y=v[i+1]+v[i+3]*age-32*age*age+Math.cos(v[i+9]*19+age*7)*6*age;
      g.globalAlpha=v[i+7]*Math.exp(-age*2.3)*(1-ease((age-.46)/.36));
      g.fillStyle='rgb('+Math.round(v[i+4]*255)+','+Math.round(v[i+5]*255)+','+Math.round(v[i+6]*255)+')';g.fillRect(x,y,2.1,2.1);
    }
    g.restore();
  }
  const titleImages=new Map();
  async function loadMedia(p){
    const artwork=p.dustTitle?.artwork;
    if(!artwork?.src)return;
    const url=new URL(artwork.src,location.href);
    if(url.origin!==location.origin)throw Error('Title artwork must be local');
    if(titleImages.has(artwork.src))return titleImages.get(artwork.src).ready;
    const img=new Image();
    const ready=new Promise((resolve,reject)=>{
      img.onload=()=>resolve(img);
      img.onerror=()=>{titleImages.delete(artwork.src);reject(Error('Title artwork unavailable'))};
    });
    titleImages.set(artwork.src,{img,ready});
    img.src=url.href;
    await ready;
  }
  function titleArtwork(g,p,t){
    const artwork=p.dustTitle?.artwork;
    if(!artwork)return;
    const resource=titleImages.get(artwork.src),img=resource?.img;
    if(!img?.complete||!img.naturalWidth||t<artwork.start||t>=artwork.end)return;
    const entry=ease((t-artwork.start)/.65),exit=ease((artwork.end-t)/.55);
    const h=(artwork.height||530)*(.94+.06*entry);
    const w=h*img.naturalWidth/img.naturalHeight;
    const x=artwork.x??W/2,y=(artwork.y??580)+(1-entry)*14;
    g.save();g.globalAlpha=entry*exit;
    g.drawImage(img,x-w/2,y-h/2,w,h);g.restore();
  }
  const titleArtworks=new Map();
  function coloredTitle(g,p,t,family){
    const title=p.dustTitle;
    if(!title?.enabled||title.style!=='colored-letter-reveal')return;
    const local=t-title.start,duration=title.end-title.start;
    if(local<0||local>=duration)return;
    const label=p.songTitle.toLocaleUpperCase('vi-VN');
    family=p.font==='oswald'?'"Studio Oswald", sans-serif':family;
    const key=[label,family,title.fontSize,JSON.stringify(title.colors)].join('|');
    let art=titleArtworks.get(key);
    if(!art){
      const probe=document.createElement('canvas').getContext('2d');
      let size=Number(title.fontSize)||148;
      probe.font='700 '+size+'px '+family;
      let widths=Array.from(label).map(ch=>probe.measureText(ch).width),tracking=3;
      let width=widths.reduce((a,b)=>a+b,0)+tracking*(widths.length-1);
      const ratio=Math.min(1,1340/width);size*=ratio;width*=ratio;tracking*=ratio;widths=widths.map(x=>x*ratio);
      let cursor=-width/2;
      const colors=title.colors||['#ffe6b0','#ffaf88','#f0a7ce','#c6baff'];
      const letters=Array.from(label).map((ch,i)=>{
        const w=widths[i],x=cursor+w/2,h=Math.ceil(size*1.8+30),cw=Math.ceil(w+40);
        cursor+=w+tracking;
        const canvas=document.createElement('canvas');canvas.width=cw*1.25;canvas.height=h*1.25;
        const a=canvas.getContext('2d');a.scale(1.25,1.25);
        a.font='700 '+size+'px '+family;a.textAlign='center';a.textBaseline='middle';
        a.lineJoin='round';a.lineWidth=2.8;a.strokeStyle='#352132';a.shadowColor='rgba(0,0,0,.72)';a.shadowBlur=8;a.shadowOffsetY=4;
        a.strokeText(ch,cw/2,h/2);
        const ink=a.createLinearGradient(cw/2-x-width/2,0,cw/2-x+width/2,0);
        colors.forEach((color,j)=>ink.addColorStop(j/(colors.length-1),color));
        a.fillStyle=ink;a.fillText(ch,cw/2,h/2);
        a.shadowBlur=0;a.shadowOffsetY=0;a.strokeStyle='rgba(255,245,227,.36)';a.lineWidth=.75;a.strokeText(ch,cw/2,h/2-.6);
        return {canvas,x,w:cw,h};
      });
      art={letters,width,size};titleArtworks.set(key,art);if(titleArtworks.size>6)titleArtworks.delete(titleArtworks.keys().next().value);
    }
    const out=ease((duration-local)/.60);
    const settled=ease(local/1.1);
    g.save();g.translate(W/2,title.y??H/2-16);
    for(let i=0;i<art.letters.length;i++){
      const letter=art.letters[i],u=ease((local-i*.055)/.6);
      const side=letter.x<0?-1:1;
      g.save();g.globalAlpha=u*out;
      g.translate(letter.x+side*(1-u)*40,0);g.scale(.90+.10*u,1);
      g.drawImage(letter.canvas,-letter.w/2,-letter.h/2,letter.w,letter.h);g.restore();
    }
    g.restore();
    g.save();g.globalAlpha=ease((local-.60)/.5)*out;
    g.font='500 25px '+family;g.textAlign='center';g.textBaseline='middle';
    g.fillStyle='#e3dcff';g.shadowColor='#1a1527';g.shadowBlur=5;
    g.fillText(title.subtitle||'CHA CHA CHA REMIX',W/2,title.subtitleY??H/2+113);
    g.shadowBlur=0;g.globalAlpha*=.70;g.strokeStyle='#f8b3bd';g.lineWidth=1.5;
    const width=114*settled;
    for(const side of [-1,1]){
      g.fillStyle='#f8b3bd';
      g.fillRect(side<0?W/2-204-width:W/2+204,(title.subtitleY??H/2+113)-.6,width,1.2);
    }
    g.restore();
  }
  function draw(g,p,t,family){
    titleArtwork(g,p,t);
    coloredTitle(g,p,t,family);
    const r=gpu();
    if(r){r.gl.viewport(0,0,r.canvas.width,r.canvas.height);r.gl.clearColor(0,0,0,0);r.gl.clear(r.gl.COLOR_BUFFER_BIT)}
    const live=[];let hasDust=false;
    for(const cue of cues(p)){
      if(t<Math.max(0,cue.start-.55))break;
      const st=state(cue,t);if(st.elapsed>1.25)continue;
      const art=layout(g,cue,p,family),s=pose(cue,Math.min(t,st.eraseStart),p);
      live.push({cue,art,s,st});
      if(st.elapsed>=0)hasDust=true;
      if(r)gpuDust(r,art,s,st.elapsed);else canvasDust(g,art,s,st.elapsed);
    }
    if(r&&hasDust){r.gl.flush();g.drawImage(r.canvas,0,0,W,H)}
    live.forEach((item,index)=>{
      let alpha=1;
      const previous=live[index-1];
      if(previous&&item.s.y<560&&previous.st.elapsed<.255)alpha=.14+.86*ease(Math.max(0,previous.st.elapsed)/.22);
      remaining(g,item.art,item.s,item.st.elapsed,alpha,t,p);
    });
  }
  function inspect(g,p,t,family){
    const visible=[];
    for(const cue of cues(p)){
      if(t<Math.max(0,cue.start-.55))break;
      const st=state(cue,t);if(st.elapsed>1.25)continue;
      const art=layout(g,cue,p,family),s=pose(cue,Math.min(t,st.eraseStart),p);
      visible.push({id:cue.id,text:cue.text,stage:st.elapsed<0?'drop-to-center':'telegram-dust',y:+s.y.toFixed(2),angle:+s.angle.toFixed(4),particles:art.count});
    }
    const art=p.dustTitle?.artwork;
    return {effect:'telegram-dust',renderer:renderer?'webgl':'canvas',visible,titleArtwork:{loaded:!!(art&&titleImages.get(art.src)?.img?.naturalWidth),active:!!(art&&t>=art.start&&t<art.end)},titleTextActive:!!(p.dustTitle?.enabled&&t>=p.dustTitle.start&&t<p.dustTitle.end)};
  }
  return {draw,inspect,loadMedia,drawTitle(g,p,t,family){titleArtwork(g,p,t);coloredTitle(g,p,t,family);}};
})();
