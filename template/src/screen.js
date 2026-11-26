// ===== Tela do app desenhada em canvas (mesma imagem na versão 2D e na 3D) =====
import { C, ctext, rrect, clamp } from './core.js';
import { PHONE } from './gl.js';

export const SCR = { w: (PHONE.w - PHONE.bezel * 2) * 2, h: (PHONE.h - PHONE.bezel * 2) * 2 };
const NAVY = C.navy, CY = C.cyan;
const navyA = a => `rgba(10,0,128,${a})`, cyA = a => `rgba(0,188,255,${a})`;

export function makeScreenCanvas() {
  const c = document.createElement('canvas'); c.width = SCR.w; c.height = SCR.h; return c;
}
function statusBar(x) {
  ctext(x, '9:41', 70, 92, 38, '#111');
  x.fillStyle = '#0b0b10'; rrect(x, SCR.w / 2 - 125, 40, 250, 70, 35); x.fill();
  // sinal e bateria
  x.fillStyle = '#111';
  [0, 1, 2, 3].forEach(i => { rrect(x, 640 + i * 18, 92 - 12 - i * 8, 11, 12 + i * 8, 3); x.fill(); });
  x.lineWidth = 4; x.strokeStyle = '#111'; rrect(x, 718, 68, 52, 26, 8); x.stroke(); rrect(x, 723, 73, 38, 16, 4); x.fill();
}
// st: { chart: 0..1 (desenho da curva), live: tempo para pulsar o ponto }
export function drawAccount(x, logo, st = {}) {
  const w = SCR.w, h = SCR.h;
  x.clearRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
  statusBar(x);
  if (logo) x.drawImage(logo, 56, 150, 300, 300 * logo.height / logo.width);
  ctext(x, 'Seu saldo', 64, 360, 46, navyA(0.55));
  ctext(x, 'R$ 2.450,00', 60, 470, 112, NAVY);
  x.fillStyle = cyA(0.16); rrect(x, 60, 512, 410, 74, 37); x.fill();
  ctext(x, 'rende todo dia útil', 92, 562, 38, NAVY);
  // gráfico
  x.fillStyle = navyA(0.06); rrect(x, 60, 640, w - 120, 430, 40); x.fill();
  const pts = [[110, 1000], [230, 975], [350, 950], [470, 905], [590, 860], [700, 790]];
  const p = clamp(st.chart ?? 1);
  if (p > 0) {
    x.lineWidth = 12; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = CY;
    x.beginPath(); x.moveTo(...pts[0]);
    const segs = pts.length - 1, f = p * segs; let last = pts[0];
    for (let i = 1; i <= segs; i++) {
      const k = clamp(f - (i - 1)); if (k <= 0) break;
      const a = pts[i - 1], b = pts[i]; last = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; x.lineTo(...last);
    }
    x.stroke();
    x.fillStyle = NAVY; x.beginPath(); x.arc(last[0], last[1], 17 + 3 * Math.sin((st.live || 0) * 6), 0, Math.PI * 2); x.fill();
  }
  // atalhos
  const items = [['Pix', 'pix'], ['Boleto', 'bar'], ['Cartão', 'card']];
  items.forEach(([lab, ic], i) => {
    const cx = 175 + i * 237, cy = 1190;
    x.fillStyle = cyA(0.18); x.beginPath(); x.arc(cx, cy, 82, 0, Math.PI * 2); x.fill();
    icon(x, ic, cx, cy);
    ctext(x, lab, cx, cy + 140, 40, NAVY, 'center');
  });
  x.fillStyle = navyA(0.07); rrect(x, 60, 1440, w - 120, 150, 36); x.fill();
  ctext(x, 'Rendimento de hoje', 104, 1530, 40, NAVY);
  ctext(x, 'R$ 1,23', w - 104, 1532, 46, NAVY, 'right');
}
export function icon(x, ic, cx, cy, s = 1, col = C.navy) {
  x.save(); x.translate(cx, cy); x.scale(s, s); x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 9; x.lineCap = 'round'; x.lineJoin = 'round';
  if (ic === 'pix') {
    x.beginPath(); x.moveTo(-34, -14); x.lineTo(34, -14); x.moveTo(18, -30); x.lineTo(34, -14); x.lineTo(18, 2);
    x.moveTo(34, 16); x.lineTo(-34, 16); x.moveTo(-18, 0); x.lineTo(-34, 16); x.lineTo(-18, 32); x.stroke();
  } else if (ic === 'bar') {
    [-30, -20, -12, -2, 6, 16, 24, 32].forEach((bx, i) => x.fillRect(bx - 2, -26, i % 3 ? 4 : 7, 52));
  } else if (ic === 'card') {
    rrect(x, -38, -26, 76, 52, 10); x.stroke(); x.beginPath(); x.moveTo(-38, -6); x.lineTo(38, -6); x.stroke();
  }
  x.restore();
}

// ---------- telas extras ----------
function head(x, logo, title) {
  const w = SCR.w; x.clearRect(0, 0, w, SCR.h); x.fillStyle = '#fff'; x.fillRect(0, 0, w, SCR.h);
  statusBar(x); if (logo) x.drawImage(logo, 56, 150, 300, 300 * logo.height / logo.width);
  if (title) ctext(x, title, 60, 330, 92, NAVY);
}
export function drawPix(x, logo, st = {}) {
  const w = SCR.w; head(x, logo, 'Pix');
  [['ilimitado', 60, 230], ['sem taxa', 312, 200]].forEach(([s, px, pw]) => { x.fillStyle = cyA(0.16); rrect(x, px, 370, pw, 70, 35); x.fill(); ctext(x, s, px + pw / 2, 418, 36, NAVY, 'center'); });
  ctext(x, 'R$ 150,00', w / 2, 600, 124, NAVY, 'center');
  x.fillStyle = navyA(0.06); rrect(x, 60, 680, w - 120, 150, 36); x.fill();
  x.fillStyle = CY; x.beginPath(); x.arc(150, 755, 50, 0, Math.PI * 2); x.fill(); ctext(x, 'AS', 150, 770, 40, NAVY, 'center');
  ctext(x, 'Ana Souza', 230, 772, 52, NAVY);
  x.fillStyle = navyA(0.06); rrect(x, 60, 860, w - 120, 150, 36); x.fill();
  ctext(x, 'Tarifa', 100, 952, 46, navyA(0.7)); ctext(x, 'R$ 0,00', w - 100, 954, 52, NAVY, 'right');
  const press = st.press || 0;
  x.save(); x.translate(w / 2, 1530); x.scale(1 - 0.05 * press, 1 - 0.05 * press);
  x.fillStyle = NAVY; rrect(x, -(w - 120) / 2, -80, w - 120, 160, 80); x.fill();
  ctext(x, st.sent ? 'Enviado' : 'Pagar', 0, 20, 58, '#fff', 'center'); x.restore();
  if (st.ripple > 0 && st.ripple < 1) { x.fillStyle = `rgba(255,255,255,${0.35 * (1 - st.ripple)})`; x.beginPath(); x.arc(w / 2, 1530, 60 + 380 * st.ripple, 0, Math.PI * 2); x.fill(); }
}
export function drawBoleto(x, logo, st = {}) {
  const w = SCR.w; head(x, logo, 'Boleto');
  x.fillStyle = navyA(0.06); rrect(x, 60, 380, w - 120, 260, 36); x.fill();
  let seed = 5; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  x.fillStyle = NAVY; for (let bx = 100; bx < w - 110;) { const bw = 4 + Math.floor(r() * 3) * 4; x.fillRect(bx, 420, bw, 180); bx += bw + 6 + Math.floor(r() * 3) * 3; }
  if (st.scan > 0 && st.scan < 1) { const sxp = 90 + (w - 180) * st.scan; x.fillStyle = 'rgba(0,188,255,.9)'; x.fillRect(sxp - 4, 400, 8, 220); x.fillStyle = 'rgba(0,188,255,.18)'; x.fillRect(90, 400, sxp - 90, 220); }
  const v = st.val || 0; if (v > 0) { x.globalAlpha = Math.min(1, v); ctext(x, 'R$ 89,90', w / 2, 800, 124, NAVY, 'center'); x.globalAlpha = 1; }
  const c = st.check || 0;
  if (c > 0) {
    const s = Math.min(1, c * 1.6);
    x.fillStyle = CY; x.beginPath(); x.arc(w / 2, 1080, 170 * s, 0, Math.PI * 2); x.fill();
    const k = Math.max(0, (c - 0.35) / 0.65);
    if (k > 0) { x.strokeStyle = NAVY; x.lineWidth = 34; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath();
      const p = [[w / 2 - 80, 1085], [w / 2 - 20, 1145], [w / 2 + 90, 1015]];
      const L1 = Math.hypot(60, 60), L2 = Math.hypot(110, 130), tot = (L1 + L2) * k;
      x.moveTo(...p[0]); if (tot <= L1) x.lineTo(p[0][0] + 60 * tot / L1, p[0][1] + 60 * tot / L1); else { x.lineTo(...p[1]); const q = (tot - L1) / L2; x.lineTo(p[1][0] + 110 * q, p[1][1] - 130 * q); } x.stroke(); }
    if (c >= 1) ctext(x, 'pago pelo app', w / 2, 1380, 60, NAVY, 'center');
  }
}
export function drawAbrir(x, st = {}) {
  const w = SCR.w; x.clearRect(0, 0, w, SCR.h); x.fillStyle = '#fff'; x.fillRect(0, 0, w, SCR.h);
  ctext(x, 'Abrir conta', 70, 250, 96, NAVY);
  const steps = st.steps || [0, 0, 0];
  steps.forEach((s, i) => { x.fillStyle = navyA(0.1); rrect(x, 70 + i * 232, 310, 212, 22, 11); x.fill(); x.fillStyle = CY; rrect(x, 70 + i * 232, 310, 212 * Math.min(1, s), 22, 11); x.fill(); });
  ['Dados', 'Selfie', 'Documento'].forEach((lab, i) => {
    const y = 520 + i * 200, s = steps[i];
    x.fillStyle = s > 0 ? CY : navyA(0.1); x.beginPath(); x.arc(140, y, 62 * (s > 0 ? Math.min(1.1, 0.6 + s) : 1), 0, Math.PI * 2); x.fill();
    if (s > 0.3) { x.strokeStyle = NAVY; x.lineWidth = 16; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(110, y + 2); x.lineTo(132, y + 26); x.lineTo(172, y - 24); x.stroke(); }
    ctext(x, lab, 240, y + 28, 78, s > 0 ? NAVY : navyA(0.45));
  });
  const b = st.btn || 0;
  x.fillStyle = b > 0 ? `rgba(0,188,255,${0.25 + 0.75 * b})` : navyA(0.1); rrect(x, 70, 1440, w - 140, 190, 95); x.fill();
  ctext(x, 'Conta aberta', w / 2, 1560, 66, b > 0.5 ? NAVY : navyA(0.4), 'center');
}
export const BTN = { x: 70, y: 1440, w: SCR.w - 140, h: 190 };
export function drawInsta(x, foto, st = {}) {
  const w = SCR.w; x.clearRect(0, 0, w, SCR.h); x.fillStyle = '#fff'; x.fillRect(0, 0, w, SCR.h);
  statusBar(x);
  const tw = ctext(x, 'naama.ia', 56, 250, 64, '#111');
  badge(x, 56 + tw + 40, 228, 26);
  // foto
  x.save(); x.beginPath(); x.arc(170, 470, 118, 0, Math.PI * 2); x.closePath(); x.clip(); if (foto) x.drawImage(foto, 52, 352, 236, 236); x.restore();
  x.lineWidth = 10; x.strokeStyle = CY; x.beginPath(); x.arc(170, 470, 130, 0, Math.PI * 2); x.stroke();
  [['223', 'posts', 400], ['33,4 mil', 'seguidores', 560], ['550', 'seguindo', 720]].forEach(([n, l, cx]) => { ctext(x, n, cx, 470, 50, '#111', 'center'); ctext(x, l, cx, 520, 32, '#333', 'center'); });
  ctext(x, 'Naamã Rodrigues | Vídeos com IA', 56, 690, 42, '#111');
  ['Diretor Criativo de IA', 'Filmes publicitários', 'Vídeos realistas e motion com IA'].forEach((s, i) => ctext(x, s, 56, 750 + i * 52, 36, '#222'));
  const hl = st.link || 0;
  if (hl > 0) { x.fillStyle = `rgba(0,188,255,${0.22 * hl})`; rrect(x, 44, 880, 560, 66, 33); x.fill(); }
  x.strokeStyle = NAVY; x.lineWidth = 6; x.beginPath(); x.ellipse(80, 912, 16, 10, -0.6, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.ellipse(100, 912, 16, 10, -0.6, 0, Math.PI * 2); x.stroke();
  ctext(x, 'nr7studio.com.br/black', 130, 926, 38, NAVY);
  const f = st.follow || 0, p = st.press || 0;
  x.save(); x.translate(56 + 175, 1040); x.scale(1 - 0.06 * p, 1 - 0.06 * p);
  x.fillStyle = f > 0.5 ? '#EFEFF4' : NAVY; rrect(x, -175, -50, 350, 100, 24); x.fill();
  ctext(x, f > 0.5 ? 'Seguindo' : 'Seguir', 0, 16, 42, f > 0.5 ? '#111' : '#fff', 'center'); x.restore();
  x.fillStyle = '#EFEFF4'; rrect(x, 430, 990, 340, 100, 24); x.fill(); ctext(x, 'Mensagem', 600, 1056, 42, '#111', 'center');
  if (st.ripple > 0 && st.ripple < 1) { x.fillStyle = `rgba(0,188,255,${0.3 * (1 - st.ripple)})`; x.beginPath(); x.arc(st.rx || 231, st.ry || 1040, 40 + 220 * st.ripple, 0, Math.PI * 2); x.fill(); }
  // grade (só o topo, sem o feed)
  const g = x.createLinearGradient(0, 1140, 0, 1300); g.addColorStop(0, 'rgba(0,0,0,.06)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 1140, w, 160);
}
export const INSTA = { seguir: [231, 1040], link: [300, 912] };
function badge(x, cx, cy, r) {
  x.fillStyle = CY; x.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = i % 2 ? r * 0.86 : r; x.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)); } x.closePath(); x.fill();
  x.strokeStyle = '#fff'; x.lineWidth = r * 0.24; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(cx - r * 0.4, cy); x.lineTo(cx - r * 0.1, cy + r * 0.32); x.lineTo(cx + r * 0.45, cy - r * 0.32); x.stroke();
}
export { badge };
