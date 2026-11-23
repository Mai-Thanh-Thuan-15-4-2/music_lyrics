/* Red-and-white faceless chibi court dancers; all motion uses the song clock. */
window.DanceEnsemble=(()=>{
  'use strict';
  const W=1600,H=900,paths=new Map(),red='#c72d43',white='#fff7ed',dark='#74203a',skin='#efc5ad',hair='#2b1b2a';
  const targets=[1230,1015,800,585,370],sizes=[1.20,1.25,1.30,1.25,1.20];
  const unit=v=>Math.max(0,Math.min(1,v));
  const ease=v=>{v=unit(v);return v*v*v*(v*(v*6-15)+10)};
  const bodice='M -11 92 Q -18 94 -19 104 L -17 116 Q 0 122 17 116 L 19 104 Q 18 94 11 92 Q 0 102 -11 92 Z';
  const backHair='M -46 30 C -55 -10 39 -14 51 27 C 57 61 40 96 29 101 Q 4 93 -22 103 C -44 94 -55 64 -46 30 Z';
  const fringe='M -46 40 C -47 -10 36 -17 49 27 L 40 52 Q 29 33 14 27 Q -6 47 -46 49 Z';
  function dress(w){
    return 'M -17 114 C -23 128 '+(-32+w*.28)+' 140 '+(-43+w*.6)+' 150 Q '+w*.2+' 163 '+(43+w*.25)+' 150 C '+(32+w*.25)+' 139 23 128 17 114 Z';
  }
  function shape(g,d,fill,stroke,width=1){
    let p=paths.get(d);if(!p){p=new Path2D(d);paths.set(d,p);if(paths.size>220)paths.delete(paths.keys().next().value)}
    if(fill){g.fillStyle=fill;g.fill(p)}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p)}
  }
  function oval(g,x,y,rx,ry,fill,stroke,width=1){
    g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
  }
  function armGeometry(side,phase,openness=1){
    const open=.22+.78*unit(openness),r=phase*3.2+side*.4;
    const theta=(-side*.72)*(1-open)+side*(1.06+.56*Math.sin(r)+.12*Math.sin(r*2+.4))*open;
    const bend=(-side*1.52)*(1-open)+side*(.80+.44*Math.sin(r-.9))*open;
    const s=[side*16,103],e=[s[0]+Math.sin(theta)*17,s[1]+Math.cos(theta)*17];
    const w=[e[0]+Math.sin(theta+bend)*15,e[1]+Math.cos(theta+bend)*15];
    const n1=[Math.cos(theta),-Math.sin(theta)],n2=[Math.cos(theta+bend),-Math.sin(theta+bend)];
    const c1=[s[0]+Math.sin(theta)*13+n1[0]*3*Math.sin(r-.25)*open,s[1]+Math.cos(theta)*13+n1[1]*3*Math.sin(r-.25)*open];
    const c2=[w[0]-Math.sin(theta+bend)*11+n2[0]*3.2*Math.sin(r-1.1)*open,w[1]-Math.cos(theta+bend)*11+n2[1]*3.2*Math.sin(r-1.1)*open];
    const tail=[side*(12+5*Math.sin(r-1.1)*open),121+6*Math.cos(r-.8)*open];
    const fmt=a=>a.map(v=>v.toFixed(2)).join(' ');
    const hand=[w[0]+Math.sin(theta+bend)*4+n2[0]*1.2*Math.sin(r-1.4),w[1]+Math.cos(theta+bend)*4+n2[1]*1.2*Math.sin(r-1.4)];
    return {s,e,w,hand,angle:theta+bend+.35*Math.sin(r-1.4),
      arm:'M '+fmt(s)+' C '+fmt(c1)+' '+fmt(c2)+' '+fmt(w),
      sleeve:'M '+fmt(s)+' C '+fmt([e[0]+side*11,e[1]+12])+' '+fmt([tail[0]+side*10,tail[1]+5])+' '+fmt(tail)+' Q '+fmt([side*6,110])+' '+fmt(s)+' Z',
      edge:'M '+fmt(tail)+' C '+fmt([e[0]+side*12,e[1]+11])+' '+fmt([w[0]+side*4,w[1]+5])+' '+fmt(w),
      cuff:'M '+fmt([w[0]-Math.sin(theta+bend)*5,w[1]-Math.cos(theta+bend)*5])+' Q '+fmt([w[0]+n2[0]*1.2,w[1]+n2[1]*1.2])+' '+fmt(w)};
  }
  function arms(g,side,phase,open=1){
    const a=armGeometry(side,phase,open);
    shape(g,a.sleeve,red,dark,.65);
    shape(g,a.edge,null,white,2.7);
    g.lineCap='round';g.lineJoin='round';
    shape(g,a.arm,null,dark,10);shape(g,a.arm,null,red,8);
    shape(g,a.cuff,null,white,9);
    g.save();g.translate(...a.hand);g.rotate(a.angle);
    oval(g,0,0,4.6,4.1,skin,dark,.5);g.restore();
  }
  function head(g,phase){
    g.save();g.translate(0,88);g.rotate(-.075-Math.sin(phase)*.035);g.translate(0,-88);
    const sheen=g.createRadialGradient(-18,-22,3,-17,-22,29);
    sheen.addColorStop(0,'#4c3d2a');sheen.addColorStop(.45,'#211b18');sheen.addColorStop(1,'#08080c');
    oval(g,-19,-23,24,22,sheen,'#151017',1.2);
    shape(g,'M -35 -8 Q -22 -23 -5 -7',null,white,4.5);
    shape(g,'M -33 -7 Q -21 -19 -7 -6',null,red,3.4);
    shape(g,'M -8 82 L -8 96 Q 0 102 8 96 L 8 82 Z',skin,dark,.5);
    const peach=g.createRadialGradient(-9,39,5,6,57,53);
    peach.addColorStop(0,'#ffe3c8');peach.addColorStop(.7,'#f0c3a6');peach.addColorStop(1,'#dca68f');
    oval(g,4,54,43,37,peach,dark,.9);
    const black=g.createRadialGradient(-15,4,2,2,30,65);
    black.addColorStop(0,'#3e3024');black.addColorStop(.45,'#171316');black.addColorStop(1,'#08080d');
    shape(g,fringe,black);
    shape(g,'M -43 38 Q -54 70 -32 98 Q -45 75 -43 38 Z',black);
    shape(g,'M 43 35 Q 58 67 33 97 Q 48 70 43 35 Z',black);
    const openness=1-.94*Math.pow(Math.max(0,Math.cos(phase*.73+1.4)),34);
    for(const x of [-12,22]){
      oval(g,x,58,8.7,9.6*openness,'#08080d');
      if(openness>.18){
        g.save();g.globalAlpha*=openness;
        oval(g,x-2.7,54,2.1,2.4,'#fffdf8');
        oval(g,x+2.4,61.1,1.0,1.1,'rgba(255,253,248,.62)');
        g.restore();
      }
    }
    g.restore();
  }
  function figure(g,index,phase,open=1){
    const w=Math.sin(phase+.35)*4+Math.sin(phase*1.4);
    oval(g,-10,155,8,3,white,dark,.6);oval(g,10,155,8,3,white,dark,.6);
    shape(g,backHair,hair);
    arms(g,-1,phase,open);arms(g,1,phase+.2,open);
    const fabric=g.createLinearGradient(-42,117,46,157);
    fabric.addColorStop(0,'#851d37');fabric.addColorStop(.26,red);fabric.addColorStop(.55,'#eb5260');fabric.addColorStop(1,'#8e2440');
    const d=dress(w);shape(g,d,fabric,dark,1);
    g.save();g.clip(new Path2D(d));
    shape(g,'M -6 116 Q -8 139 -13 160 L 15 160 Q 8 139 6 116 Z','rgba(255,237,224,.17)');
    for(let k=-2;k<=2;k++)shape(g,'M '+k*4+' 117 C '+k*7+' 133 '+(k*12+w*.2)+' 144 '+(k*17+w*.3)+' 160',null,k%2?'rgba(78,13,35,.22)':'rgba(255,236,222,.26)',1);
    g.restore();
    shape(g,bodice,red,dark,.9);
    shape(g,'M -11 93 Q 0 105 11 93',null,white,3.5);
    shape(g,'M -16 112 Q 0 119 16 112 L 17 118 Q 0 124 -17 118 Z',white,dark,.5);
    shape(g,'M 0 102 L 0 112',null,white,1.7);
    oval(g,0,105,1.2,1.2,white);oval(g,0,110,1.2,1.2,white);
    shape(g,'M '+(-42+w*.6)+' 150 Q '+w*.2+' 163 '+(42+w*.25)+' 150',null,white,3.6);
    head(g,phase);
  }
  function active(p,t){return p.danceEnsemble?.enabled===false?null:p.danceEnsemble?.segments?.find(s=>t>=s.start&&t<s.end)||null}
  function bezier(a,b,c,d,u,duration){
    const v=1-u;
    return {x:v*v*v*a[0]+3*v*v*u*b[0]+3*v*u*u*c[0]+u*u*u*d[0],
      y:v*v*v*a[1]+3*v*v*u*b[1]+3*v*u*u*c[1]+u*u*u*d[1],
      vx:(3*v*v*(b[0]-a[0])+6*v*u*(c[0]-b[0])+3*u*u*(d[0]-c[0]))/duration,
      vy:(3*v*v*(b[1]-a[1])+6*v*u*(c[1]-b[1])+3*u*u*(d[1]-c[1]))/duration};
  }
  function pose(i,segment,t){
    const local=t-segment.start,total=segment.end-segment.start,factor=(total-.25)/17.2;
    const age=(local-i*.45*factor)/factor,entry=2.6,loop=9.8,exit=3.0;
    const cx=800,cy=565,rx=350,ry=125,omega=4*Math.PI/loop;
    const join=[cx-rx,cy];
    let point,stage,depth=0;
    if(age<0){point={x:-210,y:650,vx:0,vy:0};stage='waiting'}
    else if(age<entry){
      point=bezier([-210,650],[150,650],[join[0],cy+ry*omega*entry/3],join,age/entry,entry);
      stage='enter';
    }else if(age<entry+loop){
      const a=Math.PI+omega*(age-entry);
      point={x:cx+rx*Math.cos(a),y:cy+ry*Math.sin(a),vx:-rx*Math.sin(a)*omega,vy:ry*Math.cos(a)*omega};
      depth=Math.sin(a);stage='orbit';
    }else if(age<entry+loop+exit){
      point=bezier(join,[join[0],cy-ry*omega*exit/3],[1460,340],[1900,610],(age-entry-loop)/exit,exit);
      stage='exit';
    }else{point={x:1900,y:610,vx:0,vy:0};stage='departed'}
    const phase=local*2*Math.PI/3.555+i*.22;
    const open=ease((age-entry+.6)/1.2)*(1-ease((age-entry-loop)/1.4));
    const scale=(1.12+depth*.12)*(i===2?1.03:1);
    return {x:point.x,y:point.y+Math.cos(phase*2)*1.3,scale,phase,entering:open,stage,
      sway:Math.sin(phase)*.022+Math.max(-1,Math.min(1,point.vx/500))*.045,
      alpha:ease(local/.18)*ease((segment.end-t)/.16)};
  }
  function draw(g,p,t){
    const segment=active(p,t);if(!segment)return;
    const crew=Array.from({length:5},(_,i)=>({i,s:pose(i,segment,t)}))
      .filter(({s})=>s.alpha>.001&&s.x>= -180&&s.x<=1780).sort((a,b)=>a.s.y-b.s.y);
    for(const {i,s} of crew){
      g.save();g.globalAlpha=s.alpha;
      g.translate(s.x,s.y);g.scale(s.scale,s.scale);g.translate(0,-156);
      g.translate(0,116);g.rotate(s.sway);g.translate(0,-116);
      figure(g,i,s.phase,s.entering);g.restore();
    }
  }
  function wave(g,p,t){
    if(p.danceEnsemble?.musicWave?.enabled===false)return;
    const audio=p.instrumentalSpectrum;
    const segment=active(p,t);
    const source=audio?.segments?.find(s=>t>=s.start&&t<s.end);
    if(!segment||!source)return;
    const frame=(t-source.start)*audio.fps,i=Math.min(source.values.length-1,Math.floor(frame));
    const a=source.values[i],b=source.values[Math.min(i+1,source.values.length-1)],mix=frame-Math.floor(frame);
    if(!a||!b)return;
    const values=a.map((x,j)=>(x*(1-mix)+b[j]*mix)/255);
    const middle=Math.floor(values.length/2),bass=values.slice(middle-4,middle+4).reduce((x,y)=>x+y,0)/8;
    const alpha=ease((t-segment.start)/.65)*ease((segment.end-t)/.55);
    const left=145,width=1310,step=width/values.length,cy=565;
    const colors=g.createLinearGradient(left,0,left+width,0);
    colors.addColorStop(0,'#8c95ff');colors.addColorStop(.20,'#ed74c4');
    colors.addColorStop(.42,'#ff956d');colors.addColorStop(.58,'#ffe5a1');
    colors.addColorStop(.80,'#72e0d1');colors.addColorStop(1,'#94acff');
    g.save();g.globalCompositeOperation='screen';g.fillStyle=colors;
    for(let j=0;j<values.length;j++){
      const v=Math.pow(.77*values[j]+.23*bass,1.55),h=9+v*178,x=left+j*step,w=step*.48;
      g.globalAlpha=alpha*.09;
      g.beginPath();g.roundRect(x-4,cy-h-4,w+8,h*1.48+8,5);g.fill();
      g.globalAlpha=alpha*(.26+.25*v);
      g.beginPath();g.roundRect(x,cy-h,w,h*1.48,3);g.fill();
      g.globalAlpha=alpha*.45;
      g.fillRect(x,cy-h-5-v*7,w,2);
    }
    g.globalAlpha=alpha*.24;g.fillRect(left,cy+91,width,1);
    g.restore();
  }
  function armSvg(side,index=0){
    const n=32,times=Array.from({length:n+1},(_,j)=>(j/n).toFixed(6)).join(';');
    const poses=Array.from({length:n+1},(_,j)=>armGeometry(side,j/n*2*Math.PI/3.2+index*.22,1));
    const anim=key=>'<animate attributeName="d" values="'+poses.map(a=>a[key]).join(';')+'" keyTimes="'+times+'" calcMode="linear" dur="1.111s" repeatCount="indefinite"/>';
    const path=(key,fill,stroke,width)=>'<path d="'+poses[0][key]+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round">'+anim(key)+'</path>';
    const hands=poses.map(a=>a.hand.map(v=>v.toFixed(2)).join(' ')).join(';');
    return path('sleeve',red,dark,.65)+path('edge','none',white,2.7)+
      path('arm','none',dark,10)+path('arm','none',red,8)+path('cuff','none',white,9)+
      '<g><animateTransform attributeName="transform" type="translate" values="'+hands+'" keyTimes="'+times+'" calcMode="linear" dur="1.111s" repeatCount="indefinite"/><ellipse rx="4.6" ry="4.1" fill="'+skin+'" stroke="'+dark+'" stroke-width=".5"/></g>';
  }
  function figureSvg(i){
    const a=dress(-4),b=dress(4);
    return '<g class="body" style="animation-delay:-'+(i*.124)+'s">'+
      '<path d="'+backHair+'" fill="url(#hairInk)"/>'+armSvg(-1,i)+armSvg(1,i)+
      '<path d="'+a+'" fill="url(#redSilk)" stroke="'+dark+'" stroke-width=".9"><animate attributeName="d" values="'+a+';'+b+';'+a+'" dur="3.555s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.5;1" keySplines=".42 0 .58 1;.42 0 .58 1"/></path>'+
      '<path d="M-6 116 Q-8 139 -13 160 L15 160 Q8 139 6 116Z" fill="#fff0dd" opacity=".17"/>'+
      '<path d="M-42 150 Q0 163 42 150" fill="none" stroke="'+white+'" stroke-width="3.6"/>'+
      '<path d="'+bodice+'" fill="'+red+'" stroke="'+dark+'" stroke-width=".8"/><path d="M-11 93 Q0 105 11 93 M0 102 L0 112" fill="none" stroke="'+white+'" stroke-width="2.8"/>'+
      '<path d="M-16 112 Q0 119 16 112 L17 118 Q0 124 -17 118Z" fill="'+white+'"/>'+
      '<ellipse cx="-19" cy="-23" rx="24" ry="22" fill="url(#hairInk)"/><path d="M-35 -8 Q-22 -23 -5 -7" fill="none" stroke="'+white+'" stroke-width="4.5"/>'+
      '<path d="M-8 82 L-8 96 Q0 102 8 96 L8 82Z" fill="'+skin+'"/><ellipse cx="4" cy="54" rx="43" ry="37" fill="url(#peachFace)" stroke="'+dark+'" stroke-width=".7"/>'+
      '<path d="'+fringe+'" fill="url(#hairInk)"/><path d="M-43 38 Q-54 70 -32 98 Q-45 75 -43 38Z M43 35 Q58 67 33 97 Q48 70 43 35Z" fill="url(#hairInk)"/>'+
      [-12,22].map(x=>'<ellipse cx="'+x+'" cy="58" rx="8.7" ry="9.6" fill="#08080d"><animate attributeName="ry" values="9.6;9.6;.6;9.6;9.6" keyTimes="0;.45;.48;.51;1" dur="4.8s" repeatCount="indefinite"/></ellipse><g fill="#fffdf8"><circle cx="'+(x-2.7)+'" cy="54" r="2.1"/><circle cx="'+(x+2.4)+'" cy="61.1" r="1" opacity=".62"/><animate attributeName="opacity" values="1;1;0;1;1" keyTimes="0;.45;.48;.51;1" dur="4.8s" repeatCount="indefinite"/></g>').join('')+'</g>';
  }
  function svg(){
    const duration=17.45,frames=Math.ceil(duration*60),times=Array.from({length:frames+1},(_,n)=>(n/frames).toFixed(6)).join(';');
    let bodies='';
    for(let i=0;i<5;i++){
      const values=Array.from({length:frames+1},(_,n)=>{const s=pose(i,{start:0,end:duration},n/frames*duration);return s.x.toFixed(3)+' '+s.y.toFixed(3)}).join(';');
      const scales=Array.from({length:frames+1},(_,n)=>pose(i,{start:0,end:duration},n/frames*duration).scale.toFixed(4)).join(';');
      bodies+='<g><animateTransform attributeName="transform" type="translate" values="'+values+'" keyTimes="'+times+'" calcMode="linear" dur="'+duration+'s" repeatCount="indefinite"/><g><animateTransform attributeName="transform" type="scale" values="'+scales+'" keyTimes="'+times+'" calcMode="linear" dur="'+duration+'s" repeatCount="indefinite"/><g transform="translate(0 -156)">'+figureSvg(i)+'</g></g></g>';
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900" role="img" aria-label="Five big-eyed chibi court dancers in matching red long dresses with white trim"><defs><linearGradient id="redSilk"><stop stop-color="#851d37"/><stop offset=".28" stop-color="'+red+'"/><stop offset=".57" stop-color="#e64a59"/><stop offset="1" stop-color="#8e2440"/></linearGradient><radialGradient id="hairInk" cx=".32" cy=".18" r=".85"><stop stop-color="#493929"/><stop offset=".45" stop-color="#171316"/><stop offset="1" stop-color="#08080d"/></radialGradient><radialGradient id="peachFace" cx=".3" cy=".3" r=".9"><stop stop-color="#ffe3c8"/><stop offset="1" stop-color="#e6b294"/></radialGradient></defs><style>.body{transform-origin:0px 116px;animation:sway 3.555s ease-in-out infinite}.upper{transform-origin:0 0;animation:upper 3.555s ease-in-out infinite}.upper.left{--a:-45deg;--b:-91deg}.upper.right{--a:91deg;--b:45deg}.fore{transform-origin:0 0;animation:fore 3.555s ease-in-out infinite}.fore.left{--a:-48deg;--b:-62deg}.fore.right{--a:62deg;--b:48deg}@keyframes sway{0%,100%{transform:rotate(0)}25%{transform:rotate(2deg)}75%{transform:rotate(-2deg)}}@keyframes upper{0%,100%{transform:rotate(var(--a))}50%{transform:rotate(var(--b))}}@keyframes fore{0%,100%{transform:rotate(var(--a))}50%{transform:rotate(var(--b))}}</style>'+bodies+'</svg>';
  }
  function inspect(p,t){
    const segment=active(p,t);
    const positions=segment?targets.map((_,i)=>{const s=pose(i,segment,t);return {x:+s.x.toFixed(2),y:+s.y.toFixed(2),scale:s.scale}}):[];
    return {active:!!segment,count:segment?5:0,visible:positions.filter(s=>s.x> -130&&s.x<1730).length,
      style:'big-eyed-chibi-red-white-court-dresses',entrance:'cohort-procession',choreography:'center-two-loops-exit',positions};
  }
  return {draw,wave,active,inspect,svg};
})();
