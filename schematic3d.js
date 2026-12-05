// Interactive 3D Split-Unit Aircon Schematic using Three.js
import * as THREE from "https://esm.sh/three@0.170.0";
import { OrbitControls } from "https://esm.sh/three@0.170.0/examples/jsm/controls/OrbitControls.js";

export class AirconSchematic3D {
  constructor(container) {
    this.container = container;
    this.parts = {};
    this.activePart = null;
    this.isExploded = false;
    this.isCoverOpen = false;
    this.clock = new THREE.Clock();

    this.initScene();
    this.buildAirconModel();
    this.animate();
  }

  initScene() {
    const width = this.container.clientWidth || 640;
    const height = this.container.clientHeight || 340;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b1222);

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    this.camera.position.set(0.9, 0.7, 4.4);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.container.innerHTML = "";
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 2.0;
    this.controls.maxDistance = 8.0;
    this.controls.target.set(0, 0, 0);

    // Lighting
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.85);
    this.scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
    keyLight.position.set(4, 6, 5);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rimLight.position.set(-4, 2, -3);
    this.scene.add(rimLight);

    // Subtle blueprint grid
    const grid = new THREE.GridHelper(10, 20, 0x1e3a5f, 0x132038);
    grid.position.y = -1.15;
    this.scene.add(grid);

    // Handle resize
    this.resizeObserver = new ResizeObserver(() => {
      const w = this.container.clientWidth;
      const h = this.container.clientHeight;
      if (w > 0 && h > 0) {
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
      }
    });
    this.resizeObserver.observe(this.container);
  }

  registerPart(key, group, label) {
    this.parts[key] = {
      group,
      label,
      basePos: group.position.clone(),
      meshes: []
    };
    group.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.baseEmissive = obj.material.emissive
          ? obj.material.emissive.clone()
          : new THREE.Color(0x000000);
        this.parts[key].meshes.push(obj);
      }
    });
  }

  buildAirconModel() {
    this.root = new THREE.Group();
    this.scene.add(this.root);

    // 1. Main Chassis (back housing)
    const chassisGroup = new THREE.Group();
    const chassisMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.4,
      metalness: 0.08
    });
    const backBox = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.95, 0.45), chassisMat);
    backBox.position.set(0, 0, -0.2);
    chassisGroup.add(backBox);

    // Side cheeks
    const sideGeo = new THREE.BoxGeometry(0.1, 0.95, 0.72);
    const leftSide = new THREE.Mesh(sideGeo, chassisMat);
    leftSide.position.set(-1.45, 0, -0.06);
    const rightSide = new THREE.Mesh(sideGeo, chassisMat);
    rightSide.position.set(1.45, 0, -0.06);
    chassisGroup.add(leftSide, rightSide);
    this.root.add(chassisGroup);
    this.registerPart("chassis", chassisGroup, "Indoor Unit Chassis");

    // 2. Evaporator Coils (metallic fins inside)
    const coilsGroup = new THREE.Group();
    const coilMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.35,
      metalness: 0.75
    });
    const coilBlock = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.48, 0.16), coilMat);
    coilBlock.position.set(-0.15, 0.12, 0.05);
    coilBlock.rotation.x = -0.22;
    coilsGroup.add(coilBlock);

    // Copper side pipes on coil
    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.3,
      metalness: 0.85
    });
    for (let i = 0; i < 4; i++) {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 12), copperMat);
      tube.rotation.z = Math.PI / 2;
      tube.position.set(1.06, 0.25 - i * 0.1, 0.05);
      coilsGroup.add(tube);
    }
    this.root.add(coilsGroup);
    this.registerPart("coils", coilsGroup, "Evaporator Coils");

    // 3. Dual Mesh Air Filters (slide out forward/up)
    const filtersGroup = new THREE.Group();
    const filterFrameMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.5,
      metalness: 0.1,
      transparent: true,
      opacity: 0.78
    });
    const filterGeo = new THREE.BoxGeometry(1.12, 0.44, 0.03);
    const filterLeft = new THREE.Mesh(filterGeo, filterFrameMat);
    filterLeft.position.set(-0.74, 0.14, 0.21);
    filterLeft.rotation.x = -0.22;

    const filterRight = new THREE.Mesh(filterGeo, filterFrameMat.clone());
    filterRight.position.set(0.44, 0.14, 0.21);
    filterRight.rotation.x = -0.22;

    filtersGroup.add(filterLeft, filterRight);
    this.root.add(filtersGroup);
    this.registerPart("filters", filtersGroup, "Air Mesh Filters");

    // 4. Front Cover Panel (pivots at top edge)
    const panelPivot = new THREE.Group();
    panelPivot.position.set(0, 0.46, 0.32);
    const panelMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.25,
      metalness: 0.05
    });
    const panelMesh = new THREE.Mesh(new THREE.BoxGeometry(2.98, 0.72, 0.05), panelMat);
    panelMesh.position.set(0, -0.36, 0);
    panelPivot.add(panelMesh);

    // Subtle brand accent strip
    const stripMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4 });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.03, 0.06), stripMat);
    strip.position.set(0, -0.45, 0.01);
    panelPivot.add(strip);

    this.root.add(panelPivot);
    this.panelPivot = panelPivot;
    this.registerPart("panel", panelPivot, "Front Cover Panel");

    // 5. Condensate Drain Tray (under coils)
    const trayGroup = new THREE.Group();
    const trayMat = new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      roughness: 0.4,
      metalness: 0.1
    });
    const trayMesh = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 0.22), trayMat);
    trayMesh.position.set(-0.1, -0.24, 0.12);
    trayGroup.add(trayMesh);
    this.root.add(trayGroup);
    this.registerPart("drain_tray", trayGroup, "Condensate Drain Tray");

    // 6. Condensate Drain Pipe (exits right side & runs down)
    const pipeGroup = new THREE.Group();
    const pipeMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.5
    });
    const horizPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.55, 16), pipeMat);
    horizPipe.rotation.z = Math.PI / 2;
    horizPipe.position.set(1.62, -0.26, -0.1);

    const vertPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.9, 16), pipeMat);
    vertPipe.position.set(1.88, -0.68, -0.1);

    pipeGroup.add(horizPipe, vertPipe);
    this.root.add(pipeGroup);
    this.registerPart("drain_pipe", pipeGroup, "Condensate Drain Pipe");

    // 7. Blower Louver / Air Outlet
    const louverGroup = new THREE.Group();
    const louverMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.35
    });
    const louverMesh = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.14), louverMat);
    louverMesh.position.set(0, -0.4, 0.25);
    louverMesh.rotation.x = 0.45;
    louverGroup.add(louverMesh);
    this.root.add(louverGroup);
    this.registerPart("louver", louverGroup, "Air Outlet Louver");

    // 8. Control PCB & Blinking LED (right side)
    const pcbGroup = new THREE.Group();
    const pcbMat = new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      roughness: 0.45,
      metalness: 0.2
    });
    const pcbBoard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.52, 0.18), pcbMat);
    pcbBoard.position.set(1.24, 0.04, 0.08);

    const ledMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 1.5
    });
    this.statusLed = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 12), ledMat);
    this.statusLed.position.set(1.24, -0.28, 0.33);

    pcbGroup.add(pcbBoard, this.statusLed);
    this.root.add(pcbGroup);
    this.registerPart("pcb", pcbGroup, "Control PCB & Status LED");

    // 9. Wall Isolator Switch (mounted to the left of the unit)
    const isoGroup = new THREE.Group();
    const isoBaseMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3 });
    const isoBase = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.08), isoBaseMat);
    isoBase.position.set(-2.05, -0.1, -0.35);

    const isoSwitchMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });
    const isoSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.08), isoSwitchMat);
    isoSwitch.position.set(-2.05, -0.1, -0.29);

    isoGroup.add(isoBase, isoSwitch);
    this.root.add(isoGroup);
    this.registerPart("isolator", isoGroup, "Wall Isolator Switch");
  }

  focusPart(partKey) {
    this.activePart = this.parts[partKey] ? partKey : null;

    // Auto-open cover if inspecting internal components
    const internalParts = ["filters", "coils", "drain_tray", "pcb"];
    if (internalParts.includes(this.activePart)) {
      this.isCoverOpen = true;
    } else if (this.activePart === "panel") {
      this.isCoverOpen = true;
    }

    // Reset all emissives first
    Object.values(this.parts).forEach((p) => {
      p.meshes.forEach((m) => {
        if (m !== this.statusLed && m.material.emissive) {
          m.material.emissive.copy(m.userData.baseEmissive);
          m.material.emissiveIntensity = 1;
        }
      });
    });

    return this.activePart ? this.parts[this.activePart].label : "Full Split-Unit Aircon";
  }

  toggleExplode() {
    this.isExploded = !this.isExploded;
    if (this.isExploded) this.isCoverOpen = true;
    return this.isExploded;
  }

  toggleCover() {
    this.isCoverOpen = !this.isCoverOpen;
    return this.isCoverOpen;
  }

  resetView() {
    this.isExploded = false;
    this.isCoverOpen = false;
    this.focusPart(null);
    this.camera.position.set(0.9, 0.7, 4.4);
    this.controls.target.set(0, 0, 0);
    this.controls.update();
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const t = this.clock.getElapsedTime();

    // Smoothly animate front cover opening
    const targetCoverRot = this.isCoverOpen ? -1.15 : 0;
    this.panelPivot.rotation.x += (targetCoverRot - this.panelPivot.rotation.x) * 0.1;

    // Smoothly animate filters sliding out when focused or exploded
    const filtersOut = this.isExploded || this.activePart === "filters";
    const targetFilterZ = filtersOut ? 0.55 : 0;
    const targetFilterY = filtersOut ? 0.25 : 0;
    this.parts.filters.group.position.z +=
      (targetFilterZ - this.parts.filters.group.position.z) * 0.1;
    this.parts.filters.group.position.y +=
      (targetFilterY - this.parts.filters.group.position.y) * 0.1;

    // Exploded view offsets for other parts
    const explodeOffsets = {
      coils: [0, 0.1, 0.2],
      drain_tray: [0, -0.35, 0.45],
      drain_pipe: [0.35, -0.1, 0.1],
      louver: [0, -0.3, 0.35],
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
      const pulse = 0.35 + 0.35 * Math.sin(t * 5);
      this.parts[this.activePart].meshes.forEach((m) => {
        if (m !== this.statusLed && m.material.emissive) {
          m.material.emissive.setHex(0x38bdf8);
          m.material.emissiveIntensity = pulse;
        }
      });
    }

    // Subtle LED blink
    if (this.statusLed) {
      this.statusLed.material.emissiveIntensity = Math.sin(t * 6) > 0 ? 1.8 : 0.2;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
