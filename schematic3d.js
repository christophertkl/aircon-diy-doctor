// High-Fidelity 3D Aircon Schematic Registry
// Delegates Mitsubishi Electric Starmex to the sculpted HDB PBR interactive engine (sim/starmexViewer.js)
// while keeping Daikin iSmileEco and Sharp Inverter on the lightweight procedural schematic.
import * as THREE from "https://esm.sh/three@0.170.0";
import { OrbitControls } from "https://esm.sh/three@0.170.0/examples/jsm/controls/OrbitControls.js";
import { AirconViewer } from "./sim/starmexViewer.js";
import { PARTS as STARMEX_PARTS } from "./sim/starmexData.js";

function createLogoTexture(modelId) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#f4f6f8";
  ctx.fillRect(0, 0, 512, 128);

  if (modelId === "daikin-ismileeco") {
    // Daikin blue triangular emblem + wordmark
    ctx.fillStyle = "#0097e0";
    ctx.beginPath();
    ctx.moveTo(118, 36);
    ctx.lineTo(156, 64);
    ctx.lineTo(118, 92);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#0284c7";
    ctx.font = "800 30px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("DAIKIN", 172, 68);
    ctx.fillStyle = "#16a34a";
    ctx.font = "600 16px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("iSmileEco  INVERTER", 174, 92);
  } else if (modelId === "sharp-inverter") {
    // Sharp bold red wordmark + Plasmacluster Inverter subtitle
    ctx.fillStyle = "#e11d48";
    ctx.font = "900 34px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("SHARP", 186, 66);
    ctx.fillStyle = "#0284c7";
    ctx.font = "600 15px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("PLASMACLUSTER  INVERTER", 142, 92);
  } else {
    // Mitsubishi 3-diamond red emblem
    ctx.fillStyle = "#dc2626";
    const cx = 135;
    const cy = 62;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 28);
    ctx.lineTo(cx + 12, cy - 10);
    ctx.lineTo(cx, cy + 4);
    ctx.lineTo(cx - 12, cy - 10);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 2, cy + 5);
    ctx.lineTo(cx - 24, cy + 5);
    ctx.lineTo(cx - 34, cy + 23);
    ctx.lineTo(cx - 12, cy + 23);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy + 5);
    ctx.lineTo(cx + 24, cy + 5);
    ctx.lineTo(cx + 34, cy + 23);
    ctx.lineTo(cx + 12, cy + 23);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#334155";
    ctx.font = "700 22px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("MITSUBISHI ELECTRIC", 182, 62);
    ctx.fillStyle = "#64748b";
    ctx.font = "600 13px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("STARMEX  INVERTER", 182, 84);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

export const MODEL_REGISTRY = {
  "mitsubishi-starmex": {
    id: "mitsubishi-starmex",
    name: "Mitsubishi Electric Starmex (MSXY-FN/FP)",
    accentColor: 0x0ea5e9,
    ledColor: 0x22c55e,
    dualVane: true,
    curvedSmilePanel: false
  },
  "daikin-ismileeco": {
    id: "daikin-ismileeco",
    name: "Daikin iSmileEco (CTKM25/35)",
    accentColor: 0x10b981,
    ledColor: 0x38bdf8,
    dualVane: false,
    curvedSmilePanel: true
  },
  "sharp-inverter": {
    id: "sharp-inverter",
    name: "Sharp Inverter Split-Unit (Plasmacluster)",
    accentColor: 0xe11d48,
    ledColor: 0xf59e0b,
    dualVane: false,
    curvedSmilePanel: false
  }
};

function createMeshFilterTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 2;
  for (let i = 0; i < 256; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  // Outer plastic frame border
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 242, 242);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export class AirconSchematic3D {
  constructor(container, modelId = "mitsubishi-starmex") {
    this.container = container;
    this.modelId = MODEL_REGISTRY[modelId] ? modelId : "mitsubishi-starmex";
    this.parts = {};
    this.activePart = null;
    this.isExploded = false;
    this.isCoverOpen = false;
    this.isXray = false;
    this.isLeaking = false;
    this.clock = new THREE.Clock();

    // Two clean visual layers inside container: PBR Starmex viewer + Legacy Daikin/Sharp canvas
    this.container.innerHTML = "";
    this.container.style.position = "relative";

    this.starmexHost = document.createElement("div");
    this.starmexHost.style.cssText = "position:absolute;inset:0;width:100%;height:100%;";
    this.legacyHost = document.createElement("div");
    this.legacyHost.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:none;";
    this.container.appendChild(this.starmexHost);
    this.container.appendChild(this.legacyHost);

    this.starmexViewer = null;
    this.legacyInitialized = false;

    this._activateEngineForModel(this.modelId);
  }

  _usePbrStarmex() {
    return this.modelId === "mitsubishi-starmex";
  }

  _ensureStarmexViewer() {
    if (!this.starmexViewer) {
      this.starmexViewer = new AirconViewer(this.starmexHost, {
        partsMetadata: STARMEX_PARTS,
        cameraProfile: "embedded"
      });
      this.starmexViewer.setMode("schematic");
      this.starmexViewer.setLeaking(this.isLeaking);
      this.starmexViewer.setXrayMode(this.isXray);
    }
    return this.starmexViewer;
  }

  _ensureLegacyScene() {
    if (!this.legacyInitialized) {
      this.legacyInitialized = true;
      this.initScene();
      this.buildModel(this.modelId);
      this.animate();
    }
  }

  _activateEngineForModel(modelId) {
    if (modelId === "mitsubishi-starmex") {
      this.starmexHost.style.display = "block";
      this.legacyHost.style.display = "none";
      const v = this._ensureStarmexViewer();
      v.setMode("schematic");
      v.setLeaking(this.isLeaking);
      v.setXrayMode(this.isXray);
      v.setSchematicCoverOpen(this.isCoverOpen);
      v.setSchematicExploded(this.isExploded);
      requestAnimationFrame(() => {
        const w = this.starmexHost.clientWidth;
        const h = this.starmexHost.clientHeight;
        if (w > 0 && h > 0) {
          v.camera.aspect = w / h;
          v.camera.updateProjectionMatrix();
          v.renderer.setSize(w, h);
        }
      });
    } else {
      this.starmexHost.style.display = "none";
      this.legacyHost.style.display = "block";
      this._ensureLegacyScene();
      this.buildModel(modelId);
    }
  }

  setModel(modelId) {
    const nextId = MODEL_REGISTRY[modelId] ? modelId : "mitsubishi-starmex";
    const changed = nextId !== this.modelId;
    this.modelId = nextId;
    if (changed) {
      this._activateEngineForModel(this.modelId);
    }
    if (this.activePart) this.focusPart(this.activePart);
    return MODEL_REGISTRY[this.modelId].name;
  }

  setLeaking(flag) {
    this.isLeaking = Boolean(flag);
    if (this.starmexViewer) {
      this.starmexViewer.setLeaking(this.isLeaking);
    }
  }

  toggleXray() {
    this.isXray = !this.isXray;
    if (this.starmexViewer) {
      this.starmexViewer.setXrayMode(this.isXray);
    }
    return this.isXray;
  }

  initScene() {
    const width = this.legacyHost.clientWidth || this.container.clientWidth || 640;
    const height = this.legacyHost.clientHeight || this.container.clientHeight || 340;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xe8eef5);

    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    this.camera.position.set(0.85, 0.65, 4.35);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.legacyHost.innerHTML = "";
    this.legacyHost.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 1.9;
    this.controls.maxDistance = 8.0;
    this.controls.target.set(0, -0.05, 0);

    // Bright daylight studio lighting matching FixLah clean light theme
    const hemi = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.15);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.3);
    keyLight.position.set(4, 6, 5);
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xbae6fd, 0.55);
    fillLight.position.set(-4, 2, 3);
    this.scene.add(fillLight);

    // Clean light architectural grid
    const grid = new THREE.GridHelper(10, 24, 0xcbd5e1, 0xdbe4ee);
    grid.position.y = -1.2;
    this.scene.add(grid);

    this.resizeObserver = new ResizeObserver(() => {
      const w = this.legacyHost.clientWidth;
      const h = this.legacyHost.clientHeight;
      if (w > 0 && h > 0) {
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
      }
    });
    this.resizeObserver.observe(this.legacyHost);
  }

  registerPart(key, group, label) {
    this.parts[key] = {
      group,
      label,
      basePos: group.position.clone(),
      meshes: []
    };
    group.traverse((obj) => {
      if (obj.isMesh && !obj.userData.skipHighlight) {
        obj.userData.baseEmissive = obj.material.emissive
          ? obj.material.emissive.clone()
          : new THREE.Color(0x000000);
        this.parts[key].meshes.push(obj);
      }
    });
  }

  buildModel(modelId) {
    if (this.root) {
      this.scene.remove(this.root);
    }
    this.parts = {};
    const spec = MODEL_REGISTRY[modelId] || MODEL_REGISTRY["mitsubishi-starmex"];
    this.root = new THREE.Group();
    this.scene.add(this.root);

    const matteWhite = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.32,
      metalness: 0.04
    });
    const darkInterior = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.7,
      metalness: 0.1
    });

    // 1. Starmex Indoor Unit Chassis + Top Intake Grille
    const chassisGroup = new THREE.Group();
    const backHousing = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.98, 0.42), matteWhite);
    backHousing.position.set(0, 0.02, -0.22);
    chassisGroup.add(backHousing);

    // Recessed dark inner cavity
    const innerCavity = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.76, 0.34), darkInterior);
    innerCavity.position.set(-0.1, 0.02, -0.02);
    chassisGroup.add(innerCavity);

    // Left & right sculpted end caps
    const endCapGeo = new THREE.BoxGeometry(0.12, 0.98, 0.76);
    const leftCap = new THREE.Mesh(endCapGeo, matteWhite);
    leftCap.position.set(-1.52, 0.02, -0.04);
    const rightCap = new THREE.Mesh(endCapGeo, matteWhite);
    rightCap.position.set(1.52, 0.02, -0.04);
    chassisGroup.add(leftCap, rightCap);

    // Top intake grille ribs (Starmex top air inlet)
    const grilleMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.45 });
    for (let i = 0; i < 5; i++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(2.92, 0.02, 0.04), grilleMat);
      rib.position.set(0, 0.51, -0.28 + i * 0.11);
      chassisGroup.add(rib);
    }

    // Bottom under-lip
    const bottomLip = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.12, 0.52), matteWhite);
    bottomLip.position.set(0, -0.44, -0.14);
    chassisGroup.add(bottomLip);

    this.root.add(chassisGroup);
    const brandShort =
      modelId === "daikin-ismileeco"
        ? "Daikin iSmileEco"
        : modelId === "sharp-inverter"
          ? "Sharp Plasmacluster"
          : "Mitsubishi Starmex";
    this.registerPart("chassis", chassisGroup, `${brandShort} Indoor Chassis`);

    // 2. Evaporator Coils (Slatted aluminum fins + copper U-bends)
    const coilsGroup = new THREE.Group();
    const finMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.3,
      metalness: 0.8
    });
    const finCount = 26;
    const finGeo = new THREE.BoxGeometry(0.025, 0.5, 0.18);
    for (let i = 0; i < finCount; i++) {
      const fin = new THREE.Mesh(finGeo, finMat);
      fin.position.set(-1.32 + i * 0.092, 0.12, 0.04);
      fin.rotation.x = -0.26;
      coilsGroup.add(fin);
    }

    // Copper return U-bends on the right side of the coil
    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.28,
      metalness: 0.88
    });
    for (let i = 0; i < 4; i++) {
      const bend = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.016, 10, 16, Math.PI), copperMat);
      bend.rotation.y = Math.PI / 2;
      bend.position.set(1.04, 0.28 - i * 0.11, 0.04);
      coilsGroup.add(bend);
    }
    this.root.add(coilsGroup);
    this.registerPart("coils", coilsGroup, "Evaporator Coils (Aluminum Fins)");

    // 3. Dual Nano-Platinum Mesh Filters + Anti-Allergy Enzyme Strips
    const filtersGroup = new THREE.Group();
    const filterTex = createMeshFilterTexture();
    const filterMat = new THREE.MeshStandardMaterial({
      map: filterTex,
      roughness: 0.55,
      metalness: 0.1,
      transparent: true,
      opacity: 0.92
    });
    const enzymeMat = new THREE.MeshStandardMaterial({
      color: spec.accentColor,
      roughness: 0.4
    });

    [-0.76, 0.44].forEach((xPos) => {
      const sub = new THREE.Group();
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.48, 0.025), filterMat.clone());
      // Signature Starmex blue/green enzyme strip clipped in center
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.035), enzymeMat.clone());
      strip.position.set(0, 0, 0.006);
      sub.add(mesh, strip);
      sub.position.set(xPos, 0.14, 0.2);
      sub.rotation.x = -0.26;
      filtersGroup.add(sub);
    });

    this.root.add(filtersGroup);
    this.registerPart(
      "filters",
      filtersGroup,
      modelId === "mitsubishi-starmex"
        ? "Nano-Platinum Filters & Enzyme Strips"
        : `${brandShort} Mesh Air Filters`
    );

    // 4. Front Cover Panel (Flat for Starmex, Curved Smile Contour for Daikin iSmileEco)
    const panelPivot = new THREE.Group();
    panelPivot.position.set(0, 0.49, 0.34);

    const panelBody = new THREE.Mesh(new THREE.BoxGeometry(3.12, 0.72, 0.055), matteWhite);
    panelBody.position.set(0, -0.36, 0);
    panelPivot.add(panelBody);

    if (spec.curvedSmilePanel) {
      // Signature Daikin iSmileEco subtle curved smile accent bar along bottom edge
      const smileBar = new THREE.Mesh(
        new THREE.BoxGeometry(3.04, 0.05, 0.075),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25 })
      );
      smileBar.position.set(0, -0.68, 0.015);
      panelPivot.add(smileBar);
    }

    // Logo plate on front face
    const logoMat = new THREE.MeshStandardMaterial({
      map: createLogoTexture(modelId),
      roughness: 0.3
    });
    const logoPlate = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.28), logoMat);
    logoPlate.position.set(0, -0.34, 0.03);
    panelPivot.add(logoPlate);

    this.root.add(panelPivot);
    this.panelPivot = panelPivot;
    this.registerPart("panel", panelPivot, `${brandShort} Front Panel`);

    // 5. Condensate Drain Tray (under coils)
    const trayGroup = new THREE.Group();
    const trayMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 });
    const trayMesh = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.24), trayMat);
    trayMesh.position.set(-0.1, -0.24, 0.12);
    trayGroup.add(trayMesh);
    this.root.add(trayGroup);
    this.registerPart("drain_tray", trayGroup, "Condensate Drain Pan");

    // 6. Corrugated Condensate Drain Pipe (exits right)
    const pipeGroup = new THREE.Group();
    const pipeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.55 });
    const horizPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.55, 16), pipeMat);
    horizPipe.rotation.z = Math.PI / 2;
    horizPipe.position.set(1.68, -0.26, -0.1);
    const vertPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.92, 16), pipeMat);
    vertPipe.position.set(1.94, -0.7, -0.1);
    pipeGroup.add(horizPipe, vertPipe);
    this.root.add(pipeGroup);
    this.registerPart("drain_pipe", pipeGroup, "Condensate Drain Hose");

    // 7. Dual Easy-Clean Horizontal Vanes + Spinning Cross-Flow Fan
    const louverGroup = new THREE.Group();
    const vaneMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 });
    this.upperVane = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.075, 0.12), vaneMat);
    this.upperVane.position.set(-0.04, -0.34, 0.29);
    this.upperVane.rotation.x = 0.35;

    this.lowerVane = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.075, 0.12), vaneMat);
    this.lowerVane.position.set(-0.04, -0.44, 0.25);
    this.lowerVane.rotation.x = 0.45;

    // Cross-flow blower drum inside outlet
    const fanMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.2 });
    this.blowerFan = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.45, 16), fanMat);
    this.blowerFan.rotation.z = Math.PI / 2;
    this.blowerFan.position.set(-0.08, -0.32, 0.02);

    louverGroup.add(this.upperVane, this.lowerVane, this.blowerFan);
    this.root.add(louverGroup);
    this.registerPart("louver", louverGroup, "Easy-Clean Dual Vanes & Cross-Flow Fan");

    // 8. Control PCB + Starmex Right-Side Dual Green Operation LEDs
    const pcbGroup = new THREE.Group();
    const pcbMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45, metalness: 0.2 });
    const pcbBoard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.18), pcbMat);
    pcbBoard.position.set(1.3, 0.04, 0.06);

    // Right-side indicator bezel (visible when cover is closed)
    const bezelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 });
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.04), bezelMat);
    bezel.position.set(1.35, -0.32, 0.34);

    // Dual operation LEDs (green for Starmex, cyan/blue Wi-Fi + green op for Daikin iSmileEco)
    const ledMat1 = new THREE.MeshStandardMaterial({
      color: spec.ledColor,
      emissive: spec.ledColor,
      emissiveIntensity: 1.6
    });
    const ledMat2 = ledMat1.clone();
    this.ledUpper = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), ledMat1);
    this.ledUpper.position.set(1.32, -0.28, 0.365);
    this.ledUpper.userData.skipHighlight = true;

    this.ledLower = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), ledMat2);
    this.ledLower.position.set(1.38, -0.28, 0.365);
    this.ledLower.userData.skipHighlight = true;

    pcbGroup.add(pcbBoard, bezel, this.ledUpper, this.ledLower);
    this.root.add(pcbGroup);
    this.registerPart("pcb", pcbGroup, "Control PCB & Dual Operation LEDs");

    // 9. SG-Style 20A Wall Isolator Switch
    const isoGroup = new THREE.Group();
    const isoBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.08), matteWhite);
    isoBase.position.set(-2.15, -0.1, -0.35);

    const isoRockerMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });
    const isoRocker = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.08), isoRockerMat);
    isoRocker.position.set(-2.15, -0.1, -0.29);

    isoGroup.add(isoBase, isoRocker);
    this.root.add(isoGroup);
    this.registerPart("isolator", isoGroup, "20A Wall Isolator Switch");
  }

  focusPart(partKey, { closeCover = false } = {}) {
    this.activePart = partKey || null;

    if (this._usePbrStarmex()) {
      const v = this._ensureStarmexViewer();
      const label = v.focusFixLahPart(partKey, { closeCover });
      this.isCoverOpen = v.schematicCoverOpen;
      return label;
    }

    this.activePart = this.parts[partKey] ? partKey : null;

    const internalParts = ["filters", "coils", "drain_tray", "pcb", "panel"];
    if (closeCover) {
      this.isCoverOpen = false;
    } else if (internalParts.includes(this.activePart)) {
      this.isCoverOpen = true;
    }

    Object.values(this.parts).forEach((p) => {
      p.meshes.forEach((m) => {
        if (m.material.emissive) {
          m.material.emissive.copy(m.userData.baseEmissive);
          m.material.emissiveIntensity = 1;
        }
      });
    });

    return this.activePart
      ? this.parts[this.activePart].label
      : MODEL_REGISTRY[this.modelId].name;
  }

  toggleExplode() {
    this.isExploded = !this.isExploded;
    if (this.isExploded) this.isCoverOpen = true;
    if (this._usePbrStarmex() && this.starmexViewer) {
      this.starmexViewer.setSchematicExploded(this.isExploded);
    }
    return this.isExploded;
  }

  toggleCover() {
    this.isCoverOpen = !this.isCoverOpen;
    if (this._usePbrStarmex() && this.starmexViewer) {
      this.starmexViewer.setSchematicCoverOpen(this.isCoverOpen);
    }
    return this.isCoverOpen;
  }

  resetView() {
    this.isExploded = false;
    this.isCoverOpen = false;
    this.isXray = false;
    this.focusPart(null);
    if (this._usePbrStarmex() && this.starmexViewer) {
      this.starmexViewer.setXrayMode(false);
      this.starmexViewer.setSchematicCoverOpen(false);
      this.starmexViewer.setSchematicExploded(false);
      this.starmexViewer.resetCamera();
      return;
    }
    if (this.camera && this.controls) {
      this.camera.position.set(0.85, 0.65, 4.35);
      this.controls.target.set(0, -0.05, 0);
      this.controls.update();
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const t = this.clock.getElapsedTime();

    // Smooth front cover swing
    const targetCoverRot = this.isCoverOpen ? -1.18 : 0;
    this.panelPivot.rotation.x += (targetCoverRot - this.panelPivot.rotation.x) * 0.1;

    // Smooth dual vane open when louver is focused
    const vaneOpen = this.activePart === "louver" || this.isExploded;
    const targetVaneRot = vaneOpen ? 1.05 : 0.35;
    this.upperVane.rotation.x += (targetVaneRot - this.upperVane.rotation.x) * 0.1;
    this.lowerVane.rotation.x += (targetVaneRot + 0.1 - this.lowerVane.rotation.x) * 0.1;

    // Spin cross-flow fan gently
    if (this.blowerFan) {
      this.blowerFan.rotation.x += 0.04;
    }

    // Slide filters DOWNWARD and forward along their angled tracks when focused or exploded
    const filtersOut = this.isExploded || this.activePart === "filters";
    this.parts.filters.group.position.z +=
      ((filtersOut ? 0.44 : 0) - this.parts.filters.group.position.z) * 0.1;
    this.parts.filters.group.position.y +=
      ((filtersOut ? -0.32 : 0) - this.parts.filters.group.position.y) * 0.1;

    // Exploded view offsets
    const explodeOffsets = {
      coils: [0, 0.1, 0.22],
      drain_tray: [0, -0.36, 0.48],
      drain_pipe: [0.35, -0.1, 0.1],
      louver: [0, -0.32, 0.38],
      pcb: [0.35, 0.1, 0.25]
    };

    Object.entries(explodeOffsets).forEach(([key, [ox, oy, oz]]) => {
      const p = this.parts[key];
      const tx = this.isExploded ? p.basePos.x + ox : p.basePos.x;
      const ty = this.isExploded ? p.basePos.y + oy : p.basePos.y;
      const tz = this.isExploded ? p.basePos.z + oz : p.basePos.z;
      p.group.position.x += (tx - p.group.position.x) * 0.1;
      p.group.position.y += (ty - p.group.position.y) * 0.1;
      p.group.position.z += (tz - p.group.position.z) * 0.1;
    });

    // Pulse highlight on active part
    if (this.activePart && this.parts[this.activePart]) {
      const pulse = 0.32 + 0.32 * Math.sin(t * 5);
      this.parts[this.activePart].meshes.forEach((m) => {
        if (m.material.emissive) {
          m.material.emissive.setHex(0x38bdf8);
          m.material.emissiveIntensity = pulse;
        }
      });
    }

    // Starmex dual green LED diagnostic blink
    if (this.ledUpper && this.ledLower) {
      this.ledUpper.material.emissiveIntensity = Math.sin(t * 6) > 0 ? 2.0 : 0.15;
      this.ledLower.material.emissiveIntensity = 1.2;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
