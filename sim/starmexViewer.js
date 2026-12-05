import * as THREE from 'https://esm.sh/three@0.170.0';
import { OrbitControls } from 'https://esm.sh/three@0.170.0/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'https://esm.sh/three@0.170.0/examples/jsm/environments/RoomEnvironment.js';
import { createStarmexUnit } from './starmexModel.js';

// Pin numbers 1..11 mapped to representative 3D part IDs in Exploded View
const EXPLODED_PIN_MAP = [
  { pin: 1, partId: 'front_panel', metaId: 'front_panel' },
  { pin: 2, partId: 'filter_right', metaId: 'air_filters' },
  { pin: 3, partId: 'enzyme_filter', metaId: 'enzyme_filter' },
  { pin: 4, partId: 'horizontal_vanes', metaId: 'horizontal_vanes' },
  { pin: 5, partId: 'screw_2', metaId: 'screw_caps' },
  { pin: 6, partId: 'front_casing', metaId: 'front_casing' },
  { pin: 7, partId: 'corner_box', metaId: 'corner_box' },
  { pin: 8, partId: 'evaporator_coil', metaId: 'evaporator_coil' },
  { pin: 9, partId: 'nozzle_drain_pan', metaId: 'nozzle_drain_pan' },
  { pin: 10, partId: 'line_flow_fan', metaId: 'line_flow_fan' },
  { pin: 11, partId: 'back_chassis', metaId: 'back_chassis' },
];

const SMALL_FASTENERS = new Set([
  'screw_1',
  'screw_2',
  'screw_3',
  'screw_cap_1',
  'screw_cap_2',
  'screw_cap_3',
  'isolator_switch',
]);

// Single steady Work-View camera showing the ENTIRE Starmex + 20A wall isolator clearly left of the side card!
const MISSION_WORK_CAMERA = {
  pos: [1.35, 0.12, 13.8],
  target: [2.35, -0.05, -0.15],
};
const EMBEDDED_WORK_CAMERA = {
  pos: [0.45, 0.12, 11.4],
  target: [0.45, -0.05, -0.15],
};
const EMBEDDED_SCHEMATIC_CAMERA = {
  pos: [1.2, 0.55, 10.6],
  target: [0.35, -0.08, 0.0],
};
const EMBEDDED_EXPLODED_CAMERA = {
  pos: [-6.8, 2.1, 10.6],
  target: [0.35, -0.1, 1.8],
};

// Mapping from FixLah's 9 semantic part keys to Starmex granular 3D sub-parts
const FIXLAH_PART_MAP = {
  isolator:   { ids: ['isolator_switch'], openCover: false, label: '20A Wall Isolator Switch' },
  panel:      { ids: ['front_panel'], openCover: true, label: 'Mitsubishi Starmex Front Panel' },
  filters:    { ids: ['filter_left', 'filter_right', 'enzyme_filter'], openCover: true, label: 'Nano-Platinum Filters & Enzyme Strips' },
  coils:      { ids: ['evaporator_coil'], openCover: true, label: 'Evaporator Coils (Aluminum Fins)' },
  drain_tray: { ids: ['nozzle_drain_pan'], openCover: true, label: 'Condensate Drain Pan & Nozzle' },
  drain_pipe: { ids: ['nozzle_drain_pan'], openCover: false, label: 'Condensate Drain Hose' },
  louver:     { ids: ['horizontal_vanes', 'line_flow_fan'], openCover: false, label: 'Easy-Clean Horizontal Vanes & Fan' },
  pcb:        { ids: ['corner_box'], openCover: true, label: 'Control PCB & Operation LEDs' },
  chassis:    { ids: ['front_casing', 'back_chassis'], openCover: false, label: 'Mitsubishi Starmex Indoor Chassis' },
};
const PART_DRAG_SPEC = {
  isolator_switch:  { mode: 'flip',    axis: [0, 1],      distPx: 52,  detentAt: 0.50, resistance: 0.55, hint: 'Drag rocker DOWN' },
  front_panel:      { mode: 'pull',    axis: [0, -1],     distPx: 140, detentAt: 0.48, resistance: 0.65, hint: 'Pull UP past 65° latch' },
  filter_left:      { mode: 'pull',    axis: [0, 1],      distPx: 120, detentAt: 0.42, resistance: 0.52, hint: 'Slide LEFT filter DOWN' },
  filter_right:     { mode: 'pull',    axis: [0, 1],      distPx: 120, detentAt: 0.42, resistance: 0.52, hint: 'Slide RIGHT filter DOWN' },
  enzyme_filter:    { mode: 'pull',    axis: [0, 1],      distPx: 110, detentAt: 0.40, resistance: 0.48, hint: 'Pull enzyme strip DOWN' },
  horizontal_vanes: { mode: 'pull',    axis: [-1, 0.2],   distPx: 145, detentAt: 0.52, resistance: 0.74, hint: 'Shift LEFT off motor pin' },
  screw_cap_1:      { mode: 'pull',    axis: [0, -1],     distPx: 75,  detentAt: 0.48, resistance: 0.50, hint: 'Flip left cap UP' },
  screw_cap_2:      { mode: 'pull',    axis: [0, -1],     distPx: 75,  detentAt: 0.48, resistance: 0.50, hint: 'Flip center cap UP' },
  screw_cap_3:      { mode: 'pull',    axis: [0, -1],     distPx: 75,  detentAt: 0.48, resistance: 0.50, hint: 'Flip right cap UP' },
  screw_1:          { mode: 'unscrew', axis: [0, 1],      distPx: 135, detentAt: 0.55, resistance: 0.78, hint: 'Hold & drag to unscrew #1' },
  screw_2:          { mode: 'unscrew', axis: [0, 1],      distPx: 135, detentAt: 0.55, resistance: 0.78, hint: 'Hold & drag to unscrew #2' },
  screw_3:          { mode: 'unscrew', axis: [0, 1],      distPx: 135, detentAt: 0.55, resistance: 0.78, hint: 'Hold & drag to unscrew #3' },
  front_casing:     { mode: 'pull',    axis: [0, -0.65],  distPx: 160, detentAt: 0.52, resistance: 0.80, hint: 'Pull OUT & lift off hooks' },
  corner_box:       { mode: 'shield',  axis: [0, 1],      distPx: 105, detentAt: 0.48, resistance: 0.45, hint: 'Drag DOWN to tape shield' },
  nozzle_drain_pan: { mode: 'pull',    axis: [0, 1],      distPx: 135, detentAt: 0.48, resistance: 0.68, hint: 'Pull DOWN to unclip pan' },
};

export class AirconViewer {
  constructor(
    containerEl,
    { onPartSelect, onPartHover, onTargetComplete, onTargetTapHint, onWrongTool, partsMetadata = [], cameraProfile = 'fullscreen' } = {}
  ) {
    this.container = containerEl;
    this.onPartSelect = onPartSelect || (() => {});
    this.onPartHover = onPartHover || (() => {});
    this.onTargetComplete = onTargetComplete || (() => {});
    this.onTargetTapHint = onTargetTapHint || (() => {});
    this.onWrongTool = onWrongTool || (() => {});
    this.partsMetadata = partsMetadata;
    this.cameraProfile = cameraProfile;

    // Mode & View state
    this.mode = 'exploded'; // 'exploded' | 'mission' | 'schematic'
    this.schematicPartKey = null;
    this.schematicCoverOpen = false;
    this.schematicHighlightIds = new Set();
    this.explodeFactor = 1.0; // Starts cleanly exploded on frame 1 so user immediately sees all 11 layers!
    this.targetExplodeFactor = 1.0;
    this.xrayMode = false;
    this.pinsVisible = true;

    // Mission state
    this.removedParts = new Set();
    this.cleanedParts = new Set();
    this.activeTargets = [];
    this.activeGesture = null;
    this.activeTargetGestures = null;
    this.activeActionType = null;
    this.requiredTool = 'hand';
    this.activeTool = 'hand';
    this.highlightWarningPartId = null;
    this.selectedPartId = null;
    this.hoveredPartId = null;
    this.isolatorOff = false;

    // Kinematics & Drag state
    this.removeProgress = new Map();
    this.wrongToolShake = new Map();
    this.pointerInside = false;
    this.cursorWorldPos = new THREE.Vector3(0, 0, 1.8);
    this.cursorPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -1.35);
    this.activePull = null;
    this.activeToolAnim = null;
    this.supportsRotaryUnscrew = true;
    this.isLeaking = false;
    this.tactileCueCount = 0;
    this._audioCtx = null;
    this._lastBrushCueTime = 0;

    // Camera transition state
    this.isCameraTransitioning = false;
    this.camTargetPos = new THREE.Vector3();
    this.camTargetLookAt = new THREE.Vector3();

    this._initScene();
    this._initModel();
    this._initToolRig();
    this._initDustParticles();
    this._initWaterDrips();
    this._initGuideArrows();
    this._initOverlayLayer();
    this._initInteraction();
    this._initResizeObserver();

    this._lastTime = performance.now();
    this._animate = this._animate.bind(this);
    this._animFrameId = requestAnimationFrame(this._animate);
  }

  // ===========================================================================
  // 1. CALIBRATED AAA LIGHTING & DRAMATIC 3/4 EXPLODED CAMERA
  // ===========================================================================
  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xc8c2b8);

    const width = this.container.clientWidth || 1280;
    const height = this.container.clientHeight || 800;

    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    // Balanced 3/4 teardown framing: entire exploded Starmex sits cleanly inside open canvas!
    if (this.cameraProfile === 'embedded') {
      this.cameraDefaultPos = new THREE.Vector3(...EMBEDDED_SCHEMATIC_CAMERA.pos);
      this.cameraDefaultTarget = new THREE.Vector3(...EMBEDDED_SCHEMATIC_CAMERA.target);
    } else {
      this.cameraDefaultPos = new THREE.Vector3(-9.2, 2.7, 12.2);
      this.cameraDefaultTarget = new THREE.Vector3(1.55, -0.1, 2.3);
    }
    this.camera.position.copy(this.cameraDefaultPos);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92; // Prevents white-on-white blowout!
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.style.position = 'relative';
    this.container.style.overflow = 'hidden';
    this.container.appendChild(this.renderer.domElement);

    // Subtle Studio PMREM Reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
    if ('environmentIntensity' in this.scene) {
      this.scene.environmentIntensity = 0.48;
    }

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.target.copy(this.cameraDefaultTarget);
    this.controls.minDistance = 3.2;
    this.controls.maxDistance = 22.0;
    this.controls.maxPolarAngle = Math.PI / 2 + 0.14;
    this.controls.minPolarAngle = 0.18;

    this.controls.addEventListener('start', () => {
      this.isCameraTransitioning = false;
    });

    // Warm Singapore Afternoon Key Light (directional, crisp soft shadow)
    const dirSunLight = new THREE.DirectionalLight(0xfff1d6, 1.38);
    dirSunLight.position.set(7.2, 9.5, 8.2);
    dirSunLight.target.position.set(0, 0, -1);
    this.scene.add(dirSunLight);
    this.scene.add(dirSunLight.target);

    dirSunLight.castShadow = true;
    dirSunLight.shadow.mapSize.width = 1024;
    dirSunLight.shadow.mapSize.height = 1024;
    dirSunLight.shadow.camera.near = 1.0;
    dirSunLight.shadow.camera.far = 32.0;
    dirSunLight.shadow.camera.left = -12;
    dirSunLight.shadow.camera.right = 12;
    dirSunLight.shadow.camera.top = 12;
    dirSunLight.shadow.camera.bottom = -12;
    dirSunLight.shadow.bias = -0.0004;
    dirSunLight.shadow.radius = 2.6;

    // Cool Architectural Window Rim / Fill
    const windowFill = new THREE.DirectionalLight(0xcbe4ff, 0.45);
    windowFill.position.set(-9.0, 4.2, 5.5);
    this.scene.add(windowFill);

    // Subtle Warm Bounce Hemisphere
    const hemiLight = new THREE.HemisphereLight(0xfaf6ee, 0x8f887d, 0.38);
    hemiLight.position.set(0, 18, 0);
    this.scene.add(hemiLight);
  }

  // ===========================================================================
  // 2. MODEL INIT
  // ===========================================================================
  _initModel() {
    const model = createStarmexUnit(THREE);
    this.modelRoot = model.rootGroup;
    this.partsMap = model.partsMap;
    this.pcbCoverMesh = model.pcbCoverMesh;
    this.isolatorSwitchGroup = model.isolatorSwitchGroup;
    this.dustMeshes = model.dustMeshes;
    this.blowerRotor = model.blowerRotor;
    this.screwGroups = model.screwGroups;
    this.setIsolatorState = model.setIsolatorState;
    this.setPcbProtected = model.setPcbProtected;
    this.setDirtLevel = model.setDirtLevel;
    this.scrubDustAtWorldPoint = model.scrubDustAtWorldPoint;

    this.partsMap.forEach((_, id) => this.removeProgress.set(id, 0.0));
    this.scene.add(this.modelRoot);
  }

  // ===========================================================================
  // 2B. AAA SLEEK 3D INTERACTIVE TOOL RIG (Nitrile Glove, Screwdriver, Brush, Shield)
  // ===========================================================================
  _initToolRig() {
    this.toolRig = new THREE.Group();
    this.toolRig.name = 'InteractiveToolRig';
    this.toolModels = {};

    // 1. Sleek Technician Nitrile-Gloved Hand (dark charcoal matte nitrile, arched fingers)
    const handGroup = new THREE.Group();
    const gloveMat = new THREE.MeshPhysicalMaterial({
      color: 0x263242,
      roughness: 0.42,
      metalness: 0.04,
      clearcoat: 0.18,
      clearcoatRoughness: 0.35,
    });
    const cuffMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.5 });

    // Sculpted palm (tapered rounded form)
    const palmGeo = new THREE.BoxGeometry(0.36, 0.11, 0.40);
    const palm = new THREE.Mesh(palmGeo, gloveMat);
    palm.position.set(0, 0, 0.36);
    handGroup.add(palm);

    // Tapered closed wrist cuff (no hollow tube view from camera!)
    const wrist = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.16, 8, 14), gloveMat);
    wrist.rotation.x = Math.PI / 2;
    wrist.position.set(0, -0.01, 0.62);
    const cuffBand = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.014, 8, 20), cuffMat);
    cuffBand.position.set(0, -0.01, 0.68);
    handGroup.add(wrist, cuffBand);

    // 4 Articulated Arched Fingers (proximal + distal segments!)
    const fingerLengths = [0.22, 0.26, 0.24, 0.19];
    fingerLengths.forEach((len, idx) => {
      const fx = -0.135 + idx * 0.09;
      const prox = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, len * 0.55, 6, 10), gloveMat);
      prox.rotation.x = Math.PI / 2 - 0.18;
      prox.position.set(fx, 0.01, 0.10);

      const dist = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, len * 0.45, 6, 10), gloveMat);
      dist.rotation.x = Math.PI / 2 - 0.52;
      dist.position.set(fx, -0.03, -0.06);
      handGroup.add(prox, dist);
    });

    // Opposable Thumb
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.18, 6, 10), gloveMat);
    thumb.rotation.set(Math.PI / 2 - 0.25, 0.45, 0.35);
    thumb.position.set(0.21, -0.04, 0.22);
    handGroup.add(thumb);
    handGroup.scale.setScalar(0.88);
    handGroup.visible = false;
    this.toolModels.hand = handGroup;
    this.toolRig.add(handGroup);

    // 2. Pro Bi-Material Phillips #2 Screwdriver (Wera/Vessel-inspired)
    const sdGroup = new THREE.Group();
    const sdCrimson = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.35, clearcoat: 0.3 });
    const sdGrip = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
    const sdChrome = new THREE.MeshStandardMaterial({ color: 0xdce3ec, metalness: 0.94, roughness: 0.14 });
    const sdTipSteel = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.28 });

    const sdHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.13, 0.82, 16), sdCrimson);
    sdHandle.rotation.x = Math.PI / 2;
    sdHandle.position.set(0, 0, 1.48);
    const sdCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.132, 0.36, 6), sdGrip);
    sdCollar.rotation.x = Math.PI / 2;
    sdCollar.position.set(0, 0, 1.32);
    const sdShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.05, 14), sdChrome);
    sdShaft.rotation.x = Math.PI / 2;
    sdShaft.position.set(0, 0, 0.56);
    const sdTip = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.11, 4), sdTipSteel);
    sdTip.rotation.x = -Math.PI / 2;
    sdTip.position.set(0, 0, 0.02);
    sdGroup.add(sdHandle, sdCollar, sdShaft, sdTip);
    sdGroup.visible = false;
    this.toolModels.screwdriver = sdGroup;
    this.toolRig.add(sdGroup);

    // 3. Pro Soft Fin Brush (Contoured Walnut Handle + Brushed Ferrule + Tapered Bristles)
    const brGroup = new THREE.Group();
    const woodMat = new THREE.MeshPhysicalMaterial({ color: 0x8d5b34, roughness: 0.55, clearcoat: 0.15 });
    const ferruleMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.22 });
    const bristleMat = new THREE.MeshStandardMaterial({ color: 0xf5e6c8, roughness: 0.92 });

    const brHandle = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.84, 8, 14), woodMat);
    brHandle.rotation.x = Math.PI / 2;
    brHandle.position.set(0, 0, 0.96);
    const brFerrule = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.11, 0.18), ferruleMat);
    brFerrule.position.set(0, 0, 0.42);
    const brBristles = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.09, 0.36), bristleMat);
    brBristles.position.set(0, 0, 0.15);
    brGroup.add(brHandle, brFerrule, brBristles);
    brGroup.visible = false;
    this.toolModels.brush = brGroup;
    this.toolRig.add(brGroup);

    // 4. Waterproof PCB Shield Roll + Yellow Masking Tape
    const shieldGroup = new THREE.Group();
    const rollMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.72,
      roughness: 0.18,
      clearcoat: 0.65,
    });
    const tapeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
    const sheetRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.68, 16), rollMat);
    sheetRoll.rotation.z = Math.PI / 2;
    sheetRoll.position.set(0, 0, 0.22);
    const tapeRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 10, 20), tapeMat);
    tapeRing.position.set(0.24, 0.14, 0.34);
    shieldGroup.add(sheetRoll, tapeRing);
    shieldGroup.visible = false;
    this.toolModels.shield = shieldGroup;
    this.toolRig.add(shieldGroup);

    this.scene.add(this.toolRig);
  }

  // ===========================================================================
  // 2B-2. PROCEDURAL WEB AUDIO HAPTICS & 3D BRUSH DUST PUFF PARTICLES
  // ===========================================================================
  _initDustParticles() {
    this.dustParticleGroup = new THREE.Group();
    this.dustParticleGroup.name = 'BrushDustParticles';
    this._particles = [];

    const pGeo = new THREE.SphereGeometry(0.032, 6, 6);
    for (let i = 0; i < 28; i++) {
      const pMat = new THREE.MeshStandardMaterial({
        color: 0xb8b2a6,
        roughness: 0.9,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(pGeo, pMat);
      mesh.visible = false;
      this.dustParticleGroup.add(mesh);
      this._particles.push({ mesh, vel: new THREE.Vector3(), life: 0, maxLife: 0.55 });
    }
    this.scene.add(this.dustParticleGroup);
  }

  /**
   * Animated 3D water droplets dripping from the lower-right condensate lip during the Leak Fix mission!
   * Stops immediately once the user clears the green biofilm jelly plug from the drain pan.
   */
  _initWaterDrips() {
    this.waterDripGroup = new THREE.Group();
    this.waterDripGroup.name = 'ActiveLeakWaterDrips';
    this._waterDrops = [];

    const dropGeo = new THREE.SphereGeometry(0.055, 10, 10);
    dropGeo.scale(0.85, 1.45, 0.85); // Teardrop elongation
    const dropMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.05,
      metalness: 0.0,
      transmission: 0.65,
      transparent: true,
      opacity: 0.88,
      clearcoat: 1.0,
    });

    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(dropGeo, dropMat);
      m.visible = false;
      this.waterDripGroup.add(m);
      this._waterDrops.push({
        mesh: m,
        phase: i / 6,
        xOff: (i % 3 - 1) * 0.35,
      });
    }
    this.scene.add(this.waterDripGroup);
  }

  _updateWaterDrips(delta) {
    if (!this._waterDrops) return;
    if (!this.isLeaking || !this.isGuideMode()) {
      this._waterDrops.forEach((d) => (d.mesh.visible = false));
      return;
    }

    this._waterDrops.forEach((d) => {
      d.phase = (d.phase + delta * 0.65) % 1.0;
      const t = d.phase;
      d.mesh.visible = true;
      // Drip originates right under the clogged drain pan spout / lower-right lip (x ≈ 1.9..2.5, y = -1.18)
      const fallY = -1.18 - 4.2 * t * t;
      d.mesh.position.set(2.15 + d.xOff, fallY, 0.42);
      const scale = t < 0.15 ? 0.5 + (t / 0.15) * 0.5 : 1.0;
      d.mesh.scale.setScalar(scale);
    });
  }

  _spawnDustPuff(worldPos, isBiofilm = false) {
    let spawned = 0;
    for (const p of this._particles) {
      if (p.life > 0) continue;
      p.life = p.maxLife;
      p.mesh.visible = true;
      p.mesh.position.set(
        worldPos.x + (Math.random() - 0.5) * 0.35,
        worldPos.y + (Math.random() - 0.5) * 0.25,
        worldPos.z + 0.08
      );
      p.mesh.material.color.setHex(isBiofilm ? 0x849936 : 0xb5afa3);
      p.mesh.material.opacity = 0.72;
      p.mesh.scale.setScalar(0.6 + Math.random() * 0.9);
      p.vel.set((Math.random() - 0.5) * 0.8, 0.25 + Math.random() * 0.55, 0.45 + Math.random() * 0.55);
      spawned++;
      if (spawned >= 3) break;
    }
  }

  _updateDustParticles(delta) {
    for (const p of this._particles) {
      if (p.life <= 0) continue;
      p.life -= delta;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.mesh.position.addScaledVector(p.vel, delta);
      p.vel.y -= 0.75 * delta;
      p.mesh.material.opacity = (p.life / p.maxLife) * 0.72;
    }
  }

  _playTactileCue(type) {
    this.tactileCueCount++;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this._audioCtx) this._audioCtx = new AudioCtx();
      if (this._audioCtx.state === 'suspended') this._audioCtx.resume().catch(() => {});

      const ctx = this._audioCtx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'clack') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.055);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.start(now);
        osc.stop(now + 0.065);
      } else if (type === 'detent') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(980, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.03);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
        osc.start(now);
        osc.stop(now + 0.04);
      } else if (type === 'snap') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.075);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (type === 'ratchet') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(1800, now);
        osc.frequency.exponentialRampToValueAtTime(750, now + 0.02);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);
        osc.start(now);
        osc.stop(now + 0.026);
      } else if (type === 'brush') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(240 + Math.random() * 90, now);
        gain.gain.setValueAtTime(0.035, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.055);
      } else if (type === 'thud') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(70, now + 0.09);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.11);
      }
    } catch (_) {
      // Headless or blocked audio context still records tactileCueCount cleanly
    }
  }

  // ===========================================================================
  // 2C. IN-WORLD 3D DIRECTIONAL MOTION ARROWS (Arrow / Twist / Scrub)
  // ===========================================================================
  _initGuideArrows() {
    this.guideGroup = new THREE.Group();
    this.guideGroup.name = 'InWorld3DGuideArrows';

    const arrowMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.85,
      roughness: 0.25,
      transparent: true,
      opacity: 0.92,
    });

    // 1. Directional Pull / Push / Shift Arrow (points along +Y locally, oriented dynamically)
    this.dirArrow = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.56, 14), arrowMat);
    shaft.position.set(0, 0.28, 0);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.30, 16), arrowMat);
    cone.position.set(0, 0.68, 0);
    this.dirArrow.add(shaft, cone);
    this.dirArrow.visible = false;
    this.guideGroup.add(this.dirArrow);

    // 2. Circular Twist Ring (for unscrewing retaining screws!)
    this.twistArrow = new THREE.Group();
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 10, 28, Math.PI * 1.45), arrowMat);
    const arcHead = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.18, 12), arrowMat);
    arcHead.position.set(0.24, 0.0, 0);
    arcHead.rotation.z = Math.PI;
    this.twistArrow.add(arc, arcHead);
    this.twistArrow.visible = false;
    this.guideGroup.add(this.twistArrow);

    // 3. Double-Headed Scrub Arrow (oscillates side-to-side over dusty coil/filters!)
    this.scrubArrow = new THREE.Group();
    const sBar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.72, 12), arrowMat);
    sBar.rotation.z = Math.PI / 2;
    const sLeft = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.22, 14), arrowMat);
    sLeft.rotation.z = Math.PI / 2;
    sLeft.position.set(-0.44, 0, 0);
    const sRight = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.22, 14), arrowMat);
    sRight.rotation.z = -Math.PI / 2;
    sRight.position.set(0.44, 0, 0);
    this.scrubArrow.add(sBar, sLeft, sRight);
    this.scrubArrow.visible = false;
    this.guideGroup.add(this.scrubArrow);

    this.scene.add(this.guideGroup);
  }

  _updateGuideArrows(time) {
    if (!this.isGuideMode() || !this.activeTargets.length || !this.activeGesture || this.activePull) {
      this.dirArrow.visible = false;
      this.twistArrow.visible = false;
      this.scrubArrow.visible = false;
      return;
    }

    // Anchor arrow on the first remaining uncompleted target with its exact per-target direction!
    const primaryTargetId = this.activeTargets[0];
    const part = this.partsMap.get(primaryTargetId);
    if (!part) return;

    const gSpec = this._getGestureForTarget(primaryTargetId);
    if (!gSpec) return;

    const anchorWorld = new THREE.Vector3();
    part.group.localToWorld(anchorWorld.copy(part.labelAnchor));
    anchorWorld.z += 0.28;

    const { style, dir = [0, 1, 0] } = gSpec;
    this.dirArrow.visible = style === 'arrow';
    this.twistArrow.visible = style === 'twist';
    this.scrubArrow.visible = style === 'scrub';

    if (style === 'arrow') {
      const v = new THREE.Vector3(dir[0], dir[1], dir[2]).normalize();
      const bob = Math.sin(time * 0.0065) * 0.16;
      this.dirArrow.position.copy(anchorWorld).addScaledVector(v, bob);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
      this.dirArrow.quaternion.copy(q);
    } else if (style === 'twist') {
      this.twistArrow.position.copy(anchorWorld);
      this.twistArrow.rotation.set(0, 0, time * 0.0045);
    } else if (style === 'scrub') {
      const isVertical = Math.abs(dir[1]) > Math.abs(dir[0]);
      const osc = Math.sin(time * 0.0075) * 0.38;
      if (isVertical) {
        this.scrubArrow.rotation.set(0, 0, Math.PI / 2);
        this.scrubArrow.position.set(anchorWorld.x, anchorWorld.y + osc, anchorWorld.z + 0.10);
      } else {
        this.scrubArrow.rotation.set(0, 0, 0);
        this.scrubArrow.position.set(anchorWorld.x + osc, anchorWorld.y, anchorWorld.z + 0.10);
      }
    }
  }

  // ===========================================================================
  // 3. MINIMAL NUMBERED PINS (1–11) + SINGLE HOVER CARD + TENSION PILL
  // ===========================================================================
  _initOverlayLayer() {
    this.overlayLayer = document.createElement('div');
    this.overlayLayer.className = 'scene-overlay-layer labels-layer';
    Object.assign(this.overlayLayer.style, {
      position: 'absolute',
      inset: '0',
      pointerEvents: 'none',
      zIndex: '12',
    });
    this.container.appendChild(this.overlayLayer);

    this.pinElements = new Map();

    EXPLODED_PIN_MAP.forEach(({ pin, partId, metaId }) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'part-pin-btn';
      btn.dataset.partId = metaId;
      btn.textContent = String(pin);

      btn.addEventListener('mouseenter', () => this._setHoveredPart(partId));
      btn.addEventListener('mouseleave', () => this._setHoveredPart(null));
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.selectPart(metaId);
      });

      this.overlayLayer.appendChild(btn);
      this.pinElements.set(metaId, { btn, partId });
    });

    // Single crisp dark-glass hover tooltip
    this.hoverCard = document.createElement('div');
    this.hoverCard.className = 'floating-hover-card';
    Object.assign(this.hoverCard.style, {
      position: 'absolute',
      transform: 'translate(-50%, -140%)',
      padding: '6px 12px',
      background: 'rgba(15, 23, 42, 0.90)',
      backdropFilter: 'blur(10px)',
      border: '1px solid rgba(56, 189, 248, 0.35)',
      borderRadius: '10px',
      boxShadow: '0 8px 24px rgba(15, 23, 42, 0.25)',
      color: '#f8fafc',
      fontFamily: 'Inter, -apple-system, sans-serif',
      fontSize: '11px',
      pointerEvents: 'none',
      opacity: '0',
      transition: 'opacity 0.14s ease',
      whiteSpace: 'nowrap',
      zIndex: '20',
    });
    this.hoverCard.innerHTML = `
      <div style="font-weight:700;color:#38bdf8;" class="hover-card-title"></div>
      <div style="font-size:10px;color:#cbd5e1;" class="hover-card-subtitle"></div>
    `;
    this.overlayLayer.appendChild(this.hoverCard);

    // Live Pull / Torque / Scrub Resistance Pill
    this.tensionPill = document.createElement('div');
    this.tensionPill.className = 'tension-meter-pill';
    Object.assign(this.tensionPill.style, {
      position: 'absolute',
      transform: 'translate(-50%, -175%)',
      padding: '7px 13px',
      borderRadius: '999px',
      background: 'rgba(15, 23, 42, 0.92)',
      backdropFilter: 'blur(10px)',
      border: '1px solid rgba(56, 189, 248, 0.5)',
      color: '#f8fafc',
      fontSize: '11px',
      fontWeight: '700',
      fontFamily: 'Inter, -apple-system, sans-serif',
      pointerEvents: 'none',
      opacity: '0',
      transition: 'opacity 0.12s ease',
      whiteSpace: 'nowrap',
      zIndex: '25',
      boxShadow: '0 10px 26px rgba(0, 0, 0, 0.28)',
    });
    this.tensionPill.innerHTML = `
      <div class="tension-label" style="margin-bottom:4px;">Pulling... 0%</div>
      <div style="width:132px;height:5px;background:rgba(255,255,255,0.18);border-radius:99px;overflow:hidden;">
        <div class="tension-bar" style="width:0%;height:100%;background:#38bdf8;border-radius:99px;"></div>
      </div>
    `;
    this.overlayLayer.appendChild(this.tensionPill);
  }

  // ===========================================================================
  // 4. INTERACTION & PHYSICAL RESISTANCE DRAG ENGINE (Zero Click-to-Skip!)
  // ===========================================================================
  _initInteraction() {
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.isDragging = false;

    this.allMeshes = [];
    this.partsMap.forEach((part) => this.allMeshes.push(...part.meshes));

    const dom = this.renderer.domElement;

    dom.addEventListener('pointerenter', () => {
      this.pointerInside = true;
    });
    dom.addEventListener('pointerleave', () => {
      this.pointerInside = false;
      if (this.activePull) this._cancelActivePull();
    });

    dom.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.isDragging = false;
      this._updateMouseCoords(e);

      if (this.isGuideMode() && this.activeTargets.length > 0 && e.button === 0) {
        const hit = this._raycastOrMagneticTarget(e.clientX, e.clientY);
        if (hit && this.activeTargets.includes(hit.partId)) {
          if (this.activeTool !== this.requiredTool) {
            this.triggerWrongToolFeedback(hit.partId);
            this.onWrongTool(hit.partId);
            return;
          }

          const isScrub = this.activeActionType === 'scrub_each';
          const isReassemble =
            this.activeActionType === 'reassemble_each' ||
            this.activeActionType === 'reassemble_all' ||
            this.activeActionType === 'flip_isolator_on';

          const baseSpec = PART_DRAG_SPEC[hit.partId] || {
            mode: 'pull',
            axis: [0, 1],
            distPx: 120,
            detentAt: 0.48,
            resistance: 0.6,
            hint: 'Drag to move',
          };

          // Project the EXACT per-target 3D world gesture vector into 2D screen space!
          const gSpec = this._getGestureForTarget(hit.partId);
          const projectedAxis = this._projectWorldDirToScreenAxis(hit.partId, gSpec?.dir);

          const spec = isScrub
            ? { mode: 'scrub', distPx: 220, detentAt: 0.9, resistance: 0.25, hint: gSpec?.cue || 'Scrub whole surface' }
            : isReassemble
            ? {
                ...baseSpec,
                axis: projectedAxis || [-baseSpec.axis[0], -baseSpec.axis[1]],
                hint: gSpec?.cue || 'Push back into place',
                isReassemble: true,
              }
            : {
                ...baseSpec,
                axis: projectedAxis || baseSpec.axis,
                hint: gSpec?.cue || baseSpec.hint,
              };

          this.controls.enabled = false;
          const partAnchor = this.partsMap.get(hit.partId)?.labelAnchor.clone() || new THREE.Vector3();
          if (this.partsMap.get(hit.partId)) this.partsMap.get(hit.partId).group.localToWorld(partAnchor);
          const projAnchor = partAnchor.clone().project(this.camera);
          const rect = dom.getBoundingClientRect();
          const anchorScreenX = rect.left + (projAnchor.x * 0.5 + 0.5) * rect.width;
          const anchorScreenY = rect.top + (-projAnchor.y * 0.5 + 0.5) * rect.height;

          this.activePull = {
            partId: hit.partId,
            spec,
            startX: e.clientX,
            startY: e.clientY,
            lastX: e.clientX,
            lastY: e.clientY,
            anchorScreenX,
            anchorScreenY,
            lastAngle: Math.atan2(e.clientY - anchorScreenY, e.clientX - anchorScreenX),
            totalTwistRad: 0,
            holdStartTime: performance.now(),
            lastRatchetBucket: 0,
            crossedDetent: false,
            scrubDist: 0,
            wrongScrubWarn: false,
            progress: 0,
            completed: false,
          };
          this._updateTensionPill(e.clientX - rect.left, e.clientY - rect.top, 0, spec);
        }
      }
    });

    dom.addEventListener('pointermove', (e) => {
      this._updateMouseCoords(e);
      this.pointerInside = true;

      if (this.isGuideMode()) {
        this._updateCursorWorldPos();
      }

      const dx = e.clientX - this.pointerDownPos.x;
      const dy = e.clientY - this.pointerDownPos.y;
      if (Math.hypot(dx, dy) > 5) this.isDragging = true;

      if (this.activePull && !this.activePull.completed) {
        const pull = this.activePull;
        const spec = pull.spec;
        const rect = dom.getBoundingClientRect();

        if (spec.mode === 'scrub') {
          const sdx = e.clientX - pull.lastX;
          const sdy = e.clientY - pull.lastY;
          pull.lastX = e.clientX;
          pull.lastY = e.clientY;

          const gSpec = this._getGestureForTarget(pull.partId);
          const requiresVertical =
            pull.partId === 'evaporator_coil' ||
            (gSpec?.dir && Math.abs(gSpec.dir[1]) > Math.abs(gSpec.dir[0]));

          if (requiresVertical) {
            // Vertical fin grain check: horizontal strokes risk bending aluminum fins!
            if (Math.abs(sdx) > Math.abs(sdy) * 1.4 && Math.abs(sdx) > 3) {
              if (!pull.wrongScrubWarn) this._playTactileCue('thud');
              pull.wrongScrubWarn = true;
              this._updateTensionPill(e.clientX - rect.left, e.clientY - rect.top, pull.progress, spec, '⚠️ Brush VERTICALLY along fins!');
              return;
            }
            pull.wrongScrubWarn = false;
            pull.scrubDist += Math.abs(sdy);
          } else {
            pull.scrubDist += Math.hypot(sdx, sdy);
          }

          // REAL PowerWash-style localized canvas scrubbing! Only cleans the area under the 3D brush!
          if (this.scrubDustAtWorldPoint) {
            const spatialCoverage = this.scrubDustAtWorldPoint(pull.partId, this.cursorWorldPos, 1.05);
            pull.progress = Math.min(1, spatialCoverage / 0.68); // Complete once >= 68% of entire surface is scrubbed!
          } else {
            pull.progress = Math.min(1, pull.scrubDist / spec.distPx);
          }

          // Live brush dust/jelly puffs + soft bristle sound!
          const nowMs = performance.now();
          if (nowMs - this._lastBrushCueTime > 120) {
            this._lastBrushCueTime = nowMs;
            this._playTactileCue('brush');
            this._spawnDustPuff(this.cursorWorldPos, pull.partId === 'nozzle_drain_pan');
          }
          this._updateTensionPill(e.clientX - rect.left, e.clientY - rect.top, pull.progress, spec);
          if (pull.progress >= 0.99) this._completeActivePull();
        } else if (spec.mode === 'unscrew') {
          // Rotary twist around screw head (circular motion OR downward torque drag)
          const curAngle = Math.atan2(e.clientY - pull.anchorScreenY, e.clientX - pull.anchorScreenX);
          let dAngle = curAngle - pull.lastAngle;
          if (dAngle > Math.PI) dAngle -= Math.PI * 2;
          if (dAngle < -Math.PI) dAngle += Math.PI * 2;
          pull.lastAngle = curAngle;
          const distFromCenter = Math.hypot(e.clientX - pull.anchorScreenX, e.clientY - pull.anchorScreenY);
          if (distFromCenter > 8) {
            pull.totalTwistRad += Math.abs(dAngle);
          }
          const linearFallback = Math.max(0, e.clientY - pull.startY) / 190;
          const rotaryProg = pull.totalTwistRad / (Math.PI * 3.2);
          pull.progress = Math.min(1, Math.max(pull.progress, rotaryProg, linearFallback));
          const bucket = Math.floor(pull.progress * 6);
          if (bucket > pull.lastRatchetBucket) {
            pull.lastRatchetBucket = bucket;
            this._playTactileCue('ratchet');
          }
          this._updateTensionPill(e.clientX - rect.left, e.clientY - rect.top, pull.progress, spec);
          if (pull.progress >= 0.90) this._completeActivePull();
        } else {
          // Strict directional projection along true 3D world axis: wrong-direction drags resist & never complete!
          const [ax, ay] = spec.axis;
          const axisLen = Math.hypot(ax, ay) || 1;
          const proj = (dx * ax + dy * ay) / axisLen;
          const effectivePx = Math.max(0, proj);
          const raw = Math.min(1, effectivePx / spec.distPx);

          // Non-linear detent resistance curve (stiff catch before detentAt, breaks free after!)
          let resisted;
          if (raw < spec.detentAt) {
            resisted = raw * (1 - spec.resistance * 0.50);
          } else {
            if (!pull.crossedDetent) {
              pull.crossedDetent = true;
              this._playTactileCue('detent');
            }
            const baseAtDetent = spec.detentAt * (1 - spec.resistance * 0.50);
            const after = (raw - spec.detentAt) / (1 - spec.detentAt);
            resisted = baseAtDetent + (1 - baseAtDetent) * Math.pow(after, 0.7);
          }

          pull.progress = Math.min(1, resisted);
          this._updateTensionPill(e.clientX - rect.left, e.clientY - rect.top, pull.progress, spec);
          if (pull.progress >= 0.85) this._completeActivePull();
        }
        return;
      }

      if (!this.isDragging) {
        this._checkPointerHover();
      }
    });

    dom.addEventListener('pointerup', (e) => {
      const dx = e.clientX - this.pointerDownPos.x;
      const dy = e.clientY - this.pointerDownPos.y;
      const wasTap = Math.hypot(dx, dy) < 6;

      if (this.activePull) {
        const partId = this.activePull.partId;
        this._cancelActivePull();
        if (wasTap) {
          // NEVER lazy click-to-complete — remind user of the exact physical gesture!
          this.onTargetTapHint(partId);
        }
        return;
      }

      if (wasTap) {
        this._handleSceneTap();
      }
    });
  }

  _updateMouseCoords(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  _raycastInteractablePart() {
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersects = this.raycaster.intersectObjects(this.allMeshes, true);
    for (const hit of intersects) {
      if (!hit.object.visible) continue;
      const pid = hit.object.userData?.partId;
      if (!pid) continue;
      const isReassembleTarget =
        (this.activeActionType === 'reassemble_each' || this.activeActionType === 'reassemble_all') &&
        this.activeTargets.includes(pid);
      if (this.isGuideMode() && this.removedParts.has(pid) && !isReassembleTarget) continue;
      return { partId: pid, point: hit.point };
    }
    return null;
  }

  /**
   * Forgiving magnetic proximity grab for small fasteners (screws, caps, isolator switch).
   * Prevents frustrating missed grabs without hurting precision on large parts.
   */
  _raycastOrMagneticTarget(clientX, clientY) {
    const direct = this._raycastInteractablePart();
    if (direct && this.activeTargets.includes(direct.partId)) return direct;

    // Subtle 16px magnetic assist ONLY for tiny fasteners (screws, screw caps, switch) — never large panels!
    const rect = this.renderer.domElement.getBoundingClientRect();
    let best = null;
    let bestDist = 16;

    for (const tid of this.activeTargets) {
      if (!SMALL_FASTENERS.has(tid)) continue;
      const part = this.partsMap.get(tid);
      if (!part) continue;
      const world = part.labelAnchor.clone();
      part.group.localToWorld(world);
      const projected = world.clone().project(this.camera);
      const sx = rect.left + (projected.x * 0.5 + 0.5) * rect.width;
      const sy = rect.top + (-projected.y * 0.5 + 0.5) * rect.height;
      const d = Math.hypot(clientX - sx, clientY - sy);
      if (d < bestDist) {
        bestDist = d;
        best = { partId: tid, point: world };
      }
    }
    return best || direct;
  }

  /**
   * Projects a 3D world motion vector (e.g. [-1, 0, 0] for shifting vanes left)
   * into 2D screen pixel coordinates for the current camera angle.
   */
  _projectWorldDirToScreenAxis(partId, worldDir) {
    if (!worldDir) return null;
    const part = this.partsMap.get(partId);
    if (!part) return null;
    const origin = part.labelAnchor.clone();
    part.group.localToWorld(origin);
    const tip = origin.clone().add(new THREE.Vector3(worldDir[0], worldDir[1], worldDir[2]));

    const p0 = origin.project(this.camera);
    const p1 = tip.project(this.camera);
    // Screen Y is inverted relative to NDC Y!
    const sx = p1.x - p0.x;
    const sy = -(p1.y - p0.y);
    const len = Math.hypot(sx, sy);
    if (len < 0.005) return null;
    return [sx / len, sy / len];
  }

  _checkPointerHover() {
    const hit = this._raycastInteractablePart();
    const pid = hit ? hit.partId : null;
    this._setHoveredPart(pid);
    // In Mission Mode, hide redundant OS arrow cursor so the live 3D tool IS your single crisp cursor!
    if (this.isGuideMode()) {
      this.renderer.domElement.style.cursor = 'none';
    } else {
      this.renderer.domElement.style.cursor = pid ? 'pointer' : 'default';
    }
  }

  _handleSceneTap() {
    const hit = this._raycastInteractablePart();
    if (!hit) {
      if (this.mode === 'exploded') this.selectPart(null);
      return;
    }
    if (this.mode === 'exploded') {
      const part = this.partsMap.get(hit.partId);
      this.selectPart(part?.parentPartId || hit.partId);
    } else {
      // In Mission Mode: tapping a non-target gives guidance, tapping a target shows gesture hint
      if (this.activeTargets.includes(hit.partId)) {
        this.onTargetTapHint(hit.partId);
      } else {
        this.onPartSelect(hit.partId);
      }
    }
  }

  _setHoveredPart(partId) {
    if (this.hoveredPartId === partId) return;
    this.hoveredPartId = partId;
    this.onPartHover(partId);
  }

  _updateCursorWorldPos() {
    // Only seat tool tip onto anchor when directly over a tiny fastener (e.g. Phillips screw head);
    // on large parts (panels, filters, coils) ALWAYS track the real cursor surface point smoothly!
    if (this.isGuideMode() && this.activeTargets.length > 0 && this.activeTool === this.requiredTool) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      const cx = rect.left + (this.mouse.x * 0.5 + 0.5) * rect.width;
      const cy = rect.top + (-this.mouse.y * 0.5 + 0.5) * rect.height;
      const magHit = this._raycastOrMagneticTarget(cx, cy);
      if (magHit && SMALL_FASTENERS.has(magHit.partId) && this.activeTargets.includes(magHit.partId)) {
        const part = this.partsMap.get(magHit.partId);
        if (part) {
          const anchor = part.labelAnchor.clone();
          part.group.localToWorld(anchor);
          this.cursorWorldPos.copy(anchor);
          return;
        }
      }
    }

    const hit = this._raycastInteractablePart();
    if (hit) {
      const camDir = new THREE.Vector3();
      this.camera.getWorldDirection(camDir);
      this.cursorWorldPos.copy(hit.point).addScaledVector(camDir, -0.14);
    } else {
      this.raycaster.setFromCamera(this.mouse, this.camera);
      const planeHit = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.cursorPlane, planeHit)) {
        this.cursorWorldPos.copy(planeHit);
      }
    }
  }

  _updateTensionPill(sx, sy, progress, spec, customWarning = null) {
    if (!this.tensionPill) return;
    const pct = Math.round(progress * 100);
    this.tensionPill.style.left = `${sx}px`;
    this.tensionPill.style.top = `${sy}px`;
    this.tensionPill.style.opacity = '1';

    const labelEl = this.tensionPill.querySelector('.tension-label');
    const barEl = this.tensionPill.querySelector('.tension-bar');
    if (customWarning) {
      labelEl.textContent = customWarning;
      barEl.style.background = '#ef4444';
    } else if (spec.mode === 'scrub') {
      labelEl.textContent = pct < 95 ? `Surface cleaned · ${pct}% (brush whole area)` : 'Spotless!';
      barEl.style.background = pct >= 80 ? '#10b981' : '#38bdf8';
    } else if (spec.mode === 'unscrew') {
      if (spec.isReassemble) {
        labelEl.textContent = pct < 75 ? `Tightening screw · ${pct}%` : `Seated snug! · ${pct}%`;
      } else {
        labelEl.textContent = pct < 55 ? `Tight thread torque · ${pct}%` : `Spinning free · ${pct}%`;
      }
      barEl.style.background = pct < 55 ? '#f59e0b' : '#10b981';
    } else if (progress < spec.detentAt * 0.74) {
      labelEl.textContent = `${spec.hint} · ${pct}%`;
      barEl.style.background = '#f59e0b';
    } else {
      labelEl.textContent = `Past catch! · ${pct}%`;
      barEl.style.background = '#10b981';
    }
    barEl.style.width = `${pct}%`;
  }

  _cancelActivePull() {
    this.activePull = null;
    this.controls.enabled = true;
    if (this.tensionPill) this.tensionPill.style.opacity = '0';
  }

  _completeActivePull() {
    if (!this.activePull || this.activePull.completed) return;
    const partId = this.activePull.partId;
    const mode = this.activePull.spec.mode;
    this.activePull.completed = true;
    this.activePull = null;
    this.controls.enabled = true;
    if (this.tensionPill) this.tensionPill.style.opacity = '0';
    this._playTactileCue(mode === 'flip' ? 'clack' : 'snap');
    this.onTargetComplete(partId);
  }

  _initResizeObserver() {
    this.resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          this.camera.aspect = width / height;
          this.camera.updateProjectionMatrix();
          this.renderer.setSize(width, height);
        }
      }
    });
    this.resizeObserver.observe(this.container);
  }

  isGuideMode() {
    return this.mode === 'mission' || this.mode === 'guide';
  }

  // ===========================================================================
  // 5. PUBLIC API
  // ===========================================================================
  setMode(mode) {
    // Mode Switching + OrbitControls Camera Stability Policy:
    // Exploded View: Left-Drag orbits freely.
    // Mission Mode: Left-Drag is 100% hands-on tools (ZERO disorienting accidental camera spins!); Right-Drag orbits!
    this.mode = mode;
    if (mode === 'exploded') {
      this.controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
      this.controls.mouseButtons.RIGHT = THREE.MOUSE.PAN;
      this.renderer.domElement.style.cursor = 'grab';
      this.targetExplodeFactor = 1.0;
      this.activeTargets = [];
      this.activeGesture = null;
      this.highlightWarningPartId = null;
      this.removedParts.clear();
      this.schematicHighlightIds.clear();
      if (this.setPcbProtected) this.setPcbProtected(false);
      if (this.setIsolatorState) this.setIsolatorState(false);
      this.resetCamera();
    } else if (mode === 'schematic') {
      this.controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
      this.controls.mouseButtons.RIGHT = THREE.MOUSE.PAN;
      this.renderer.domElement.style.cursor = 'grab';
      this.activeTargets = [];
      this.activeGesture = null;
      this.highlightWarningPartId = null;
      this.removedParts.clear();
      this.targetExplodeFactor = 0.0;
      this.setPinsVisible(false);
      this.resetCamera();
    } else {
      this.controls.mouseButtons.LEFT = null;
      this.controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
      this.renderer.domElement.style.cursor = 'none';
      this.pointerInside = false;
      this.targetExplodeFactor = 0.0;
      const workCam = this.cameraProfile === 'embedded' ? EMBEDDED_WORK_CAMERA : MISSION_WORK_CAMERA;
      this.setCameraPreset(workCam.pos, workCam.target);
    }
  }

  setLeaking(flag) {
    this.isLeaking = Boolean(flag);
  }

  focusFixLahPart(partKey, { closeCover = false } = {}) {
    const entry = FIXLAH_PART_MAP[partKey] || null;
    this.schematicPartKey = entry ? partKey : null;
    this.schematicHighlightIds = new Set(entry ? entry.ids : []);
    if (closeCover) {
      this.schematicCoverOpen = false;
    } else if (entry && entry.openCover) {
      this.schematicCoverOpen = true;
    }
    if (this.setIsolatorState) {
      this.setIsolatorState(partKey === 'isolator');
    }
    return entry ? entry.label : 'Mitsubishi Electric Starmex (MSXY-FN/FP)';
  }

  setSchematicCoverOpen(open) {
    this.schematicCoverOpen = Boolean(open);
    return this.schematicCoverOpen;
  }

  setSchematicExploded(exploded) {
    this.targetExplodeFactor = exploded ? 1.0 : 0.0;
    if (exploded) {
      this.schematicCoverOpen = true;
      const cam = this.cameraProfile === 'embedded' ? EMBEDDED_EXPLODED_CAMERA : { pos: this.cameraDefaultPos, target: this.cameraDefaultTarget };
      this.setCameraPreset(cam.pos, cam.target);
    } else {
      this.resetCamera();
    }
    return exploded;
  }

  setExplodeFactor(val) {
    this.targetExplodeFactor = Math.max(0, Math.min(1, val));
  }

  setActiveTool(toolId) {
    this.activeTool = toolId || 'hand';
  }

  _getGestureForTarget(partId) {
    if (this.activeTargetGestures && this.activeTargetGestures[partId]) {
      return this.activeTargetGestures[partId];
    }
    return this.activeGesture;
  }

  applyMissionState({
    removedParts = [],
    cleanedParts = [],
    activeTargets = [],
    gesture = null,
    targetGestures = null,
    requiredTool = 'hand',
    actionType = null,
    highlightWarningPartId = null,
    pcbProtected = false,
    isolatorOff = false,
    isLeaking = false,
    cameraPreset = null,
  } = {}) {
    this.removedParts = new Set(removedParts);
    this.cleanedParts = new Set(cleanedParts);
    this.activeTargets = [...activeTargets];
    this.activeGesture = gesture;
    this.activeTargetGestures = targetGestures;
    this.requiredTool = requiredTool;
    this.activeActionType = actionType;
    this.highlightWarningPartId = highlightWarningPartId;
    this.isolatorOff = isolatorOff;
    this.isLeaking = !!isLeaking;

    if (this.setPcbProtected) this.setPcbProtected(pcbProtected);
    if (this.setIsolatorState) this.setIsolatorState(isolatorOff);

    if (this.setDirtLevel) {
      ['evaporator_coil', 'line_flow_fan', 'nozzle_drain_pan', 'filter_left', 'filter_right', 'enzyme_filter'].forEach(
        (pid) => {
          this.setDirtLevel(pid, this.cleanedParts.has(pid) ? 0.0 : 1.0);
        }
      );
    }

    // Never yank the camera automatically from step to step! User stays in calm fixed Work View
    // (can freely Right-Drag / Scroll to inspect closer, and Reset returns to Work View).
  }

  playDemoToolAction(toolId, targetPartId) {
    const toolObj = this.toolModels[toolId];
    if (!toolObj) return;
    const part = this.partsMap.get(targetPartId);
    const worldPos = new THREE.Vector3(0, 0, 1.0);
    if (part) part.group.localToWorld(worldPos.copy(part.labelAnchor));
    Object.values(this.toolModels).forEach((m) => (m.visible = false));
    toolObj.visible = true;
    this.activeToolAnim = { toolId, toolObj, targetPos: worldPos, startTime: performance.now(), duration: 760 };
  }

  triggerWrongToolFeedback(partId) {
    if (!partId) return;
    this._playTactileCue('thud');
    this.wrongToolShake.set(partId, { startTime: performance.now(), duration: 360 });
  }

  selectPart(partId) {
    this.selectedPartId = partId;
    this.onPartSelect(partId);
  }

  setCameraPreset(pos, target) {
    const p = Array.isArray(pos) ? new THREE.Vector3(...pos) : pos;
    const t = Array.isArray(target) ? new THREE.Vector3(...target) : target;
    this.camTargetPos.copy(p);
    this.camTargetLookAt.copy(t);
    this.isCameraTransitioning = true;
  }

  resetCamera() {
    if (this.isGuideMode()) {
      const workCam = this.cameraProfile === 'embedded' ? EMBEDDED_WORK_CAMERA : MISSION_WORK_CAMERA;
      this.setCameraPreset(workCam.pos, workCam.target);
    } else if (this.mode === 'schematic') {
      const cam = this.targetExplodeFactor > 0.5 ? EMBEDDED_EXPLODED_CAMERA : EMBEDDED_SCHEMATIC_CAMERA;
      this.setCameraPreset(cam.pos, cam.target);
    } else {
      this.setCameraPreset(this.cameraDefaultPos, this.cameraDefaultTarget);
    }
  }

  setXrayMode(enabled) {
    this.xrayMode = !!enabled;
  }

  setPinsVisible(visible) {
    this.pinsVisible = !!visible;
    if (this.overlayLayer) this.overlayLayer.style.display = this.pinsVisible ? 'block' : 'none';
  }

  // ===========================================================================
  // 6. ANIMATION LOOP & MULTI-STAGE KINEMATICS
  // ===========================================================================
  _animate(time) {
    this._animFrameId = requestAnimationFrame(this._animate);
    const delta = Math.min((time - this._lastTime) / 1000, 0.25);
    this._lastTime = time;

    // Frame-rate-independent exponential smoothing (consistent from 3 FPS to 120 FPS!)
    const kExplode = 1 - Math.exp(-7.5 * delta);
    const kCam = 1 - Math.exp(-6.5 * delta);

    this.explodeFactor += (this.targetExplodeFactor - this.explodeFactor) * kExplode;

    if (this.isCameraTransitioning) {
      this.camera.position.lerp(this.camTargetPos, kCam);
      this.controls.target.lerp(this.camTargetLookAt, kCam);
      if (
        this.camera.position.distanceTo(this.camTargetPos) < 0.02 &&
        this.controls.target.distanceTo(this.camTargetLookAt) < 0.02
      ) {
        this.camera.position.copy(this.camTargetPos);
        this.controls.target.copy(this.camTargetLookAt);
        this.isCameraTransitioning = false;
      }
    }

    this.controls.update();

    if (this.blowerRotor && (!this.isolatorOff || this.mode === 'exploded')) {
      this.blowerRotor.rotation.x += delta * 1.4;
    }

    // Hold-to-ratchet unscrewing (great for trackpads: holding on screw head smoothly ratchets out!)
    if (this.activePull && !this.activePull.completed && this.activePull.spec.mode === 'unscrew') {
      const heldMs = time - this.activePull.holdStartTime;
      if (heldMs > 180) {
        this.activePull.progress = Math.min(1, this.activePull.progress + delta * 0.78);
        const rect = this.renderer.domElement.getBoundingClientRect();
        this._updateTensionPill(
          this.activePull.lastX - rect.left,
          this.activePull.lastY - rect.top,
          this.activePull.progress,
          this.activePull.spec
        );
        if (this.activePull.progress >= 0.90) {
          this._completeActivePull();
        }
      }
    }

    this._updateParts(time, delta);
    this._updateToolRig(time, delta);
    this._updateDustParticles(delta);
    this._updateWaterDrips(delta);
    this._updateGuideArrows(time);
    if (this.pinsVisible) this._updatePinsAndTooltips();

    this.renderer.render(this.scene, this.camera);
  }

  _updateToolRig(time, delta = 0.016) {
    if (this.activeToolAnim) {
      const { toolId, toolObj, targetPos, startTime, duration } = this.activeToolAnim;
      const t = Math.min(1, (time - startTime) / duration);
      if (t >= 1) {
        this.activeToolAnim = null;
      } else {
        if (toolId === 'screwdriver') {
          toolObj.position.set(targetPos.x, targetPos.y, targetPos.z + 0.08 + t * 0.75);
          toolObj.rotation.set(0, 0, t * Math.PI * 8);
        } else if (toolId === 'brush') {
          const sweep = Math.sin(t * Math.PI * 4) * 1.25;
          toolObj.position.set(targetPos.x + sweep, targetPos.y, targetPos.z + 0.16);
          toolObj.rotation.set(-0.24, sweep * 0.12, 0);
        } else {
          const ease = Math.sin(t * Math.PI);
          toolObj.position.set(targetPos.x - ease * 0.2, targetPos.y + ease * 0.2, targetPos.z + 0.22);
          toolObj.rotation.set(-0.22 * ease, 0.12, 0);
        }
        return;
      }
    }

    const showLiveTool = this.isGuideMode() && (this.pointerInside || this.activePull);
    Object.entries(this.toolModels).forEach(([id, obj]) => {
      const wasVisible = obj.visible;
      const shouldShow = showLiveTool && id === this.activeTool;
      obj.visible = shouldShow;
      if (!shouldShow) return;

      // Snap cleanly to cursor on first appearance so tool never flies across from (0,0,0)!
      if (!wasVisible) {
        obj.position.copy(this.cursorWorldPos);
      } else {
        const kTool = 1 - Math.exp(-28 * delta);
        obj.position.lerp(this.cursorWorldPos, kTool);
      }

      if (this.activePull) {
        const p = this.activePull.progress;
        const spec = this.activePull.spec;
        const inRes = p > 0.05 && p < (spec.detentAt || 0.5) + 0.14;
        const tremor = inRes ? Math.sin(time * 0.075) * 0.022 * (spec.resistance || 0.6) : 0;
        if (id === 'screwdriver') {
          obj.position.x += tremor;
          obj.rotation.set(-0.08, 0.16, p * Math.PI * 10);
        } else if (id === 'brush') {
          obj.rotation.set(-0.56 + Math.sin(time * 0.028) * 0.12, -0.52, 0.22);
        } else if (id === 'hand') {
          obj.position.x += tremor;
          obj.rotation.set(-0.52 - p * 0.20, -0.54, 0.22);
        } else {
          obj.rotation.set(-0.22, -0.35, 0.12);
        }
      } else {
        // Natural ergonomic AAA first-person approach angles (reaching from bottom-right!)
        if (id === 'screwdriver') obj.rotation.set(-0.14, -0.26, 0);
        else if (id === 'brush') obj.rotation.set(-0.58, -0.54, 0.24);
        else if (id === 'hand') obj.rotation.set(-0.54, -0.58, 0.24);
        else obj.rotation.set(-0.24, -0.38, 0.12);
      }
    });
  }

  _updateParts(time, delta = 0.016) {
    const pulseCyan = Math.sin(time * 0.0055) * 0.5 + 0.5;
    const pulseAmber = Math.sin(time * 0.008) * 0.5 + 0.5;
    const kPart = 1 - Math.exp(-10.0 * delta);
    const kPull = 1 - Math.exp(-20.0 * delta);
    const kFade = 1 - Math.exp(-12.0 * delta);

    this.partsMap.forEach((part, partId) => {
      const { group, assembledPos, assembledRot, explodedPos, explodedRot, meshes, parentPartId } = part;

      const isReassembleTarget =
        (this.activeActionType === 'reassemble_each' || this.activeActionType === 'reassemble_all') &&
        this.activeTargets.includes(partId);

      const isActivelyPulled =
        this.activePull && this.activePull.partId === partId && this.activePull.spec.mode !== 'scrub';

      let p = this.removeProgress.get(partId) ?? 0.0;
      if (isActivelyPulled) {
        const desired = this.activePull.spec.isReassemble ? 0.55 * (1 - this.activePull.progress) : this.activePull.progress;
        p += (desired - p) * kPull;
      } else if (isReassembleTarget && this.removedParts.has(partId)) {
        p += (0.55 - p) * kPart;
      } else {
        const targetProg = this.isGuideMode() && this.removedParts.has(partId) ? 1.0 : 0.0;
        p += (targetProg - p) * kPart;
      }
      this.removeProgress.set(partId, p);

      const targetPos = new THREE.Vector3();
      const targetRot = new THREE.Euler();
      let targetOpacity = 1.0;

      if (this.mode === 'exploded') {
        targetPos.lerpVectors(assembledPos, explodedPos, this.explodeFactor);
        targetRot.x = assembledRot.x + (explodedRot.x - assembledRot.x) * this.explodeFactor;
        targetRot.y = assembledRot.y + (explodedRot.y - assembledRot.y) * this.explodeFactor;
        targetRot.z = assembledRot.z + (explodedRot.z - assembledRot.z) * this.explodeFactor;
        if (this.xrayMode && (partId === 'front_casing' || partId === 'front_panel')) {
          targetOpacity = 0.16;
        }
      } else if (this.mode === 'schematic') {
        if (this.explodeFactor > 0.01) {
          targetPos.lerpVectors(assembledPos, explodedPos, this.explodeFactor);
          targetRot.x = assembledRot.x + (explodedRot.x - assembledRot.x) * this.explodeFactor;
          targetRot.y = assembledRot.y + (explodedRot.y - assembledRot.y) * this.explodeFactor;
          targetRot.z = assembledRot.z + (explodedRot.z - assembledRot.z) * this.explodeFactor;
        } else {
          targetPos.copy(assembledPos);
          targetRot.copy(assembledRot);
          if (partId === 'front_panel' && this.schematicCoverOpen) {
            targetRot.x = assembledRot.x - 1.18;
          } else if (
            (partId === 'filter_left' || partId === 'filter_right' || partId === 'enzyme_filter') &&
            this.schematicPartKey === 'filters'
          ) {
            targetPos.y -= 0.72;
            targetPos.z += 1.05;
            targetRot.x += 0.22;
          } else if (partId === 'horizontal_vanes' && this.schematicPartKey === 'louver') {
            targetRot.x = assembledRot.x + 0.65;
          }
        }
        if (this.xrayMode && (partId === 'front_casing' || partId === 'front_panel')) {
          targetOpacity = 0.18;
        }
      } else {
        targetPos.copy(assembledPos);
        targetRot.copy(assembledRot);

        if (p > 0.001) {
          if (partId === 'front_panel') {
            if (p <= 0.5) {
              targetRot.x = assembledRot.x - 1.18 * (p / 0.5);
            } else {
              const t = (p - 0.5) / 0.5;
              targetRot.x = assembledRot.x - 1.18;
              targetPos.y += 0.45 * t;
              targetPos.z += 2.2 * t;
              targetOpacity = isReassembleTarget ? 0.72 : Math.max(0, 1.0 - t);
            }
          } else if (partId === 'filter_left' || partId === 'filter_right' || partId === 'enzyme_filter') {
            targetPos.y -= 1.15 * p;
            targetPos.z += 1.65 * p;
            targetRot.x += 0.28 * p;
            targetOpacity = isReassembleTarget ? 0.78 : Math.max(0, 1.0 - Math.max(0, (p - 0.45) / 0.55));
          } else if (partId === 'horizontal_vanes') {
            if (p <= 0.30) {
              targetRot.x = assembledRot.x + 0.72 * (p / 0.30);
            } else if (p <= 0.65) {
              const t = (p - 0.30) / 0.35;
              targetRot.x = assembledRot.x + 0.72;
              targetPos.x -= 0.52 * t; // Lateral shift left off right-side stepping motor pin!
            } else {
              const t = (p - 0.65) / 0.35;
              targetRot.x = assembledRot.x + 0.72;
              targetRot.y = -0.22 * t;
              targetPos.x -= 0.52;
              targetPos.y -= 0.55 * t;
              targetPos.z += 1.55 * t;
              targetOpacity = isReassembleTarget ? 0.78 : Math.max(0, 1.0 - t);
            }
          } else if (partId.startsWith('screw_cap_')) {
            // Hinged screw cap flips open upward and stays visible at top hinge or fades cleanly!
            targetRot.x = assembledRot.x - 1.65 * p;
            targetPos.y += 0.14 * p;
            targetPos.z += 0.10 * p;
            targetOpacity = Math.max(0, 1.0 - Math.max(0, (p - 0.65) / 0.35));
          } else if (partId.startsWith('screw_')) {
            // Individual threaded Phillips screw spins 4 full revolutions around its own axis while backing out!
            targetPos.z += 1.25 * p;
            targetRot.z = p * Math.PI * 8;
            targetOpacity = Math.max(0, 1.0 - Math.max(0, (p - 0.45) / 0.55));
          } else if (partId === 'front_casing') {
            if (p <= 0.35) {
              targetRot.x = assembledRot.x - 0.18 * (p / 0.35);
            } else {
              const t = (p - 0.35) / 0.65;
              targetRot.x = assembledRot.x - 0.18;
              targetPos.y += 0.48 * t;
              targetPos.z += 2.6 * t;
              targetOpacity = isReassembleTarget ? 0.68 : Math.max(0, 1.0 - t);
            }
          } else if (partId === 'nozzle_drain_pan') {
            targetPos.y -= 0.55 * p;
            targetPos.z += 1.8 * p;
            targetRot.x += 0.22 * p;
            targetOpacity = Math.max(0, 1.0 - Math.max(0, (p - 0.5) / 0.5));
          }
        } else if (this.xrayMode && (partId === 'front_casing' || partId === 'front_panel')) {
          targetOpacity = 0.22;
        }
      }

      // Wrong-tool shake + tactile pull micro-tremor
      let shakeX = 0;
      let isShaking = false;
      const shake = this.wrongToolShake.get(partId);
      if (shake) {
        const elapsed = time - shake.startTime;
        if (elapsed < shake.duration) {
          isShaking = true;
          shakeX = Math.sin((elapsed / shake.duration) * Math.PI * 8) * 0.14 * (1 - elapsed / shake.duration);
        } else {
          this.wrongToolShake.delete(partId);
        }
      } else if (isActivelyPulled) {
        const spec = this.activePull.spec;
        if (this.activePull.progress > 0.05 && this.activePull.progress < spec.detentAt) {
          shakeX = Math.sin(time * 0.08) * 0.015 * spec.resistance;
        }
      }

      group.position.lerp(targetPos, kPart);
      group.position.x += shakeX;
      group.rotation.x += (targetRot.x - group.rotation.x) * kPart;
      group.rotation.y += (targetRot.y - group.rotation.y) * kPart;
      group.rotation.z += (targetRot.z - group.rotation.z) * kPart;

      const isSelected = this.mode === 'exploded' && (this.selectedPartId === partId || this.selectedPartId === parentPartId);
      const isHovered = this.hoveredPartId === partId;
      const isTarget =
        (this.isGuideMode() && this.activeTargets.includes(partId)) ||
        (this.mode === 'schematic' && this.schematicHighlightIds.has(partId));
      const isWarning = this.isGuideMode() && this.highlightWarningPartId === partId;

      for (const mesh of meshes) {
        const mat = mesh.material;
        if (!mat) continue;

        const origOpacity = mesh.userData.origOpacity ?? 1.0;
        if (mesh.userData.origClearcoat === undefined && 'clearcoat' in mat) {
          mesh.userData.origClearcoat = mat.clearcoat;
        }
        const finalTarget = origOpacity * targetOpacity;
        mat.opacity += (finalTarget - (mat.opacity ?? 1.0)) * kFade;
        const isGhosted = mat.opacity < 0.95;
        const wantTransparent = isGhosted || mesh.userData.origTransparent;
        if (mat.transparent !== wantTransparent) {
          mat.transparent = wantTransparent;
          mat.needsUpdate = true;
        }
        if ('clearcoat' in mat) {
          mat.clearcoat = isGhosted ? 0.0 : (mesh.userData.origClearcoat ?? 0.38);
        }
        mat.depthWrite = !isGhosted && !mesh.userData.origTransparent;
        mesh.visible = mat.opacity > 0.02;

        // SAFE emissive check — NEVER attach .emissive to MeshBasicMaterial!
        if (!mat.emissive) continue;

        if (isShaking) {
          mat.emissive.setHex(0xef4444);
          mat.emissiveIntensity = 0.4;
        } else if (isWarning) {
          mat.emissive.setHex(0xf59e0b);
          mat.emissiveIntensity = 0.08 + pulseAmber * 0.18;
        } else if (isTarget) {
          mat.emissive.setHex(0x06b6d4);
          mat.emissiveIntensity = 0.06 + pulseCyan * 0.15;
        } else if (isSelected) {
          mat.emissive.setHex(0x38bdf8);
          mat.emissiveIntensity = 0.07;
        } else if (isHovered) {
          mat.emissive.setHex(0x38bdf8);
          mat.emissiveIntensity = 0.05;
        } else if (mesh.userData.origEmissive) {
          mat.emissive.copy(mesh.userData.origEmissive);
          mat.emissiveIntensity = mesh.userData.origEmissiveIntensity;
        } else {
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }
      }
    });
  }

  // ===========================================================================
  // 7. NUMBERED PINS & SINGLE HOVER CARD
  // ===========================================================================
  _updatePinsAndTooltips() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    const halfW = width / 2;
    const halfH = height / 2;
    const tempV = new THREE.Vector3();
    const camDir = new THREE.Vector3();
    this.camera.getWorldDirection(camDir);

    this.pinElements.forEach(({ btn, partId }, metaId) => {
      if (this.mode !== 'exploded') {
        btn.style.opacity = '0';
        btn.style.pointerEvents = 'none';
        return;
      }

      const part = this.partsMap.get(partId);
      if (!part) return;
      part.group.localToWorld(tempV.copy(part.labelAnchor));
      const toAnchor = tempV.clone().sub(this.camera.position).normalize();
      if (camDir.dot(toAnchor) <= 0.1) {
        btn.style.opacity = '0';
        btn.style.pointerEvents = 'none';
        return;
      }

      tempV.project(this.camera);
      if (tempV.x < -1.05 || tempV.x > 1.05 || tempV.y < -1.05 || tempV.y > 1.05) {
        btn.style.opacity = '0';
        btn.style.pointerEvents = 'none';
        return;
      }

      const sx = tempV.x * halfW + halfW;
      const sy = -tempV.y * halfH + halfH;
      btn.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%)`;
      btn.style.opacity = '1';
      btn.style.pointerEvents = 'auto';
      btn.classList.toggle('is-selected', this.selectedPartId === metaId);
    });

    // Single Hover Tooltip Card
    if (this.hoveredPartId && !this.activePull) {
      const part = this.partsMap.get(this.hoveredPartId);
      if (part) {
        part.group.localToWorld(tempV.copy(part.labelAnchor));
        tempV.project(this.camera);
        const sx = tempV.x * halfW + halfW;
        const sy = -tempV.y * halfH + halfH;
        const meta = this.partsMetadata.find((m) => m.id === (part.parentPartId || this.hoveredPartId));

        this.hoverCard.querySelector('.hover-card-title').textContent =
          this.hoveredPartId === 'isolator_switch'
            ? '20A HDB Isolator Switch'
            : meta?.shortName || this.hoveredPartId.replace(/_/g, ' ');
        this.hoverCard.querySelector('.hover-card-subtitle').textContent =
          this.isGuideMode() && this.activeTargets.includes(this.hoveredPartId)
            ? this.activeGesture?.cue || 'Hold & drag'
            : meta?.diyLevel || 'Component';

        this.hoverCard.style.left = `${sx}px`;
        this.hoverCard.style.top = `${sy}px`;
        this.hoverCard.style.opacity = '1';
      }
    } else {
      this.hoverCard.style.opacity = '0';
    }
  }

  dispose() {
    if (this._animFrameId) cancelAnimationFrame(this._animFrameId);
    if (this.resizeObserver) this.resizeObserver.disconnect();
    if (this.controls) this.controls.dispose();
    if (this.overlayLayer?.parentNode) this.overlayLayer.parentNode.removeChild(this.overlayLayer);
    if (this.renderer) this.renderer.dispose();
  }
}
