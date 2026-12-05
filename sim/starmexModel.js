import * as THREE from 'https://esm.sh/three@0.170.0';

/**
 * SG HomeFix — Mitsubishi Electric Starmex (MSXY-FN10VE / MSY-GE10VA)
 * AAA Photorealistic PBR 3D Model & Singapore HDB Wall Vignette
 * Individual interactable sub-parts: isolator_switch, front_panel, filter_left, filter_right,
 * enzyme_filter, horizontal_vanes, screw_cap_1..3, screw_1..3, front_casing, corner_box,
 * evaporator_coil, nozzle_drain_pan, line_flow_fan, back_chassis.
 */

// =============================================================================
// PROCEDURAL PBR TEXTURES
// =============================================================================

function createWallPlasterTextures() {
  const w = 1024;
  const h = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cctx = colorCanvas.getContext('2d');

  // Architectural Singapore HDB/BTO warm dove-greige painted plaster wall
  // Subtle natural sunlit window gradient from top-left + soft shadow falloff toward bottom-right
  const grad = cctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#d8d3ca');
  grad.addColorStop(0.55, '#cbc5bb');
  grad.addColorStop(1, '#bbb4a9');
  cctx.fillStyle = grad;
  cctx.fillRect(0, 0, w, h);

  // Subtle architectural morning sunlight gobo bands (very gentle, realistic bedroom light)
  cctx.save();
  cctx.rotate(-0.22);
  for (let i = 0; i < 6; i++) {
    const gx = 120 + i * 190;
    const band = cctx.createLinearGradient(gx, 0, gx + 120, 0);
    band.addColorStop(0, 'rgba(255, 250, 240, 0)');
    band.addColorStop(0.5, 'rgba(255, 250, 240, 0.065)');
    band.addColorStop(1, 'rgba(255, 250, 240, 0)');
    cctx.fillStyle = band;
    cctx.fillRect(gx, -300, 120, h + 600);
  }
  cctx.restore();

  // Micro roller-paint texture
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bctx = bumpCanvas.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);
  const img = bctx.getImageData(0, 0, 512, 512);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * 20;
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }
  bctx.putImageData(img, 0, 0);

  const colorTex = new THREE.CanvasTexture(colorCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;
  bumpTex.repeat.set(16, 10);

  return { colorTex, bumpTex };
}

function createSoftShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 256);

  // Soft ambient occlusion halo behind wall-mounted aircon
  const g = ctx.createRadialGradient(256, 128, 30, 256, 128, 240);
  g.addColorStop(0, 'rgba(28, 24, 20, 0.42)');
  g.addColorStop(0.65, 'rgba(28, 24, 20, 0.16)');
  g.addColorStop(1, 'rgba(28, 24, 20, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  return new THREE.CanvasTexture(canvas);
}

function createMitsubishiFrontDecal() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Subtle top molded seam line
  ctx.fillStyle = 'rgba(100, 116, 139, 0.22)';
  ctx.fillRect(48, 28, 1952, 3);

  // Sleek brushed metallic silver accent hairline near bottom edge
  const chromeGrad = ctx.createLinearGradient(56, 466, 1992, 466);
  chromeGrad.addColorStop(0, 'rgba(148, 163, 184, 0.1)');
  chromeGrad.addColorStop(0.1, 'rgba(148, 163, 184, 0.85)');
  chromeGrad.addColorStop(0.5, 'rgba(226, 232, 240, 1)');
  chromeGrad.addColorStop(0.9, 'rgba(148, 163, 184, 0.85)');
  chromeGrad.addColorStop(1, 'rgba(148, 163, 184, 0.1)');
  ctx.fillStyle = chromeGrad;
  ctx.fillRect(56, 464, 1936, 7);

  // Subtle shadow line directly below chrome strip
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.fillRect(56, 471, 1936, 3);

  // Authentic Mitsubishi Electric Red Three-Diamond Emblem (Top-Left — understated like real Starmex photos)
  ctx.save();
  ctx.translate(148, 128);
  ctx.fillStyle = '#e60012';
  const drawDiamond = (cx, cy, r) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 0.577, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r * 0.577, cy);
    ctx.closePath();
    ctx.fill();
  };
  const r = 28;
  drawDiamond(0, -r * 0.92, r);
  drawDiamond(-r * 0.86, r * 0.58, r);
  drawDiamond(r * 0.86, r * 0.58, r);
  ctx.restore();

  // "MITSUBISHI ELECTRIC" wordmark (crisp, authentic proportion)
  ctx.fillStyle = '#1e293b';
  ctx.font = '700 28px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('MITSUBISHI ELECTRIC', 208, 138);

  // Subtle authentic Singapore NEA 5-Ticks Energy Label badge on upper-right (iconic in SG HDBs!)
  ctx.save();
  ctx.fillStyle = '#15803d';
  ctx.beginPath();
  ctx.roundRect(1748, 86, 194, 110, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(1756, 124, 178, 64);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 18px "Inter", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NEA ENERGY LABEL', 1845, 112);
  ctx.fillStyle = '#15803d';
  ctx.font = '800 26px "Inter", sans-serif';
  ctx.fillText('✓ ✓ ✓ ✓ ✓', 1845, 156);
  ctx.fillStyle = '#334155';
  ctx.font = '700 13px "Inter", sans-serif';
  ctx.fillText('5 TICKS · EXCELLENT', 1845, 178);
  ctx.restore();

  // Understated "STARMEX" / "INVERTER" print at lower-right (photo-accurate)
  ctx.textAlign = 'right';
  ctx.fillStyle = '#334155';
  ctx.font = '700 32px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('STARMEX', 1938, 396);
  ctx.fillStyle = '#64748b';
  ctx.font = '600 18px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('INVERTER', 1938, 424);

  // Subtle molded finger-lift arrow hints on bottom left & right
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(100, 116, 139, 0.48)';
  ctx.font = '600 17px "Inter", sans-serif';
  ctx.fillText('▲ LIFT', 150, 446);
  ctx.fillText('▲ LIFT', 1898, 446);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createFilterMeshTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(20, 28, 38, 0.28)';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i <= 128; i += 6) {
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
  }
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 12);
  return tex;
}

function createPcbTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0a523b';
  ctx.fillRect(0, 0, 512, 512);

  // Crisp gold/copper circuit traces
  ctx.strokeStyle = '#34d399';
  ctx.globalAlpha = 0.42;
  ctx.lineWidth = 2.5;
  for (let y = 28; y < 480; y += 24) {
    ctx.beginPath();
    ctx.moveTo(22, y);
    ctx.lineTo(175 + (y % 64), y);
    ctx.lineTo(215 + (y % 64), y + 16);
    ctx.lineTo(488, y + 16);
    ctx.stroke();
  }
  ctx.globalAlpha = 1.0;

  // High-voltage warning silkscreen
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('⚡ CAUTION 230V AC', 46, 56);

  // Main MCU IC
  ctx.fillStyle = '#111827';
  ctx.fillRect(150, 96, 150, 140);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.strokeRect(150, 96, 150, 140);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 18px monospace';
  ctx.fillText('MITSUBISHI', 172, 162);
  ctx.font = '600 14px monospace';
  ctx.fillText('INV-PCB-FN', 180, 186);

  // Terminal Block (L, N, E, S1, S2, S3)
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(42, 358, 428, 96);
  const labels = ['L', 'N', 'E', 'S1', 'S2', 'S3'];
  labels.forEach((lbl, idx) => {
    const cx = 78 + idx * 70;
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(cx, 402, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(lbl, cx - 8, 444);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createIsolatorDecal() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 96);
  ctx.fillStyle = '#334155';
  ctx.font = '800 22px "Inter", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('20A AIRCON', 128, 56);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDustTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 480; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 4 + Math.random() * 16;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(72, 68, 62, 0.44)');
    g.addColorStop(1, 'rgba(72, 68, 62, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return new THREE.CanvasTexture(canvas);
}

function createBiofilmTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(104, 124, 38, 0.80)';
  ctx.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 128;
    const r = 6 + Math.random() * 22;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(164, 178, 66, 0.82)');
    g.addColorStop(1, 'rgba(80, 96, 28, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return new THREE.CanvasTexture(canvas);
}

// =============================================================================
// GEOMETRY HELPERS (MITSUBISHI STARMEX CURVED PROFILE)
// =============================================================================

function starmexFrontZ(yNorm) {
  return 0.11 * Math.cos(yNorm * 1.15) + 0.03 * yNorm;
}

function createSideCheekGeometry(T, thickness = 0.22) {
  const shape = new T.Shape();
  shape.moveTo(-1.14, -1.36);
  shape.lineTo(-1.14, 1.38);
  shape.quadraticCurveTo(-0.2, 1.44, 0.88, 1.34);
  shape.quadraticCurveTo(1.12, 1.28, 1.12, 0.98);
  shape.quadraticCurveTo(1.18, 0.15, 1.04, -0.58);
  shape.quadraticCurveTo(0.86, -1.16, 0.26, -1.34);
  shape.lineTo(-1.14, -1.36);

  const geo = new T.ExtrudeGeometry(shape, {
    steps: 1,
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.038,
    bevelSize: 0.038,
    bevelSegments: 4,
  });
  geo.rotateY(-Math.PI / 2);
  geo.translate(thickness / 2, 0, 0);
  geo.computeVertexNormals();
  return geo;
}

function createRoundedPlateGeo(T, w, h, d, r = 0.06, bevel = 0.018) {
  const s = new T.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new T.ExtrudeGeometry(s, {
    steps: 1,
    depth: d,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
  });
  geo.translate(0, 0, -d / 2);
  geo.computeVertexNormals();
  return geo;
}

// =============================================================================
// MAIN EXPORT: createStarmexUnit(THREE)
// =============================================================================

export function createStarmexUnit(T = THREE) {
  const rootGroup = new T.Group();
  rootGroup.name = 'Mitsubishi_Starmex_MSXY_FN10VE';

  const partsMap = new Map();
  const dustMeshes = {};

  // --- Calibrated AAA Multi-Tone PBR Materials (no white-on-white blowout!) ---
  const starmexWhiteMat = new T.MeshPhysicalMaterial({
    color: 0xf1f3f6,
    roughness: 0.28,
    metalness: 0.0,
    clearcoat: 0.42,
    clearcoatRoughness: 0.22,
  });

  const starmexWarmTrimMat = new T.MeshPhysicalMaterial({
    color: 0xe3e7ee,
    roughness: 0.36,
    metalness: 0.02,
    clearcoat: 0.16,
    clearcoatRoughness: 0.32,
  });

  const darkPlenumMat = new T.MeshStandardMaterial({
    color: 0x181e26,
    roughness: 0.78,
    metalness: 0.08,
  });

  const slateChassisMat = new T.MeshStandardMaterial({
    color: 0x262e39,
    roughness: 0.62,
    metalness: 0.14,
  });

  const galvSteelMat = new T.MeshStandardMaterial({
    color: 0xa6b0bc,
    roughness: 0.32,
    metalness: 0.82,
  });

  const aluminumFinMat = new T.MeshStandardMaterial({
    color: 0xbac4d0,
    roughness: 0.26,
    metalness: 0.85,
  });

  const copperTubeMat = new T.MeshStandardMaterial({
    color: 0xc26e2e,
    roughness: 0.22,
    metalness: 0.92,
  });

  const blowerGraphiteMat = new T.MeshStandardMaterial({
    color: 0x181d24,
    roughness: 0.46,
    metalness: 0.16,
  });

  function registerPart(id, group, config) {
    const meshes = [];
    group.traverse((child) => {
      if (child.isMesh) {
        child.userData.partId = id;
        child.castShadow = !config.isFixed;
        child.receiveShadow = true;

        if (child.material) {
          child.material = child.material.clone();
          child.userData.origMaterial = child.material;
          if (child.material.emissive) {
            child.userData.origEmissive = child.material.emissive.clone();
            child.userData.origEmissiveIntensity = child.material.emissiveIntensity ?? 0;
          }
          child.userData.origOpacity = child.material.opacity ?? 1.0;
          child.userData.origTransparent = child.material.transparent ?? false;
        }
        meshes.push(child);
      }
    });

    group.position.copy(config.assembledPos);
    group.rotation.copy(config.assembledRot);

    partsMap.set(id, {
      id,
      group,
      parentPartId: config.parentPartId || id,
      assembledPos: config.assembledPos.clone(),
      assembledRot: config.assembledRot.clone(),
      explodedPos: config.explodedPos.clone(),
      explodedRot: config.explodedRot.clone(),
      removedPos: config.removedPos.clone(),
      removedRot: config.removedRot.clone(),
      labelAnchor: config.labelAnchor.clone(),
      isFixed: !!config.isFixed,
      meshes,
    });

    rootGroup.add(group);
    return group;
  }

  // ===========================================================================
  // 0. SINGAPORE HDB WALL VIGNETTE (Warm architectural dove-greige contrast!)
  // ===========================================================================
  const hdbGroup = new T.Group();
  hdbGroup.name = 'HDB_Wall_Vignette';

  const { colorTex: wallColorTex, bumpTex: wallBumpTex } = createWallPlasterTextures();
  const wallMat = new T.MeshStandardMaterial({
    map: wallColorTex,
    roughness: 0.92,
    metalness: 0.0,
    bumpMap: wallBumpTex,
    bumpScale: 0.008,
  });
  const wallPlane = new T.Mesh(new T.PlaneGeometry(38, 24), wallMat);
  wallPlane.position.set(0.5, 0.2, -1.20);
  wallPlane.receiveShadow = true;
  hdbGroup.add(wallPlane);

  // Soft Ambient Occlusion contact shadow directly behind the Starmex unit
  const aoShadow = new T.Mesh(
    new T.PlaneGeometry(9.6, 4.2),
    new T.MeshBasicMaterial({ map: createSoftShadowTexture(), transparent: true, depthWrite: false })
  );
  aoShadow.position.set(0, -0.1, -1.19);
  hdbGroup.add(aoShadow);

  // Architectural ceiling cornice beam above
  const corniceMat = new T.MeshStandardMaterial({ color: 0xe6e1d8, roughness: 0.78 });
  const cornice = new T.Mesh(new T.BoxGeometry(38, 0.72, 1.15), corniceMat);
  cornice.position.set(0.5, 4.35, -0.66);
  cornice.castShadow = true;
  cornice.receiveShadow = true;
  hdbGroup.add(cornice);

  // Subtle dark shadow groove under ceiling beam
  const shadowGroove = new T.Mesh(
    new T.BoxGeometry(38, 0.06, 0.05),
    new T.MeshStandardMaterial({ color: 0x9c9589, roughness: 0.95 })
  );
  shadowGroove.position.set(0.5, 3.96, -1.17);
  hdbGroup.add(shadowGroove);

  // Sleek Beveled White PVC Aircon Trunking exiting right side of unit
  const trunkShape = new T.Shape();
  trunkShape.moveTo(-0.22, -0.26);
  trunkShape.lineTo(0.22, -0.26);
  trunkShape.quadraticCurveTo(0.26, -0.26, 0.26, -0.20);
  trunkShape.lineTo(0.26, 0.20);
  trunkShape.quadraticCurveTo(0.26, 0.26, 0.20, 0.26);
  trunkShape.lineTo(-0.22, 0.26);
  trunkShape.closePath();

  const trunkGeo = new T.ExtrudeGeometry(trunkShape, { steps: 1, depth: 14, bevelEnabled: false });
  trunkGeo.rotateY(Math.PI / 2);
  const trunkMat = new T.MeshPhysicalMaterial({ color: 0xebedf0, roughness: 0.34, clearcoat: 0.2 });
  const trunkMesh = new T.Mesh(trunkGeo, trunkMat);
  trunkMesh.position.set(3.96, -0.82, -0.96);
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  hdbGroup.add(trunkMesh);

  // Trunking joiner collars
  const collarMat = new T.MeshStandardMaterial({ color: 0xd8dde4, roughness: 0.38 });
  [4.04, 6.8, 9.6, 12.4].forEach((cx) => {
    const collar = new T.Mesh(new T.BoxGeometry(0.16, 0.56, 0.50), collarMat);
    collar.position.set(cx, -0.82, -0.96);
    collar.castShadow = true;
    collar.receiveShadow = true;
    hdbGroup.add(collar);
  });

  rootGroup.add(hdbGroup);

  // ===========================================================================
  // 1. SINGAPORE 20A DOUBLE-POLE ISOLATOR SWITCH ('isolator_switch')
  // ===========================================================================
  const isolatorGroup = new T.Group();
  isolatorGroup.name = 'Part_isolator_switch';

  // Subtle AO shadow behind switch plate
  const isoBackShadow = new T.Mesh(
    new T.BoxGeometry(0.92, 0.92, 0.02),
    new T.MeshStandardMaterial({ color: 0x8f887d, roughness: 0.95 })
  );
  isoBackShadow.position.set(0.03, -0.03, -0.04);
  isolatorGroup.add(isoBackShadow);

  const isoPlate = new T.Mesh(createRoundedPlateGeo(T, 0.88, 0.88, 0.09, 0.05, 0.016), starmexWhiteMat);
  isolatorGroup.add(isoPlate);

  // Recessed dark shadow rocker cavity
  const isoWell = new T.Mesh(
    new T.BoxGeometry(0.46, 0.38, 0.04),
    new T.MeshStandardMaterial({ color: 0xbac2ce, roughness: 0.55 })
  );
  isoWell.position.set(0, 0.06, 0.04);
  isolatorGroup.add(isoWell);

  // Tactile Rocker Switch
  const rockerGroup = new T.Group();
  rockerGroup.position.set(0, 0.06, 0.062);
  const rockerBody = new T.Mesh(createRoundedPlateGeo(T, 0.38, 0.28, 0.065, 0.02, 0.009), starmexWhiteMat);
  rockerGroup.add(rockerBody);
  rockerGroup.rotation.x = 0.24;

  // Red Neon Indicator Lens (above rocker)
  const neonMat = new T.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2200,
    emissiveIntensity: 1.6,
    roughness: 0.14,
  });
  const neonMesh = new T.Mesh(new T.BoxGeometry(0.16, 0.055, 0.028), neonMat);
  neonMesh.position.set(0, 0.29, 0.058);
  isolatorGroup.add(neonMesh, rockerGroup);

  // "20A AIRCON" decal using MeshStandardMaterial (never MeshBasicMaterial!) so emissive checks never crash
  const isoLabelMesh = new T.Mesh(
    new T.PlaneGeometry(0.58, 0.20),
    new T.MeshStandardMaterial({
      map: createIsolatorDecal(),
      transparent: true,
      roughness: 0.4,
      depthWrite: false,
    })
  );
  isoLabelMesh.position.set(0, -0.26, 0.062);
  isolatorGroup.add(isoLabelMesh);

  registerPart('isolator_switch', isolatorGroup, {
    assembledPos: new T.Vector3(5.05, 0.28, -1.14),
    assembledRot: new T.Euler(0, 0, 0),
    explodedPos: new T.Vector3(5.05, 0.28, -1.14),
    explodedRot: new T.Euler(0, 0, 0),
    removedPos: new T.Vector3(5.05, 0.28, -1.14),
    removedRot: new T.Euler(0, 0, 0),
    labelAnchor: new T.Vector3(0, 0.08, 0.2),
    isFixed: true,
  });

  function setIsolatorState(isOff) {
    if (isOff) {
      rockerGroup.rotation.x = -0.24;
      neonMesh.material.emissive.setHex(0x2a0600);
      neonMesh.material.emissiveIntensity = 0.06;
      neonMesh.userData.origEmissive = neonMesh.material.emissive.clone();
      neonMesh.userData.origEmissiveIntensity = 0.06;
      if (opLedMesh?.material?.emissive) {
        opLedMesh.material.emissive.setHex(0x052010);
        opLedMesh.material.emissiveIntensity = 0.05;
        opLedMesh.userData.origEmissive = opLedMesh.material.emissive.clone();
        opLedMesh.userData.origEmissiveIntensity = 0.05;
      }
    } else {
      rockerGroup.rotation.x = 0.24;
      neonMesh.material.emissive.setHex(0xff2200);
      neonMesh.material.emissiveIntensity = 1.6;
      neonMesh.userData.origEmissive = neonMesh.material.emissive.clone();
      neonMesh.userData.origEmissiveIntensity = 1.6;
      if (opLedMesh?.material?.emissive) {
        opLedMesh.material.emissive.setHex(0x16a34a);
        opLedMesh.material.emissiveIntensity = 1.6;
        opLedMesh.userData.origEmissive = opLedMesh.material.emissive.clone();
        opLedMesh.userData.origEmissiveIntensity = 1.6;
      }
    }
  }

  // ===========================================================================
  // PART 11: 'back_chassis' (Galvanized Wall Plate + Contoured Dark Scroll)
  // ===========================================================================
  const backChassisGroup = new T.Group();
  backChassisGroup.name = 'Part_back_chassis';

  const mountPlate = new T.Mesh(new T.BoxGeometry(7.3, 2.38, 0.04), galvSteelMat);
  mountPlate.position.set(0, 0.02, -1.15);
  backChassisGroup.add(mountPlate);

  const rearWall = new T.Mesh(new T.BoxGeometry(7.72, 2.56, 0.14), slateChassisMat);
  rearWall.position.set(0, 0.02, -1.04);
  backChassisGroup.add(rearWall);

  // Dark interior plenum backdrop behind evaporator & blower (eliminates light leak!)
  const innerPlenum = new T.Mesh(new T.BoxGeometry(5.95, 2.18, 0.45), darkPlenumMat);
  innerPlenum.position.set(-0.62, -0.05, -0.78);
  backChassisGroup.add(innerPlenum);

  // Curved rear fan scroll shroud behind line-flow fan
  const scrollGeo = new T.CylinderGeometry(0.62, 0.62, 5.75, 24, 1, true, Math.PI * 0.85, Math.PI * 0.9);
  scrollGeo.rotateZ(Math.PI / 2);
  const scrollMesh = new T.Mesh(scrollGeo, darkPlenumMat);
  scrollMesh.position.set(-0.62, -0.42, -0.32);
  backChassisGroup.add(scrollMesh);

  // Right-side fan motor housing cylinder
  const motorMesh = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.55, 20), galvSteelMat);
  motorMesh.rotation.z = Math.PI / 2;
  motorMesh.position.set(2.48, -0.42, -0.32);
  backChassisGroup.add(motorMesh);

  // Copper refrigerant stub exiting right toward trunking
  const copperStub = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 1.5, 16), copperTubeMat);
  copperStub.rotation.z = Math.PI / 2;
  copperStub.position.set(3.25, -0.82, -0.92);
  backChassisGroup.add(copperStub);

  registerPart('back_chassis', backChassisGroup, {
    assembledPos: new T.Vector3(0, 0, 0),
    assembledRot: new T.Euler(0, 0, 0),
    explodedPos: new T.Vector3(0, 0, -0.35),
    explodedRot: new T.Euler(0, 0, 0),
    removedPos: new T.Vector3(0, 0, -0.35),
    removedRot: new T.Euler(0, 0, 0),
    labelAnchor: new T.Vector3(-3.2, 1.15, -0.95),
  });

  // ===========================================================================
  // PART 10: 'line_flow_fan' (28-Blade Cross-Flow Blower Drum)
  // ===========================================================================
  const lineFlowFanGroup = new T.Group();
  lineFlowFanGroup.name = 'Part_line_flow_fan';

  const blowerRotor = new T.Group();
  blowerRotor.name = 'BlowerRotor';

  const fanShaft = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 5.9, 14), galvSteelMat);
  fanShaft.rotation.z = Math.PI / 2;
  blowerRotor.add(fanShaft);

  const fanDiscGeo = new T.CylinderGeometry(0.41, 0.41, 0.035, 28);
  fanDiscGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 7; i++) {
    const dx = -2.75 + (i / 6) * 5.5;
    const disc = new T.Mesh(fanDiscGeo, blowerGraphiteMat);
    disc.position.set(dx, 0, 0);
    blowerRotor.add(disc);
  }

  const bladeCount = 28;
  const bladeGeo = new T.BoxGeometry(5.55, 0.018, 0.12);
  const bladeInst = new T.InstancedMesh(bladeGeo, blowerGraphiteMat, bladeCount);
  const dummy = new T.Object3D();
  for (let b = 0; b < bladeCount; b++) {
    const a = (b / bladeCount) * Math.PI * 2;
    const rad = 0.36;
    dummy.position.set(0, Math.sin(a) * rad, Math.cos(a) * rad);
    dummy.rotation.set(a + 0.42, 0, 0);
    dummy.updateMatrix();
    bladeInst.setMatrixAt(b, dummy.matrix);
  }
  bladeInst.instanceMatrix.needsUpdate = true;
  blowerRotor.add(bladeInst);

  const fanDustMesh = new T.Mesh(
    new T.CylinderGeometry(0.422, 0.422, 5.45, 24, 1, true),
    new T.MeshStandardMaterial({
      map: createDustTexture(),
      transparent: true,
      opacity: 0.65,
      roughness: 0.9,
      depthWrite: false,
    })
  );
  fanDustMesh.rotation.z = Math.PI / 2;
  blowerRotor.add(fanDustMesh);
  dustMeshes.line_flow_fan = fanDustMesh;

  lineFlowFanGroup.add(blowerRotor);

  registerPart('line_flow_fan', lineFlowFanGroup, {
    assembledPos: new T.Vector3(-0.62, -0.42, -0.26),
    assembledRot: new T.Euler(0, 0, 0),
    explodedPos: new T.Vector3(-0.62, -0.82, 0.72),
    explodedRot: new T.Euler(0, 0, 0),
    removedPos: new T.Vector3(-0.62, -1.6, 1.8),
    removedRot: new T.Euler(0.3, 0, 0),
    labelAnchor: new T.Vector3(0, 0, 0.45),
  });

  // ===========================================================================
  // PART 8: 'evaporator_coil' (92-Fin 2-Bank A-Frame Heat Exchanger + Copper)
  // ===========================================================================
  const coilGroup = new T.Group();
  coilGroup.name = 'Part_evaporator_coil';

  const finProfile = new T.Shape();
  finProfile.moveTo(0.42, -0.45);
  finProfile.lineTo(0.24, 0.58);
  finProfile.lineTo(-0.58, 0.88);
  finProfile.lineTo(-0.74, 0.68);
  finProfile.lineTo(0.02, 0.42);
  finProfile.lineTo(0.18, -0.52);
  finProfile.closePath();

  const singleFinGeo = new T.ExtrudeGeometry(finProfile, { steps: 1, depth: 0.015, bevelEnabled: false });
  singleFinGeo.rotateY(-Math.PI / 2);

  const finCount = 92;
  const finInst = new T.InstancedMesh(singleFinGeo, aluminumFinMat, finCount);
  for (let i = 0; i < finCount; i++) {
    const fx = -3.40 + (i / (finCount - 1)) * 5.56;
    dummy.position.set(fx, 0, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    finInst.setMatrixAt(i, dummy.matrix);
  }
  finInst.instanceMatrix.needsUpdate = true;
  coilGroup.add(finInst);

  const endPlateGeo = new T.ExtrudeGeometry(finProfile, { steps: 1, depth: 0.03, bevelEnabled: false });
  endPlateGeo.rotateY(-Math.PI / 2);
  const leftEndPlate = new T.Mesh(endPlateGeo, galvSteelMat);
  leftEndPlate.position.set(-3.43, 0, 0);
  const rightEndPlate = new T.Mesh(endPlateGeo, galvSteelMat);
  rightEndPlate.position.set(2.20, 0, 0);
  coilGroup.add(leftEndPlate, rightEndPlate);

  // 10 Gleaming Copper Hairpin U-Bend Tubes on the left endplate
  const uPositions = [
    [-0.36, 0.28], [-0.14, 0.24], [0.08, 0.20], [0.30, 0.16], [0.48, 0.12],
    [0.58, -0.08], [0.66, -0.26], [0.74, -0.46], [0.20, 0.30], [-0.04, 0.34],
  ];
  uPositions.forEach(([uy, uz]) => {
    const curve = new T.CatmullRomCurve3([
      new T.Vector3(-3.44, uy - 0.06, uz),
      new T.Vector3(-3.68, uy, uz),
      new T.Vector3(-3.44, uy + 0.06, uz),
    ]);
    coilGroup.add(new T.Mesh(new T.TubeGeometry(curve, 12, 0.036, 8, false), copperTubeMat));
  });

  const headerTube = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 1.15, 14), copperTubeMat);
  headerTube.position.set(-3.56, 0.08, 0.05);
  coilGroup.add(headerTube);

  // Cleanable dust overlay conforming to angled front coil face
  const coilDustMesh = new T.Mesh(
    new T.PlaneGeometry(5.52, 1.04),
    new T.MeshStandardMaterial({
      map: createDustTexture(),
      transparent: true,
      opacity: 0.68,
      roughness: 0.9,
      depthWrite: false,
    })
  );
  coilDustMesh.position.set(-0.62, 0.08, 0.36);
  coilDustMesh.rotation.x = -0.18;
  coilGroup.add(coilDustMesh);
  dustMeshes.evaporator_coil = coilDustMesh;

  registerPart('evaporator_coil', coilGroup, {
    assembledPos: new T.Vector3(0, 0.28, -0.02),
    assembledRot: new T.Euler(0, 0, 0),
    explodedPos: new T.Vector3(0, 0.95, 0.85),
    explodedRot: new T.Euler(0, 0, 0),
    removedPos: new T.Vector3(0, 1.6, 1.8),
    removedRot: new T.Euler(-0.15, 0, 0),
    labelAnchor: new T.Vector3(-1.2, 0.45, 0.45),
  });

  // ===========================================================================
  // PART 9: 'nozzle_drain_pan' (Hollow U-Channel Drain Trough & Air Outlet)
  // ===========================================================================
  const drainPanGroup = new T.Group();
  drainPanGroup.name = 'Part_nozzle_drain_pan';

  // Thin-walled hollow U-channel condensate trough
  const troughFloor = new T.Mesh(new T.BoxGeometry(5.85, 0.07, 0.56), starmexWarmTrimMat);
  troughFloor.position.set(-0.62, -0.14, 0.20);
  const troughFrontLip = new T.Mesh(new T.BoxGeometry(5.85, 0.22, 0.07), starmexWarmTrimMat);
  troughFrontLip.position.set(-0.62, -0.04, 0.46);
  const troughBackWall = new T.Mesh(new T.BoxGeometry(5.85, 0.24, 0.07), starmexWarmTrimMat);
  troughBackWall.position.set(-0.62, -0.03, -0.06);
  drainPanGroup.add(troughFloor, troughFrontLip, troughBackWall);

  // Dark sculpted discharge outlet scroll housing (tucked cleanly inside the bottom chin slope!)
  const outletBackPlate = new T.Mesh(new T.BoxGeometry(5.82, 0.36, 0.08), darkPlenumMat);
  outletBackPlate.position.set(-0.62, -0.32, -0.08);
  const outletTopShelf = new T.Mesh(new T.BoxGeometry(5.82, 0.05, 0.48), darkPlenumMat);
  outletTopShelf.position.set(-0.62, -0.16, 0.14);
  drainPanGroup.add(outletBackPlate, outletTopShelf);

  // Subtle recessed dark-grey vertical directional vanes tucked cleanly INSIDE the dark throat
  const vLouverMat = new T.MeshStandardMaterial({ color: 0x2a3340, roughness: 0.55 });
  for (let v = 0; v < 12; v++) {
    const vx = -3.15 + (v / 11) * 5.05;
    const vLouver = new T.Mesh(new T.BoxGeometry(0.02, 0.22, 0.20), vLouverMat);
    vLouver.position.set(vx, -0.30, 0.10);
    drainPanGroup.add(vLouver);
  }

  // Flexible corrugated drain hose routing neatly into right PVC trunking
  const drainCurve = new T.CatmullRomCurve3([
    new T.Vector3(2.26, -0.14, 0.20),
    new T.Vector3(2.85, -0.22, 0.08),
    new T.Vector3(3.45, -0.24, -0.38),
    new T.Vector3(4.15, -0.24, -0.92),
  ]);
  drainPanGroup.add(
    new T.Mesh(
      new T.TubeGeometry(drainCurve, 24, 0.075, 12, false),
      new T.MeshStandardMaterial({ color: 0xc2cbd6, roughness: 0.55 })
    )
  );

  // Realistic glossy translucent greenish-amber condensate "jelly" biofilm inside trough
  const slimeMesh = new T.Mesh(
    new T.BoxGeometry(5.3, 0.07, 0.34),
    new T.MeshPhysicalMaterial({
      color: 0x6f822b,
      map: createBiofilmTexture(),
      roughness: 0.14,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    })
  );
  slimeMesh.position.set(-0.62, -0.06, 0.20);
  drainPanGroup.add(slimeMesh);
  dustMeshes.nozzle_drain_pan = slimeMesh;

  registerPart('nozzle_drain_pan', drainPanGroup, {
    assembledPos: new T.Vector3(0, -0.62, 0.18),
    assembledRot: new T.Euler(0, 0, 0),
    explodedPos: new T.Vector3(0, -1.75, 1.55),
    explodedRot: new T.Euler(0.16, 0, 0),
    removedPos: new T.Vector3(0, -2.3, 2.5),
    removedRot: new T.Euler(0.32, 0, 0),
    labelAnchor: new T.Vector3(-0.62, -0.05, 0.52),
  });

  // ===========================================================================
  // PART 7: 'corner_box' (Right-Side Electrical Bay & Indoor PCB + Shield)
  // ===========================================================================
  const cornerBoxGroup = new T.Group();
  cornerBoxGroup.name = 'Part_corner_box';

  cornerBoxGroup.add(new T.Mesh(new T.BoxGeometry(1.38, 2.05, 0.88), slateChassisMat));

  const pcbBoard = new T.Mesh(
    new T.PlaneGeometry(1.18, 1.78),
    new T.MeshStandardMaterial({ map: createPcbTexture(), roughness: 0.38, metalness: 0.18 })
  );
  pcbBoard.position.set(0, 0, 0.45);
  cornerBoxGroup.add(pcbBoard);

  const relayMat = new T.MeshStandardMaterial({ color: 0x111827, roughness: 0.35, metalness: 0.4 });
  const c1 = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 0.22, 14), relayMat);
  c1.rotation.x = Math.PI / 2;
  c1.position.set(-0.32, 0.46, 0.54);
  const c2 = new T.Mesh(new T.BoxGeometry(0.24, 0.32, 0.18), relayMat);
  c2.position.set(0.28, 0.36, 0.52);
  cornerBoxGroup.add(c1, c2);

  const ledG = new T.Mesh(
    new T.SphereGeometry(0.032, 10, 10),
    new T.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.9 })
  );
  ledG.position.set(0.38, -0.25, 0.48);
  const ledA = new T.Mesh(
    new T.SphereGeometry(0.032, 10, 10),
    new T.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.8 })
  );
  ledA.position.set(0.38, -0.37, 0.48);
  cornerBoxGroup.add(ledG, ledA);

  // Translucent blue waterproof protective plastic sheet + yellow masking tape
  const pcbCoverGroup = new T.Group();
  pcbCoverGroup.name = 'PcbWaterproofCover';
  const shieldSheet = new T.Mesh(
    new T.BoxGeometry(1.38, 2.02, 0.06),
    new T.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.56,
      roughness: 0.16,
      clearcoat: 0.65,
    })
  );
  shieldSheet.position.set(0, 0, 0.56);
  const tapeMat = new T.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
  const tapeTop = new T.Mesh(new T.BoxGeometry(1.42, 0.16, 0.075), tapeMat);
  tapeTop.position.set(0, 0.90, 0.57);
  const tapeBot = new T.Mesh(new T.BoxGeometry(1.42, 0.16, 0.075), tapeMat);
  tapeBot.position.set(0, -0.90, 0.57);
  pcbCoverGroup.add(shieldSheet, tapeTop, tapeBot);
  pcbCoverGroup.visible = false;
  cornerBoxGroup.add(pcbCoverGroup);

  function setPcbProtected(isProtected) {
    pcbCoverGroup.visible = !!isProtected;
  }

  registerPart('corner_box', cornerBoxGroup, {
    assembledPos: new T.Vector3(3.02, 0.12, -0.02),
    assembledRot: new T.Euler(0, 0, 0),
    explodedPos: new T.Vector3(4.55, 0.18, 1.35),
    explodedRot: new T.Euler(0, -0.18, 0),
    removedPos: new T.Vector3(5.0, 0.2, 2.1),
    removedRot: new T.Euler(0, -0.3, 0),
    labelAnchor: new T.Vector3(0, 0.2, 0.65),
  });

  // ===========================================================================
  // PART 6: 'front_casing' (Hollow Curved-Profile Outer Architectural Shell)
  // ===========================================================================
  const frontCasingGroup = new T.Group();
  frontCasingGroup.name = 'Part_front_casing';

  const cheekGeo = createSideCheekGeometry(T, 0.22);
  const leftCheek = new T.Mesh(cheekGeo, starmexWhiteMat);
  leftCheek.position.set(-3.90, 0, 0);
  const rightCheek = new T.Mesh(cheekGeo, starmexWhiteMat);
  rightCheek.position.set(3.90, 0, 0);
  frontCasingGroup.add(leftCheek, rightCheek);

  // Top rear header beam & front brow rail
  const topRearRail = new T.Mesh(new T.BoxGeometry(7.72, 0.12, 0.28), starmexWhiteMat);
  topRearRail.position.set(0, 1.36, -0.96);
  const topFrontBrow = new T.Mesh(new T.BoxGeometry(7.72, 0.14, 0.34), starmexWhiteMat);
  topFrontBrow.position.set(0, 1.34, 0.86);
  frontCasingGroup.add(topRearRail, topFrontBrow);

  // Dark recessed top intake plenum shadow floor + 9 crisp intake louver slats
  const topPlenumShadow = new T.Mesh(new T.BoxGeometry(7.52, 0.04, 1.48), darkPlenumMat);
  topPlenumShadow.position.set(0, 1.30, -0.04);
  frontCasingGroup.add(topPlenumShadow);

  for (let s = 0; s < 9; s++) {
    const sz = -0.74 + s * 0.175;
    const slat = new T.Mesh(new T.BoxGeometry(7.56, 0.045, 0.065), starmexWarmTrimMat);
    slat.position.set(0, 1.39, sz);
    frontCasingGroup.add(slat);
  }

  // Right-side front control fascia pillar
  const rightPillar = new T.Mesh(createRoundedPlateGeo(T, 1.52, 2.48, 0.12, 0.04, 0.015), starmexWhiteMat);
  rightPillar.position.set(3.04, 0.06, 0.88);
  frontCasingGroup.add(rightPillar);

  // Glossy dark IR Receiver Window + Live Green Operation Indicator LED (real Starmex feature!)
  const irWindow = new T.Mesh(
    new T.BoxGeometry(0.38, 0.12, 0.03),
    new T.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.06, clearcoat: 1.0 })
  );
  irWindow.position.set(3.12, -0.84, 0.95);

  const opLedMat = new T.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  const opLedMesh = new T.Mesh(new T.BoxGeometry(0.065, 0.04, 0.032), opLedMat);
  opLedMesh.position.set(3.42, -0.84, 0.952);
  frontCasingGroup.add(irWindow, opLedMesh);

  // Center structural bridge between left & right filters
  const centerBridge = new T.Mesh(new T.BoxGeometry(0.14, 1.82, 0.08), starmexWarmTrimMat);
  centerBridge.position.set(-0.62, 0.38, 0.78);
  frontCasingGroup.add(centerBridge);

  // Sculpted bottom chin bezel & screw-boss front lip rail (flush industrial fit!)
  const chinBezel = new T.Mesh(new T.BoxGeometry(7.78, 0.16, 0.96), starmexWhiteMat);
  chinBezel.position.set(0, -1.28, -0.48);
  const frontLipRail = new T.Mesh(new T.BoxGeometry(7.78, 0.16, 0.16), starmexWhiteMat);
  frontLipRail.position.set(0, -0.62, 0.92);
  // Subtle bottom-left & bottom-right discharge end-caps framing the air outlet cleanly
  const leftMouthCap = new T.Mesh(new T.BoxGeometry(0.32, 0.58, 0.72), starmexWhiteMat);
  leftMouthCap.position.set(-3.72, -0.96, 0.46);
  const rightMouthCap = new T.Mesh(new T.BoxGeometry(1.52, 0.58, 0.72), starmexWhiteMat);
  rightMouthCap.position.set(3.04, -0.96, 0.46);
  frontCasingGroup.add(chinBezel, frontLipRail, leftMouthCap, rightMouthCap);

  registerPart('front_casing', frontCasingGroup, {
    assembledPos: new T.Vector3(0, 0, 0),
    assembledRot: new T.Euler(0, 0, 0),
    explodedPos: new T.Vector3(0, 0.25, 2.55),
    explodedRot: new T.Euler(0, 0, 0),
    removedPos: new T.Vector3(0, 0.65, 3.6),
    removedRot: new T.Euler(-0.18, 0, 0),
    labelAnchor: new T.Vector3(3.15, 1.12, 0.98),
  });

  // ===========================================================================
  // PART 5A & 5B: INDIVIDUAL SCREW CAPS ('screw_cap_1..3') & SCREWS ('screw_1..3')
  // ===========================================================================
  const screwXPositions = [-2.6, -0.62, 2.45];
  const screwCapMat = new T.MeshStandardMaterial({ color: 0xe2e7ef, roughness: 0.32 });
  const screwMetalMat = new T.MeshStandardMaterial({ color: 0x9aa4b2, metalness: 0.92, roughness: 0.18 });
  const screwGroups = [];

  screwXPositions.forEach((sx, idx) => {
    const num = idx + 1;

    // 1. Individual Hinged Snap Cap
    const capGroup = new T.Group();
    capGroup.name = `Part_screw_cap_${num}`;
    const capMesh = new T.Mesh(createRoundedPlateGeo(T, 0.26, 0.17, 0.035, 0.03, 0.006), screwCapMat);
    // Tiny pry notch at bottom edge of cap
    const notch = new T.Mesh(new T.BoxGeometry(0.08, 0.025, 0.042), slateChassisMat);
    notch.position.set(0, -0.075, 0.005);
    capGroup.add(capMesh, notch);

    registerPart(`screw_cap_${num}`, capGroup, {
      parentPartId: 'screw_caps',
      assembledPos: new T.Vector3(sx, -0.58, 1.055),
      assembledRot: new T.Euler(0, 0, 0),
      explodedPos: new T.Vector3(sx, -0.92, 3.65),
      explodedRot: new T.Euler(0.95, 0, 0),
      removedPos: new T.Vector3(sx, -0.45, 1.18),
      removedRot: new T.Euler(-1.65, 0, 0), // Flips open upward on its plastic hinge!
      labelAnchor: new T.Vector3(0, 0, 0.08),
    });

    // 2. Individual Threaded Phillips #2 Screw
    const singleScrew = new T.Group();
    singleScrew.name = `Part_screw_${num}`;

    const head = new T.Mesh(new T.CylinderGeometry(0.088, 0.088, 0.045, 18), screwMetalMat);
    head.rotation.x = Math.PI / 2;
    head.position.set(0, 0, 0.04);

    const washer = new T.Mesh(new T.CylinderGeometry(0.115, 0.115, 0.015, 18), screwMetalMat);
    washer.rotation.x = Math.PI / 2;
    washer.position.set(0, 0, 0.015);

    const shank = new T.Mesh(new T.CylinderGeometry(0.042, 0.032, 0.34, 12), screwMetalMat);
    shank.rotation.x = Math.PI / 2;
    shank.position.set(0, 0, -0.15);

    for (let r = 0; r < 6; r++) {
      const ring = new T.Mesh(new T.TorusGeometry(0.043, 0.007, 6, 12), screwMetalMat);
      ring.position.set(0, 0, -0.04 - r * 0.045);
      singleScrew.add(ring);
    }

    const slot1 = new T.Mesh(new T.BoxGeometry(0.105, 0.022, 0.016), darkPlenumMat);
    slot1.position.set(0, 0, 0.062);
    const slot2 = new T.Mesh(new T.BoxGeometry(0.022, 0.105, 0.016), darkPlenumMat);
    slot2.position.set(0, 0, 0.062);

    singleScrew.add(head, washer, shank, slot1, slot2);
    screwGroups.push(singleScrew);

    registerPart(`screw_${num}`, singleScrew, {
      parentPartId: 'screw_caps',
      assembledPos: new T.Vector3(sx, -0.58, 0.96),
      assembledRot: new T.Euler(0, 0, 0),
      explodedPos: new T.Vector3(sx, -0.92, 3.25),
      explodedRot: new T.Euler(0, 0, 0),
      removedPos: new T.Vector3(sx, -0.58, 2.25),
      removedRot: new T.Euler(0, 0, Math.PI * 6),
      labelAnchor: new T.Vector3(0, 0, 0.12),
    });
  });

  // ===========================================================================
  // PART 4: 'horizontal_vanes' (Dual Curved Airfoil Louvers + Center Clip + Motor Pin)
  // ===========================================================================
  const vanesGroup = new T.Group();
  vanesGroup.name = 'Part_horizontal_vanes';

  const vaneProfile = new T.Shape();
  vaneProfile.moveTo(-0.22, -0.014);
  vaneProfile.quadraticCurveTo(0, 0.058, 0.22, 0.008);
  vaneProfile.quadraticCurveTo(0, -0.02, -0.22, -0.014);
  vaneProfile.closePath();

  const vaneGeo = new T.ExtrudeGeometry(vaneProfile, {
    steps: 1,
    depth: 5.88,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.014,
    bevelThickness: 0.014,
  });
  vaneGeo.rotateY(Math.PI / 2);
  vaneGeo.translate(-3.56, 0, 0);

  // Flush-fitted upper & lower horizontal vanes nested cleanly along the Starmex curved chin!
  const upperVane = new T.Mesh(vaneGeo, starmexWhiteMat);
  upperVane.position.set(0, -0.84, 0.80);
  upperVane.rotation.x = -0.34;
  const lowerVane = new T.Mesh(vaneGeo, starmexWhiteMat);
  lowerVane.position.set(0, -1.08, 0.66);
  lowerVane.rotation.x = -0.34;

  // Authentic center flex clip + right-side stepping-motor D-drive pins + left pivot pins
  const pinMat = new T.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35 });
  [-0.84, -1.08].forEach((vy, idx) => {
    const vz = idx === 0 ? 0.80 : 0.66;
    const rPin = new T.Mesh(new T.CylinderGeometry(0.032, 0.032, 0.16, 10), pinMat);
    rPin.rotation.z = Math.PI / 2;
    rPin.position.set(2.38, vy, vz);
    const lPin = new T.Mesh(new T.CylinderGeometry(0.028, 0.028, 0.12, 10), pinMat);
    lPin.rotation.z = Math.PI / 2;
    lPin.position.set(-3.60, vy, vz);
    const cClip = new T.Mesh(new T.BoxGeometry(0.14, 0.065, 0.12), pinMat);
    cClip.position.set(-0.62, vy + 0.02, vz - 0.06);
    vanesGroup.add(rPin, lPin, cClip);
  });

  vanesGroup.add(upperVane, lowerVane);

  registerPart('horizontal_vanes', vanesGroup, {
    assembledPos: new T.Vector3(0, 0, 0),
    assembledRot: new T.Euler(0, 0, 0),
    explodedPos: new T.Vector3(0, -1.35, 3.85),
    explodedRot: new T.Euler(0.35, 0, 0),
    removedPos: new T.Vector3(-0.48, -1.9, 4.4),
    removedRot: new T.Euler(0.75, -0.22, 0),
    labelAnchor: new T.Vector3(-0.62, -0.96, 0.86),
  });

  // ===========================================================================
  // PART 2A & 2B: INDIVIDUAL LEFT & RIGHT CURVED NANO-PLATINUM AIR FILTERS
  // ===========================================================================
  const filterMeshMat = new T.MeshStandardMaterial({
    map: createFilterMeshTexture(),
    transparent: true,
    opacity: 0.90,
    roughness: 0.52,
    side: T.DoubleSide,
  });
  const filterFrameMat = new T.MeshStandardMaterial({ color: 0x2a3444, roughness: 0.42 });

  function buildIndividualFilter(id, xCenter, explodeOffsetX) {
    const fg = new T.Group();
    fg.name = `Part_${id}`;
    const w = 2.72;
    const h = 1.62;
    const meshGeo = new T.PlaneGeometry(w, h, 8, 12);
    const pos = meshGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const yn = pos.getY(i) / (h / 2);
      pos.setZ(i, starmexFrontZ(yn) * 0.85);
    }
    meshGeo.computeVertexNormals();
    fg.add(new T.Mesh(meshGeo, filterMeshMat));

    const topBar = new T.Mesh(new T.BoxGeometry(w + 0.08, 0.065, 0.055), filterFrameMat);
    topBar.position.set(0, h / 2, starmexFrontZ(1) * 0.85);
    const botBar = new T.Mesh(new T.BoxGeometry(w + 0.08, 0.065, 0.055), filterFrameMat);
    botBar.position.set(0, -h / 2, starmexFrontZ(-1) * 0.85);
    const leftBar = new T.Mesh(new T.BoxGeometry(0.065, h, 0.055), filterFrameMat);
    leftBar.position.set(-w / 2, 0, 0.06);
    const rightBar = new T.Mesh(new T.BoxGeometry(0.065, h, 0.055), filterFrameMat);
    rightBar.position.set(w / 2, 0, 0.06);
    // Internal horizontal structural cross-rib
    const midRib = new T.Mesh(new T.BoxGeometry(w, 0.035, 0.035), filterFrameMat);
    midRib.position.set(0, 0, 0.09);
    // Bottom finger pull-tab
    const pullTab = new T.Mesh(new T.BoxGeometry(0.56, 0.14, 0.07), filterFrameMat);
    pullTab.position.set(0, -h / 2 - 0.07, starmexFrontZ(-1) * 0.85 + 0.04);
    fg.add(topBar, botBar, leftBar, rightBar, midRib, pullTab);

    // Individual cleanable lint/dust layer
    const dustOverlay = new T.Mesh(
      new T.PlaneGeometry(w - 0.08, h - 0.08),
      new T.MeshStandardMaterial({
        map: createDustTexture(),
        transparent: true,
        opacity: 0.68,
        roughness: 0.9,
        depthWrite: false,
      })
    );
    dustOverlay.position.set(0, 0, 0.115);
    fg.add(dustOverlay);
    dustMeshes[id] = dustOverlay;

    registerPart(id, fg, {
      parentPartId: 'air_filters',
      assembledPos: new T.Vector3(xCenter, 0.38, 0.72),
      assembledRot: new T.Euler(0, 0, 0),
      explodedPos: new T.Vector3(xCenter + explodeOffsetX, 0.45, 4.15),
      explodedRot: new T.Euler(0.06, 0, 0),
      removedPos: new T.Vector3(xCenter, -0.85, 2.5),
      removedRot: new T.Euler(0.28, 0, 0),
      labelAnchor: new T.Vector3(0, -0.15, 0.22),
    });
  }

  buildIndividualFilter('filter_left', -2.08, -0.25);
  buildIndividualFilter('filter_right', 0.84, 0.25);

  // ===========================================================================
  // PART 3: 'enzyme_filter' (Pleated Teal Anti-Allergy Enzyme Filter)
  // ===========================================================================
  const enzymeFilterGroup = new T.Group();
  enzymeFilterGroup.name = 'Part_enzyme_filter';

  enzymeFilterGroup.add(new T.Mesh(createRoundedPlateGeo(T, 1.62, 0.46, 0.05, 0.03, 0.008), starmexWhiteMat));

  const pleatMat = new T.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.56, metalness: 0.04 });
  for (let p = 0; p < 14; p++) {
    const px = -0.68 + (p / 13) * 1.36;
    const pleat = new T.Mesh(new T.BoxGeometry(0.07, 0.36, 0.055), pleatMat);
    pleat.position.set(px, 0, 0.015);
    pleat.rotation.y = p % 2 === 0 ? 0.45 : -0.45;
    enzymeFilterGroup.add(pleat);
  }

  const enzymeDustMesh = new T.Mesh(
    new T.PlaneGeometry(1.52, 0.38),
    new T.MeshStandardMaterial({
      map: createDustTexture(),
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    })
  );
  enzymeDustMesh.position.set(0, 0, 0.055);
  enzymeFilterGroup.add(enzymeDustMesh);
  dustMeshes.enzyme_filter = enzymeDustMesh;

  registerPart('enzyme_filter', enzymeFilterGroup, {
    assembledPos: new T.Vector3(-2.08, 0.34, 0.85),
    assembledRot: new T.Euler(0, 0, 0),
    explodedPos: new T.Vector3(-2.35, 0.38, 4.95),
    explodedRot: new T.Euler(0.06, 0, 0),
    removedPos: new T.Vector3(-2.8, -0.9, 2.8),
    removedRot: new T.Euler(0.32, 0.12, 0),
    labelAnchor: new T.Vector3(0, 0, 0.14),
  });

  // ===========================================================================
  // PART 1: 'front_panel' (Sculpted Curved Hinged Mitsubishi Starmex Fascia)
  // ===========================================================================
  const frontPanelPivotGroup = new T.Group();
  frontPanelPivotGroup.name = 'Part_front_panel';

  const panelHingeSub = new T.Group();
  frontPanelPivotGroup.add(panelHingeSub);

  const fasciaProfile = new T.Shape();
  const hPanel = 2.04;
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const y = -t * hPanel;
    const yNorm = 1 - 2 * t;
    const z = starmexFrontZ(yNorm);
    if (i === 0) fasciaProfile.moveTo(z, y);
    else fasciaProfile.lineTo(z, y);
  }
  for (let i = 16; i >= 0; i--) {
    const t = i / 16;
    const y = -t * hPanel;
    const yNorm = 1 - 2 * t;
    const z = starmexFrontZ(yNorm) - 0.09;
    fasciaProfile.lineTo(z, y);
  }
  fasciaProfile.closePath();

  const fasciaGeo = new T.ExtrudeGeometry(fasciaProfile, {
    steps: 1,
    depth: 7.88,
    bevelEnabled: true,
    bevelThickness: 0.034,
    bevelSize: 0.03,
    bevelSegments: 4,
  });
  fasciaGeo.rotateY(-Math.PI / 2);
  fasciaGeo.translate(7.88 / 2, 0, 0);
  fasciaGeo.computeVertexNormals();

  panelHingeSub.add(new T.Mesh(fasciaGeo, starmexWhiteMat));

  // Curved Front Logo & Accent Decal
  const decalGeo = new T.PlaneGeometry(7.72, 1.92, 1, 16);
  const dPos = decalGeo.attributes.position;
  for (let i = 0; i < dPos.count; i++) {
    const py = dPos.getY(i);
    const yNorm = py / (hPanel / 2);
    dPos.setZ(i, starmexFrontZ(yNorm) + 0.038);
  }
  decalGeo.computeVertexNormals();
  const decalMesh = new T.Mesh(
    decalGeo,
    new T.MeshStandardMaterial({
      map: createMitsubishiFrontDecal(),
      transparent: true,
      roughness: 0.24,
      metalness: 0.04,
      depthWrite: false,
    })
  );
  decalMesh.position.set(0, -hPanel / 2, 0);
  panelHingeSub.add(decalMesh);

  // Subtle internal top hinge arms
  const hingeArmGeo = new T.BoxGeometry(0.10, 0.14, 0.26);
  const lHinge = new T.Mesh(hingeArmGeo, starmexWarmTrimMat);
  lHinge.position.set(-3.55, -0.06, -0.14);
  const rHinge = new T.Mesh(hingeArmGeo, starmexWarmTrimMat);
  rHinge.position.set(3.55, -0.06, -0.14);
  panelHingeSub.add(lHinge, rHinge);

  registerPart('front_panel', frontPanelPivotGroup, {
    assembledPos: new T.Vector3(0, 1.32, 1.00),
    assembledRot: new T.Euler(0, 0, 0),
    // Lifts cleanly UP & hinged open above the exploded stack so zero interior parts are blocked!
    explodedPos: new T.Vector3(0, 3.08, 4.35),
    explodedRot: new T.Euler(-0.98, 0, 0),
    removedPos: new T.Vector3(0, 2.8, 3.8),
    removedRot: new T.Euler(-1.18, 0, 0),
    labelAnchor: new T.Vector3(0, -1.02, 0.22),
  });

  // ===========================================================================
  // LOCALIZED POWERWASH-STYLE CANVAS SCRUBBING & SPATIAL COVERAGE TRACKING
  // ===========================================================================
  const dustStateMap = new Map();
  const DUST_DIMS = {
    evaporator_coil: { w: 5.52, h: 1.04, cols: 10, rows: 3, isBiofilm: false },
    nozzle_drain_pan: { w: 5.30, h: 0.34, cols: 10, rows: 2, isBiofilm: true },
    line_flow_fan: { w: 5.45, h: 0.84, cols: 10, rows: 2, isBiofilm: false },
    filter_left: { w: 2.64, h: 1.54, cols: 6, rows: 4, isBiofilm: false },
    filter_right: { w: 2.64, h: 1.54, cols: 6, rows: 4, isBiofilm: false },
    enzyme_filter: { w: 1.52, h: 0.38, cols: 5, rows: 2, isBiofilm: false },
  };

  function paintDirtCanvas(ctx, w, h, isBiofilm) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    if (isBiofilm) {
      ctx.fillStyle = 'rgba(104, 124, 38, 0.84)';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 95; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const r = 8 + Math.random() * 24;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(164, 178, 66, 0.82)');
        g.addColorStop(1, 'rgba(80, 96, 28, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Uniform subtle dusty base + organic lint patches across entire surface
      ctx.fillStyle = 'rgba(84, 79, 72, 0.42)';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 360; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const r = 6 + Math.random() * 18;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(66, 62, 56, 0.52)');
        g.addColorStop(1, 'rgba(66, 62, 56, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  Object.entries(dustMeshes).forEach(([pid, mesh]) => {
    const spec = DUST_DIMS[pid] || { w: 2.5, h: 1.0, cols: 6, rows: 3, isBiofilm: false };
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    paintDirtCanvas(ctx, canvas.width, canvas.height, spec.isBiofilm);
    const tex = new T.CanvasTexture(canvas);
    mesh.material.map = tex;
    mesh.material.needsUpdate = true;

    dustStateMap.set(pid, {
      mesh,
      canvas,
      ctx,
      tex,
      spec,
      grid: new Uint8Array(spec.cols * spec.rows),
    });
  });

  function setDirtLevel(partId, level) {
    const entry = dustStateMap.get(partId);
    if (!entry) return;
    const { mesh, canvas, ctx, tex, spec, grid } = entry;
    const baseOpacity = spec.isBiofilm ? 0.88 : 0.72;
    if (level >= 0.99) {
      paintDirtCanvas(ctx, canvas.width, canvas.height, spec.isBiofilm);
      grid.fill(0);
      tex.needsUpdate = true;
      mesh.material.opacity = baseOpacity;
      mesh.visible = true;
    } else if (level <= 0.01) {
      grid.fill(1);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      tex.needsUpdate = true;
      mesh.material.opacity = 0;
      mesh.visible = false;
    } else {
      mesh.material.opacity = level * baseOpacity;
      mesh.visible = true;
    }
  }

  /**
   * Localized PowerWash-style scrubbing: erases ONLY the exact patch under the 3D brush tip
   * and returns the true spatial coverage ratio (0..1) across the whole surface!
   */
  function scrubDustAtWorldPoint(partId, worldPoint, brushRadiusWorld = 0.62) {
    const entry = dustStateMap.get(partId);
    if (!entry) return 1.0;
    const { mesh, canvas, ctx, tex, spec, grid } = entry;

    const local = mesh.worldToLocal(worldPoint.clone());
    // Convert local coordinates to normalized UV (0..1)
    let u, v;
    if (partId === 'line_flow_fan') {
      // Cylinder rotated Z = PI/2 -> length runs along local Y!
      u = (local.y / spec.w) + 0.5;
      v = (local.z / spec.h) + 0.5;
    } else if (partId === 'nozzle_drain_pan') {
      u = (local.x / spec.w) + 0.5;
      v = (local.z / spec.h) + 0.5;
    } else {
      u = (local.x / spec.w) + 0.5;
      v = (local.y / spec.h) + 0.5;
    }

    u = Math.max(0, Math.min(1, u));
    v = Math.max(0, Math.min(1, v));

    const px = u * canvas.width;
    const py = (1 - v) * canvas.height;
    const rx = Math.max(18, (brushRadiusWorld / spec.w) * canvas.width);
    const ry = Math.max(16, (brushRadiusWorld / spec.h) * canvas.height);

    // Erase ONLY the brushed patch on the canvas!
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const g = ctx.createRadialGradient(px, py, Math.min(rx, ry) * 0.25, px, py, Math.max(rx, ry));
    g.addColorStop(0, 'rgba(0,0,0,0.92)');
    g.addColorStop(0.65, 'rgba(0,0,0,0.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    tex.needsUpdate = true;

    // Mark covered spatial cells in the coverage grid
    const cellRadiusU = (brushRadiusWorld / spec.w) * 0.85;
    const cellRadiusV = (brushRadiusWorld / spec.h) * 0.85;
    let cleanedCells = 0;
    for (let r = 0; r < spec.rows; r++) {
      for (let c = 0; c < spec.cols; c++) {
        const cu = (c + 0.5) / spec.cols;
        const cv = (r + 0.5) / spec.rows;
        const du = (cu - u) / Math.max(0.08, cellRadiusU);
        const dv = (cv - v) / Math.max(0.12, cellRadiusV);
        const idx = r * spec.cols + c;
        if (du * du + dv * dv <= 1.1) {
          grid[idx] = 1;
        }
        if (grid[idx] === 1) cleanedCells++;
      }
    }
    return cleanedCells / grid.length;
  }

  return {
    rootGroup,
    partsMap,
    pcbCoverMesh: pcbCoverGroup,
    isolatorSwitchGroup: isolatorGroup,
    dustMeshes,
    blowerRotor,
    screwGroups,
    setIsolatorState,
    setPcbProtected,
    setDirtLevel,
    scrubDustAtWorldPoint,
  };
}
