// ===== 3D (Three.js): celular, cartão, moedas. 1 unidade = 1 px no plano z=0 =====
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { W, H, LITE, QS } from './core.js';

export const FOV = 24;
export const DIST = (H / 2) / Math.tan(THREE.MathUtils.degToRad(FOV / 2));

export function initGL(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: !!navigator.webdriver, powerPreference: LITE ? 'low-power' : 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(Math.round(W * QS), Math.round(H * QS), false);
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(FOV, W / H, 10, 20000);
  camera.position.set(0, 0, DIST);
  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(-600, 900, 1400); scene.add(key);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const root = new THREE.Group(); scene.add(root);
  return { renderer, scene, camera, root };
}
// converte coordenada de tela (px, y para baixo) para mundo 3D
export const sx = x => x - W / 2;
export const sy = y => H / 2 - y;

function rrShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function planeUV(geo, w, h) { // remapeia UV de ShapeGeometry para 0..1
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  uv.needsUpdate = true; return geo;
}

// ---------- Celular ----------
export const PHONE = { w: 440, h: 900, r: 74, d: 26, bezel: 14 };
export function makePhone(screenCanvas) {
  const { w, h, r, d, bezel } = PHONE;
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xe9ebf1, metalness: 0.85, roughness: 0.26, envMapIntensity: 1.1 });
  const bodyGeo = new THREE.ExtrudeGeometry(rrShape(w - 8, h - 8, r - 4), { depth: d - 8, bevelEnabled: true, bevelThickness: 4, bevelSize: 4, bevelSegments: 6, curveSegments: 24 });
  bodyGeo.translate(0, 0, -(d - 8) / 2);
  const body = new THREE.Mesh(bodyGeo, frameMat); g.add(body);
  // vidro frontal preto
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(rrShape(w - 10, h - 10, r - 6), 24), new THREE.MeshStandardMaterial({ color: 0x0b0b10, metalness: 0.2, roughness: 0.12 }));
  glass.position.z = d / 2 + 0.6; g.add(glass);
  // tela
  const tex = new THREE.CanvasTexture(screenCanvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = LITE ? 2 : 8;
  const sw = w - bezel * 2, sh = h - bezel * 2;
  const screen = new THREE.Mesh(planeUV(new THREE.ShapeGeometry(rrShape(sw, sh, r - bezel), 24), sw, sh), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  screen.position.z = d / 2 + 1.2; g.add(screen);
  // traseira
  const back = new THREE.Mesh(new THREE.ShapeGeometry(rrShape(w - 10, h - 10, r - 6), 24), new THREE.MeshStandardMaterial({ color: 0xf1f2f6, metalness: 0.1, roughness: 0.35 }));
  back.rotation.y = Math.PI; back.position.z = -d / 2 - 0.6; g.add(back);
  const cam = new THREE.Mesh(new THREE.ShapeGeometry(rrShape(150, 150, 40), 12), new THREE.MeshStandardMaterial({ color: 0xd9dbe2, metalness: 0.6, roughness: 0.3 }));
  cam.rotation.y = Math.PI; cam.position.set(w / 2 - 110, h / 2 - 110, -d / 2 - 1.5); g.add(cam);
  // pivô para a frente ficar em z=0 (casa com a versão 2D no swap)
  const pivot = new THREE.Group(); g.position.z = -d / 2; pivot.add(g);
  pivot.userData = { tex, inner: g };
  return pivot;
}

// ---------- Cartão ----------
export const CARD = { h: 790, w: 790 * 609 / 931, r: 32, d: 6 };
export function makeCard(frontImg, backImg) {
  const { w, h, r, d } = CARD;
  const g = new THREE.Group();
  const edge = new THREE.MeshStandardMaterial({ color: 0x1a2030, metalness: 0.7, roughness: 0.35 });
  const geo = new THREE.ExtrudeGeometry(rrShape(w, h, r), { depth: d, bevelEnabled: false, curveSegments: 24 });
  geo.translate(0, 0, -d / 2);
  g.add(new THREE.Mesh(geo, edge));
  const mk = img => { const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LITE ? 2 : 8; t.needsUpdate = true; return t; };
  const faceMat = img => new THREE.MeshBasicMaterial({ map: mk(img), toneMapped: false });
  const front = new THREE.Mesh(planeUV(new THREE.ShapeGeometry(rrShape(w, h, r), 24), w, h), faceMat(frontImg));
  front.position.z = d / 2 + 0.3; g.add(front);
  // brilho (sheen) que corre na superfície conforme o cartão gira
  const sc = document.createElement('canvas'); sc.width = 512; sc.height = 64; const sx2 = sc.getContext('2d');
  const gr = sx2.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0.3, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.7, 'rgba(255,255,255,0)');
  sx2.fillStyle = gr; sx2.fillRect(0, 0, 512, 64);
  const sheenT = new THREE.CanvasTexture(sc); sheenT.wrapS = THREE.ClampToEdgeWrapping;
  const sheen = new THREE.Mesh(planeUV(new THREE.ShapeGeometry(rrShape(w, h, r), 24), w, h), new THREE.MeshBasicMaterial({ map: sheenT, transparent: true, blending: THREE.AdditiveBlending, opacity: 0.22, depthWrite: false }));
  sheen.position.z = d / 2 + 0.6; g.add(sheen); g.userData.sheen = sheenT;
  const back = new THREE.Mesh(planeUV(new THREE.ShapeGeometry(rrShape(w, h, r), 24), w, h), faceMat(backImg));
  back.rotation.y = Math.PI; back.position.z = -d / 2 - 0.3; g.add(back);
  return g;
}

// ---------- Moeda dourada ----------
function coinFaceCanvas() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  let g = x.createRadialGradient(200, 170, 30, 256, 256, 260);
  g.addColorStop(0, '#FFE58A'); g.addColorStop(0.45, '#F2B632'); g.addColorStop(1, '#C27A12');
  x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  // aro
  x.lineWidth = 26; x.strokeStyle = '#E7A425'; x.beginPath(); x.arc(256, 256, 226, 0, Math.PI * 2); x.stroke();
  x.lineWidth = 8; x.strokeStyle = 'rgba(255,240,170,0.9)'; x.beginPath(); x.arc(256, 256, 210, Math.PI * 0.9, Math.PI * 1.9); x.stroke();
  x.strokeStyle = 'rgba(140,80,0,0.55)'; x.beginPath(); x.arc(256, 256, 212, Math.PI * 1.9, Math.PI * 2.9); x.stroke();
  // $ em relevo
  x.font = 'bold 300px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = 'rgba(120,60,0,0.55)'; x.fillText('$', 266, 276);
  x.fillStyle = 'rgba(255,245,190,0.95)'; x.fillText('$', 248, 258);
  x.fillStyle = '#E9A62A'; x.fillText('$', 256, 266);
  return c;
}
function coinEdgeCanvas() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 32; const x = c.getContext('2d');
  for (let i = 0; i < 128; i++) { x.fillStyle = i % 2 ? '#B87414' : '#F0B53A'; x.fillRect(i * 4, 0, 4, 32); }
  return c;
}
let coinGeo, coinMats;
export const COIN_R = 62;
export function makeCoin() {
  if (!coinGeo) {
    coinGeo = new THREE.CylinderGeometry(COIN_R, COIN_R, 12, 64, 1);
    const face = new THREE.CanvasTexture(coinFaceCanvas()); face.colorSpace = THREE.SRGBColorSpace;
    const edgeT = new THREE.CanvasTexture(coinEdgeCanvas()); edgeT.colorSpace = THREE.SRGBColorSpace; edgeT.wrapS = THREE.RepeatWrapping;
    const side = new THREE.MeshStandardMaterial({ map: edgeT, metalness: 0.9, roughness: 0.3, color: 0xffffff });
    const cap = new THREE.MeshStandardMaterial({ map: face, metalness: 0.5, roughness: 0.38, envMapIntensity: 0.6, color: 0xffffff, emissive: new THREE.Color(0x000000) });
    coinMats = [side, cap, cap];
  }
  const m = new THREE.Mesh(coinGeo, coinMats.map(x => x)); // compartilha materiais
  const pivot = new THREE.Group(); m.rotation.x = Math.PI / 2; pivot.add(m);
  return pivot;
}
export function coinCapMaterial() { return coinMats[1]; }

// sombra suave (sprite) atrás dos objetos
export function makeShadow(w, h) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, color: 0x00305a, opacity: 0.25, depthWrite: false }));
  return m;
}
export { THREE };
