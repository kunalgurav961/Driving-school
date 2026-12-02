/**
 * Kailas Giri Driving School — Three.js night-drive showcase
 *
 * A procedurally modelled driving-school car (lit roof sign + learner plate) cruising a
 * night road past streetlights, guard rails, trees and a distant city skyline. It lives inside a
 * full-bleed showcase card (showcase content is the only place colour appears in the design system).
 * No external models or textures — everything is generated in code.
 *
 * Performance: DPR capped (2 desktop / 1.5 mobile), shared geometries & materials, instancing
 * for repeated props, rendering paused when the card is off-screen or the tab is hidden.
 * Accessibility: a single static frame is rendered when `prefers-reduced-motion` is set.
 */
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DynamicDrawUsage,
  ExtrudeGeometry,
  Float32BufferAttribute,
  FogExp2,
  Group,
  HemisphereLight,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Points,
  PointsMaterial,
  RepeatWrapping,
  Scene,
  Shape,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Timer,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.getElementById('drive-canvas');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function supportsWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

/* -------------------------------------------------------------------------- */
/* Procedural textures                                                         */
/* -------------------------------------------------------------------------- */
function canvasTexture(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new CanvasTexture(c);
  if (srgb) tex.colorSpace = SRGBColorSpace;
  tex.userData.redraw = () => {
    draw(c.getContext('2d'), w, h);
    tex.needsUpdate = true;
  };
  return tex;
}

const makeGlowTexture = () => canvasTexture(128, 128, (g, w, h) => {
  const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.18, 'rgba(255,255,255,0.65)');
  grd.addColorStop(0.45, 'rgba(255,255,255,0.16)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
});

const makeBeamTexture = () => canvasTexture(256, 128, (g, w, h) => {
  // Elliptical falloff from the near edge so the beam fades to zero on every side
  g.clearRect(0, 0, w, h);
  g.save();
  g.translate(0, h / 2);
  g.scale(1, h / 2 / w);
  const grd = g.createRadialGradient(0, 0, 0, 0, 0, w);
  grd.addColorStop(0, 'rgba(255,255,255,0.9)');
  grd.addColorStop(0.4, 'rgba(255,255,255,0.3)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, -w, w, w * 2);
  g.restore();
});

const makeShadowTexture = () => canvasTexture(128, 128, (g, w, h) => {
  const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  grd.addColorStop(0, 'rgba(0,0,0,0.9)');
  grd.addColorStop(0.55, 'rgba(0,0,0,0.55)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
});

const makeAsphaltTexture = () => {
  const tex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#2b2f37';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const v = 30 + Math.random() * 40;
      g.fillStyle = `rgba(${v},${v + 2},${v + 6},${0.35 + Math.random() * 0.4})`;
      g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 1.5, 1 + Math.random() * 1.5);
    }
  });
  tex.wrapS = tex.wrapT = RepeatWrapping;
  return tex;
};

const makeSignTexture = () => canvasTexture(512, 144, (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, '#FFF7DB');
  grd.addColorStop(1, '#FDE68A');
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#F59E0B';
  g.fillRect(0, h - 22, w, 22);
  g.fillStyle = '#0F172A';
  g.font = '800 64px Outfit, "Arial Black", Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('KAILAS GIRI', w / 2, h / 2 - 10, w - 40);
});

const makeLPlateTexture = () => canvasTexture(128, 128, (g, w, h) => {
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#DC2626';
  g.fillRect(36, 18, 22, 92);
  g.fillRect(36, 88, 60, 22);
});

const makeWindowsTexture = () => {
  const tex = canvasTexture(64, 128, (g, w, h) => {
    g.fillStyle = '#080b14';
    g.fillRect(0, 0, w, h);
    for (let y = 4; y < h - 4; y += 7) {
      for (let x = 4; x < w - 4; x += 7) {
        if (Math.random() < 0.26) {
          const warm = Math.random() < 0.75;
          const a = 0.35 + Math.random() * 0.6;
          g.fillStyle = warm ? `rgba(255,200,120,${a})` : `rgba(160,190,255,${a})`;
          g.fillRect(x, y, 3.5, 4);
        }
      }
    }
  });
  return tex;
};

const makeHorizonTexture = () => canvasTexture(8, 128, (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, 'rgba(255,170,60,0)');
  grd.addColorStop(0.7, 'rgba(255,170,60,0.16)');
  grd.addColorStop(1, 'rgba(255,170,60,0.0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
});

/* -------------------------------------------------------------------------- */
/* Car                                                                         */
/* -------------------------------------------------------------------------- */
function createCar(tex) {
  const car = new Group();

  const paint = new MeshPhysicalMaterial({ color: 0xf59e0b, metalness: 0.2, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.75 });
  const glass = new MeshPhysicalMaterial({ color: 0x0a0f1c, metalness: 0.6, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02 });
  const trim = new MeshStandardMaterial({ color: 0x0c0f16, roughness: 0.6, metalness: 0.3 });
  const chrome = new MeshStandardMaterial({ color: 0xdfe4ec, metalness: 1, roughness: 0.22 });
  const rubber = new MeshStandardMaterial({ color: 0x08090c, roughness: 0.92 });

  // Body side profile (x = length, front at +x; y = up), extruded across the width (z)
  const W = 1.8;
  const bevel = { t: 0.09, s: 0.07 };
  const body = new Shape();
  body.moveTo(-2.1, 0.42);
  body.lineTo(-1.88, 0.34);
  body.absarc(-1.38, 0.36, 0.47, Math.PI, 0, true);
  body.lineTo(0.9, 0.32);
  body.absarc(1.38, 0.36, 0.47, Math.PI, 0, true);
  body.lineTo(2.1, 0.36);
  body.quadraticCurveTo(2.24, 0.42, 2.22, 0.62);
  body.quadraticCurveTo(2.2, 0.8, 1.95, 0.86);
  body.lineTo(0.75, 1.0);
  body.lineTo(-1.85, 1.04);
  body.quadraticCurveTo(-2.12, 1.02, -2.16, 0.82);
  body.lineTo(-2.1, 0.42);

  const bodyDepth = W - bevel.t * 2;
  const bodyGeo = new ExtrudeGeometry(body, {
    depth: bodyDepth,
    bevelEnabled: true,
    bevelThickness: bevel.t,
    bevelSize: bevel.s,
    bevelSegments: 5,
    curveSegments: 28,
  });
  bodyGeo.translate(0, 0, -bodyDepth / 2);
  car.add(new Mesh(bodyGeo, paint));

  // Glass greenhouse
  const cabin = new Shape();
  cabin.moveTo(0.8, 0.98);
  cabin.lineTo(0.06, 1.42);
  cabin.quadraticCurveTo(-0.55, 1.52, -1.2, 1.42);
  cabin.lineTo(-1.82, 1.04);
  cabin.lineTo(0.8, 0.98);
  const cabinDepth = 1.44;
  const cabinGeo = new ExtrudeGeometry(cabin, { depth: cabinDepth, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3, curveSegments: 20 });
  cabinGeo.translate(0, 0, -cabinDepth / 2);
  car.add(new Mesh(cabinGeo, glass));

  // Roof panel (body colour, "floating roof" look)
  const roof = new Shape();
  roof.moveTo(0.02, 1.47);
  roof.quadraticCurveTo(-0.55, 1.575, -1.16, 1.47);
  roof.lineTo(-1.2, 1.42);
  roof.quadraticCurveTo(-0.55, 1.525, 0.06, 1.42);
  roof.lineTo(0.02, 1.47);
  const roofDepth = 1.4;
  const roofGeo = new ExtrudeGeometry(roof, { depth: roofDepth, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.02, bevelSegments: 3, curveSegments: 20 });
  roofGeo.translate(0, 0, -roofDepth / 2);
  car.add(new Mesh(roofGeo, paint));

  // B-pillars
  const pillarGeo = new BoxGeometry(0.09, 0.44, 0.02);
  [0.735, -0.735].forEach((z) => {
    const p = new Mesh(pillarGeo, trim);
    p.position.set(-0.42, 1.24, z);
    car.add(p);
  });

  // Wheels
  const tireGeo = new CylinderGeometry(0.36, 0.36, 0.28, 40);
  tireGeo.rotateX(Math.PI / 2);
  const rimGeo = new CylinderGeometry(0.235, 0.235, 0.29, 28);
  rimGeo.rotateX(Math.PI / 2);
  const hubGeo = new CylinderGeometry(0.07, 0.07, 0.3, 16);
  hubGeo.rotateX(Math.PI / 2);
  const spokeGeo = new BoxGeometry(0.44, 0.05, 0.3);
  const wheels = [];
  [[1.38, 0.76], [1.38, -0.76], [-1.38, 0.76], [-1.38, -0.76]].forEach(([x, z]) => {
    const w = new Group();
    w.add(new Mesh(tireGeo, rubber));
    w.add(new Mesh(rimGeo, chrome));
    w.add(new Mesh(hubGeo, trim));
    for (let i = 0; i < 5; i++) {
      const s = new Mesh(spokeGeo, trim);
      s.rotation.z = (i * Math.PI) / 5;
      w.add(s);
    }
    w.position.set(x, 0.36, z);
    car.add(w);
    wheels.push(w);
  });

  // Lights
  const headMat = new MeshBasicMaterial({ color: 0xf6f9ff });
  const tailMat = new MeshBasicMaterial({ color: 0xff2a3d });
  const headGeo = new BoxGeometry(0.08, 0.075, 0.46);
  [0.5, -0.5].forEach((z) => {
    const h = new Mesh(headGeo, headMat);
    h.position.set(2.19, 0.775, z);
    h.rotation.z = -0.45;
    car.add(h);
  });
  const tailGeo = new BoxGeometry(0.04, 0.07, 0.5);
  [0.52, -0.52].forEach((z) => {
    const t = new Mesh(tailGeo, tailMat);
    t.position.set(-2.235, 0.86, z);
    car.add(t);
  });
  const tailBar = new Mesh(new BoxGeometry(0.03, 0.025, 1.5), tailMat);
  tailBar.position.set(-2.24, 0.86, 0);
  car.add(tailBar);

  // Grille, L-plate, mirrors
  const grille = new Mesh(new BoxGeometry(0.04, 0.06, 1.2), trim);
  grille.position.set(2.255, 0.63, 0);
  car.add(grille);
  const lPlate = new Mesh(new PlaneGeometry(0.26, 0.26), new MeshBasicMaterial({ map: tex.lPlate, color: 0xd9dde5 }));
  lPlate.rotation.y = Math.PI / 2;
  lPlate.position.set(2.3, 0.47, 0);
  car.add(lPlate);
  const mirrorGeo = new BoxGeometry(0.18, 0.1, 0.13);
  [0.97, -0.97].forEach((z) => {
    const m = new Mesh(mirrorGeo, paint);
    m.position.set(0.62, 1.05, z);
    car.add(m);
  });

  // Roof sign: "KAILAS GIRI"
  const signLit = new MeshBasicMaterial({ map: tex.sign });
  const signBody = new MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.45 });
  const sign = new Mesh(new BoxGeometry(0.22, 0.27, 0.96), [signLit, signLit, signBody, signBody, signBody, signBody]);
  sign.position.set(-0.55, 1.71, 0);
  car.add(sign);
  const signBase = new Mesh(new BoxGeometry(0.18, 0.05, 0.62), trim);
  signBase.position.set(-0.55, 1.555, 0);
  car.add(signBase);

  // Glow sprites
  const headGlow = new SpriteMaterial({ map: tex.glow, color: 0xfff4dc, blending: AdditiveBlending, depthWrite: false, transparent: true });
  const tailGlow = new SpriteMaterial({ map: tex.glow, color: 0xff2238, blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9 });
  [0.5, -0.5].forEach((z) => {
    const s = new Sprite(headGlow);
    s.position.set(2.34, 0.77, z);
    s.scale.setScalar(1.05);
    car.add(s);
    const t = new Sprite(tailGlow);
    t.position.set(-2.33, 0.86, z * 1.04);
    t.scale.setScalar(0.85);
    car.add(t);
  });
  const signGlow = new Sprite(new SpriteMaterial({ map: tex.glow, color: 0xffc85a, blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.45 }));
  signGlow.position.set(-0.55, 1.72, 0);
  signGlow.scale.set(2.2, 1.1, 1);
  car.add(signGlow);

  // Headlight beams projected on the road (in front of the car)
  const beamMat = new MeshBasicMaterial({ map: tex.beam, color: 0xfff1cf, transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false });
  const beam = new Mesh(new PlaneGeometry(1, 1), beamMat);
  beam.rotation.x = -Math.PI / 2;
  beam.scale.set(11, 4.2, 1);
  beam.position.set(2.1 + 5.5, 0.025, 0);
  car.add(beam);

  // Soft contact shadow
  const shadow = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: tex.shadow, transparent: true, depthWrite: false, opacity: 0.85 }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(5.6, 2.9, 1);
  shadow.position.y = 0.02;
  car.add(shadow);

  return { car, wheels };
}

/* -------------------------------------------------------------------------- */
/* Scene                                                                       */
/* -------------------------------------------------------------------------- */
function init() {
  const isSmall = window.innerWidth < 768;
  const BG = 0x070a12;

  const renderer = new WebGLRenderer({ canvas, antialias: window.devicePixelRatio < 2, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isSmall ? 1.5 : 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(BG, 1);

  const scene = new Scene();
  scene.background = new Color(BG);
  scene.fog = new FogExp2(BG, 0.03);

  const pmrem = new PMREMGenerator(renderer);
  const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.42;
  pmrem.dispose();

  const camera = new PerspectiveCamera(34, 1, 0.1, 400);

  const tex = {
    glow: makeGlowTexture(),
    beam: makeBeamTexture(),
    shadow: makeShadowTexture(),
    asphalt: makeAsphaltTexture(),
    sign: makeSignTexture(),
    lPlate: makeLPlateTexture(),
    windows: makeWindowsTexture(),
    horizon: makeHorizonTexture(),
  };
  if (document.fonts) document.fonts.ready.then(() => tex.sign.userData.redraw());

  /* Lights ---------------------------------------------------------------- */
  scene.add(new HemisphereLight(0x7088c8, 0x0a0c12, 0.75));
  const moon = new DirectionalLight(0xb4c6ff, 1.6);
  moon.position.set(-12, 14, -16);
  scene.add(moon);
  const warmFill = new DirectionalLight(0xffc68a, 0.7);
  warmFill.position.set(10, 5, 12);
  scene.add(warmFill);
  const lampLight = new PointLight(0xffbf70, 0, 16, 1.6);
  scene.add(lampLight);

  /* Ground & road --------------------------------------------------------- */
  const ROAD_W = 9;
  const ROAD_LEN = 320;
  const ROAD_Z = -110;
  const TILE = 4; // metres per asphalt texture tile

  const ground = new Mesh(new PlaneGeometry(700, 700), new MeshStandardMaterial({ color: 0x06080d, roughness: 1, metalness: 0 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  scene.add(ground);

  tex.asphalt.repeat.set(ROAD_W / TILE, ROAD_LEN / TILE);
  const road = new Mesh(
    new PlaneGeometry(ROAD_W, ROAD_LEN),
    new MeshStandardMaterial({ map: tex.asphalt, color: 0xb9bec8, roughness: 0.62, metalness: 0.08, envMapIntensity: 0.25 }),
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, ROAD_Z);
  scene.add(road);

  const lineMat = new MeshBasicMaterial({ color: 0xd9dee8 });
  [ROAD_W / 2 - 0.35, -(ROAD_W / 2 - 0.35)].forEach((x) => {
    const line = new Mesh(new PlaneGeometry(0.13, ROAD_LEN), lineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(x, 0.012, ROAD_Z);
    scene.add(line);
  });

  const dummy = new Object3D();

  // Centre dashes
  const DASH_COUNT = 36;
  const DASH_GAP = 6;
  const DASH_SPAN = DASH_COUNT * DASH_GAP;
  const NEAR = 34;
  const dashGeo = new PlaneGeometry(0.16, 2.6);
  dashGeo.rotateX(-Math.PI / 2);
  const dashes = new InstancedMesh(dashGeo, new MeshBasicMaterial({ color: 0xfbbf24 }), DASH_COUNT);
  dashes.instanceMatrix.setUsage(DynamicDrawUsage);
  const dashZ = Array.from({ length: DASH_COUNT }, (_, i) => NEAR - i * DASH_GAP);
  scene.add(dashes);

  // Road studs (cat's eyes) along the edge lines
  const STUD_PER_SIDE = 30;
  const STUD_GAP = 7;
  const STUD_SPAN = STUD_PER_SIDE * STUD_GAP;
  const studs = new InstancedMesh(new BoxGeometry(0.12, 0.05, 0.12), new MeshBasicMaterial({ color: 0xffd27a }), STUD_PER_SIDE * 2);
  studs.instanceMatrix.setUsage(DynamicDrawUsage);
  const studZ = Array.from({ length: STUD_PER_SIDE }, (_, i) => NEAR - i * STUD_GAP);
  scene.add(studs);

  // Guard rails + posts
  const railMat = new MeshStandardMaterial({ color: 0x9aa3b5, metalness: 0.85, roughness: 0.32 });
  [ROAD_W / 2 + 0.6, -(ROAD_W / 2 + 0.6)].forEach((x) => {
    const rail = new Mesh(new BoxGeometry(0.06, 0.26, ROAD_LEN), railMat);
    rail.position.set(x, 0.62, ROAD_Z);
    scene.add(rail);
  });
  const POST_PER_SIDE = 44;
  const POST_GAP = 4.5;
  const POST_SPAN = POST_PER_SIDE * POST_GAP;
  const posts = new InstancedMesh(new BoxGeometry(0.09, 0.62, 0.09), railMat, POST_PER_SIDE * 2);
  posts.instanceMatrix.setUsage(DynamicDrawUsage);
  const postZ = Array.from({ length: POST_PER_SIDE }, (_, i) => NEAR - i * POST_GAP);
  scene.add(posts);

  // Street lamps
  const LAMP_PER_SIDE = isSmall ? 7 : 10;
  const LAMP_GAP = 18;
  const LAMP_SPAN = LAMP_PER_SIDE * LAMP_GAP;
  const LAMP_X = ROAD_W / 2 + 1.0;
  const ARM = 1.7;
  const poleMat = new MeshStandardMaterial({ color: 0x3a4152, metalness: 0.7, roughness: 0.45 });
  const lampHeadMat = new MeshBasicMaterial({ color: 0xfff1d6 });
  const lampGlowMat = new SpriteMaterial({ map: tex.glow, color: 0xffb860, blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.85 });
  const poolMat = new MeshBasicMaterial({ map: tex.glow, color: 0xffa94d, blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.32 });
  const poleGeo = new CylinderGeometry(0.06, 0.09, 6.2, 8);
  const armGeo = new BoxGeometry(ARM + 0.1, 0.07, 0.07);
  const headGeo = new BoxGeometry(0.62, 0.09, 0.26);
  const poolGeo = new PlaneGeometry(7.5, 7.5);
  poolGeo.rotateX(-Math.PI / 2);

  const lamps = [];
  [1, -1].forEach((side) => {
    for (let i = 0; i < LAMP_PER_SIDE; i++) {
      const g = new Group();
      const pole = new Mesh(poleGeo, poleMat);
      pole.position.y = 3.1;
      const arm = new Mesh(armGeo, poleMat);
      arm.position.set((-side * ARM) / 2, 6.15, 0);
      const head = new Mesh(headGeo, lampHeadMat);
      head.position.set(-side * ARM, 6.08, 0);
      const glow = new Sprite(lampGlowMat);
      glow.position.set(-side * ARM, 5.95, 0);
      glow.scale.setScalar(2.8);
      const pool = new Mesh(poolGeo, poolMat);
      pool.position.set(-side * (ARM + 0.4), 0.018, 0);
      g.add(pole, arm, head, glow, pool);
      // Stagger the two sides so lamps alternate
      g.position.set(side * LAMP_X, 0, NEAR - i * LAMP_GAP - (side < 0 ? LAMP_GAP / 2 : 0));
      g.userData.side = side;
      scene.add(g);
      lamps.push(g);
    }
  });

  // Trees (instanced low-poly cones)
  const TREE_COUNT = isSmall ? 50 : 90;
  const TREE_SPAN = 220;
  const trees = new InstancedMesh(
    new ConeGeometry(1, 1, 6),
    new MeshStandardMaterial({ color: 0x0f1f1a, roughness: 1, flatShading: true }),
    TREE_COUNT,
  );
  trees.instanceMatrix.setUsage(DynamicDrawUsage);
  const treeData = Array.from({ length: TREE_COUNT }, () => {
    const side = Math.random() < 0.5 ? -1 : 1;
    const h = 3 + Math.random() * 5;
    return { x: side * (9 + Math.random() * 26), z: NEAR - Math.random() * TREE_SPAN, h, r: h * (0.28 + Math.random() * 0.1) };
  });
  scene.add(trees);

  // Distant skyline (unfogged so the lit windows read as a city glow)
  const BUILDINGS = 80;
  const skyline = new InstancedMesh(
    new BoxGeometry(1, 1, 1),
    new MeshBasicMaterial({ map: tex.windows, color: 0x6a7591, fog: false }),
    BUILDINGS,
  );
  for (let i = 0; i < BUILDINGS; i++) {
    const x = -260 + (i / BUILDINGS) * 520 + (Math.random() - 0.5) * 6;
    const h = 5 + Math.random() ** 1.8 * 22;
    const w = 6 + Math.random() * 10;
    dummy.position.set(x, h / 2 - 1, -235 - Math.random() * 30);
    dummy.scale.set(w, h, 6 + Math.random() * 6);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    skyline.setMatrixAt(i, dummy.matrix);
  }
  scene.add(skyline);

  const horizon = new Mesh(
    new PlaneGeometry(700, 44),
    new MeshBasicMaterial({ map: tex.horizon, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }),
  );
  horizon.position.set(0, 8, -225);
  scene.add(horizon);

  // Stars
  const STAR_COUNT = isSmall ? 350 : 700;
  const starPos = new Float32Array(STAR_COUNT * 3);
  for (let i = 0; i < STAR_COUNT; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const r = 220;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = 25 + r * Math.cos(phi) * 0.6;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 60;
  }
  const starGeo = new BufferGeometry();
  starGeo.setAttribute('position', new Float32BufferAttribute(starPos, 3));
  scene.add(new Points(starGeo, new PointsMaterial({ color: 0xd6e0ff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.8, fog: false })));

  // Moon
  const moonGlow = new Sprite(new SpriteMaterial({ map: tex.glow, color: 0x9fb4ff, blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55, fog: false }));
  moonGlow.position.set(70, 52, -190);
  moonGlow.scale.setScalar(46);
  const moonCore = new Sprite(new SpriteMaterial({ map: tex.glow, color: 0xffffff, blending: AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  moonCore.position.copy(moonGlow.position);
  moonCore.scale.setScalar(9);
  scene.add(moonGlow, moonCore);

  /* Car ------------------------------------------------------------------- */
  const CAR_X = -2.2;
  const { car, wheels } = createCar(tex);
  car.rotation.y = -Math.PI / 2; // front (+x) now faces +z, toward the camera
  car.position.set(CAR_X, 0, 0);
  scene.add(car);

  /* Camera framing -------------------------------------------------------- */
  const camBase = new Vector3();
  const lookBase = new Vector3();
  const introFrom = new Vector3();
  const lookFrom = new Vector3();
  const carCenter = new Vector3(CAR_X, 0.8, 0);

  // Aim the camera so the car lands at a chosen screen position (NDC -1..1) for each layout.
  function aimAt(ndcX, ndcY, aspect) {
    const d = carCenter.clone().sub(camBase);
    const yawCar = Math.atan2(d.x, -d.z);
    const pitchCar = Math.atan2(d.y, Math.hypot(d.x, d.z));
    const tanV = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const yaw = yawCar - Math.atan(ndcX * tanV * aspect);
    const pitch = pitchCar - Math.atan(ndcY * tanV);
    lookBase.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(10).add(camBase);
  }

  function frame(aspect) {
    if (aspect >= 1.25) {
      // Desktop: car right of the headline
      camera.fov = 30;
      camBase.set(CAR_X + 3.2, 3.6, 13);
      aimAt(0.14, -0.3, aspect);
    } else if (aspect >= 0.85) {
      camera.fov = 36;
      camBase.set(CAR_X + 3.6, 4, 15.5);
      aimAt(0.08, -0.34, aspect);
    } else if (aspect >= 0.5) {
      // Tablet portrait: car below the copy
      camera.fov = 42;
      camBase.set(CAR_X + 3.4, 4, 17);
      aimAt(0.04, -0.36, aspect);
    } else {
      // Phone: the hero is taller than the copy; park the car in the space below it
      camera.fov = 40;
      camBase.set(CAR_X + 3.6, 4.4, 22);
      aimAt(0.06, -0.38, aspect);
    }
    introFrom.copy(camBase).add(new Vector3(-3, 6, 14));
    lookFrom.copy(lookBase).add(new Vector3(0, 2, -10));
    camera.updateProjectionMatrix();
  }

  /* Interaction state ----------------------------------------------------- */
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (finePointer && !reduceMotion) {
    window.addEventListener('pointermove', (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });
  }

  // Scroll parallax relative to the card: -0.5 (entering from below) … 0.5 (leaving at the top)
  let scrollP = 0;
  let scrollS = 0;
  const hero = canvas.parentElement;
  const onScroll = () => {
    const r = hero.getBoundingClientRect();
    const vh = window.innerHeight || 1;
    scrollP = MathUtils.clamp((vh - r.top) / (vh + r.height), 0, 1) - 0.5;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // The intro camera swoop is wall-clock based so it always lasts INTRO_MS, even at low frame rates.
  const INTRO_MS = 3400;
  let introStartAt = reduceMotion ? -Infinity : null;
  let introT = reduceMotion ? 1 : 0;
  const startIntro = () => { if (introStartAt === null) introStartAt = performance.now(); };
  // Start the swoop the first time the card is properly in view
  const introObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      startIntro();
      introObserver.disconnect();
    }
  }, { threshold: 0.35 });
  introObserver.observe(hero);

  /* Simulation ------------------------------------------------------------ */
  const timer = new Timer();
  timer.connect(document);
  let t = 0;
  const camPos = new Vector3();
  const lookAt = new Vector3();
  const easeOut = (x) => 1 - (1 - x) ** 3;
  const wrap = (z, span) => (z < NEAR - span ? z + span : z);

  function step(dt) {
    t += dt;
    if (introStartAt !== null && introT < 1) introT = MathUtils.clamp((performance.now() - introStartAt) / INTRO_MS, 0, 1);
    const k = easeOut(introT);
    const speed = 15 * (0.25 + 0.75 * k);
    const dz = speed * dt;

    // Road props flow away from the camera (car drives toward +z)
    for (let i = 0; i < DASH_COUNT; i++) {
      dashZ[i] = wrap(dashZ[i] - dz, DASH_SPAN);
      dummy.position.set(0, 0.014, dashZ[i]);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      dashes.setMatrixAt(i, dummy.matrix);
    }
    dashes.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < STUD_PER_SIDE; i++) {
      studZ[i] = wrap(studZ[i] - dz, STUD_SPAN);
      dummy.position.set(ROAD_W / 2 - 0.62, 0.03, studZ[i]);
      dummy.updateMatrix();
      studs.setMatrixAt(i, dummy.matrix);
      dummy.position.x = -(ROAD_W / 2 - 0.62);
      dummy.updateMatrix();
      studs.setMatrixAt(i + STUD_PER_SIDE, dummy.matrix);
    }
    studs.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < POST_PER_SIDE; i++) {
      postZ[i] = wrap(postZ[i] - dz, POST_SPAN);
      dummy.position.set(ROAD_W / 2 + 0.6, 0.31, postZ[i]);
      dummy.updateMatrix();
      posts.setMatrixAt(i, dummy.matrix);
      dummy.position.x = -(ROAD_W / 2 + 0.6);
      dummy.updateMatrix();
      posts.setMatrixAt(i + POST_PER_SIDE, dummy.matrix);
    }
    posts.instanceMatrix.needsUpdate = true;

    let nearest = null;
    let nearestD = Infinity;
    for (const lamp of lamps) {
      lamp.position.z = wrap(lamp.position.z - dz, LAMP_SPAN);
      if (lamp.userData.side < 0) {
        const d = Math.abs(lamp.position.z - car.position.z);
        if (d < nearestD) { nearestD = d; nearest = lamp; }
      }
    }
    // Fake "passing under a streetlight" highlight on the car paint
    if (nearest) {
      lampLight.position.set(nearest.position.x + ARM, 5.6, nearest.position.z);
      lampLight.intensity = 70 * Math.exp(-((nearestD / 6) ** 2));
    }

    for (let i = 0; i < TREE_COUNT; i++) {
      const tr = treeData[i];
      tr.z = wrap(tr.z - dz, TREE_SPAN);
      dummy.position.set(tr.x, tr.h / 2, tr.z);
      dummy.scale.set(tr.r, tr.h, tr.r);
      dummy.updateMatrix();
      trees.setMatrixAt(i, dummy.matrix);
    }
    trees.instanceMatrix.needsUpdate = true;
    dummy.scale.set(1, 1, 1);

    tex.asphalt.offset.y = (tex.asphalt.offset.y - dz / TILE) % 1;

    // Wheels roll, body bobs gently
    const spin = (speed * dt) / 0.36;
    for (const w of wheels) w.rotation.z -= spin;
    car.position.y = Math.sin(t * 11) * 0.006 + Math.sin(t * 1.7) * 0.008;
    car.position.x = CAR_X + Math.sin(t * 0.32) * 0.14;
    car.rotation.x = Math.sin(t * 0.9) * 0.006;

    // Camera: intro swoop + pointer parallax + scroll pull-back
    pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 2.5);
    pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 2.5);
    scrollS += (scrollP - scrollS) * Math.min(1, dt * 6);

    camPos.lerpVectors(introFrom, camBase, k);
    lookAt.lerpVectors(lookFrom, lookBase, k);
    const sway = finePointer ? 0 : Math.sin(t * 0.25) * 0.35;
    camPos.x += pointer.sx * 0.9 + sway;
    camPos.y += -pointer.sy * 0.45 + scrollS * 2.4;
    camPos.z += scrollS * 4;
    lookAt.y += -scrollS * 0.6;

    camera.position.copy(camPos);
    camera.lookAt(lookAt);
  }

  function renderStatic() {
    step(0);
    renderer.render(scene, camera);
  }

  /* Resize ---------------------------------------------------------------- */
  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    frame(camera.aspect);
    if (!running) renderStatic();
  }

  /* Loop with visibility pausing ----------------------------------------- */
  let running = false;
  let inViewport = true;
  let firstFrame = true;

  function tick(time) {
    timer.update(time);
    const dt = MathUtils.clamp(timer.getDelta(), 0, 0.05);
    step(dt);
    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      canvas.classList.add('is-ready');
    }
  }

  function updateLoop() {
    const shouldRun = !reduceMotion && inViewport && !document.hidden;
    if (shouldRun === running) return;
    running = shouldRun;
    if (running) {
      timer.reset();
      renderer.setAnimationLoop(tick);
    } else {
      renderer.setAnimationLoop(null);
    }
  }

  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([entry]) => {
    inViewport = entry.isIntersecting;
    updateLoop();
  }).observe(canvas);
  document.addEventListener('visibilitychange', updateLoop);

  resize();
  if (reduceMotion) {
    renderStatic();
    canvas.classList.add('is-ready');
  }
  updateLoop();

}

/* -------------------------------------------------------------------------- */
/* Boot (at the end so every helper above is initialised)                      */
/* -------------------------------------------------------------------------- */
if (canvas && supportsWebGL()) {
  try {
    init();
  } catch (err) {
    // The CSS gradient behind the canvas remains as a graceful fallback.
    console.warn('[hero] 3D scene disabled:', err);
  }
}
