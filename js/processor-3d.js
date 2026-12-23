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
  let raf=0,enabled=true,px=0,py=0;
  const body=document.body;
  const position=(el,x,y,w,opacity,angle=0,tilt=0,base=400)=>{
    el.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) translate(-50%,-50%) rotateZ('+angle.toFixed(2)+'deg) rotateY('+tilt.toFixed(2)+'deg) scale('+Math.max(.01,w/base).toFixed(3)+')';
    el.style.opacity=clamp(opacity).toFixed(3);
  };
  const center=r=>({x:r.left+r.width*.5,y:r.top+r.height*.5});
  function frame(){
    raf=0;if(!enabled||reduced.matches)return;
    const vh=innerHeight,vw=innerWidth,hr=hero.getBoundingClientRect(),sr=showcase.getBoundingClientRect();
    const travel=smooth((vh*.95-sr.top)/(vh*.65));
    const lift=smooth((travel-.12)/.78);
    const release=smooth((-sr.top-vh*.035)/(vh*.62));
    const inPlace=release>=.999;
    body.classList.toggle('fragments-docked',inPlace);
    if(inPlace||hr.top>vh+80){flight.hidden=true;return;}
    flight.hidden=false;
    const x=mix(hr.left+hr.width*.5,sr.left+sr.width*.5,travel);
    const y=mix(hr.top+hr.height*.43,sr.top+sr.height*.5,travel);
    const heroW=Math.min(hr.width*1.2,hr.height*1.36);
    const showW=Math.min(sr.width*.98,sr.height*1.32,930);
    const modelW=mix(heroW,showW,travel);
    const angle=(1-travel)*px*2.8;
    const closeAlpha=1-smooth((travel-.09)/.29);
    const openAlpha=smooth((travel-.70)/.23)*(1-smooth(release/.22));
    position(closed,x,y,modelW,closeAlpha,angle,px*4*(1-travel),800);
    position(opened,x,y,modelW,openAlpha,0,0,800);
    const separating=smooth((travel-.10)/.24)*(1-smooth((travel-.73)/.20));
    const disassembling=smooth(release/.22);
    const scattered=smooth(release/.40);
    const transfer=smooth((release-.40)/.60);
    for(const part of layers){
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
      const arc=Math.sin(transfer*Math.PI)*Math.min(90,vw*.06)*part.side;
      const finalX=mix(midX,dest.x,transfer)+arc;
      const finalY=mix(midY,dest.y,transfer);
      const finalW=mix(midW,targetW,transfer);
      const alpha=Math.max(part.id===5?0:separating,disassembling)*(1-.75*Math.sin(transfer*Math.PI));
      const onScreen=finalY+finalW*.55>-80&&finalY-finalW*.55<vh+80;
      position(part.el,finalX,finalY,finalW,onScreen?alpha:0,part.rot*scattered*(1-transfer),part.side*6*scattered*(1-transfer));
    }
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
