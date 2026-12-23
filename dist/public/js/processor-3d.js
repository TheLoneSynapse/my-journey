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
    const rawRelease=clamp((-sr.top-vh*.20)/(vh*1.18));
    const dt=clamp((now-lastTime)||16,8,50);lastTime=now;
    const blend=1-Math.exp(-dt/165);
    visualTravel=visualTravel===null?rawTravel:mix(visualTravel,rawTravel,blend);
    visualRelease=visualRelease===null?rawRelease:mix(visualRelease,rawRelease,blend);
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
    const angle=(1-travel)*px*2.8;
    const closeAlpha=1-smooth((travel-.09)/.29);
    const openAlpha=smooth((travel-.70)/.23)*(1-smooth(release/.25));
    position(closed,x,y,modelW,closeAlpha,angle,px*4*(1-travel),800);
    position(opened,x,y,modelW,openAlpha,0,0,800);
    const separating=smooth((travel-.10)/.24)*(1-smooth((travel-.73)/.20));
    const disassembling=smooth(release/.25);
    const transfer=smooth((release-.57)/.43);
    trails.length=0;
    for(const part of layers){
      const offset=part.id===2?.14:part.id*.019;
      const scattered=smooth((release-offset)/(.57-offset));
      // Open each part vertically, then send it across the viewport before
      // moving it along a document-space path into its assigned section.
      const assembleY=y+part.y*modelW*mix(.05,.76,lift);
      const assembleW=modelW*part.w;
      const scatterX=clamp(vw*.5+part.side*Math.min(vw*.35,510),vw*.12,vw*.88);
      const scatterY=clamp(vh*.47+part.scatterY*vh,vh*.17,vh*.78);
      const scatterW=Math.min(assembleW*.68,vw*(part.side===0?.39:.30),390);
      const midX=mix(x,scatterX,scattered),midY=mix(assembleY,scatterY,scattered);
      const midW=mix(assembleW,scatterW,scattered);
      const rect=part.dock?.getBoundingClientRect();
      const dest=rect&&rect.width>0?center(rect):{x:scatterX,y:vh+300};
      const targetW=rect&&rect.width>0?rect.width:90;
      const arc=Math.sin(transfer*Math.PI)*Math.min(140,vw*.10)*part.side;
      const finalX=mix(midX,dest.x,transfer)+arc;
      const finalY=mix(midY,dest.y,transfer);
      const finalW=mix(midW,targetW,transfer);
      const alpha=Math.max(part.id===5?0:separating,disassembling)*(1-.75*Math.sin(transfer*Math.PI));
      const onScreen=finalY+finalW*.55>-80&&finalY-finalW*.55<vh+80;
      position(part.el,finalX,finalY,finalW,onScreen?alpha:0,part.rot*scattered*(1-transfer),part.side*6*scattered*(1-transfer));
      if(onScreen)trails.push({x:finalX,y:finalY,alpha,side:part.side});
    }
    paintEffects(x,y,modelW,travel,release,now);
    // Continue animation only during the active transition or while catching up to scroll.
    if(settling||(release>.002&&release<.96)||(travel>.10&&travel<.94))request();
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
