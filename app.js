import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const container = document.getElementById('canvas-container');

// Scene, Camera, Renderer
const scene = new THREE.Scene();
scene.background = new THREE.Color('#a8d8f0');
scene.fog = new THREE.FogExp2('#b5dff4', 0.0085);

const camera = new THREE.PerspectiveCamera(
  50,
  window.innerWidth / window.innerHeight,
  0.1,
  400
);
camera.position.set(0, 18, 42);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI * 0.47;
controls.minDistance = 6;
controls.maxDistance = 85;
controls.target.set(0, 2.5, 0);

// Lighting: Peaceful coastal sunlight
const hemiLight = new THREE.HemisphereLight('#dff4ff', '#d6c29f', 0.85);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#fff5e0', 1.8);
sunLight.position.set(32, 42, 24);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 130;
const d = 45;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// 1. Blue Ocean Water with gentle animated waves
const oceanGeo = new THREE.PlaneGeometry(240, 240, 96, 96);
oceanGeo.rotateX(-Math.PI / 2);
const oceanPos = oceanGeo.attributes.position;
const oceanBaseY = new Float32Array(oceanPos.count);
for (let i = 0; i < oceanPos.count; i++) {
  oceanBaseY[i] = oceanPos.getY(i);
}

const oceanMat = new THREE.MeshStandardMaterial({
  color: '#0e7490',
  roughness: 0.18,
  metalness: 0.35,
  transparent: true,
  opacity: 0.88,
  flatShading: false
});
const ocean = new THREE.Mesh(oceanGeo, oceanMat);
ocean.position.y = 0;
ocean.receiveShadow = true;
scene.add(ocean);

// 2. Sheltered Sandy Shore & Coastal Cove Terrain
function getTerrainHeight(x, z) {
  // Sheltered cove: higher sandy/rocky banks on left, right, and back; open ocean in front (+z)
  const coveCurve = Math.exp(-Math.pow(x / 22, 2)) * 10;
  const backSlope = Math.max(0, (-z + 4 - coveCurve) * 0.22);

  // Two rocky headlands separated by small chasms
  const westHeadland = Math.exp(-Math.pow((x + 15) / 7.5, 2) - Math.pow((z - 2) / 9, 2)) * 5.2;
  const eastHeadland = Math.exp(-Math.pow((x - 15) / 7.5, 2) - Math.pow((z - 2) / 9, 2)) * 5.2;

  // Small chasms cutting through the headlands
  const chasmWest = Math.exp(-Math.pow((x + 8.5) / 1.8, 2) - Math.pow((z - 1) / 8, 2)) * 3.4;
  const chasmEast = Math.exp(-Math.pow((x - 8.5) / 1.8, 2) - Math.pow((z - 1) / 8, 2)) * 3.4;
  const centerChannel = Math.exp(-Math.pow(x / 3.2, 2) - Math.pow((z - 2) / 12, 2)) * 2.2;

  const gentleRipple =
    Math.sin(x * 0.25) * Math.cos(z * 0.25) * 0.25 +
    Math.sin(x * 0.6 + z * 0.4) * 0.1;

  return -1.4 + backSlope + westHeadland + eastHeadland - chasmWest - chasmEast - centerChannel + gentleRipple;
}

const terrainGeo = new THREE.PlaneGeometry(110, 90, 140, 120);
terrainGeo.rotateX(-Math.PI / 2);
const posAttr = terrainGeo.attributes.position;
const colors = [];

const sandWet = new THREE.Color('#c2a378');
const sandDry = new THREE.Color('#e6cfa8');
const rockTint = new THREE.Color('#7c858e');

for (let i = 0; i < posAttr.count; i++) {
  const x = posAttr.getX(i);
  const z = posAttr.getZ(i);
  const y = getTerrainHeight(x, z);
  posAttr.setY(i, y);

  const c = new THREE.Color();
  if (y < 0.35) {
    c.copy(sandWet);
  } else if (y < 2.2) {
    c.lerpColors(sandWet, sandDry, (y - 0.35) / 1.85);
  } else {
    c.lerpColors(sandDry, rockTint, Math.min(1, (y - 2.2) / 2.8));
  }
  colors.push(c.r, c.g, c.b);
}
terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
terrainGeo.computeVertexNormals();

const terrainMat = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.9,
  metalness: 0.04
});
const terrain = new THREE.Mesh(terrainGeo, terrainMat);
terrain.receiveShadow = true;
terrain.castShadow = true;
scene.add(terrain);

// 3. Rocky Tidepools & Coastal Boulders
const rockMat = new THREE.MeshStandardMaterial({
  color: '#64748b',
  roughness: 0.85,
  metalness: 0.08,
  flatShading: true
});

function addRock(x, z, scaleX, scaleY, scaleZ, rotY = 0) {
  const geo = new THREE.DodecahedronGeometry(1, 1);
  const mesh = new THREE.Mesh(geo, rockMat);
  const y = getTerrainHeight(x, z);
  mesh.position.set(x, y + scaleY * 0.35, z);
  mesh.scale.set(scaleX, scaleY, scaleZ);
  mesh.rotation.set(rotY * 0.3, rotY, rotY * 0.2);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
}

// Scatter coastal rocks around headlands, chasms, and tidepool shelves
const rockClusters = [
  [-11.5, 4.5, 1.4, 0.9, 1.2, 0.4],
  [-10.2, 6.2, 1.1, 0.7, 1.0, 1.1],
  [-12.8, 6.8, 1.6, 1.0, 1.3, 2.0],
  [-6.2, 5.5, 1.3, 0.8, 1.1, 0.7],
  [-5.0, 7.2, 0.9, 0.6, 0.9, 1.6],
  [11.5, 4.5, 1.5, 0.9, 1.3, 0.9],
  [10.0, 6.4, 1.0, 0.65, 1.1, 2.2],
  [13.0, 6.5, 1.7, 1.1, 1.4, 0.3],
  [6.4, 5.8, 1.2, 0.75, 1.0, 1.4],
  [4.8, 7.4, 0.85, 0.55, 0.9, 0.5],
  [-18.5, -2.0, 2.2, 1.5, 1.8, 0.8],
  [18.5, -2.0, 2.3, 1.6, 1.9, 1.9],
  [-2.5, -6.5, 1.5, 0.9, 1.2, 1.2],
  [3.0, -7.0, 1.4, 0.85, 1.3, 2.5],
  [0.0, -4.2, 1.8, 1.4, 1.6, 0.9]
];
rockClusters.forEach((r) => addRock(...r));

// Calm reflective tidepool discs nestled near the rocky shelves
const tidepoolMat = new THREE.MeshStandardMaterial({
  color: '#0284c7',
  roughness: 0.08,
  metalness: 0.55,
  transparent: true,
  opacity: 0.85
});

function addTidepool(x, z, radius) {
  const poolGeo = new THREE.CircleGeometry(radius, 28);
  poolGeo.rotateX(-Math.PI / 2);
  const pool = new THREE.Mesh(poolGeo, tidepoolMat);
  const y = Math.max(0.15, getTerrainHeight(x, z) + 0.06);
  pool.position.set(x, y, z);
  pool.receiveShadow = true;
  scene.add(pool);
}

addTidepool(-11.2, 5.8, 1.5);
addTidepool(-5.8, 6.5, 1.2);
addTidepool(11.0, 5.8, 1.45);
addTidepool(5.6, 6.6, 1.15);

// 4. Two Theodolite Instruments on West & East Headlands
function createTheodolite(x, z, labelColor) {
  const group = new THREE.Group();
  const groundY = getTerrainHeight(x, z);
  group.position.set(x, groundY, z);

  const metalMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.35,
    metalness: 0.75
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#d97706',
    roughness: 0.28,
    metalness: 0.82
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: labelColor,
    emissiveIntensity: 0.65,
    roughness: 0.1,
    metalness: 0.9
  });

  // Tripod legs
  const legGeo = new THREE.CylinderGeometry(0.05, 0.04, 1.9, 10);
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3;
    const leg = new THREE.Mesh(legGeo, metalMat);
    leg.position.set(Math.cos(angle) * 0.42, 0.85, Math.sin(angle) * 0.42);
    leg.rotation.z = Math.cos(angle) * 0.28;
    leg.rotation.x = -Math.sin(angle) * 0.28;
    leg.castShadow = true;
    group.add(leg);
  }

  // Leveling base plate
  const basePlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 0.14, 18),
    brassMat
  );
  basePlate.position.y = 1.72;
  basePlate.castShadow = true;
  group.add(basePlate);

  // Azimuth rotating yoke
  const azimuthPivot = new THREE.Group();
  azimuthPivot.position.y = 1.82;
  group.add(azimuthPivot);

  const yokeBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.26, 0.16, 16),
    metalMat
  );
  azimuthPivot.add(yokeBase);

  const pillarGeo = new THREE.BoxGeometry(0.1, 0.55, 0.14);
  const leftPillar = new THREE.Mesh(pillarGeo, brassMat);
  leftPillar.position.set(-0.2, 0.3, 0);
  azimuthPivot.add(leftPillar);

  const rightPillar = new THREE.Mesh(pillarGeo, brassMat);
  rightPillar.position.set(0.2, 0.3, 0);
  azimuthPivot.add(rightPillar);

  // Elevation tilting transit scope
  const elevationPivot = new THREE.Group();
  elevationPivot.position.y = 0.5;
  azimuthPivot.add(elevationPivot);

  const scopeTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.95, 18),
    metalMat
  );
  scopeTube.rotation.x = Math.PI / 2;
  scopeTube.castShadow = true;
  elevationPivot.add(scopeTube);

  const objectiveLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.08, 18),
    lensMat
  );
  objectiveLens.rotation.x = Math.PI / 2;
  objectiveLens.position.z = 0.48;
  elevationPivot.add(objectiveLens);

  // Laser beam mesh extending forward (+z in local scope space)
  const beamLength = 45;
  const beamGeo = new THREE.CylinderGeometry(0.035, 0.035, beamLength, 12);
  beamGeo.rotateX(Math.PI / 2);
  beamGeo.translate(0, 0, beamLength / 2 + 0.5);
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#22d3ee',
    transparent: true,
    opacity: 0.78
  });
  const laserBeam = new THREE.Mesh(beamGeo, beamMat);
  elevationPivot.add(laserBeam);

  // Selection highlight ring around the tripod base
  const ringGeo = new THREE.RingGeometry(0.95, 1.22, 36);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85
  });
  const selectionRing = new THREE.Mesh(ringGeo, ringMat);
  selectionRing.position.y = 0.08;
  group.add(selectionRing);

  // 3D directional indicators (left/right rotation chevrons around yoke)
  const coneGeo = new THREE.ConeGeometry(0.11, 0.28, 8);
  const leftArrowMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.2 });
  const rightArrowMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.2 });

  const leftArrow = new THREE.Mesh(coneGeo, leftArrowMat);
  leftArrow.position.set(-0.55, 0.25, 0.2);
  leftArrow.rotation.z = Math.PI / 2;
  azimuthPivot.add(leftArrow);

  const rightArrow = new THREE.Mesh(coneGeo, rightArrowMat);
  rightArrow.position.set(0.55, 0.25, 0.2);
  rightArrow.rotation.z = -Math.PI / 2;
  azimuthPivot.add(rightArrow);

  scene.add(group);
  return {
    group,
    azimuthPivot,
    elevationPivot,
    laserBeam,
    beamMat,
    selectionRing,
    ringMat,
    leftArrowMat,
    rightArrowMat
  };
}

const theoA = createTheodolite(-19.5, 2.5, '#0ea5e9');
const theoB = createTheodolite(19.5, 2.5, '#06b6d4');
const theoC = createTheodolite(0, -10.5, '#a855f7');
const theoD = createTheodolite(-10.5, -7.5, '#ec4899');
const theoE = createTheodolite(10.5, -7.5, '#f59e0b');

// Phase 13 & 25: Separate coastal tidepool platforms for nodes C, D, E
function createPlatform(x, z) {
  const plat = new THREE.Mesh(
    new THREE.CylinderGeometry(2.8, 3.4, 1.1, 24),
    new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.85, metalness: 0.1 })
  );
  plat.position.set(x, getTerrainHeight(x, z) - 0.45, z);
  plat.receiveShadow = true;
  plat.castShadow = true;
  scene.add(plat);
}
createPlatform(0, -10.5);
createPlatform(-10.5, -7.5);
createPlatform(10.5, -7.5);

// Phase 4: Glowing sightline guide beam connecting Theodolite A and B when aligned
const spanDist = theoA.group.position.distanceTo(theoB.group.position);
const guideGeo = new THREE.CylinderGeometry(0.08, 0.08, spanDist, 16);
guideGeo.rotateZ(Math.PI / 2);
const guideMat = new THREE.MeshBasicMaterial({
  color: '#34d399',
  transparent: true,
  opacity: 0.0
});
const sightlineGuide = new THREE.Mesh(guideGeo, guideMat);
const midY = (theoA.group.position.y + theoB.group.position.y) * 0.5 + 2.32;
sightlineGuide.position.set(0, midY, 1.5);
sightlineGuide.visible = false;
scene.add(sightlineGuide);

// Phase 5: Straight glowing laser bridge across the chasm
const laserBridgeGroup = new THREE.Group();
const bridgeDeckGeo = new THREE.BoxGeometry(spanDist, 0.14, 1.8);
const bridgeDeckMat = new THREE.MeshBasicMaterial({
  color: '#34d399',
  transparent: true,
  opacity: 0.45
});
const bridgeDeck = new THREE.Mesh(bridgeDeckGeo, bridgeDeckMat);
laserBridgeGroup.add(bridgeDeck);

const railGeo = new THREE.CylinderGeometry(0.05, 0.05, spanDist, 12);
railGeo.rotateZ(Math.PI / 2);
const railMat = new THREE.MeshBasicMaterial({ color: '#6ee7b7' });
const leftRail = new THREE.Mesh(railGeo, railMat);
leftRail.position.set(0, 0.14, 0.9);
const rightRail = new THREE.Mesh(railGeo, railMat);
rightRail.position.set(0, 0.14, -0.9);
laserBridgeGroup.add(leftRail, rightRail);

laserBridgeGroup.position.set(0, midY - 0.12, 1.5);
laserBridgeGroup.visible = false;
scene.add(laserBridgeGroup);

// Phase 8: Slow-moving receding moon-tide eddy in the tidepool
const eddyGroup = new THREE.Group();
const eddyOuterGeo = new THREE.RingGeometry(1.4, 2.2, 32);
eddyOuterGeo.rotateX(-Math.PI / 2);
const eddyOuterMat = new THREE.MeshBasicMaterial({
  color: '#7dd3fc',
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.65
});
const eddyOuter = new THREE.Mesh(eddyOuterGeo, eddyOuterMat);
eddyGroup.add(eddyOuter);

const eddyVortexGeo = new THREE.CylinderGeometry(1.1, 1.7, 3.6, 20, 1, true);
const eddyVortexMat = new THREE.MeshBasicMaterial({
  color: '#38bdf8',
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.32
});
const eddyVortex = new THREE.Mesh(eddyVortexGeo, eddyVortexMat);
eddyVortex.position.y = 1.8;
eddyGroup.add(eddyVortex);

eddyGroup.position.set(0, 0.25, 1.5);
scene.add(eddyGroup);

// Phase 12: Second moving tidepool eddy
const eddyGroup2 = eddyGroup.clone();
eddyGroup2.position.set(4.5, 0.25, -3.5);
scene.add(eddyGroup2);

// Phase 24: Third active eddy in the wide coastal chasm
const eddyGroup3 = eddyGroup.clone();
eddyGroup3.position.set(-6.0, 0.25, -1.5);
scene.add(eddyGroup3);

// Initial unaligned angles so user can align them
const state = {
  active: 'A',
  lasersOn: true,
  autoAligning: false,
  usedAutoAlign: false,
  connections: 0,
  score: 0,
  combo: 1,
  energy: 100.0,
  timeRemaining: 60.0,
  timerActive: true,
  rotateDir: 0, // -1 left, 1 right, 0 idle
  A: { azimuth: 68, elevation: 4 },
  B: { azimuth: -112, elevation: -3 },
  C: { azimuth: 15, elevation: 0 },
  D: { azimuth: 45, elevation: 0 },
  E: { azimuth: -45, elevation: 0 }
};

function getTheo(id) {
  if (id === 'A') return theoA;
  if (id === 'B') return theoB;
  if (id === 'C') return theoC;
  if (id === 'D') return theoD;
  return theoE;
}

function getActivePair() {
  const idx = state.connections % 5;
  if (idx === 0) return [theoA, theoB, 'A', 'B'];
  if (idx === 1) return [theoB, theoC, 'B', 'C'];
  if (idx === 2) return [theoC, theoD, 'C', 'D'];
  if (idx === 3) return [theoD, theoE, 'D', 'E'];
  return [theoE, theoA, 'E', 'A'];
}

function applyTheodoliteAngles() {
  theoA.azimuthPivot.rotation.y = THREE.MathUtils.degToRad(state.A.azimuth);
  theoA.elevationPivot.rotation.x = THREE.MathUtils.degToRad(-state.A.elevation);

  theoB.azimuthPivot.rotation.y = THREE.MathUtils.degToRad(state.B.azimuth);
  theoB.elevationPivot.rotation.x = THREE.MathUtils.degToRad(-state.B.elevation);

  theoC.azimuthPivot.rotation.y = THREE.MathUtils.degToRad(state.C.azimuth);
  theoC.elevationPivot.rotation.x = THREE.MathUtils.degToRad(-state.C.elevation);

  theoD.azimuthPivot.rotation.y = THREE.MathUtils.degToRad(state.D.azimuth);
  theoD.elevationPivot.rotation.x = THREE.MathUtils.degToRad(-state.D.elevation);

  theoE.azimuthPivot.rotation.y = THREE.MathUtils.degToRad(state.E.azimuth);
  theoE.elevationPivot.rotation.x = THREE.MathUtils.degToRad(-state.E.elevation);

  theoA.laserBeam.visible = state.lasersOn;
  theoB.laserBeam.visible = state.lasersOn;
  theoC.laserBeam.visible = state.lasersOn;
  theoD.laserBeam.visible = state.lasersOn;
  theoE.laserBeam.visible = state.lasersOn;

  checkAlignment();
}

// Check if Theodolite A and B scopes are aligned toward each other
const alignmentValueEl = document.getElementById('alignment-value');
const btnBuildViaduct = document.getElementById('build-viaduct');
const connectionsCountEl = document.getElementById('connections-count');
const scoreValueEl = document.getElementById('score-value');
const comboValueEl = document.getElementById('combo-value');
const energyValueEl = document.getElementById('energy-value');
const timerValueEl = document.getElementById('timer-value');

function spendEnergy(amount) {
  state.energy = Math.max(0, state.energy - amount);
  if (energyValueEl) {
    energyValueEl.textContent = `${Math.round(state.energy)}%`;
    energyValueEl.style.color = state.energy <= 20 ? '#f87171' : '';
  }
  if (state.energy <= 0) {
    alignmentValueEl.textContent = 'Out of Energy!';
    alignmentValueEl.classList.remove('aligned');
  }
}
const bonusToastEl = document.getElementById('bonus-toast');
const tideValueEl = document.getElementById('tide-value');
const tideWarningEl = document.getElementById('tide-warning');

function playCleanPassSound() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.07;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  } catch (_) {
    // Ignore audio context restrictions
  }
}

function showBonusToast(text) {
  if (!bonusToastEl) return;
  bonusToastEl.textContent = text;
  bonusToastEl.classList.remove('show');
  void bonusToastEl.offsetWidth; // Force reflow to replay animation
  bonusToastEl.classList.add('show');
}

function getTargetAngles() {
  const [t1, t2] = getActivePair();
  const pos1 = new THREE.Vector3(t1.group.position.x, t1.group.position.y + 2.32, t1.group.position.z);
  const pos2 = new THREE.Vector3(t2.group.position.x, t2.group.position.y + 2.32, t2.group.position.z);
  const dir12 = new THREE.Vector3().subVectors(pos2, pos1).normalize();
  const dir21 = dir12.clone().negate();

  const az1 = THREE.MathUtils.radToDeg(Math.atan2(dir12.x, dir12.z));
  const el1 = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(dir12.y, -1, 1)));
  const az2 = THREE.MathUtils.radToDeg(Math.atan2(dir21.x, dir21.z));
  const el2 = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(dir21.y, -1, 1)));
  return { az1, el1, az2, el2 };
}

function angleDiff(a, b) {
  let d = ((a - b + 180) % 360 + 360) % 360 - 180;
  return Math.abs(d);
}

function isEddyBlockingRoute() {
  const [t1, t2] = getActivePair();
  const pos1 = new THREE.Vector2(t1.group.position.x, t1.group.position.z);
  const pos2 = new THREE.Vector2(t2.group.position.x, t2.group.position.z);
  const ab = new THREE.Vector2().subVectors(pos2, pos1);
  const lenSq = ab.lengthSq();
  if (lenSq === 0) return false;

  return [eddyGroup, eddyGroup2, eddyGroup3].some((eddy) => {
    const eddyPos = new THREE.Vector2(eddy.position.x, eddy.position.z);
    const tProj = THREE.MathUtils.clamp(
      new THREE.Vector2().subVectors(eddyPos, pos1).dot(ab) / lenSq,
      0,
      1
    );
    const closest = pos1.clone().add(ab.clone().multiplyScalar(tProj));
    return closest.distanceTo(eddyPos) < 2.2;
  });
}

function checkAlignment() {
  if (state.connections >= 5) return;
  const [t1, t2, id1, id2] = getActivePair();
  const { az1, el1, az2, el2 } = getTargetAngles();
  const err1 = angleDiff(state[id1].azimuth, az1) + Math.abs(state[id1].elevation - el1);
  const err2 = angleDiff(state[id2].azimuth, az2) + Math.abs(state[id2].elevation - el2);
  const totalErr = err1 + err2;
  const blockedByEddy = isEddyBlockingRoute();
  const isAligned = state.lasersOn && totalErr < 1.5 && !blockedByEddy;

  if (btnBuildViaduct) {
    btnBuildViaduct.disabled = !isAligned;
  }

  if (blockedByEddy && state.lasersOn) {
    alignmentValueEl.textContent = 'Blocked by Eddy!';
    alignmentValueEl.classList.remove('aligned');
    t1.beamMat.color.set('#f59e0b');
    t2.beamMat.color.set('#f59e0b');
    sightlineGuide.visible = false;
  } else if (isAligned) {
    alignmentValueEl.textContent = `Sightline ${id1} ↔ ${id2} Locked!`;
    alignmentValueEl.classList.add('aligned');
    t1.beamMat.color.set('#34d399');
    t2.beamMat.color.set('#34d399');

    // Position and orient glowing sightline guide between the active sequential pair
    const p1 = new THREE.Vector3(t1.group.position.x, t1.group.position.y + 2.32, t1.group.position.z);
    const p2 = new THREE.Vector3(t2.group.position.x, t2.group.position.y + 2.32, t2.group.position.z);
    const pairDist = p1.distanceTo(p2);
    sightlineGuide.position.copy(p1).add(p2).multiplyScalar(0.5);
    sightlineGuide.scale.set(pairDist / spanDist, 1, 1);
    sightlineGuide.lookAt(p2);
    sightlineGuide.rotateY(Math.PI / 2);
    sightlineGuide.visible = true;
  } else {
    alignmentValueEl.textContent = `Offset (${totalErr.toFixed(1)}°)`;
    alignmentValueEl.classList.remove('aligned');
    t1.beamMat.color.set('#22d3ee');
    t2.beamMat.color.set('#22d3ee');
    sightlineGuide.visible = false;
  }
}

// UI Bindings
const azSlider = document.getElementById('azimuth-slider');
const elSlider = document.getElementById('elevation-slider');
const azReadout = document.getElementById('azimuth-readout');
const elReadout = document.getElementById('elevation-readout');
const btnTheoA = document.getElementById('select-theoA');
const btnTheoB = document.getElementById('select-theoB');
const btnTheoC = document.getElementById('select-theoC');
const btnTheoD = document.getElementById('select-theoD');
const btnTheoE = document.getElementById('select-theoE');
const stepSelectEl = document.getElementById('step-select');
const stepAimEl = document.getElementById('step-aim');
const stepAlignEl = document.getElementById('step-align');

function selectTheodolite(id, fromUserClick = false) {
  state.active = id;
  btnTheoA.classList.toggle('active', id === 'A');
  btnTheoB.classList.toggle('active', id === 'B');
  if (btnTheoC) btnTheoC.classList.toggle('active', id === 'C');
  if (btnTheoD) btnTheoD.classList.toggle('active', id === 'D');
  if (btnTheoE) btnTheoE.classList.toggle('active', id === 'E');

  [
    ['A', theoA],
    ['B', theoB],
    ['C', theoC],
    ['D', theoD],
    ['E', theoE]
  ].forEach(([key, tObj]) => {
    tObj.ringMat.color.set(id === key ? '#38bdf8' : '#94a3b8');
    tObj.ringMat.opacity = id === key ? 0.9 : 0.25;
  });

  syncSliders();
}

function syncSliders() {
  const current = state[state.active];
  azSlider.value = current.azimuth;
  elSlider.value = current.elevation;
  azReadout.textContent = `${current.azimuth.toFixed(1)}°`;
  elReadout.textContent = `${current.elevation.toFixed(1)}°`;
}

btnTheoA.addEventListener('click', () => selectTheodolite('A', true));
btnTheoB.addEventListener('click', () => selectTheodolite('B', true));
if (btnTheoC) btnTheoC.addEventListener('click', () => selectTheodolite('C', true));
if (btnTheoD) btnTheoD.addEventListener('click', () => selectTheodolite('D', true));
if (btnTheoE) btnTheoE.addEventListener('click', () => selectTheodolite('E', true));

// 3D Raycasting for clicking, hovering, and dragging theodolites
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };
let isDraggingTheo = false;

renderer.domElement.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const activeTheo = state.active === 'A' ? theoA : theoB;
  if (raycaster.intersectObject(activeTheo.group, true).length > 0) {
    isDraggingTheo = true;
    controls.enabled = false;
    renderer.domElement.style.cursor = 'move';
  }
});

renderer.domElement.addEventListener('pointermove', (e) => {
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  if (isDraggingTheo) {
    if (state.energy <= 0) return;
    const terrainHits = raycaster.intersectObject(terrain, false);
    if (terrainHits.length > 0) {
      const pt = terrainHits[0].point;
      const clampedX = THREE.MathUtils.clamp(pt.x, -22, 22);
      const clampedZ = THREE.MathUtils.clamp(pt.z, -12, 12);
      const activeTheo = state.active === 'A' ? theoA : (state.active === 'B' ? theoB : theoC);
      activeTheo.group.position.set(clampedX, getTerrainHeight(clampedX, clampedZ), clampedZ);
      spendEnergy(0.35);
      checkAlignment();
    }
    return;
  }

  const hits = raycaster.intersectObjects([theoA.group, theoB.group], true);
  renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
});

renderer.domElement.addEventListener('pointerup', (e) => {
  if (isDraggingTheo) {
    isDraggingTheo = false;
    controls.enabled = true;
    renderer.domElement.style.cursor = 'grab';
    return;
  }

  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (dist > 6) return; // Ignore orbit drags

  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  if (raycaster.intersectObject(theoA.group, true).length > 0) {
    selectTheodolite('A', true);
  } else if (raycaster.intersectObject(theoB.group, true).length > 0) {
    selectTheodolite('B', true);
  } else if (raycaster.intersectObject(theoC.group, true).length > 0) {
    selectTheodolite('C', true);
  }
});

azSlider.addEventListener('input', (e) => {
  if (state.energy <= 0) return;
  state.autoAligning = false;
  state[state.active].azimuth = parseFloat(e.target.value);
  spendEnergy(0.15);
  syncSliders();
  applyTheodoliteAngles();
});

elSlider.addEventListener('input', (e) => {
  if (state.energy <= 0) return;
  state.autoAligning = false;
  state[state.active].elevation = parseFloat(e.target.value);
  spendEnergy(0.15);
  syncSliders();
  applyTheodoliteAngles();
});

document.getElementById('toggle-lasers').addEventListener('click', () => {
  state.lasersOn = !state.lasersOn;
  applyTheodoliteAngles();
});

document.getElementById('auto-align').addEventListener('click', () => {
  state.lasersOn = true;
  state.autoAligning = true;
  state.usedAutoAlign = true;
});

function spawnPermanentBridge() {
  const posA = new THREE.Vector3(theoA.group.position.x, theoA.group.position.y + 2.2, theoA.group.position.z);
  const posB = new THREE.Vector3(theoB.group.position.x, theoB.group.position.y + 2.2, theoB.group.position.z);
  const dist = posA.distanceTo(posB);
  const mid = new THREE.Vector3().addVectors(posA, posB).multiplyScalar(0.5);

  const bridge = new THREE.Group();
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.14, dist),
    new THREE.MeshBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.45 })
  );
  bridge.add(deck);

  const railGeoLocal = new THREE.CylinderGeometry(0.05, 0.05, dist, 12);
  railGeoLocal.rotateX(Math.PI / 2);
  const railMatLocal = new THREE.MeshBasicMaterial({ color: '#6ee7b7' });
  const r1 = new THREE.Mesh(railGeoLocal, railMatLocal);
  r1.position.set(0.9, 0.14, 0);
  const r2 = new THREE.Mesh(railGeoLocal, railMatLocal);
  r2.position.set(-0.9, 0.14, 0);
  bridge.add(r1, r2);

  bridge.position.copy(mid);
  bridge.lookAt(posB);
  scene.add(bridge);
}

btnBuildViaduct.addEventListener('click', () => {
  if (state.connections >= 5) return;
  const [t1, t2] = getActivePair();
  const pos1 = new THREE.Vector3(t1.group.position.x, t1.group.position.y + 2.2, t1.group.position.z);
  const pos2 = new THREE.Vector3(t2.group.position.x, t2.group.position.y + 2.2, t2.group.position.z);
  const dist = pos1.distanceTo(pos2);
  const mid = new THREE.Vector3().addVectors(pos1, pos2).multiplyScalar(0.5);

  const bridge = new THREE.Group();
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.14, dist),
    new THREE.MeshBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.45 })
  );
  bridge.add(deck);
  bridge.position.copy(mid);
  bridge.lookAt(pos2);
  scene.add(bridge);

  state.connections += 1;
  const cleanBonus = state.usedAutoAlign ? 0 : 100;
  if (!state.usedAutoAlign) {
    state.combo += 1;
    const extraTime = 15.0 + (state.combo - 2) * 5.0;
    state.timeRemaining += extraTime;
    state.energy = Math.min(100, state.energy + 15);
    if (energyValueEl) energyValueEl.textContent = `${Math.round(state.energy)}%`;
    showBonusToast(`+${extraTime.toFixed(0)}s & +15% ENERGY! (${state.combo}x)`);
    playCleanPassSound();
  } else {
    state.combo = 1;
  }
  state.score += (150 + cleanBonus) * state.combo;
  connectionsCountEl.textContent = `${state.connections} / 5`;
  if (comboValueEl) comboValueEl.textContent = `${state.combo}x`;
  scoreValueEl.textContent = `${state.score}`;

  if (state.connections < 5) {
    state.usedAutoAlign = false;
    checkAlignment();
  } else {
    state.timerActive = false;
    stepSelectEl.classList.add('done');
    stepAimEl.classList.add('done');
    stepAlignEl.classList.remove('active');
    stepAlignEl.classList.add('done');
    btnBuildViaduct.disabled = true;
    btnBuildViaduct.textContent = '5-Node Network Complete!';
    alignmentValueEl.textContent = 'All 5 Connections Built!';
    alignmentValueEl.classList.add('aligned');
  }
});

// Phase 3: Left / Right Scope Rotation (Buttons + Keyboard Arrows)
const btnRotateLeft = document.getElementById('rotate-left');
const btnRotateRight = document.getElementById('rotate-right');

function setRotateDir(dir) {
  state.rotateDir = dir;
  if (dir !== 0) state.autoAligning = false;
  btnRotateLeft.classList.toggle('pressing', dir === -1);
  btnRotateRight.classList.toggle('pressing', dir === 1);
}

btnRotateLeft.addEventListener('pointerdown', () => setRotateDir(-1));
btnRotateRight.addEventListener('pointerdown', () => setRotateDir(1));
window.addEventListener('pointerup', () => setRotateDir(0));

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    setRotateDir(-1);
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    setRotateDir(1);
  }
});

window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    setRotateDir(0);
  }
});

// Camera Viewpoint Presets
const viewpoints = {
  overview: { pos: new THREE.Vector3(0, 18, 42), target: new THREE.Vector3(0, 2.5, 0) },
  theoA: { pos: new THREE.Vector3(-21, 7.5, 9), target: new THREE.Vector3(-12, 3.8, 1.5) },
  theoB: { pos: new THREE.Vector3(21, 7.5, 9), target: new THREE.Vector3(12, 3.8, 1.5) },
  theoC: { pos: new THREE.Vector3(0, 9.5, -2.5), target: new THREE.Vector3(0, 4.2, -10.5) },
  chasms: { pos: new THREE.Vector3(0, 9.5, 19), target: new THREE.Vector3(0, 1.5, 2) }
};

let camTransition = null;
document.querySelectorAll('[data-view]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-view]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const vp = viewpoints[btn.dataset.view];
    camTransition = { pos: vp.pos.clone(), target: vp.target.clone() };
  });
});

// Initialize
selectTheodolite('A', false);
applyTheodoliteAngles();

// Animation Loop
const clock = new THREE.Clock();
let elapsed = 0;
function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  elapsed += dt;
  const t = elapsed;

  // Phase 7: Countdown timer
  if (state.timerActive && timerValueEl) {
    state.timeRemaining = Math.max(0, state.timeRemaining - dt);
    timerValueEl.textContent = `${state.timeRemaining.toFixed(1)}s`;
    timerValueEl.classList.toggle('warning', state.timeRemaining <= 15 && state.timeRemaining > 5);
    timerValueEl.classList.toggle('danger', state.timeRemaining <= 5);
    if (state.timeRemaining <= 0) {
      state.timerActive = false;
      btnBuildViaduct.disabled = true;
      alignmentValueEl.textContent = "Time's Up!";
      alignmentValueEl.classList.remove('aligned');
    }
  }

  // Phase 21: Sudden eddy surges + Moon-Tide Warning System
  const prevZ1 = eddyGroup.position.z;
  const prevX2 = eddyGroup2.position.x;
  const surge = Math.pow(Math.max(0, Math.sin(t * 0.45)), 8) * 3.5;

  eddyGroup.rotation.y = t * 2.4;
  eddyGroup.position.z = 1.0 + Math.sin(t * 0.95) * 6.5 - surge;
  eddyGroup.position.x = Math.cos(t * 0.5) * 2.2;

  eddyGroup2.rotation.y = -t * 2.6;
  eddyGroup2.position.x = Math.sin(t * 0.85) * 10.5 + surge * 0.6;
  eddyGroup2.position.z = -3.0 + Math.cos(t * 0.55) * 2.8;

  eddyGroup3.rotation.y = t * 2.2;
  eddyGroup3.position.x = Math.cos(t * 0.7) * 9.0;
  eddyGroup3.position.z = -1.0 + Math.sin(t * 0.65) * 4.5;

  if (tideValueEl && tideWarningEl) {
    const dir1 = eddyGroup.position.z - prevZ1 >= 0 ? 'S ↓' : 'N ↑';
    const dir2 = eddyGroup2.position.x - prevX2 >= 0 ? 'E →' : 'W ←';
    const blocked = isEddyBlockingRoute();
    tideWarningEl.classList.toggle('alert', blocked);
    tideValueEl.textContent = blocked
      ? `BLOCKAGE! E1:${dir1} E2:${dir2}`
      : `E1:${dir1} | E2:${dir2}`;
  }
  checkAlignment();

  // Gentle ocean wave motion
  for (let i = 0; i < oceanPos.count; i++) {
    const x = oceanPos.getX(i);
    const z = oceanPos.getZ(i);
    const wave =
      Math.sin(x * 0.14 + t * 1.1) * 0.16 +
      Math.cos(z * 0.18 + t * 0.9) * 0.12;
    oceanPos.setY(i, oceanBaseY[i] + wave);
  }
  oceanPos.needsUpdate = true;
  oceanGeo.computeVertexNormals();

  // Smooth auto-alignment animation
  if (state.autoAligning) {
    const { azA, elA, azB, elB } = getTargetAngles();
    state.A.azimuth += (azA - state.A.azimuth) * 0.08;
    state.A.elevation += (elA - state.A.elevation) * 0.08;
    state.B.azimuth += (azB - state.B.azimuth) * 0.08;
    state.B.elevation += (elB - state.B.elevation) * 0.08;
    syncSliders();
    applyTheodoliteAngles();

    if (
      Math.abs(state.A.azimuth - azA) < 0.05 &&
      Math.abs(state.B.azimuth - azB) < 0.05
    ) {
      state.A.azimuth = azA;
      state.A.elevation = elA;
      state.B.azimuth = azB;
      state.B.elevation = elB;
      state.autoAligning = false;
      syncSliders();
      applyTheodoliteAngles();
    }
  }

  // Smooth camera preset transitions
  if (camTransition) {
    camera.position.lerp(camTransition.pos, 0.06);
    controls.target.lerp(camTransition.target, 0.06);
    if (camera.position.distanceTo(camTransition.pos) < 0.15) {
      camTransition = null;
    }
  }

  // Phase 3: Continuous left/right rotation & 3D directional indicator highlight
  const activeTheo = state.active === 'A' ? theoA : theoB;
  const inactiveTheo = state.active === 'A' ? theoB : theoA;
  inactiveTheo.leftArrowMat.opacity = 0.12;
  inactiveTheo.rightArrowMat.opacity = 0.12;

  if (state.rotateDir !== 0 && state.energy > 0) {
    // Left (-1) increases azimuth (CCW), Right (+1) decreases azimuth (CW)
    const nextAz = THREE.MathUtils.clamp(
      state[state.active].azimuth - state.rotateDir * 0.9,
      -180,
      180
    );
    state[state.active].azimuth = nextAz;
    spendEnergy(0.12);
    syncSliders();
    applyTheodoliteAngles();
    activeTheo.leftArrowMat.opacity = state.rotateDir === -1 ? 0.95 : 0.2;
    activeTheo.rightArrowMat.opacity = state.rotateDir === 1 ? 0.95 : 0.2;
  } else {
    activeTheo.leftArrowMat.opacity = 0.35;
    activeTheo.rightArrowMat.opacity = 0.35;
  }

  // Pulse the active theodolite's selection ring and glowing sightline guide
  const pulse = 1 + Math.sin(t * 3.5) * 0.08;
  theoA.selectionRing.scale.setScalar(state.active === 'A' ? pulse : 1);
  theoB.selectionRing.scale.setScalar(state.active === 'B' ? pulse : 1);
  if (sightlineGuide.visible) {
    guideMat.opacity = 0.55 + Math.sin(t * 4.5) * 0.25;
  }

  controls.update();
  renderer.render(scene, camera);
}

animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
