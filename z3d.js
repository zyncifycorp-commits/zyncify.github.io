// A real 3D Zyncify Z, extruded from the logo's own outline.
import * as THREE from './lib/three.module.min.js';
import { SVGLoader } from './lib/SVGLoader.js';
import { RoomEnvironment } from './lib/RoomEnvironment.js';

const BRAND = ['#01abfb', '#2e30e8', '#8329ea', '#ff4eb4'];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function gradientAt(t) {
  const stops = BRAND.map((c) => new THREE.Color(c));
  const seg = Math.min(stops.length - 2, Math.floor(t * (stops.length - 1)));
  const local = t * (stops.length - 1) - seg;
  return stops[seg].clone().lerp(stops[seg + 1], local);
}

export async function mountZ(canvas, opts = {}) {
  const theme = opts.theme || 'light';
  const paths = await (await fetch(opts.pathsUrl || 'assets/z-paths.json')).json();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg">${paths.map((d) => `<path d="${d}"/>`).join('')}</svg>`;
  const data = new SVGLoader().parse(svg);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!opts.capture });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = theme === 'pearl' ? THREE.ACESFilmicToneMapping : THREE.NeutralToneMapping; // Neutral keeps brand colours saturated
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = theme === 'dark' ? 0.45 : theme === 'pearl' ? 1.0 : 0.6;

  const camera = new THREE.PerspectiveCamera(30, 1, 1, 5000);
  camera.position.set(0, 0, 1350);

  // Geometry from the logo paths
  const group = new THREE.Group();
  const geos = [];
  data.paths.forEach((p) => SVGLoader.createShapes(p).forEach((s) => {
    geos.push(new THREE.ExtrudeGeometry(s, { depth: 70, bevelEnabled: true, bevelThickness: 16, bevelSize: 12, bevelSegments: 10, curveSegments: 40 }));
  }));
  const box = new THREE.Box3();
  geos.forEach((g) => { g.computeBoundingBox(); box.union(g.boundingBox); });
  const c = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());

  let material;
  if (theme === 'pearl') {
    material = new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 0.35, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 900] });
  } else {
    material = new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.0, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.08 });
  }
  geos.forEach((g) => {
    g.translate(-c.x, -c.y, -35);
    const pos = g.attributes.position;
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      // diagonal: bottom-left cyan to top-right pink (SVG y points down)
      const nx = (pos.getX(i) / size.x) + 0.5, ny = (pos.getY(i) / size.y) + 0.5;
      const t = Math.min(1, Math.max(0, (nx + ny) / 2));
      const k = gradientAt(t);
      col[i * 3] = k.r; col[i * 3 + 1] = k.g; col[i * 3 + 2] = k.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    group.add(new THREE.Mesh(g, material));
  });
  group.scale.set(1, -1, 1); // SVG y-down to 3D y-up
  const pivot = new THREE.Group();
  pivot.add(group);
  scene.add(pivot);

  // Lights
  const key = new THREE.DirectionalLight('#ffffff', 1.6);
  key.position.set(400, 600, 900); scene.add(key);
  const rimA = new THREE.PointLight('#ff4eb4', 6, 2400, 1.2); rimA.position.set(-700, 300, 200); scene.add(rimA);
  const rimB = new THREE.PointLight('#01abfb', 6, 2400, 1.2); rimB.position.set(700, -400, 300); scene.add(rimB);
  const amb = new THREE.AmbientLight('#ffffff', 0.35); scene.add(amb);
  const setTheme = (t) => {
    const dark = t === 'dark';
    rimA.visible = rimB.visible = dark; amb.visible = !dark;
    rimA.intensity = rimB.intensity = 3;
    key.intensity = dark ? 1.5 : 1.7;
    amb.intensity = 0.25;
    renderer.toneMappingExposure = 1.0;
    scene.environmentIntensity = t === 'pearl' ? 1.0 : (dark ? 0.22 : 0.28);
  };
  setTheme(theme);

  const fit = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const target = (opts.fill || 0.62) * Math.min(1, camera.aspect);
    const dist = (size.y / target) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.position.z = dist;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(fit).observe(canvas);
  fit();

  // Motion: mouse tilt, scroll turn, idle float
  const host = opts.host || canvas;
  let mx = 0, my = 0, tx = 0, ty = 0, scrollTurn = 0;
  host.addEventListener('pointermove', (e) => {
    const r = host.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
  });
  host.addEventListener('pointerleave', () => { tx = ty = 0; });
  const onScroll = () => {
    const r = host.getBoundingClientRect();
    scrollTurn = Math.max(-1, Math.min(1, -r.top / Math.max(1, r.height)));
  };
  addEventListener('scroll', onScroll, { passive: true });

  const base = opts.baseRotation || { x: -0.12, y: -0.38 };
  const pose = { x: base.x, y: base.y, z: 0 };
  const clock = new THREE.Clock();
  let visible = true, active = opts.active !== false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  const frame = () => {
    requestAnimationFrame(frame);
    if ((!visible || !active) && !opts.capture) return;
    const t = reduce ? 0 : clock.getElapsedTime();
    mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
    const d = opts.drive ? opts.drive() : null;
    if (d) { pose.y += (d.y - pose.y) * 0.08; pose.x += (d.x - pose.x) * 0.08; pose.z += ((d.z || 0) - pose.z) * 0.08; }
    pivot.rotation.y = (d ? pose.y : base.y + scrollTurn * 1.4) + mx * 0.45 + Math.sin(t * 0.5) * 0.12;
    pivot.rotation.x = (d ? pose.x : base.x) + my * 0.25 + Math.sin(t * 0.35) * 0.05;
    pivot.rotation.z = d ? pose.z : 0;
    pivot.position.y = Math.sin(t * 0.8) * 10;
    renderer.render(scene, camera);
  };
  frame();
  return { renderer, setTheme, setActive: (v) => { active = v; } };
}
