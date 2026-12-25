/**
 * Cinematic processor disassembly, using original photorealistic renders and
 * independently composited high-resolution component art. All motion is tied
 * to document scroll; scrolling backward reverses the entire sequence.
 */
const hero=document.querySelector('.hero-stage');
const showcase=document.querySelector('.processor-reveal');
const flight=document.getElementById('processor-flight');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
const mix=(a,b,t)=>a+(b-a)*t;
const assets=['assets/neural-core-compact.webp','assets/neural-core.webp','assets/processor-fragments.webp'];
const preload=path=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=path;});
if(hero&&showcase&&flight&&!reduced.matches)Promise.all(assets.map(preload)).then(activate).catch(()=>{});
function activate(){
  if(reduced.matches)return;
  const make=(name)=>{const el=document.createElement('div');el.className=name;flight.append(el);return el;};
  const fx=document.createElement('canvas');fx.className='processor-fx';flight.append(fx);
  const paint=fx.getContext('2d');
  let fw=0,fh=0,dpr=1;
  function resizeEffects(w,h){
    if(w===fw&&h===fh)return;
    fw=w;fh=h;dpr=Math.min(devicePixelRatio||1,1.5);
    fx.width=Math.round(w*dpr);fx.height=Math.round(h*dpr);
    if(paint)paint.setTransform(dpr,0,0,dpr,0,0);
  }
  // Deterministic sparks: their locations depend on scroll, not random per-frame jumps.
  const sparks=Array.from({length:innerWidth<720?32:76},(_,i)=>({
    a:i*2.399963229728653,r:.26+((i*71)%97)/97,
    speed:.36+((i*19)%49)/70,size:.7+((i*23)%17)/10,
    cyan:i%4===0
  }));
  // A real perspective-projected point cloud, shaped as a cubic processor core.
  // Stable coordinates and scroll-driven morphs make scrubbing reversible.
  const dust=Array.from({length:innerWidth<720?380:1080},(_,i)=>{
    const seed=n=>((Math.sin(n*127.1+311.7)*43758.5453)%1+1)%1;
    const a=seed(i*3+1)*2-1,b=seed(i*3+2)*2-1,c=seed(i*3+3)*2-1;
    const face=i%6, v=[a,b,c];v[face%3]=face<3?-1:1;
    return {x:v[0],y:v[1],z:v[2],phase:seed(i+421)*Math.PI*2,
      spread:.35+seed(i+111)*1.2,size:.55+seed(i+51)*1.1,cyan:i%7===0};
  });
  const closed=make('flight-full flight-closed'),opened=make('flight-full flight-open');
  // Atlas order: lid, cooling assembly, crystal, board, base, fasteners.
  // Each component has an independent transform and a permanent section destination.
  const layers=[
    {id:4,y:.30,w:.84,side:-1,scatterY:.18,rot:-13},
    {id:3,y:.13,w:.86,side:1,scatterY:.21,rot:13},
    {id:2,y:-.035,w:.58,side:0,scatterY:-.04,rot:0},
    {id:1,y:-.20,w:.78,side:1,scatterY:-.19,rot:12},
    {id:0,y:-.36,w:.78,side:-1,scatterY:-.22,rot:-12},
    {id:5,y:.04,w:.45,side:1,scatterY:.05,rot:19}
  ].map(c=>({...c,el:make('flight-part fragment-tile fragment-'+c.id),dock:document.querySelector('[data-fragment="'+c.id+'"]')}));
  let raf=0,enabled=true,px=0,py=0,visualTravel=null,visualRelease=null,lastTime=0;
  const trails=[];
  const body=document.body;
  const position=(el,x,y,w,opacity,angle=0,tilt=0,base=400)=>{
    el.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) translate(-50%,-50%) rotateZ('+angle.toFixed(2)+'deg) rotateY('+tilt.toFixed(2)+'deg) scale('+Math.max(.01,w/base).toFixed(3)+')';
    el.style.opacity=clamp(opacity).toFixed(3);
  };
  const center=r=>({x:r.left+r.width*.5,y:r.top+r.height*.5});
  function frame(now=performance.now()){
    raf=0;if(!enabled||reduced.matches)return;
    const vh=innerHeight,vw=innerWidth,hr=hero.getBoundingClientRect(),sr=showcase.getBoundingClientRect();
    resizeEffects(vw,vh);
    // The extended showcase gives disassembly nearly twice the previous scroll distance.
    // A short critically damped-like follow helps wheel and touchpad scrolling feel cinematic.
    const rawTravel=clamp((vh*.95-sr.top)/(vh*.90));
    const rawRelease=clamp((-sr.top-vh*.04)/(Math.max(vh*1.42,sr.height-vh*.66)));
    const dt=clamp((now-lastTime)||16,8,50);lastTime=now;
    const blend=1-Math.exp(-dt/190);
    visualTravel=visualTravel===null||Math.abs(visualTravel-rawTravel)>.48?rawTravel:mix(visualTravel,rawTravel,blend);
    visualRelease=visualRelease===null||Math.abs(visualRelease-rawRelease)>.48?rawRelease:mix(visualRelease,rawRelease,blend);
    if(Math.abs(visualTravel-rawTravel)<.001)visualTravel=rawTravel;
    if(Math.abs(visualRelease-rawRelease)<.001)visualRelease=rawRelease;
    const settling=Math.abs(visualTravel-rawTravel)+Math.abs(visualRelease-rawRelease)>.001;
    const travel=smooth(visualTravel);
    const lift=smooth((travel-.09)/.84);
    const release=smooth(visualRelease);
    const inPlace=release>=.999;
    body.classList.toggle('fragments-docked',inPlace);
    if(inPlace||hr.top>vh+80){flight.hidden=true;if(paint)paint.clearRect(0,0,fw,fh);if(settling)request();return;}
    flight.hidden=false;
    const x=mix(hr.left+hr.width*.5,sr.left+sr.width*.5,travel);
    const y=mix(hr.top+hr.height*.43,vh*.51,travel);
    const heroW=Math.min(hr.width*1.2,hr.height*1.36);
    const showW=Math.min(sr.width*.98,vh*1.12,930);
    const modelW=mix(heroW,showW,travel);
    const drift=Math.sin(now*.00072);const angle=(1-travel)*(px*3+drift*.6);
    const closeAlpha=1-smooth((travel-.09)/.29);
    const openAlpha=smooth((travel-.70)/.23)*(1-smooth(release/.25));
    position(closed,x,y,modelW,closeAlpha,angle,px*4*(1-travel),800);
    position(opened,x,y,modelW,openAlpha,drift*.45*(1-release),Math.sin(now*.0005)*1.7*(1-release),800);
    const separating=smooth((travel-.10)/.24)*(1-smooth((travel-.73)/.20));
    const disassembling=smooth(release/.19);
    const transfer=smooth((release-.70)/.30);
    trails.length=0;
    for(const part of layers){
      const offset=part.id===2?.19:part.id*.018;
      const scattered=smooth((release-offset)/(.63-offset));
      // The parts follow a common helical orbit with real perspective foreshortening.
      // They start exactly at their assembled positions, then fan out in zero gravity.
      const assembleY=y+part.y*modelW*mix(.05,.76,lift);
      const assembleW=modelW*part.w;
      const phi=part.id*2.399963+scattered*Math.PI*1.22;
      const radiusX=Math.min(vw*.34,modelW*.47),radiusY=Math.min(vh*.30,modelW*.33);
      const z=Math.sin(phi)*scattered*.58;
      const perspective=1/(1+z*.42);
      const orbitX=Math.cos(phi)*radiusX*scattered;
      const orbitY=Math.sin(phi)*radiusY*scattered;
      const scatterX=clamp(x+orbitX,vw*.13,vw*.87);
      const scatterY=clamp(mix(assembleY,y+orbitY,scattered)+Math.sin(now*.0012+part.id)*scattered*8,vh*.12,vh*.87);
      const scatterW=Math.min(assembleW*.60*perspective,vw*(part.side===0?.38:.32),400);
      const midX=mix(x,scatterX,scattered),midY=mix(assembleY,scatterY,scattered);
      const midW=mix(assembleW,scatterW,scattered);
      const rect=part.dock?.getBoundingClientRect();
      const dest=rect&&rect.width>0?center(rect):{x:scatterX,y:vh+300};
      const targetW=rect&&rect.width>0?rect.width:90;
      const arc=Math.sin(transfer*Math.PI)*Math.min(140,vw*.10)*part.side;
      const finalX=mix(midX,dest.x,transfer)+arc;
      const finalY=mix(midY,dest.y,transfer);
      const finalW=mix(midW,targetW,transfer);
      const alpha=Math.max(part.id===5?0:separating,disassembling)*(1-.55*Math.sin(transfer*Math.PI));
      const onScreen=finalY+finalW*.55>-80&&finalY-finalW*.55<vh+80;
      position(part.el,finalX,finalY,finalW,onScreen?alpha:0,(part.rot+Math.sin(phi)*16)*scattered*(1-transfer),(part.side*9+Math.cos(phi)*17)*scattered*(1-transfer));
      if(onScreen)trails.push({x:finalX,y:finalY,alpha,side:part.side});
    }
    paintEffects(x,y,modelW,travel,release,now);
    // Continue animation only during the active transition or while catching up to scroll.
    if(settling||(release>.002&&release<.999)||(travel>.08&&release<.999))request();
  }
  function paintEffects(x,y,w,travel,release,now){
    if(!paint)return;
    paint.clearRect(0,0,fw,fh);
    const openEnergy=Math.sin(Math.PI*smooth((travel-.12)/.87))*.65;
    const releaseEnergy=Math.sin(Math.PI*smooth(release))*.90;
    const energy=Math.max(openEnergy,releaseEnergy);
    if(energy<.01)return;
    const time=now*.001;
    paint.save();paint.globalCompositeOperation='lighter';
    // Luminous expanding concentric shockwaves, flattened into perspective.
    for(let i=0;i<3;i++){
      const p=clamp(release*1.34-i*.13);
      if(p<=0||p>=1)continue;
      const radius=w*(.18+p*.58),opacity=Math.sin(p*Math.PI)*energy*.25;
      paint.beginPath();paint.ellipse(x,y,radius,radius*.45,-.12,0,Math.PI*2);
      paint.strokeStyle='rgba(77,255,188,'+opacity+')';paint.lineWidth=i===0?1.8:1;
      paint.shadowColor='#00e5a0';paint.shadowBlur=10;paint.stroke();
    }
    // Fine curved light filaments follow the components as they leave the assembly.
    if(release>.015&&release<.91){
      for(const t of trails){
        const fade=energy*t.alpha*(1-smooth((release-.50)/.41));
        if(fade<.015)continue;
        const g=paint.createLinearGradient(x,y,t.x,t.y);
        g.addColorStop(0,'rgba(0,229,160,0)');g.addColorStop(.58,'rgba(0,205,200,'+(fade*.24)+')');g.addColorStop(1,'rgba(146,255,217,'+(fade*.65)+')');
        paint.beginPath();paint.moveTo(x,y);
        paint.quadraticCurveTo((x+t.x)*.5+t.side*45,(y+t.y)*.5-40,t.x,t.y);
        paint.strokeStyle=g;paint.lineWidth=1.4;paint.shadowBlur=8;paint.stroke();
      }
    }
    // The cube dissolves into perspective-projected dust instead of simply fading.
    // Points move along curved radial paths before dissipating into the shared field.
    const hologram=smooth((release-.05)/.17)*(1-smooth((release-.57)/.30));
    if(hologram>.005){
      const progress=smooth((release-.20)/.52), scale=w*.13;
      const turn=release*4.4+time*.13, ca=Math.cos(turn),sa=Math.sin(turn);
      const tilt=.48,ct=Math.cos(tilt),st=Math.sin(tilt);
      paint.shadowBlur=0;
      for(const p of dust){
        const expand=1+progress*p.spread*3.6;
        const twist=progress*1.5+p.phase*.09;
        const ux=(p.x*Math.cos(twist)-p.z*Math.sin(twist))*expand;
        const uz=(p.x*Math.sin(twist)+p.z*Math.cos(twist))*expand;
        const uy=p.y*expand+Math.sin(p.phase+time*.7)*progress*.32;
        const rx=ux*ca-uz*sa,rz=ux*sa+uz*ca;
        const ry=uy*ct-rz*st,depth=uy*st+rz*ct;
        const projection=1/(1+depth*.105);
        const sx=x+rx*scale*projection,sy=y+ry*scale*projection;
        const opacity=hologram*(.24+.55*(1-progress))*(.7+.3*Math.sin(p.phase+time*1.7));
        paint.fillStyle=p.cyan?'rgba(125,223,255,'+opacity+')':'rgba(127,255,185,'+opacity+')';
        const size=p.size*projection;
        paint.fillRect(sx,sy,size,size);
      }
    }
    // An expanding spiral of luminous impulses connects the breakup to the particles.
    const spiralEnergy=smooth((release-.03)/.14)*(1-smooth((release-.56)/.35));
    if(spiralEnergy>.005){
      paint.shadowColor='#00e5a0';paint.shadowBlur=12;
      for(let arm=0;arm<2;arm++){
        paint.beginPath();
        for(let i=0;i<=70;i++){
          const q=i/70,a=q*Math.PI*3.1+release*5+arm*Math.PI;
          const rr=w*(.08+q*.56)*smooth(release/.30);
          const xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr*.55;
          if(i===0)paint.moveTo(xx,yy);else paint.lineTo(xx,yy);
        }
        paint.lineWidth=1.3;paint.strokeStyle='rgba(69,255,192,'+(spiralEnergy*.28)+')';paint.stroke();
      }
    }
    // Controlled sparks, brighter near the crystal at the instant of release.
    const p=release>0?release:smooth((travel-.10)/.84);
    for(const s of sparks){
      const r=(.12+p*s.speed)*w*s.r;
      const a=s.a+p*.8;
      const sx=x+Math.cos(a)*r,sy=y+Math.sin(a)*r*.66;
      const alpha=energy*(.3+.7*(.5+.5*Math.sin(time*2.3+s.a)))*.74;
      paint.beginPath();paint.arc(sx,sy,s.size,0,Math.PI*2);
      paint.fillStyle=s.cyan?'rgba(102,220,255,'+alpha+')':'rgba(129,255,191,'+alpha+')';
      paint.shadowColor=s.cyan?'#00c8ff':'#00e5a0';paint.shadowBlur=6;paint.fill();
    }
    paint.restore();
  }
  function request(){if(enabled&&!raf&&!document.hidden)raf=requestAnimationFrame(frame);}
  function pointer(e){
    const r=hero.getBoundingClientRect();
    if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom){
      px=clamp((e.clientX-r.left)/r.width)*2-1;py=clamp((e.clientY-r.top)/r.height)*2-1;
    }else{px=0;py=0;}
    request();
  }
  function stop(){
    enabled=false;cancelAnimationFrame(raf);body.classList.remove('processor-live','fragments-docked');flight.hidden=true;
    removeEventListener('scroll',request);removeEventListener('resize',request);removeEventListener('pointermove',pointer);
    document.removeEventListener('visibilitychange',request);reduced.removeEventListener?.('change',motionChange);
  }
  function motionChange(){if(reduced.matches)stop();}
  addEventListener('scroll',request,{passive:true});addEventListener('resize',request,{passive:true});
  addEventListener('pointermove',pointer,{passive:true});document.addEventListener('visibilitychange',request);
  reduced.addEventListener?.('change',motionChange);document.fonts?.ready.then(request);
  body.classList.add('processor-live');frame();
}


// Section-level motion echoes the opening sequence without moving reading
// positions, changing tab order or interrupting native scrolling.
function initSpatialGallery(){
  const cards=[...document.querySelectorAll('.work-grid .card')];
  const docks=[...document.querySelectorAll('.processor-dock')];
  if(!cards.length||reduced.matches)return;
  let frameId=0;
  const update=()=>{
    frameId=0;
    if(reduced.matches)return;
    const h=innerHeight;
    for(const card of cards){
      const r=card.getBoundingClientRect();
      if(r.bottom<0||r.top>h+80)continue;
      const p=clamp((r.top+r.height*.5-h*.50)/(h*.76),-1,1);
      card.style.setProperty('--gallery-art-y',(-p*9).toFixed(2)+'px');
      card.style.setProperty('--gallery-light',((p+1)*50).toFixed(1)+'%');
    }
    for(const dock of docks){
      const r=dock.getBoundingClientRect();
      if(!r.width||r.bottom<-100||r.top>h+100)continue;
      const p=clamp((r.top+r.height*.5-h*.5)/(h*.65),-1,1);
      dock.style.setProperty('--dock-rise',(p*14).toFixed(2)+'px');
      dock.style.setProperty('--dock-scale',(1-Math.abs(p)*.045).toFixed(3));
      dock.style.setProperty('--dock-halo',(.12+(1-Math.abs(p))*.35).toFixed(2));
    }
  };
  const schedule=()=>{if(!frameId&&!document.hidden&&!reduced.matches)frameId=requestAnimationFrame(update);};
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule,{passive:true});
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener?.('change',()=>{
    if(reduced.matches){
      cancelAnimationFrame(frameId);frameId=0;
      for(const card of cards)for(const key of ['--gallery-art-y','--gallery-light'])card.style.removeProperty(key);
      for(const dock of docks)for(const key of ['--dock-rise','--dock-scale','--dock-halo'])dock.style.removeProperty(key);
    }else schedule();
  });
  document.fonts?.ready.then(schedule);
  schedule();
}
initSpatialGallery();

// Spatial project deck: real portfolio cards, no duplicated content. Native
// scrolling works with touch, keyboard, wheel/trackpad, and the navigation buttons.
function initProjectDeck(){
  const grid=document.querySelector('.work-grid');
  if(!grid)return;
  const cards=[...grid.querySelectorAll('.card')];
  if(cards.length<2)return;
  const controls=document.createElement('div');
  controls.className='project-deck-controls';
  controls.innerHTML='<div class="deck-modes" aria-label="Project layout"><button type="button" class="deck-mode" data-mode="orbit" aria-pressed="true">Spatial gallery</button><button type="button" class="deck-mode" data-mode="grid" aria-pressed="false">All projects</button></div><div class="deck-nav"><button type="button" class="deck-prev" aria-label="Previous project">←</button><span class="deck-status" aria-live="polite"></span><button type="button" class="deck-next" aria-label="Next project">→</button></div>';
  grid.before(controls);
  let active=0,raf=0,mode='orbit';
  const status=controls.querySelector('.deck-status');
  const previous=controls.querySelector('.deck-prev'),next=controls.querySelector('.deck-next');
  const update=()=>{
    raf=0;if(mode!=='orbit')return;
    const center=grid.scrollLeft+grid.clientWidth/2;
    let nearest=Infinity,index=0;
    cards.forEach((c,i)=>{
      const delta=(c.offsetLeft+c.offsetWidth/2-center)/Math.max(c.offsetWidth,1);
      if(Math.abs(delta)<nearest){nearest=Math.abs(delta);index=i;}
      const t=clamp(delta,-1.7,1.7);
      c.style.setProperty('--deck-angle',(-t*18).toFixed(2)+'deg');
      c.style.setProperty('--deck-depth',(-Math.abs(t)*105).toFixed(1)+'px');
      c.style.setProperty('--deck-scale',(1-Math.min(Math.abs(t),1.7)*.12).toFixed(3));
      c.style.setProperty('--deck-light',(1-Math.min(Math.abs(t),1.5)*.24).toFixed(2));
    });
    if(active!==index||!status.textContent){
      active=index;status.textContent=String(active+1).padStart(2,'0')+' / '+String(cards.length).padStart(2,'0');
    }
    previous.disabled=active===0;next.disabled=active===cards.length-1;
  };
  const request=()=>{if(!raf)raf=requestAnimationFrame(update);};
  const go=(i,behavior=reduced.matches?'auto':'smooth')=>{
    i=clamp(i,0,cards.length-1);const c=cards[i];
    grid.scrollTo({left:c.offsetLeft+c.offsetWidth/2-grid.clientWidth/2,behavior});request();
  };
  const setMode=value=>{
    mode=value;grid.classList.toggle('spatial-deck',value==='orbit');
    controls.classList.toggle('is-grid',value==='grid');
    controls.querySelectorAll('.deck-mode').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===value)));
    if(value==='orbit'){grid.setAttribute('aria-label','Spatial project gallery');grid.setAttribute('tabindex','0');go(active,'auto');request();}
    else{grid.removeAttribute('aria-label');grid.removeAttribute('tabindex');cards.forEach(c=>['--deck-angle','--deck-depth','--deck-scale','--deck-light'].forEach(k=>c.style.removeProperty(k)));}
  };
  previous.addEventListener('click',()=>go(active-1));next.addEventListener('click',()=>go(active+1));
  controls.querySelectorAll('.deck-mode').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
  grid.addEventListener('scroll',request,{passive:true});
  grid.addEventListener('keydown',e=>{if(mode!=='orbit'||e.target!==grid)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(active+(e.key==='ArrowLeft'?-1:1));}});
  addEventListener('resize',request,{passive:true});
  setMode(reduced.matches?'grid':'orbit');
}
initProjectDeck();
