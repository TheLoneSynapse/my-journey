/**
 * THELONESYNAPSE — Cyber Command Center V2 (Persistent 3D Neural Reactor)
 * Multi-part procedural 3D reactor with physically shaded metallic shrouds,
 * segmented concentric rings, translucent containment shell, luminous core,
 * and 6-state scroll choreography.
 */

const THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const COLORS = {
  emerald: 0x00e5a0,
  cyan: 0x00c8ff,
  titanium: 0x1e303f,
  darkMetal: 0x101b24,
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

// 6 distinct scene states synchronized to normalized scroll progress [0..1]
const STATES = [
  // 0: Hero — Assembled Neural Reactor on right stage
  { p: 0.00, gx: 2.15, gy: 0.12, gz: 0.0, camZ: 6.8, ringSep: 1.0, ringFlat: 0.0, shroudOut: 1.0, coreScale: 1.0, coreGlow: 1.85, clusterMode: 0 },
  // 1: About — Reactor separates to frame Identity Interface
  { p: 0.18, gx: -2.05, gy: 0.15, gz: -0.9, camZ: 8.2, ringSep: 1.55, ringFlat: 0.25, shroudOut: 1.75, coreScale: 0.85, coreGlow: 1.25, clusterMode: 1 },
  // 2: Projects — Components reorganize into wide spatial gallery support planes
  { p: 0.44, gx: 0.0, gy: 0.0, gz: -2.1, camZ: 9.4, ringSep: 2.25, ringFlat: 0.85, shroudOut: 2.4, coreScale: 0.55, coreGlow: 0.75, clusterMode: 2 },
  // 3: Skills — Components redistribute into 3 spatial technology clusters
  { p: 0.68, gx: 0.0, gy: 0.1, gz: -1.1, camZ: 8.4, ringSep: 1.7, ringFlat: 0.35, shroudOut: 1.9, coreScale: 0.75, coreGlow: 1.2, clusterMode: 3 },
  // 4: Education — Vertical directional timeline spine
  { p: 0.84, gx: -2.25, gy: -0.1, gz: -1.0, camZ: 8.4, ringSep: 1.35, ringFlat: 0.5, shroudOut: 1.5, coreScale: 0.7, coreGlow: 1.15, clusterMode: 4 },
  // 5: Contact — Converges into compact communication core
  { p: 1.00, gx: 0.0, gy: 0.18, gz: -0.6, camZ: 7.4, ringSep: 0.92, ringFlat: 0.1, shroudOut: 0.95, coreScale: 0.95, coreGlow: 1.65, clusterMode: 5 },
];

function sampleState(progress) {
  const p = clamp(progress, 0, 1);
  for (let i = 0; i < STATES.length - 1; i++) {
    const a = STATES[i];
    const b = STATES[i + 1];
    if (p >= a.p && p <= b.p) {
      const t = smoothstep((p - a.p) / (b.p - a.p || 1));
      return {
        gx: lerp(a.gx, b.gx, t),
        gy: lerp(a.gy, b.gy, t),
        gz: lerp(a.gz, b.gz, t),
        camZ: lerp(a.camZ, b.camZ, t),
        ringSep: lerp(a.ringSep, b.ringSep, t),
        ringFlat: lerp(a.ringFlat, b.ringFlat, t),
        shroudOut: lerp(a.shroudOut, b.shroudOut, t),
        coreScale: lerp(a.coreScale, b.coreScale, t),
        coreGlow: lerp(a.coreGlow, b.coreGlow, t),
        stateA: i,
        stateB: i + 1,
        blend: t,
      };
    }
  }
  const last = STATES[STATES.length - 1];
  return { ...last, stateA: 5, stateB: 5, blend: 0 };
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
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 6.8);

  // Physically inspired lighting: Key, Cyan Rim, Core Emerald, Ambient
  const ambientLight = new THREE.AmbientLight(0x88a4bc, 0.55);
  const keyLight = new THREE.DirectionalLight(0xeef5fa, 2.4);
  keyLight.position.set(4.5, 5.5, 5.0);
  const rimLight = new THREE.DirectionalLight(COLORS.cyan, 1.65);
  rimLight.position.set(-5.0, -2.5, -4.0);
  const coreLight = new THREE.PointLight(COLORS.emerald, 3.5, 14, 1.6);

  scene.add(ambientLight, keyLight, rimLight);

  // Root reactor assembly
  const reactorGroup = new THREE.Group();
  reactorGroup.add(coreLight);
  scene.add(reactorGroup);

  // Shared materials
  const metalMat = new THREE.MeshStandardMaterial({
    color: COLORS.titanium,
    metalness: 0.88,
    roughness: 0.24,
  });

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: COLORS.darkMetal,
    metalness: 0.82,
    roughness: 0.32,
  });

  const emeraldAccentMat = new THREE.MeshStandardMaterial({
    color: COLORS.emerald,
    emissive: COLORS.emerald,
    emissiveIntensity: 0.85,
    metalness: 0.5,
    roughness: 0.2,
    transparent: true,
    opacity: 0.9,
  });

  const cyanAccentMat = new THREE.MeshStandardMaterial({
    color: COLORS.cyan,
    emissive: COLORS.cyan,
    emissiveIntensity: 0.65,
    metalness: 0.5,
    roughness: 0.25,
    transparent: true,
    opacity: 0.8,
  });

  // 1. Luminous Emerald Core + Translucent Glass Containment Shell
  const coreGeo = new THREE.IcosahedronGeometry(0.42, 3);
  const coreMat = new THREE.MeshStandardMaterial({
    color: COLORS.emerald,
    emissive: COLORS.emerald,
    emissiveIntensity: 1.85,
    roughness: 0.18,
    metalness: 0.1,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);

  const shellGeo = new THREE.IcosahedronGeometry(0.74, 2);
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: 0x11222e,
    metalness: 0.12,
    roughness: 0.08,
    transparent: true,
    opacity: 0.34,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const shellMesh = new THREE.Mesh(shellGeo, shellMat);

  const coreCageGeo = new THREE.IcosahedronGeometry(0.78, 1);
  const coreCageMat = new THREE.MeshBasicMaterial({
    color: COLORS.emerald,
    wireframe: true,
    transparent: true,
    opacity: 0.22,
  });
  const coreCage = new THREE.Mesh(coreCageGeo, coreCageMat);

  reactorGroup.add(coreMesh, shellMesh, coreCage);

  // 2. Mechanical Containment Shrouds (8 machined fins around core)
  const shroudCount = 8;
  const shroudGeo = new THREE.BoxGeometry(0.14, 0.58, 0.24);
  const shroudMeshes = [];
  const shroudDirs = [];
  for (let i = 0; i < shroudCount; i++) {
    const angle = (i / shroudCount) * Math.PI * 2;
    const mesh = new THREE.Mesh(shroudGeo, i % 2 === 0 ? metalMat : darkMetalMat);
    const dir = new THREE.Vector3(Math.cos(angle), (i % 2 === 0 ? 0.18 : -0.18), Math.sin(angle)).normalize();
    mesh.position.copy(dir).multiplyScalar(1.06);
    mesh.lookAt(0, 0, 0);
    shroudMeshes.push(mesh);
    shroudDirs.push(dir);
    reactorGroup.add(mesh);
  }

  // 3. Three Segmented Concentric Metallic Ring Assemblies
  function buildSegmentedRing(radius, tube, segments, arcLen, mat, accentMat) {
    const group = new THREE.Group();
    const step = (Math.PI * 2) / segments;
    const segGeo = new THREE.TorusGeometry(radius, tube, 14, 36, arcLen);
    const rimGeo = new THREE.TorusGeometry(radius - tube * 1.4, tube * 0.28, 8, 36, arcLen * 0.92);

    for (let i = 0; i < segments; i++) {
      const holder = new THREE.Group();
      holder.rotation.z = i * step;
      const m = new THREE.Mesh(segGeo, mat);
      const r = new THREE.Mesh(rimGeo, accentMat);
      holder.add(m, r);
      group.add(holder);
    }
    group.userData.geometries = [segGeo, rimGeo];
    return group;
  }

  const ringA = buildSegmentedRing(1.38, 0.042, 3, Math.PI * 0.48, metalMat, emeraldAccentMat);
  const ringB = buildSegmentedRing(1.72, 0.036, 4, Math.PI * 0.34, darkMetalMat, cyanAccentMat);
  const ringC = buildSegmentedRing(2.08, 0.030, 3, Math.PI * 0.50, metalMat, emeraldAccentMat);

  reactorGroup.add(ringA, ringB, ringC);

  // 4. Instanced Neural Nodes & Synaptic Connections across 6 Choreography Layouts
  const nodeCount = isMobile ? 24 : 48;
  const nodeGeo = new THREE.SphereGeometry(0.044, 12, 12);
  const nodeInstanced = new THREE.InstancedMesh(nodeGeo, emeraldAccentMat, nodeCount);
  reactorGroup.add(nodeInstanced);

  const layouts = Array.from({ length: 6 }, () => []);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < nodeCount; i++) {
    // 0: Hero — tight spherical reactor shell
    const y0 = 1 - (i / (nodeCount - 1)) * 2;
    const r0 = Math.sqrt(1 - y0 * y0);
    const th0 = goldenAngle * i;
    const rad0 = 1.15 + (i % 3) * 0.28;
    layouts[0].push(new THREE.Vector3(Math.cos(th0) * r0 * rad0, y0 * rad0, Math.sin(th0) * r0 * rad0));

    // 1: About — expanded framing halo
    layouts[1].push(new THREE.Vector3(Math.cos(th0) * r0 * (rad0 * 1.45), y0 * (rad0 * 1.25), Math.sin(th0) * r0 * 0.9));

    // 2: Projects — organized 3D gallery spatial anchor lattice
    const cols = 8;
    const col = i % cols;
    const row = Math.floor(i / cols);
    layouts[2].push(new THREE.Vector3((col - (cols - 1) / 2) * 0.85, (row - 2.5) * 0.82, (i % 2 === 0 ? -0.4 : 0.4)));

    // 3: Skills — 3 distinct technology clusters (Languages, Frameworks, AI & Security)
    const clusterIdx = i % 3;
    const clusterCenterX = (clusterIdx - 1) * 2.35;
    const subAngle = (i / nodeCount) * Math.PI * 6;
    const subRad = 0.55 + (i % 4) * 0.18;
    layouts[3].push(new THREE.Vector3(
      clusterCenterX + Math.cos(subAngle) * subRad,
      Math.sin(subAngle) * subRad * 0.9,
      Math.sin(i * 1.3) * 0.45
    ));

    // 4: Education — vertical directional spine
    const t4 = i / (nodeCount - 1);
    layouts[4].push(new THREE.Vector3(
      Math.sin(t4 * Math.PI * 3) * 0.38,
      (0.5 - t4) * 4.2,
      Math.cos(t4 * Math.PI * 3) * 0.38
    ));

    // 5: Contact — compact converged communication core
    layouts[5].push(new THREE.Vector3(Math.cos(th0) * r0 * 0.98, y0 * 0.98, Math.sin(th0) * r0 * 0.98));
  }

  // Synaptic edges connecting sequential/neighboring nodes
  const edgePairs = [];
  for (let i = 0; i < nodeCount; i++) {
    edgePairs.push([i, (i + 1) % nodeCount]);
    if (i + 3 < nodeCount) edgePairs.push([i, i + 3]);
  }
  const edgePositions = new Float32Array(edgePairs.length * 6);
  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.BufferAttribute(edgePositions, 3));
  const edgeMat = new THREE.LineBasicMaterial({
    color: COLORS.cyan,
    transparent: true,
    opacity: 0.24,
  });
  const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
  reactorGroup.add(edgeLines);

  // 5. Depth-dependent ambient particles
  const dustCount = isMobile ? 55 : 130;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 18;
    dustPos[i * 3 + 1] = (Math.random() - 0.5) * 12;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 9 - 2;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: COLORS.cyan,
    size: 0.03,
    transparent: true,
    opacity: 0.32,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  // Animation & Scroll State
  let targetScroll = 0;
  let currentScroll = 0;
  let pointerX = 0;
  let pointerY = 0;
  let currentPX = 0;
  let currentPY = 0;
  let rafId = 0;
  let disposed = false;

  const dummy = new THREE.Object3D();
  const currentNodes = layouts[0].map((v) => v.clone());

  function applyPose(dt, elapsed) {
    currentScroll = lerp(currentScroll, targetScroll, prefersReducedMotion ? 1 : 0.085);
    currentPX = lerp(currentPX, pointerX, prefersReducedMotion ? 1 : 0.06);
    currentPY = lerp(currentPY, pointerY, prefersReducedMotion ? 1 : 0.06);

    const s = sampleState(currentScroll);
    const mobileScale = window.innerWidth < 920 ? 0.35 : 1.0;

    reactorGroup.position.set(
      s.gx * mobileScale + currentPX * 0.22,
      s.gy - currentPY * 0.16,
      s.gz
    );
    camera.position.z = s.camZ;
    camera.lookAt(currentPX * 0.1, -currentPY * 0.08, 0);

    // Core & lighting
    coreMesh.scale.setScalar(s.coreScale);
    shellMesh.scale.setScalar(s.coreScale);
    coreCage.scale.setScalar(s.coreScale);
    coreMat.emissiveIntensity = s.coreGlow;
    coreLight.intensity = s.coreGlow * 1.9;

    // Mechanical shrouds expand outward across states
    for (let i = 0; i < shroudCount; i++) {
      const m = shroudMeshes[i];
      m.position.copy(shroudDirs[i]).multiplyScalar(1.04 * s.shroudOut);
      m.lookAt(0, 0, 0);
    }

    // Concentric rings scale & flatten smoothly
    ringA.scale.setScalar(s.ringSep);
    ringB.scale.setScalar(lerp(1.0, s.ringSep * 1.08, 0.85));
    ringC.scale.setScalar(lerp(1.0, s.ringSep * 1.15, 0.8));

    ringA.rotation.x = lerp(0.55, Math.PI * 0.48, s.ringFlat) + (prefersReducedMotion ? 0 : elapsed * 0.16);
    ringA.rotation.y = 0.35 + (prefersReducedMotion ? 0 : elapsed * 0.22);

    ringB.rotation.x = lerp(-0.62, Math.PI * 0.46, s.ringFlat) - (prefersReducedMotion ? 0 : elapsed * 0.12);
    ringB.rotation.y = -0.45 + (prefersReducedMotion ? 0 : elapsed * 0.18);

    ringC.rotation.x = lerp(0.28, Math.PI * 0.5, s.ringFlat) + (prefersReducedMotion ? 0 : elapsed * 0.09);
    ringC.rotation.z = prefersReducedMotion ? 0.3 : elapsed * 0.14;

    // Interpolate neural nodes between stateA and stateB layouts
    const layA = layouts[s.stateA];
    const layB = layouts[s.stateB];
    for (let i = 0; i < nodeCount; i++) {
      currentNodes[i].lerpVectors(layA[i], layB[i], s.blend);
      dummy.position.copy(currentNodes[i]);
      dummy.updateMatrix();
      nodeInstanced.setMatrixAt(i, dummy.matrix);
    }
    nodeInstanced.instanceMatrix.needsUpdate = true;

    const eAttr = edgeGeo.attributes.position;
    for (let e = 0; e < edgePairs.length; e++) {
      const [i, j] = edgePairs[e];
      const a = currentNodes[i];
      const b = currentNodes[j];
      eAttr.setXYZ(e * 2, a.x, a.y, a.z);
      eAttr.setXYZ(e * 2 + 1, b.x, b.y, b.z);
    }
    eAttr.needsUpdate = true;

    if (!prefersReducedMotion) {
      reactorGroup.rotation.y = currentPX * 0.2 + elapsed * 0.06;
      reactorGroup.rotation.x = currentPY * 0.14;
      coreCage.rotation.y = -elapsed * 0.22;
      dustPoints.rotation.y = elapsed * 0.015;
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
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    const elapsed = (now - startTime) / 1000;
    lastTime = now;

    applyPose(dt, elapsed);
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
    if (prefersReducedMotion) applyPose(0, 0);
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

  applyPose(0, 0);
  if (!prefersReducedMotion) {
    rafId = requestAnimationFrame(tick);
  }

  return {
    setScrollProgress(p) {
      targetScroll = clamp(p, 0, 1);
      if (prefersReducedMotion) applyPose(0, 0);
    },
    dispose() {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);

      [coreGeo, shellGeo, coreCageGeo, shroudGeo, nodeGeo, edgeGeo, dustGeo].forEach((g) => g.dispose());
      [ringA, ringB, ringC].forEach((r) => r.userData.geometries?.forEach((g) => g.dispose()));
      [metalMat, darkMetalMat, emeraldAccentMat, cyanAccentMat, coreMat, shellMat, coreCageMat, edgeMat, dustMat].forEach((m) => m.dispose());
      renderer.dispose();
    },
  };
}
