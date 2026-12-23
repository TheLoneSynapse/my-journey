/**
 * THELONESYNAPSE — Cyber Command Center V3
 * Spatial 3D Neural Processor & Architectural Fly-Through Environment.
 * Camera physically traverses the -Z corridor across 6 distinct architectural bays.
 */

const THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const COLORS = {
  bg: 0x080c10,
  emerald: 0x00e5a0,
  cyan: 0x00c8ff,
  titanium: 0x1b2936,
  anodized: 0x0e161e,
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

// Camera flight waypoints along the -Z architectural corridor
const FLIGHT_PATH = [
  { p: 0.00, cx: 0.35, cy: 1.05, cz: 6.4, lx: 1.15, ly: 0.25, lz: 0.0 },   // Hero: Computational Core
  { p: 0.18, cx: -1.10, cy: 0.90, cz: -10.5, lx: 0.0, ly: 0.30, lz: -18.0 }, // About: Identity Bay
  { p: 0.44, cx: 0.00, cy: 1.35, cz: -28.0, lx: 0.0, ly: 0.20, lz: -38.0 },  // Projects: Spatial Exhibition
  { p: 0.68, cx: 0.20, cy: 1.15, cz: -46.0, lx: 0.0, ly: 0.40, lz: -54.0 },  // Skills: Neural Clusters
  { p: 0.84, cx: -1.25, cy: 0.85, cz: -62.0, lx: -0.4, ly: 0.35, lz: -70.0 },// Education: Timeline Corridor
  { p: 1.00, cx: 0.00, cy: 0.95, cz: -76.5, lx: 0.0, ly: 0.45, lz: -85.0 },  // Contact: Terminal Gateway
];

function sampleFlight(progress) {
  const p = clamp(progress, 0, 1);
  for (let i = 0; i < FLIGHT_PATH.length - 1; i++) {
    const a = FLIGHT_PATH[i];
    const b = FLIGHT_PATH[i + 1];
    if (p >= a.p && p <= b.p) {
      const t = smoothstep((p - a.p) / (b.p - a.p || 1));
      return {
        cx: lerp(a.cx, b.cx, t),
        cy: lerp(a.cy, b.cy, t),
        cz: lerp(a.cz, b.cz, t),
        lx: lerp(a.lx, b.lx, t),
        ly: lerp(a.ly, b.ly, t),
        lz: lerp(a.lz, b.lz, t),
      };
    }
  }
  return FLIGHT_PATH[FLIGHT_PATH.length - 1];
}

export async function initCommandScene(canvas) {
  if (!canvas) return null;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 768;

  const glTest = canvas.getContext('webgl2') || canvas.getContext('webgl');
  if (!glTest) {
    canvas.style.display = 'none';
    return null;
  }

  let THREE;
  try {
    THREE = await import(THREE_CDN);
  } catch {
    canvas.style.display = 'none';
    return null;
  }

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !isMobile,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(COLORS.bg, 0.036);

  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 140);

  // Procedural Studio Environment Map for crisp metallic & glass reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x060a0e);
  const stripGeo = new THREE.PlaneGeometry(14, 1.4);
  const stripEmerald = new THREE.MeshBasicMaterial({ color: COLORS.emerald, side: THREE.DoubleSide });
  const stripCyan = new THREE.MeshBasicMaterial({ color: COLORS.cyan, side: THREE.DoubleSide });
  const stripWhite = new THREE.MeshBasicMaterial({ color: 0xdbe7f0, side: THREE.DoubleSide });

  const envA = new THREE.Mesh(stripGeo, stripWhite);
  envA.position.set(0, 7, 2);
  envA.rotation.x = Math.PI / 2;
  const envB = new THREE.Mesh(stripGeo, stripEmerald);
  envB.position.set(7, 2, -4);
  envB.rotation.y = -Math.PI / 2;
  const envC = new THREE.Mesh(stripGeo, stripCyan);
  envC.position.set(-7, -1, -4);
  envC.rotation.y = Math.PI / 2;
  envScene.add(envA, envB, envC);

  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  pmrem.dispose();
  stripGeo.dispose();
  stripEmerald.dispose();
  stripCyan.dispose();
  stripWhite.dispose();

  // Lighting
  const ambient = new THREE.AmbientLight(0x7c97b0, 0.45);
  const keyLight = new THREE.DirectionalLight(0xeef6fc, 2.2);
  keyLight.position.set(6, 9, 6);
  const rimLight = new THREE.DirectionalLight(COLORS.cyan, 1.4);
  rimLight.position.set(-7, 3, -8);
  scene.add(ambient, keyLight, rimLight);

  // Shared PBR Materials
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: COLORS.titanium,
    metalness: 0.9,
    roughness: 0.2,
  });

  const anodizedMat = new THREE.MeshStandardMaterial({
    color: COLORS.anodized,
    metalness: 0.82,
    roughness: 0.34,
  });

  const emeraldGlowMat = new THREE.MeshStandardMaterial({
    color: COLORS.emerald,
    emissive: COLORS.emerald,
    emissiveIntensity: 1.7,
    metalness: 0.25,
    roughness: 0.2,
  });

  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: COLORS.cyan,
    emissive: COLORS.cyan,
    emissiveIntensity: 1.25,
    metalness: 0.3,
    roughness: 0.25,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x10202b,
    metalness: 0.08,
    roughness: 0.06,
    transparent: true,
    opacity: 0.42,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });

  const disposables = [titaniumMat, anodizedMat, emeraldGlowMat, cyanGlowMat, glassMat];

  /* ========================================================================
     1. HERO: Architectural 3D Neural Processor (z = 0)
     ======================================================================== */
  const processor = new THREE.Group();
  processor.position.set(2.15, 0.15, 0);
  processor.rotation.set(0.28, -0.45, 0.06);
  scene.add(processor);

  const procLight = new THREE.PointLight(COLORS.emerald, 4.2, 12, 1.6);
  procLight.position.set(0, 0.75, 0);
  processor.add(procLight);

  // Stepped octagonal chassis
  const baseGeo = new THREE.CylinderGeometry(1.52, 1.72, 0.24, 8);
  const deckGeo = new THREE.CylinderGeometry(1.12, 1.28, 0.18, 8);
  const dieGeo = new THREE.BoxGeometry(0.62, 0.12, 0.62);
  const lensGeo = new THREE.CylinderGeometry(0.76, 0.9, 0.26, 8);
  const finGeo = new THREE.BoxGeometry(0.045, 0.38, 0.42);
  const traceGeo = new THREE.BoxGeometry(0.025, 0.025, 0.9);
  const postGeo = new THREE.CylinderGeometry(0.018, 0.018, 1.05, 8);
  disposables.push(baseGeo, deckGeo, dieGeo, lensGeo, finGeo, traceGeo, postGeo);

  const baseMesh = new THREE.Mesh(baseGeo, anodizedMat);
  baseMesh.position.y = -0.2;
  const deckMesh = new THREE.Mesh(deckGeo, titaniumMat);
  deckMesh.position.y = 0.02;
  const dieMesh = new THREE.Mesh(dieGeo, emeraldGlowMat);
  dieMesh.position.y = 0.16;
  const lensMesh = new THREE.Mesh(lensGeo, glassMat);
  lensMesh.position.y = 0.26;
  processor.add(baseMesh, deckMesh, dieMesh, lensMesh);

  // 16 Radial heatsink fins
  const finCount = 16;
  const finInst = new THREE.InstancedMesh(finGeo, titaniumMat, finCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < finCount; i++) {
    const a = (i / finCount) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 1.18, 0.08, Math.sin(a) * 1.18);
    dummy.rotation.set(0, -a + Math.PI / 2, 0);
    dummy.updateMatrix();
    finInst.setMatrixAt(i, dummy.matrix);
  }
  processor.add(finInst);

  // 8 Recessed bus traces + 4 corner optical stanchions
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tMesh = new THREE.Mesh(traceGeo, i % 2 === 0 ? emeraldGlowMat : cyanGlowMat);
    tMesh.position.set(Math.cos(a) * 0.72, 0.115, Math.sin(a) * 0.72);
    tMesh.rotation.y = -a + Math.PI / 2;
    processor.add(tMesh);
  }

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const pMesh = new THREE.Mesh(postGeo, titaniumMat);
    pMesh.position.set(Math.cos(a) * 1.02, 0.48, Math.sin(a) * 1.02);
    processor.add(pMesh);
  }

  /* ========================================================================
     2. ARCHITECTURAL CORRIDOR & SECTION WAYPOINTS (z = -8 to -86)
     ======================================================================== */
  // Corridor floor grid extending along -Z
  const gridHelper = new THREE.GridHelper(110, 55, 0x00e5a0, 0x10202b);
  gridHelper.position.set(0, -1.55, -42);
  gridHelper.material.transparent = true;
  gridHelper.material.opacity = 0.22;
  scene.add(gridHelper);

  // Architectural ribbed pylons flanking the corridor (InstancedMesh)
  const pylonGeo = new THREE.BoxGeometry(0.18, 4.6, 0.42);
  const barGeo = new THREE.BoxGeometry(0.04, 3.2, 0.04);
  disposables.push(pylonGeo, barGeo);

  const bayZs = [-10, -18, -26, -34, -42, -50, -58, -66, -74, -82];
  const pylonInst = new THREE.InstancedMesh(pylonGeo, anodizedMat, bayZs.length * 2);
  const barInst = new THREE.InstancedMesh(barGeo, cyanGlowMat, bayZs.length * 2);

  bayZs.forEach((z, idx) => {
    const spreadX = 5.4 + (idx % 2) * 0.6;
    // Left pylon
    dummy.position.set(-spreadX, 0.65, z);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    pylonInst.setMatrixAt(idx * 2, dummy.matrix);

    dummy.position.set(-spreadX + 0.12, 0.65, z);
    dummy.updateMatrix();
    barInst.setMatrixAt(idx * 2, dummy.matrix);

    // Right pylon
    dummy.position.set(spreadX, 0.65, z);
    dummy.updateMatrix();
    pylonInst.setMatrixAt(idx * 2 + 1, dummy.matrix);

    dummy.position.set(spreadX - 0.12, 0.65, z);
    dummy.updateMatrix();
    barInst.setMatrixAt(idx * 2 + 1, dummy.matrix);
  });
  scene.add(pylonInst, barInst);

  // Section-specific architectural anchors
  // Skills: 3 spatial cluster monoliths at z = -52
  const clusterGeo = new THREE.OctahedronGeometry(0.55, 0);
  disposables.push(clusterGeo);
  [-2.6, 0, 2.6].forEach((x, idx) => {
    const m = new THREE.Mesh(clusterGeo, idx === 1 ? glassMat : titaniumMat);
    m.position.set(x, 0.4 + (idx === 1 ? 0.35 : 0), -53);
    scene.add(m);
  });

  // Contact: Converging terminal gateway at z = -85
  const gateGeo = new THREE.BoxGeometry(0.32, 3.4, 0.32);
  const coreBeaconGeo = new THREE.OctahedronGeometry(0.45, 1);
  disposables.push(gateGeo, coreBeaconGeo);
  const gateL = new THREE.Mesh(gateGeo, titaniumMat);
  gateL.position.set(-2.1, 0.2, -85);
  const gateR = new THREE.Mesh(gateGeo, titaniumMat);
  gateR.position.set(2.1, 0.2, -85);
  const contactBeacon = new THREE.Mesh(coreBeaconGeo, emeraldGlowMat);
  contactBeacon.position.set(0, 0.5, -85);
  const contactLight = new THREE.PointLight(COLORS.emerald, 3.0, 14, 1.6);
  contactLight.position.set(0, 0.5, -84);
  scene.add(gateL, gateR, contactBeacon, contactLight);

  // Subtle depth dust along the corridor
  const dustCount = isMobile ? 55 : 140;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 14;
    dustPos[i * 3 + 1] = (Math.random() - 0.5) * 6 + 0.5;
    dustPos[i * 3 + 2] = -Math.random() * 88 + 4;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({ color: COLORS.cyan, size: 0.035, transparent: true, opacity: 0.35 });
  disposables.push(dustGeo, dustMat);
  scene.add(new THREE.Points(dustGeo, dustMat));

  // Animation & Scroll State
  let targetScroll = 0;
  let currentScroll = 0;
  let pointerX = 0;
  let pointerY = 0;
  let currentPX = 0;
  let currentPY = 0;
  let rafId = 0;
  let disposed = false;

  function applyPose(elapsed) {
    currentScroll = lerp(currentScroll, targetScroll, prefersReducedMotion ? 1 : 0.085);
    currentPX = lerp(currentPX, pointerX, prefersReducedMotion ? 1 : 0.06);
    currentPY = lerp(currentPY, pointerY, prefersReducedMotion ? 1 : 0.06);

    const f = sampleFlight(currentScroll);
    const mobileFactor = window.innerWidth < 920 ? 0.35 : 1.0;

    camera.position.set(
      f.cx * mobileFactor + currentPX * 0.32,
      f.cy - currentPY * 0.22,
      f.cz
    );
    camera.lookAt(
      f.lx * mobileFactor + currentPX * 0.15,
      f.ly - currentPY * 0.1,
      f.lz
    );

    // Responsive processor placement on narrow screens
    processor.position.x = window.innerWidth < 920 ? 0.0 : 2.15;

    if (!prefersReducedMotion) {
      processor.rotation.y = -0.45 + Math.sin(elapsed * 0.35) * 0.14 + currentPX * 0.18;
      dieMesh.rotation.y = elapsed * 0.45;
      contactBeacon.rotation.y = elapsed * 0.5;
      contactBeacon.position.y = 0.5 + Math.sin(elapsed * 1.4) * 0.08;
    }

    renderer.render(scene, camera);
  }

  let lastTime = performance.now();
  const startTime = lastTime;

  function tick(now) {
    if (disposed) return;
    if (document.hidden) {
      rafId = 0;
      return;
    }
    const elapsed = (now - startTime) / 1000;
    lastTime = now;
    applyPose(elapsed);
    rafId = requestAnimationFrame(tick);
  }

  const onPointerMove = (e) => {
    pointerX = (e.clientX / window.innerWidth) * 2 - 1;
    pointerY = (e.clientY / window.innerHeight) * 2 - 1;
  };

  const onResize = () => {
    if (disposed) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    if (prefersReducedMotion) applyPose(0);
  };

  const onVisibility = () => {
    if (!document.hidden && !prefersReducedMotion && !rafId && !disposed) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);

  applyPose(0);
  if (!prefersReducedMotion) {
    rafId = requestAnimationFrame(tick);
  }

  return {
    setScrollProgress(p) {
      targetScroll = clamp(p, 0, 1);
      if (prefersReducedMotion) applyPose(0);
    },
    dispose() {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      envRT.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    },
  };
}
