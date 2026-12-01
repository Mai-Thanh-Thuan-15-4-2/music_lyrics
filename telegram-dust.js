/* A line drops from above into the center with soft echo shadows, then dissolves into fine, wind-blown dust. */
window.TelegramDust=(()=>{
  'use strict';
  const W=1600,H=900,layouts=new WeakMap(),titles=new WeakMap(),R=1.2;
  const unit=v=>Math.max(0,Math.min(1,v)),ease=v=>{v=unit(v);return v*v*(3-2*v)};
  let renderer,glUnavailable=false,fadeLayer;
  const starFloorLayers=new WeakMap(),ribbonPlans=new WeakMap(),starFallTail=1.32;
  const starColors=['#ffe1a0','#fcf5e2','#cbd7ff','#ffb6d5'];
  function random(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
  function gpu(){
    if(renderer||glUnavailable)return renderer;
    const canvas=document.createElement('canvas');canvas.width=W*R;canvas.height=H*R;
    const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true,antialias:false});
    if(!gl){glUnavailable=true;return null}
    const vert='attribute vec2 a_home;attribute vec2 a_motion;attribute vec4 a_color;attribute float a_birth;attribute float a_seed;uniform vec2 u_origin;uniform float u_angle;uniform float u_scale;uniform float u_elapsed;uniform float u_opacity;varying vec4 v_color;void main(){float age=u_elapsed-a_birth;float c=cos(u_angle),s=sin(u_angle);vec2 h=a_home*u_scale;vec2 p=vec2(c*h.x-s*h.y,s*h.x+c*h.y)+u_origin;float live=step(0.0,age)*(1.0-smoothstep(.46,.82,age));float a=max(0.0,age);p+=a_motion*a+vec2(48.0*a*a,-32.0*a*a)+vec2(sin(a_seed*13.0+a*9.0)*9.0,cos(a_seed*19.0+a*7.0)*6.0)*a;gl_Position=vec4(p.x/800.0-1.0,1.0-p.y/450.0,0,1);gl_PointSize=(2.8+fract(a_seed*43.0)*1.8)*1.2*max(.3,1.0-a*.65);v_color=vec4(a_color.rgb,a_color.a*live*exp(-a*2.3)*u_opacity);}';
    const frag='precision mediump float;varying vec4 v_color;void main(){float r=length(gl_PointCoord-vec2(.5))*2.0;float a=v_color.a*(1.0-smoothstep(.25,1.0,r));gl_FragColor=vec4(v_color.rgb*a,a);}';
    function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
    const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vert));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    const attributes={};for(const key of ['a_home','a_motion','a_color','a_birth','a_seed'])attributes[key]=gl.getAttribLocation(program,key);
    const uniforms={};for(const key of ['u_origin','u_angle','u_scale','u_elapsed','u_opacity'])uniforms[key]=gl.getUniformLocation(program,key);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    renderer={canvas,gl,program,attributes,uniforms};return renderer;
  }
  function layout(g,cue,p,fallback){
    const family=p.font==='oswald'?'"Studio Oswald", sans-serif':fallback;
    const text=p.uppercase?cue.text.toLocaleUpperCase('vi-VN'):cue.text;
    const wordStars=p.dustEffect?.wordStars===true;
    const key=[text,family,p.fontSize,p.dustTitle?.fontSize,p.textColor,JSON.stringify(p.wordCracks),p.cleanDustTypography===true,wordStars].join('|');
    const old=layouts.get(cue);if(old?.key===key&&(!wordStars||old.source===cue.words))return old;
    let size=Number(cue.titleCard?p.dustTitle?.fontSize:p.fontSize)||84;g.font='700 '+size+'px '+family;
    size=Math.min(size,size*1380/Math.max(1,g.measureText(text).width));
    const font='700 '+size+'px '+family;g.font=font;
    const width=Math.ceil(g.measureText(text).width)+34,height=Math.ceil(size*1.95)+28;
    const art=document.createElement('canvas');art.width=width;art.height=height;
    const a=art.getContext('2d',{willReadFrequently:true});a.font=font;a.textAlign='center';a.textBaseline='middle';
    a.lineJoin='round';a.lineWidth=2;a.strokeStyle='#20202b';a.shadowColor='rgba(0,0,0,.6)';a.shadowBlur=4;a.shadowOffsetY=2;
    if(p.cleanDustTypography){a.shadowColor='transparent';a.shadowBlur=0;a.shadowOffsetX=0;a.shadowOffsetY=0;}
    else a.strokeText(text,width/2,height/2);
    a.fillStyle=p.textColor||'#fff9ef';a.fillText(text,width/2,height/2);
    const pixels=a.getImageData(0,0,width,height).data,rng=random(139+Number(cue.id)*719),vertices=[];
    for(let y=2;y<height;y+=3)for(let x=2;x<width;x+=3){
      const i=(y*width+x)*4,alpha=pixels[i+3]/255;
      if(alpha<.2||Math.max(pixels[i],pixels[i+1],pixels[i+2])<110)continue;
      const seed=rng(),birth=unit(x/width+(rng()-.5)*.035)*.22;
      vertices.push(x-width/2,y-height/2,40+rng()*115,-12-rng()*73,pixels[i]/255,pixels[i+1]/255,pixels[i+2]/255,alpha,birth,seed);
    }
    const words=[],tokens=text.split(/\s+/);
    let offset=0;
    if(!p.cleanDustTypography)tokens.forEach((token,i)=>{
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
    let inkOffsetX=0,inkOffsetY=0;
    if(p.cleanDustTypography){
      let minX=width,minY=height,maxX=0,maxY=0;
      for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(pixels[(y*width+x)*4+3]>40){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
      inkOffsetX=(minX+maxX)/2-width/2;inkOffsetY=(minY+maxY)/2-height/2;
    }
    const starAnchors=[];
    if(wordStars&&cue.words){
      const left=-g.measureText(text).width/2;
      let prefix='';
      tokens.forEach((label,index)=>{
        const mark=cue.words[index];
        const from=g.measureText(prefix).width;
        prefix+=label;
        if(mark)starAnchors.push({label,x:left+(from+g.measureText(prefix).width)/2,start:mark.start,end:mark.end});
        prefix+=' ';
      });
    }
    const result={key,art,words,width,height,size,font,starAnchors,source:cue.words,inkOffsetX,inkOffsetY,vertices:new Float32Array(vertices),count:vertices.length/10,buffer:null};
    layouts.set(cue,result);return result;
  }
  function cues(p){
    if(!p.dustTitle?.enabled||p.dustTitle.style==='colored-letter-reveal')return p.lyrics;
    let title=titles.get(p.dustTitle);
    if(!title){title={id:-100,text:p.songTitle,start:p.dustTitle.start,end:p.dustTitle.end,titleCard:true};titles.set(p.dustTitle,title)}
    return [...p.lyrics,title].sort((a,b)=>a.start-b.start);
  }
  function starEntryDuration(p){
    return Number(p.dustEffect?.entryDuration)||.68;
  }
  function slidesHorizontally(cue,p){
    return p.dustEffect?.horizontalSourceLines?.some(([first,last])=>
      cue.sourceLine>=first&&cue.sourceLine<=last)??false;
  }
  function starRelease(cue){
    return Math.min(cue.end,cue.words?.at(-1)?.end??cue.end);
  }
  function starExit(cue,next,p){
    const horizontal=slidesHorizontally(cue,p);
    const duration=horizontal?.46:.105;
    const release=starRelease(cue);
    const lastOnset=cue.words?.at(-1)?.start??release;
    const earliest=Math.min(release,Math.max(cue.start+.22,lastOnset+.045));
    const start=Math.max(earliest,Math.min(release,(next?.start??Infinity)-duration));
    return {horizontal,start,end:start+duration};
  }
  function starTiming(queue,index,p,ribbons){
    const cue=queue[index];
    const exit=starExit(cue,queue[index+1],p);
    const previous=index?(ribbons.byCue.get(index-1)||starExit(queue[index-1],cue,p)):null;
    const entryStart=Math.max(0,cue.start-starEntryDuration(p),previous?.end??0);
    const entryEnd=Math.min(exit.start,Math.max(cue.start,entryStart+.46));
    return {...exit,entryStart,entryEnd};
  }
  function starPose(t,timing){
    const alpha=ease((t-timing.entryStart)/.16);
    const enter=unit((t-timing.entryStart)/Math.max(.04,timing.entryEnd-timing.entryStart));
    const exit=ease((t-timing.start)/(timing.end-timing.start));
    const glide=ease(enter);
    const drop=Math.pow(glide,1.24);
    return {x:W/2,y:H/2-(1-drop)*186+exit*42,scale:1,
      angle:0,alpha,incoming:1-drop};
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
    const wordStars=p.dustEffect?.wordStars===true;
    if(elapsed>=(wordStars?.125:.255)||s.alpha<.002||alpha<=0)return;
    g.save();g.translate(s.x,s.y);g.rotate(s.angle);g.scale(s.scale,s.scale);g.globalAlpha=s.alpha*alpha;
    if(elapsed<0){
      const alpha=g.globalAlpha;
      const trail=s.incoming||0;
      if(trail>.01&&!wordStars){
        for(let k=3;k>=1;k--){
          g.globalAlpha=alpha*.10*trail*(1-k*.18);
          g.drawImage(art.art,-art.width/2,-art.height/2-k*12,art.width,art.height);
        }
      }
      g.globalAlpha=alpha;g.drawImage(art.art,-art.width/2,-art.height/2);
      const active=art.starAnchors?.find(word=>t>=word.start&&t<word.end);
      if(active){
        g.font=art.font;
        g.textAlign='center';
        g.textBaseline='middle';
        g.fillStyle=p.accentColor||'#ffe1a0';
        g.globalAlpha=alpha*ease((t-active.start)/.055);
        g.fillText(active.label,active.x,0);
      }
    }
    else{
      if(!fadeLayer)fadeLayer=document.createElement('canvas');
      if(fadeLayer.width!==art.width)fadeLayer.width=art.width;
      if(fadeLayer.height!==art.height)fadeLayer.height=art.height;
      const a=fadeLayer.getContext('2d');a.globalCompositeOperation='source-over';a.clearRect(0,0,art.width,art.height);a.drawImage(art.art,0,0);
      const cut=wordStars?unit(elapsed/.105)*(art.width+38)-19:unit(elapsed/.22)*art.width;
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
    gl.uniform2f(u.u_origin,s.x,s.y);gl.uniform1f(u.u_angle,s.angle);gl.uniform1f(u.u_scale,s.scale);gl.uniform1f(u.u_elapsed,elapsed);gl.uniform1f(u.u_opacity,Number.isFinite(s.alpha)?s.alpha:1);
    gl.drawArrays(gl.POINTS,0,art.count);
  }
  function canvasDust(g,art,s,elapsed,opacity=1){
    if(elapsed<0||elapsed>1.25||opacity<=0)return;
    g.save();g.translate(s.x,s.y);g.rotate(s.angle);g.scale(s.scale,s.scale);
    const v=art.vertices;
    for(let j=0;j<art.count;j+=2){
      const i=j*10,age=elapsed-v[i+8];if(age<0||age>.82)continue;
      const x=v[i]+v[i+2]*age+48*age*age+Math.sin(v[i+9]*13+age*9)*9*age;
      const y=v[i+1]+v[i+3]*age-32*age*age+Math.cos(v[i+9]*19+age*7)*6*age;
      g.globalAlpha=opacity*v[i+7]*Math.exp(-age*2.3)*(1-ease((age-.46)/.36));
      g.fillStyle='rgb('+Math.round(v[i+4]*255)+','+Math.round(v[i+5]*255)+','+Math.round(v[i+6]*255)+')';g.fillRect(x,y,2.1,2.1);
    }
    g.restore();
  }
  const titleImages=new Map();
  function loadArtwork(src){
    const url=new URL(src,location.href);
    if(url.origin!==location.origin)throw Error('Artwork must be local');
    if(titleImages.has(src))return titleImages.get(src).ready;
    const img=new Image();
    const ready=new Promise((resolve,reject)=>{
      img.onload=()=>resolve(img);
      img.onerror=()=>{titleImages.delete(src);reject(Error('Artwork unavailable: '+src))};
    });
    titleImages.set(src,{img,ready});
    img.src=url.href;
    return ready;
  }
  async function loadMedia(p){
    await Promise.all([p.dustTitle?.artwork?.src,p.interludeStar?.src].filter(Boolean).map(loadArtwork));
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
  function drawWordStars(g,words,size,t,anchorAt){
    for(let i=0;i<words.length;i++){
      const word=words[i];
      const age=t-word.start,flight=.57+(i%3)*.052,burstDuration=.62;
      if(age<0||age>=flight+burstDuration)continue;
      const anchor=anchorAt(word);
      const x=Math.max(28,Math.min(W-28,anchor.x));
      const y=anchor.y-size*.68*anchor.scale-12;
      const dx=(i%2?1:-1)*(16+(i%4)*8),rise=88+(i%3)*27;
      const color=['#ffda86','#d7dcff','#f9acda'][i%3];
      g.save();
      for(let k=3;k>=0;k--){
        const tail=age-k*.048;
        if(tail<0||tail>=flight+.15)continue;
        const travel=ease(tail/flight);
        g.save();
        g.translate(x+dx*travel,y-rise*travel);
        g.rotate((i%2?1:-1)*(.3+travel*1.8));
        g.fillStyle=k?color:'#fff2c7';
        g.shadowColor=color;
        g.shadowBlur=k?6:16;
        g.globalAlpha=ease(tail/.16)*(1-ease((tail-flight)/.15))*(k?.36/k:1);
        LyricConfetti.drawStar(g,(5+travel*10)*(k?.53:1));
        g.restore();
      }
      if(age>=flight){
        const burstAge=age-flight;
        const u=burstAge/burstDuration;
        const spread=1-Math.pow(1-u,2.1);
        const opacity=ease(burstAge/.12)*(1-ease(u));
        g.translate(x+dx,y-rise);
        g.shadowColor=color;
        g.shadowBlur=10;
        g.strokeStyle=color;
        g.fillStyle=color;
        g.globalAlpha=opacity*.52;
        g.lineWidth=1.6;
        g.beginPath();
        g.arc(0,0,5+24*spread,0,Math.PI*2);
        g.stroke();
        for(let k=0;k<10;k++){
          const angle=k*Math.PI/5+i*.38;
          const r=10+spread*(33+(k%4)*9);
          g.save();
          g.translate(Math.cos(angle)*r,Math.sin(angle)*r+18*u*u);
          g.rotate(angle+u*2);
          g.globalAlpha=opacity*(k%2?.62:1);
          g.fillStyle=k%2?color:'#fff3d0';
          LyricConfetti.drawStar(g,(k%2?2.6:4.1)*(1-u*.58));
          g.restore();
        }
      }
      g.restore();
    }
  }
  function fallingStarPlan(art){
    if(art.fallingStars)return art.fallingStars;
    const count=Math.min(176,Math.ceil(art.count/9)),ink=art.vertices;
    art.fallingStars=Array.from({length:count},(_,index)=>{
      const v=Math.floor((index+.5)*art.count/count)*10;
      const seed=ink[v+9],top=H/2+ink[v+1],floor=H-9-seed*29;
      const speed=56+seed*85,gravity=598+seed*236;
      const landing=(Math.sqrt(speed*speed+4*gravity*(floor-top))-speed)/(2*gravity);
      return {index,seed,x:W/2+ink[v],top,floor,speed,gravity,landing,birth:ink[v+8]*.53,
        radius:2.4+seed*4.2,inkAlpha:ink[v+7],stays:index%7===0};
    });
    return art.fallingStars;
  }
  function paintFallingStar(g,star,age,opacity){
    if(opacity<=.008)return;
    const moving=Math.min(age,star.landing),grounded=age>=star.landing;
    const drift=(star.seed-.5)*160*moving+Math.sin(moving*6+star.index)*29*moving;
    const y=grounded?star.floor:star.top+star.speed*moving+star.gravity*moving*moving;
    g.save();
    g.translate(star.x+drift,y);
    g.rotate(star.index*.63+moving*(star.seed-.5)*9);
    g.fillStyle=starColors[star.index%starColors.length];
    g.globalAlpha=star.inkAlpha*opacity;
    LyricConfetti.drawStar(g,star.radius*(1-.53*ease(moving/star.landing)));
    g.restore();
  }
  function drawFallingStars(g,art,elapsed){
    if(elapsed<0||elapsed>=starFallTail)return;
    for(const star of fallingStarPlan(art)){
      const age=elapsed-star.birth;
      if(age<0)continue;
      const grounded=ease((age-star.landing)/.26);
      const opacity=ease(age/.047)*(1-grounded*(star.stays?.53:1));
      paintFallingStar(g,star,age,opacity);
    }
  }
  function drawSettledStars(g,p,queue,t,family){
    const key=JSON.stringify([p.font,p.fontSize,p.uppercase,p.textColor,family,p.dustEffect?.horizontalSourceLines,
      queue.map(cue=>[cue.text,cue.sourceLine,cue.start,cue.words?.at(-1)?.start,starRelease(cue)])]);
    let layer=starFloorLayers.get(p);
    if(!layer||layer.key!==key||layer.lyrics!==p.lyrics){
      const canvas=document.createElement('canvas');
      canvas.width=W;canvas.height=48;
      layer={canvas,ctx:canvas.getContext('2d',{willReadFrequently:true}),key,lyrics:p.lyrics,count:0};
      starFloorLayers.set(p,layer);
    }
    const settleAt=i=>starExit(queue[i],queue[i+1],p).start+starFallTail;
    if(layer.count&&t<settleAt(layer.count-1)){
      layer.canvas.width=W;
      layer.count=0;
    }
    layer.ctx.save();
    layer.ctx.translate(0,48-H);
    while(layer.count<queue.length&&t>=settleAt(layer.count)){
      const cue=queue[layer.count++];
      if(slidesHorizontally(cue,p))continue;
      const art=layout(g,cue,p,family);
      for(const star of fallingStarPlan(art)){
        if(star.stays)paintFallingStar(layer.ctx,star,star.landing,.47);
      }
    }
    layer.ctx.restore();
    if(layer.count)g.drawImage(layer.canvas,0,H-48);
  }
  function prepareRibbons(g,p,queue,fallback){
    const size=Number(p.fontSize)||82;
    const family=p.font==='oswald'?'"Studio Oswald", sans-serif':fallback;
    const font='700 '+size+'px '+family;
    const key=JSON.stringify([font,p.uppercase,p.dustEffect?.horizontalSourceLines,
      queue.map(c=>[c.id,c.sourceLine,c.text,c.start,c.end,c.words?.map(w=>[w.start,w.end])])]);
    const old=ribbonPlans.get(p);
    if(old?.key===key)return old;
    const plan={key,byCue:new Map(),runs:[]};
    g.save();
    g.font=font;
    const space=g.measureText(' ').width+8;
    for(let i=0;i<queue.length;i++){
      if(!slidesHorizontally(queue[i],p))continue;
      const first=i,words=[];
      let width=0;
      while(i<queue.length&&slidesHorizontally(queue[i],p)){
        const cue=queue[i];
        const text=p.uppercase?cue.text.toLocaleUpperCase('vi-VN'):cue.text;
        const tokens=text.trim().split(/\s+/);
        tokens.forEach((label,j)=>{
          if(!label)return;
          const mark=cue.words?.[j],advance=g.measureText(label).width;
          words.push({label,x:width+advance/2,width:advance,
            start:mark?.start??cue.start+(cue.end-cue.start)*j/tokens.length,
            end:mark?.end??cue.start+(cue.end-cue.start)*(j+1)/tokens.length});
          width+=advance+space;
        });
        i++;
      }
      const next=queue[i],last=queue[i-1],previous=queue[first-1];
      if(!words.length){i--;continue;}
      width-=space;
      const start=words[0].start,tail=words.at(-1);
      const entryStart=Math.max(start,previous?starExit(previous,queue[first],p).end:0);
      const end=Math.max(tail.start+.24,Math.min(starRelease(last)+.85,next?.start??Infinity));
      const anchor=W/2,nodes=[{t:entryStart,x:words[0].x-anchor}];
      // Space the timing anchors out so vocal runs flow without syllable-by-syllable speed jumps.
      for(const word of words.slice(1,-1)){
        if(word.start-nodes.at(-1).t>=2.55&&tail.start-word.start>=1.55){
          nodes.push({t:word.start,x:word.x-anchor});
        }
      }
      if(tail.start>nodes.at(-1).t+.04)nodes.push({t:tail.start,x:tail.x-anchor});
      nodes.push({t:end,x:width+24});
      const velocities=nodes.slice(1).map((node,j)=>(node.x-nodes[j].x)/(node.t-nodes[j].t));
      const slopes=nodes.map((node,j)=>j===0?velocities[0]:j===nodes.length-1?0:
        2/(1/velocities[j-1]+1/velocities[j]));
      const run={id:'ribbon-'+queue[first].id,start,entryStart,end,words,width,font,size,nodes,slopes};
      for(let j=first;j<i;j++)plan.byCue.set(j,run);
      plan.runs.push(run);
      i--;
    }
    g.restore();
    ribbonPlans.set(p,plan);
    return plan;
  }
  function ribbonPoint(word,offset,t){
    const x=word.x-offset;
    const phase=x*.007+t*1.33;
    return {x,y:H/2+14*Math.sin(phase),angle:.027*Math.cos(phase),scale:1};
  }
  function drawRibbon(g,p,run,t){
    const offset=LyricScroll.flowAt(run,t),alpha=ease((t-run.entryStart)/.21);
    g.save();
    g.font=run.font;
    g.textAlign='center';
    g.textBaseline='middle';
    g.lineJoin='round';
    g.lineWidth=2.3;
    g.strokeStyle='#20202b';
    for(const word of run.words){
      const point=ribbonPoint(word,offset,t);
      if(point.x+word.width/2<-12||point.x-word.width/2>W+12)continue;
      g.save();
      g.translate(point.x,point.y);
      g.rotate(point.angle);
      g.globalAlpha=alpha;
      g.strokeText(word.label,0,0);
      g.fillStyle=p.textColor||'#fff9ef';
      g.fillText(word.label,0,0);
      if(t>=word.start&&t<word.end){
        g.fillStyle=p.accentColor||'#ffe1a0';
        g.globalAlpha*=ease((t-word.start)/.055);
        g.fillText(word.label,0,0);
      }
      g.restore();
    }
    g.restore();
  }
  function drawInterludeStar(g,p,t){
    const src=p.interludeStar?.src;
    if(!src)return;
    const img=titleImages.get(src)?.img;
    const sample=HorizonWaves.sample(p,t);
    if(!img?.naturalWidth||!sample)return;
    const values=HorizonWaves.bars(p,sample),half=values.length/2;
    const center=W/2,baseline=H/2;
    g.save();
    g.lineCap='round';
    g.globalCompositeOperation='screen';
    const light=g.createLinearGradient(0,baseline-112,0,baseline+112);
    light.addColorStop(0,'#839df0');
    light.addColorStop(.45,'#d4b5fe');
    light.addColorStop(.51,'#fff0d9');
    light.addColorStop(1,'#b678af');
    g.strokeStyle=light;
    for(let i=0;i<half;i++){
      const power=values[half+i]/255;
      const taper=.36+.64*Math.sin(Math.PI*(.22+.78*(i/(half-1))))**.7;
      const reach=(7+93*power**1.18)*taper;
      const distance=139+i*15.6;
      g.beginPath();
      g.moveTo(center-distance,baseline-reach);
      g.lineTo(center-distance,baseline+reach);
      g.moveTo(center+distance,baseline-reach);
      g.lineTo(center+distance,baseline+reach);
      g.globalAlpha=sample.opacity*(.09+.11*power);
      g.lineWidth=12;
      g.stroke();
      g.globalAlpha=sample.opacity*(.39+.58*power);
      g.lineWidth=3.7;
      g.stroke();
    }
    g.globalCompositeOperation='source-over';
    g.globalAlpha=sample.opacity;
    g.translate(center,baseline+3*Math.sin(t*.94));
    g.rotate(.04*Math.sin((t-sample.start)*1.32));
    const size=239*(.96+.11*sample.bass+.055*sample.energy);
    g.drawImage(img,-size/2,-size/2,size,size);
    g.restore();
  }
  function drawStarScene(g,p,t,family){
    const queue=cues(p),lookAhead=starEntryDuration(p),sparkles=[];
    const ribbons=prepareRibbons(g,p,queue,family);
    drawSettledStars(g,p,queue,t,family);
    let visible;
    for(let i=0;i<queue.length;i++){
      const cue=queue[i];
      if(t<Math.max(0,cue.start-lookAhead))break;
      if(ribbons.byCue.has(i)||t>=cue.end+starFallTail)continue;
      const timing=starTiming(queue,i,p,ribbons);
      const elapsed=t-timing.start;
      if(elapsed>=starFallTail)continue;
      const art=layout(g,cue,p,family);
      drawFallingStars(g,art,elapsed);
      if(t>=timing.entryStart&&t<timing.end)visible={art,timing,elapsed};
      if(t>=cue.start)sparkles.push({art,timing});
    }
    const ribbon=ribbons.runs.find(run=>t>=run.entryStart&&t<run.end);
    if(ribbon)drawRibbon(g,p,ribbon,t);
    else if(visible){
      const {art,timing,elapsed}=visible;
      remaining(g,art,starPose(t,timing),elapsed,1,t,p);
    }else drawInterludeStar(g,p,t);
    for(const {art,timing} of sparkles){
      drawWordStars(g,art.starAnchors,art.size,t,word=>{
        const pose=starPose(word.start,timing);
        return {...pose,x:pose.x+word.x*pose.scale};
      });
    }
    for(const run of ribbons.runs){
      if(t<run.start||t>run.end+starFallTail)continue;
      drawWordStars(g,run.words,run.size,t,word=>
        ribbonPoint(word,LyricScroll.flowAt(run,word.start),word.start));
    }
  }
  function draw(g,p,t,family){
    titleArtwork(g,p,t);
    coloredTitle(g,p,t,family);
    if(p.dustEffect?.wordStars){drawStarScene(g,p,t,family);return;}
    const r=gpu();
    if(r){r.gl.viewport(0,0,r.canvas.width,r.canvas.height);r.gl.clearColor(0,0,0,0);r.gl.clear(r.gl.COLOR_BUFFER_BIT)}
    const live=[];let hasDust=false;
    for(const cue of cues(p)){
      if(t<Math.max(0,cue.start-.55))break;
      const st=state(cue,t);if(st.elapsed>1.25)continue;
      const art=layout(g,cue,p,family),s=pose(cue,Math.min(t,st.eraseStart),p);
      live.push({art,s,st});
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
    const visible=[],queue=cues(p),wordStars=p.dustEffect?.wordStars===true;
    const lookAhead=wordStars?starEntryDuration(p):.55;
    const ribbons=wordStars?prepareRibbons(g,p,queue,family):null;
    if(ribbons){
      for(const run of ribbons.runs){
        if(t<run.entryStart||t>=run.end)continue;
        const offset=LyricScroll.flowAt(run,t);
        const words=run.words.map(word=>({...word,...ribbonPoint(word,offset,t)}));
        visible.push({id:run.id,stage:'continuous-wave',textVisible:true,x:-offset,y:H/2,
          entryStart:run.entryStart,end:run.end,words});
      }
    }
    for(let i=0;i<queue.length;i++){
      const cue=queue[i];
      if(t<Math.max(0,cue.start-lookAhead))break;
      if(ribbons?.byCue.has(i))continue;
      const timing=wordStars?starTiming(queue,i,p,ribbons):null;
      const st=timing?{elapsed:t-timing.start}:state(cue,t);
      if(wordStars?st.elapsed>=starFallTail:st.elapsed>1.25)continue;
      const art=layout(g,cue,p,family);
      const s=timing?starPose(t,timing):pose(cue,Math.min(t,st.eraseStart),p);
      const stage=st.elapsed<0?'drop-to-center':wordStars?'falling-stars':'telegram-dust';
      const particles=wordStars?fallingStarPlan(art).length:art.count;
      const row={id:cue.id,text:cue.text,stage,y:+s.y.toFixed(2),angle:+s.angle.toFixed(4),particles};
      if(timing)Object.assign(row,{x:+s.x.toFixed(2),width:art.width,scale:s.scale,
        textVisible:t>=timing.entryStart&&t<timing.end,timing});
      visible.push(row);
    }
    const art=p.dustTitle?.artwork;
    const state={effect:'telegram-dust',renderer:renderer?'webgl':'canvas',visible,
      titleArtwork:{loaded:!!(art&&titleImages.get(art.src)?.img?.naturalWidth),active:!!(art&&t>=art.start&&t<art.end)},
      titleTextActive:!!(p.dustTitle?.enabled&&t>=p.dustTitle.start&&t<p.dustTitle.end)};
    if(p.interludeStar?.src){
      const ready=!!titleImages.get(p.interludeStar.src)?.img?.naturalWidth;
      const sample=ready&&!visible.some(row=>row.textVisible)?HorizonWaves.sample(p,t):null;
      state.interlude={ready,active:!!sample,bars:sample?HorizonWaves.bars(p,sample):[]};
    }
    return state;
  }
  function drawItems(g,p,t,family,items){
    const r=gpu(),live=[];
    if(r){r.gl.viewport(0,0,r.canvas.width,r.canvas.height);r.gl.clearColor(0,0,0,0);r.gl.clear(r.gl.COLOR_BUFFER_BIT)}
    let hasDust=false;
    for(const item of items){
      const params={...p,fontSize:item.size,textColor:item.color||p.textColor};
      const art=layout(g,item.cue,params,family);
      const s=p.cleanDustTypography?{...item.pose,x:item.pose.x-art.inkOffsetX,y:item.pose.y-art.inkOffsetY}:item.pose;
      live.push({art,s,elapsed:item.elapsed});
      if(item.elapsed>=0)hasDust=true;
      if(r)gpuDust(r,art,s,item.elapsed);else canvasDust(g,art,s,item.elapsed);
    }
    if(r&&hasDust){r.gl.flush();g.drawImage(r.canvas,0,0,W,H)}
    for(const item of live)remaining(g,item.art,item.s,item.elapsed,1,t,{...p,wordCracks:{enabled:false}});
  }
  function artFromCanvas(art,seed){
    const width=art.width,height=art.height,pixels=art.getContext('2d',{willReadFrequently:true}).getImageData(0,0,width,height).data,rng=random(139+Number(seed)*719),vertices=[];
    for(let y=2;y<height;y+=3)for(let x=2;x<width;x+=3){
      const i=(y*width+x)*4,alpha=pixels[i+3]/255;if(alpha<.2||Math.max(pixels[i],pixels[i+1],pixels[i+2])<110)continue;
      const particleSeed=rng(),birth=unit(x/width+(rng()-.5)*.035)*.22;
      vertices.push(x-width/2,y-height/2,40+rng()*115,-12-rng()*73,pixels[i]/255,pixels[i+1]/255,pixels[i+2]/255,alpha,birth,particleSeed);
    }
    return {art,width,height,words:[],vertices:new Float32Array(vertices),count:vertices.length/10,buffer:null};
  }
  function drawArtItems(g,items){
    const r=gpu();if(r){r.gl.viewport(0,0,r.canvas.width,r.canvas.height);r.gl.clearColor(0,0,0,0);r.gl.clear(r.gl.COLOR_BUFFER_BIT)}
    for (const item of items) {
      const opacity = item.dustOpacity ?? 1;
      if (r) gpuDust(r, item.art, { ...item.pose, alpha: (item.pose.alpha ?? 1) * opacity }, item.elapsed);
      else canvasDust(g, item.art, item.pose, item.elapsed, opacity);
    }
    if(r&&items.length){r.gl.flush();g.drawImage(r.canvas,0,0,W,H)}
    for(const item of items)remaining(g,item.art,item.pose,item.elapsed,1,0,{wordCracks:{enabled:false}});
  }
  return {draw,drawItems,artFromCanvas,drawArtItems,inspect,loadMedia,drawTitle(g,p,t,family){titleArtwork(g,p,t);coloredTitle(g,p,t,family);}};
})();
