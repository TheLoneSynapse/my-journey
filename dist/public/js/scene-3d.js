/**
 * Scroll-driven spatial circuit, projected from 3D world coordinates.
 * Canvas2D rendering needs no remote WebGL library and never obscures content.
 */
export async function initCommandScene(canvas) {
  const ctx=canvas.getContext('2d');
  if(!ctx) return null;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let w=0,h=0,dpr=1,target=0,progress=0,raf=0,alive=true;
  const sections=[...document.querySelectorAll('main > section')];
  const sceneShapes=[
    [0.75,0.48,0.7],[0.15,0.38,0.75],[0.82,0.50,0.6],
    [0.5,0.48,0.88],[0.13,0.58,0.55],[0.82,0.50,0.55]
  ];
  function resize(){
    w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio||1,1.5);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    requestDraw();
  }
  function setScrollProgress(p){
    const center=scrollY+h*.38;
    const positions=sections.map(s=>s.offsetTop);
    let i=0;while(i+1<positions.length&&center>=positions[i+1])i++;
    const next=positions[i+1]??positions[i]+h;
    target=i+Math.min(1,Math.max(0,(center-positions[i])/(next-positions[i]||1)));
    if(i===sections.length-1)target=i;
    requestDraw();
  }
  function requestDraw(){if(alive&&!raf&&!document.hidden)raf=requestAnimationFrame(draw);}
  function draw(t){
    raf=0;
    if(!alive)return;
    progress=reduced.matches?target:progress+(target-progress)*.12;
    ctx.clearRect(0,0,w,h);
    if(w<760)return;
    const idx=Math.min(5,Math.floor(progress)),next=Math.min(5,idx+1);
    const blend=progress-idx, a=sceneShapes[idx],b=sceneShapes[next];
    const mix=(j)=>a[j]+(b[j]-a[j])*blend;
    const x=mix(0)*w,y=mix(1)*h,scale=mix(2)*Math.min(w,h);
    const span=Math.min(130,(w-1320)/2+90);
    const time=reduced.matches?0:t*.0003;
    // Two dimensional-looking paths originate as points at different depths.
    // Constrain their projection to margins, leaving the reading surface clear.
    for(let side of [-1,1]){
      const rail=side===-1?Math.max(28,(w-1320)/2-24):Math.min(w-28,(w+1320)/2+24);
      for(let lane=0;lane<3;lane++){
        const points=[];
        for(let n=0;n<=24;n++){
          const u=n/24,angle=u*Math.PI*2+time+lane*.55+progress*.9;
          const z=Math.cos(angle)*100+lane*28;
          const perspective=500/(500+z);
          const px=rail+Math.sin(angle)*span*.38*perspective*side;
          const py=(u*h*1.24-h*.12)+Math.sin(angle*.65)*38*perspective+(y-h*.5)*.09;
          points.push([px,py,perspective]);
        }
        ctx.beginPath();points.forEach(([px,py],n)=>n?ctx.lineTo(px,py):ctx.moveTo(px,py));
        ctx.strokeStyle=side===-1?'rgba(53,229,174,.13)':'rgba(72,194,220,.12)';
        ctx.lineWidth=1;ctx.stroke();
        for(let n=lane+1;n<points.length;n+=7){
          const [px,py,p]=points[n];ctx.beginPath();ctx.arc(px,py,Math.max(1,2.2*p),0,Math.PI*2);
          ctx.fillStyle='rgba(108,243,211,.42)';ctx.fill();
        }
      }
    }
    if(!reduced.matches&&!document.hidden)requestDraw();
  }
  function visibility(){if(document.hidden){cancelAnimationFrame(raf);raf=0}else requestDraw();}
  addEventListener('resize',resize,{passive:true});document.addEventListener('visibilitychange',visibility);
  reduced.addEventListener?.('change',requestDraw);
  resize();setScrollProgress(0);
  return {setScrollProgress,dispose(){alive=false;cancelAnimationFrame(raf);removeEventListener('resize',resize);document.removeEventListener('visibilitychange',visibility);reduced.removeEventListener?.('change',requestDraw);}};
}
