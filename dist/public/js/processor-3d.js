/**
 * THELONESYNAPSE — scroll-controlled, genuinely rendered exploded processor.
 * An original procedural 3D interpretation of the approved processor artwork.
 * Artwork remains visible if WebGL or the CDN is unavailable.
 */
const hero=document.querySelector('.hero-stage');
const reveal=document.querySelector('.processor-reveal');
const canvas=document.querySelector('#processor-canvas');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
if(hero&&reveal&&canvas&&!motion.matches)start().catch(()=>fallback());
function fallback(){
  document.body.classList.remove('processor-live');
  if(canvas)canvas.hidden=true;
}
async function start(){
  const THREE=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
  if(motion.matches)return;
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65));
  renderer.setClearColor(0x080c10,0);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.25;
  const scene=new THREE.Scene();
  const camera=new THREE.OrthographicCamera(-3.5,3.5,3,-3,.1,100);
  camera.position.set(8.7,7.1,10.4);camera.lookAt(0,0,0);
  const model=new THREE.Group();scene.add(model);
  scene.add(new THREE.HemisphereLight(0xc6e9ee,0x22413b,2.5));
  function light(color,intensity,x,y,z){
    const l=new THREE.DirectionalLight(color,intensity);l.position.set(x,y,z);scene.add(l);
  }
  light(0xf3ffff,4.1,-3,7,5);light(0x64e9e2,3.2,5,2,-4);light(0x9bd0ff,2,-5,1,-4);
  const pmrem=new THREE.PMREMGenerator(renderer);
  const studio=new THREE.Scene();studio.background=new THREE.Color(0x11191e);
  const lightCard=(w,h,x,y,z,rx,ry,clr)=>{
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:clr,side:THREE.DoubleSide}));
    mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,0);studio.add(mesh);
  };
  lightCard(7,3,0,5,1,-Math.PI/2,0,0xd4e8ed);
  lightCard(2,7,-5,1,0,0,Math.PI/2,0x98b7c3);
  lightCard(2,7,5,1,-1,0,-Math.PI/2,0x779ca6);
  const env=pmrem.fromScene(studio,.05);scene.environment=env.texture;
  studio.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});pmrem.dispose();
  const metal=new THREE.MeshStandardMaterial({color:0x344149,metalness:.92,roughness:.26});
  const edge=new THREE.MeshStandardMaterial({color:0x647982,metalness:.92,roughness:.22});
  const dark=new THREE.MeshStandardMaterial({color:0x10171e,metalness:.72,roughness:.32});
  const graphite=new THREE.MeshStandardMaterial({color:0x1d2b31,metalness:.82,roughness:.42});
  const pcb=new THREE.MeshStandardMaterial({color:0x0a241e,metalness:.32,roughness:.38});
  const chip=new THREE.MeshStandardMaterial({color:0x0b1316,metalness:.65,roughness:.4});
  const gold=new THREE.MeshStandardMaterial({color:0x899b83,metalness:.78,roughness:.38});
  const green=new THREE.MeshStandardMaterial({color:0x00c879,emissive:0x00e89b,emissiveIntensity:1.2,metalness:.35,roughness:.28});
  const traceMat=new THREE.LineBasicMaterial({color:0x4bac89,transparent:true,opacity:.70});
  const hotTrace=new THREE.LineBasicMaterial({color:0x20ffad,transparent:true,opacity:.85});
  const coreMaterial=new THREE.MeshPhysicalMaterial({color:0x0ee59b,emissive:0x00a961,emissiveIntensity:.8,metalness:.15,roughness:.13,transparent:true,opacity:.78,clearcoat:1,clearcoatRoughness:.09});
  const layers={};
  for(const id of ['base','board','core','sink','lid']){
    layers[id]=new THREE.Group();model.add(layers[id]);
  }
  function roundedPath(path,w,h,r){
    const x=-w/2,y=-h/2;
    path.moveTo(x+r,y);path.lineTo(x+w-r,y);path.quadraticCurveTo(x+w,y,x+w,y+r);
    path.lineTo(x+w,y+h-r);path.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    path.lineTo(x+r,y+h);path.quadraticCurveTo(x,y+h,x,y+h-r);
    path.lineTo(x,y+r);path.quadraticCurveTo(x,y,x+r,y);path.closePath();return path;
  }
  function plate(parent,w,d,thick,material,y=0,bevel=.06,hole=null){
    const s=roundedPath(new THREE.Shape(),w,d,Math.min(.24,w*.15));
    if(hole){s.holes.push(roundedPath(new THREE.Path(),hole[0],hole[1],.14));}
    const geo=new THREE.ExtrudeGeometry(s,{depth:thick,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:8,steps:1});
    geo.rotateX(-Math.PI/2);geo.translate(0,-thick/2,0);
    const m=new THREE.Mesh(geo,material);m.position.y=y;parent.add(m);return m;
  }
  function box(parent,w,h,d,x,y,z,mat){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);parent.add(m);return m;}
  function cylinder(parent,r,h,x,y,z,mat,s=20){
    const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,s),mat);m.position.set(x,y,z);parent.add(m);return m;
  }
  function bolts(parent,y,size=1.77){
    for(const x of [-size,size])for(const z of [-size,size]){
      cylinder(parent,.108,.035,x,y,z,edge);cylinder(parent,.069,.042,x,y+.015,z,dark,12);
      box(parent,.086,.012,.016,x,y+.042,z,edge);
    }
  }
  function rail(parent,y,extent=1.90){
    for(const s of [-1,1]){
      box(parent,extent*1.55,.026,.028,0,y,s*extent,green);
      box(parent,.028,.026,extent*1.55,s*extent,y,0,green);
    }
  }
  // Machined base assembly, perimeter rails and cooling fins.
  plate(layers.base,4.28,4.28,.22,metal,0,.1);
  plate(layers.base,3.98,3.98,.13,dark,.21,.045);
  plate(layers.base,3.78,3.78,.075,edge,.30,.025);
  rail(layers.base,.335,1.86);bolts(layers.base,.18,1.87);
  for(let side=0;side<4;side++){
    const bank=new THREE.Group();bank.rotation.y=side*Math.PI/2;layers.base.add(bank);
    for(let i=0;i<15;i++)box(bank,.085,.22,.34,-1.44+i*.205,.05,2.13,i%4===0?edge:graphite);
  }
  // Printed board, ICs, solder contacts and conductive copper topology.
  plate(layers.board,4.02,4.02,.14,metal,0,.065);
  plate(layers.board,3.74,3.74,.09,pcb,.16,.025);
  bolts(layers.board,.14,1.83);rail(layers.board,.218,1.73);
  for(let side=0;side<4;side++){
    const bank=new THREE.Group();bank.rotation.y=side*Math.PI/2;layers.board.add(bank);
    for(let i=0;i<4;i++){
      const x=-1.18+i*.79;
      box(bank,.38,.105,.28,x,.29,1.36,chip);
      box(bank,.30,.025,.22,x,.355,1.36,graphite);
      for(let j=0;j<5;j++){
        const xx=x-.13+j*.065;
        box(bank,.027,.027,.11,xx,.245,1.53,gold);box(bank,.027,.027,.10,xx,.245,1.19,gold);
      }
    }
    const thin=[],lit=[];
    for(let i=0;i<19;i++){
      const k=(i-9)*.055,end=(i-9)*.15;
      const path=[[k,.224,.48],[k,.224,.76+Math.abs(k)*.1],[end,.224,1.06],[end,.224,1.18]];
      const dest=i%3===0?lit:thin;
      for(let j=0;j<path.length-1;j++)dest.push(...path[j],...path[j+1]);
      cylinder(bank,.018,.014,end,.229,1.18,i%3===0?green:gold,8);
    }
    for(const [points,mat] of [[thin,traceMat],[lit,hotTrace]]){
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));bank.add(new THREE.LineSegments(g,mat));
    }
  }
  // Central die, neon glass crystal and fine internal circuit grid.
  plate(layers.core,1.50,1.50,.105,dark,0,.035);
  plate(layers.core,1.37,1.37,.05,green,.09,.02);
  const crystal=box(layers.core,1.20,.38,1.20,0,.30,0,coreMaterial);
  const edges=new THREE.LineSegments(new THREE.EdgesGeometry(crystal.geometry),new THREE.LineBasicMaterial({color:0x83ffbd,transparent:true,opacity:.92}));
  crystal.add(edges);
  const grid=[];
  for(let i=1;i<5;i++){
    const x=-.60+i*.24;
    grid.push(x,.495,-.60,x,.495,.60,-.60,.495,x,.60,.495,x);
    grid.push(x,.11,.605,x,.495,.605,.605,.11,x,.605,.495,x);
  }
  const gridGeo=new THREE.BufferGeometry();gridGeo.setAttribute('position',new THREE.Float32BufferAttribute(grid,3));
  layers.core.add(new THREE.LineSegments(gridGeo,new THREE.LineBasicMaterial({color:0x94ffbb,transparent:true,opacity:.65})));
  const glowTex=document.createElement('canvas');glowTex.width=128;glowTex.height=128;
  const gc=glowTex.getContext('2d');const grad=gc.createRadialGradient(64,64,0,64,64,64);
  grad.addColorStop(0,'rgba(125,255,195,.9)');grad.addColorStop(.18,'rgba(20,255,140,.35)');grad.addColorStop(1,'rgba(0,235,134,0)');
  gc.fillStyle=grad;gc.fillRect(0,0,128,128);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(glowTex),transparent:true,depthWrite:false,opacity:.42,blending:THREE.AdditiveBlending}));
  glow.scale.set(2.8,2.8,1);glow.position.y=.43;layers.core.add(glow);
  const coreLight=new THREE.PointLight(0x00ff91,5.5,3.7,2);coreLight.position.y=.5;layers.core.add(coreLight);
  // Separate heat-spreader frame and four banks of curved cooling elements.
  plate(layers.sink,3.52,3.52,.11,graphite,0,.035,[1.62,1.62]);
  for(let side=0;side<4;side++){
    const bank=new THREE.Group();bank.rotation.y=side*Math.PI/2;layers.sink.add(bank);
    for(let i=0;i<7;i++){
      const x=(i-3)*.32;
      box(bank,.075,.43,.69,x,.03,1.36,i%3===0?edge:dark);
      box(bank,.10,.085,.25,x,.27,1.54,edge);
    }
  }
  // Lid with actual machined hole, dark vent insert, rails and visible fasteners.
  plate(layers.lid,4.27,4.27,.20,metal,0,.095,[2.82,2.82]);
  plate(layers.lid,2.80,2.80,.065,dark,-.045,.035);
  plate(layers.lid,2.89,2.89,.025,green,.07,.014,[2.65,2.65]);
  plate(layers.lid,2.60,2.60,.035,graphite,.065,.018);
  for(let i=0;i<11;i++)box(layers.lid,2.33,.065,.075,0,.13,-.99+i*.198,i%3===0?edge:dark);
  bolts(layers.lid,.18,1.80);rail(layers.lid,-.13,1.90);
  // Each part is separately transformable: no sprite slicing or baked morph.
  const closed={base:-.77,board:-.35,core:-.04,sink:.30,lid:.68};
  const opened={base:-1.56,board:-.72,core:.11,sink:.86,lid:1.79};
  let width=0,height=0,frame=0,active=true,dirty=true,px=0,py=0,scrollOp=0;
  let rx=0,ry=0;
  function size(){
    width=Math.min(860,Math.max(360,innerWidth*.72));height=width*.88;
    renderer.setSize(width,height,false);canvas.style.width=width+'px';canvas.style.height=height+'px';
    camera.left=-3.62;camera.right=3.62;camera.top=3.62*height/width;camera.bottom=-camera.top;camera.updateProjectionMatrix();
    dirty=true;request();
  }
  function request(){if(active&&!frame&&!document.hidden)frame=requestAnimationFrame(draw);}
  function draw(){
    frame=0;if(!active||motion.matches)return;
    const hr=hero.getBoundingClientRect(),rr=reveal.getBoundingClientRect(),vh=innerHeight;
    if(rr.bottom<0||hr.top>vh+50){canvas.hidden=true;return;}
    const travel=smooth((vh*.94-rr.top)/(vh*.72));
    const desiredOpen=smooth((travel-.08)/.92);
    scrollOp=desiredOpen;
    for(const key of Object.keys(layers))layers[key].position.y=mix(closed[key],opened[key],scrollOp);
    const hx=hr.left+hr.width*.5,hy=hr.top+hr.height*.43;
    const cx=rr.left+rr.width*.5,cy=rr.top+rr.height*.50;
    const x=mix(hx,cx,travel),y=mix(hy,cy,travel);
    const heroSize=Math.min(hr.width*1.2,hr.height*1.18);
    const revealSize=Math.min(rr.width*.97,rr.height*1.26,860);
    const scale=mix(heroSize,revealSize,travel)/width;
    canvas.style.transform='translate3d('+(x-width/2)+'px,'+(y-height/2)+'px,0) scale('+scale+')';
    rx+=(py-rx)*.09;ry+=(px-ry)*.09;
    model.rotation.y=mix(-.36,-.13,travel)+ry*.11;
    model.rotation.x=rx*.055;
    coreLight.intensity=mix(1.0,5.5,scrollOp);
    glow.material.opacity=mix(.1,.42,scrollOp);
    canvas.hidden=false;
    renderer.render(scene,camera);dirty=false;
    // Continue only while pointer interpolation is settling; scroll events drive all unfolding.
    if(Math.abs(px-ry)+Math.abs(py-rx)>.003)request();
  }
  function onScroll(){dirty=true;request();}
  function onPointer(e){const r=hero.getBoundingClientRect();if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom){px=clamp((e.clientX-r.left)/r.width)*2-1;py=clamp((e.clientY-r.top)/r.height)*2-1;}else{px=0;py=0;}request();}
  function stop(){
    active=false;cancelAnimationFrame(frame);fallback();
    removeEventListener('scroll',onScroll);removeEventListener('resize',size);removeEventListener('pointermove',onPointer);
    document.removeEventListener('visibilitychange',request);motion.removeEventListener?.('change',motionChange);
    scene.traverse(o=>{o.geometry?.dispose();if(o.material){o.material.map?.dispose();o.material.dispose();}});
    env.dispose();renderer.dispose();
  }
  function motionChange(){if(motion.matches)stop();}
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();},{once:true});
  addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',size,{passive:true});addEventListener('pointermove',onPointer,{passive:true});
  document.addEventListener('visibilitychange',request);motion.addEventListener?.('change',motionChange);
  document.fonts?.ready.then(onScroll);
  size();
  // Only replace the approved fallback after the first successful render.
  draw();document.body.classList.add('processor-live');
}
