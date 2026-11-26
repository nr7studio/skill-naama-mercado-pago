// ===== Núcleo: tempo, curvas, texto com acentos vetoriais =====
import gsap from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
gsap.registerPlugin(CustomEase);

export const W = 1920, H = 1080, FPS = 60;
// celular/tablet: modo leve (menos memória de GPU, sem filtros de desfoque)
export const LITE = /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent)) || /lite/.test(location.hash);
export const QS = LITE ? 2 / 3 : 1;   // escala interna dos canvas
export const C = { yellow: '#FFE600', navy: '#0A0080', cyan: '#00BCFF', white: '#FFFFFF' };

// Curvas assimétricas (CustomEase). Nada linear, nada de ease-in-out genérico.
export const E = {
  exit: CustomEase.create('mpExit', 'M0,0 C0.5,0 0.72,0.04 0.84,0.16 0.93,0.26 0.98,0.55 1,1'), // parada -> explode
  enter: CustomEase.create('mpEnter', 'M0,0 C0.02,0.38 0.12,0.78 0.3,0.92 0.5,1 0.7,1 1,1'),   // chega rápido, freia forte
  flip: CustomEase.create('mpFlip', 'M0,0 C0.6,0 0.44,0.94 0.68,0.99 0.82,1.01 0.92,1 1,1'),   // recomposição (pico de velocidade mais curvo)
  snap: CustomEase.create('mpSnap', 'M0,0 C0.72,0 0.8,0.08 0.86,0.42 0.91,0.82 0.95,0.99 1,1'),  // segura e explode
  pop: CustomEase.create('mpPop', 'M0,0 C0.16,0.62 0.28,1.08 0.46,1.08 0.62,1.08 0.78,0.995 1,1'), // overshoot ~8%
  drift: CustomEase.create('mpDrift', 'M0,0 C0.12,0.34 0.36,0.72 0.62,0.88 0.78,0.95 0.9,0.99 1,1'),     // desaceleração longa
  inQ: CustomEase.create('mpIn', 'M0,0 C0.55,0 0.8,0.18 1,1'),
};

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, u) => a + (b - a) * u;
export const prog = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
export const seg = (t, t0, t1, a, b, ease = E.flip) => lerp(a, b, ease(prog(t, t0, t1)));
// K(t, [[t0,v0],[t1,v1,ease],...]) : keyframes, cada chave define a curva até ela
export function K(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, ez] = keys[i];
    if (t < t1) { const [t0, v0] = keys[i - 1]; return lerp(v0, v1, (ez || E.flip)((t - t0) / (t1 - t0))); }
  }
  return keys[keys.length - 1][1];
}
// mola subamortecida: 0 -> 1 com overshoot
export function spring(u, w0 = 24, z = 0.6) {
  if (u <= 0) return 0;
  const wd = w0 * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w0 * u) * (Math.cos(wd * u) + (z * w0 / wd) * Math.sin(wd * u));
}
// saída com momentum + entrada com a MESMA velocidade no corte (velocity matching)
// exit: x = d1*u^p (velocidade final p*d1/T1); entry: x = d2*(1-(1-u)^q), d2 = v*T2/q
export function momentum(t, t0, tc, t1, d1, p = 4, q = 4) {
  const T1 = tc - t0, T2 = t1 - tc, v = p * d1 / T1, d2 = v * T2 / q;
  if (t <= t0) return 0;
  if (t < tc) { const u = (t - t0) / T1; return d1 * Math.pow(u, p); }
  const u = Math.min(1, (t - tc) / T2);
  return d1 + d2 * (1 - Math.pow(1 - u, q));
}
momentum.total = (t0, tc, t1, d1, p = 4, q = 4) => d1 + (p * d1 / (tc - t0)) * (t1 - tc) / q;

export function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
export function mix(a, b, u) { const A = hex2rgb(a), B = hex2rgb(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], u))).join(',')})`; }
export function noise1(x) { // ruído suave determinístico
  const i = Math.floor(x), f = x - i, h = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const u = f * f * (3 - 2 * f); return lerp(h(i), h(i + 1), u) * 2 - 1;
}

// ---------- Acentos vetoriais (a fonte demo não tem acentos) ----------
// Geometria em "em", origem no centro da letra, y para BAIXO com baseline em 0.
const XH = 0.529; // x-height Harabara
export const ACC_PATH = {
  acute: `M-0.165,-${XH + 0.06} L-0.05,-${XH + 0.06} L0.155,-${XH + 0.275} L0.04,-${XH + 0.275} Z`,
  circ: `M-0.215,-${XH + 0.055} L-0.095,-${XH + 0.055} L0,-${XH + 0.165} L0.095,-${XH + 0.055} L0.215,-${XH + 0.055} L0.062,-${XH + 0.265} L-0.062,-${XH + 0.265} Z`,
  tilde: { stroke: 0.088, d: `M-0.19,-${XH + 0.07} C-0.15,-${XH + 0.2} -0.07,-${XH + 0.2} 0,-${XH + 0.13} S0.15,-${XH + 0.06} 0.19,-${XH + 0.19}` },
  ced: { stroke: 0.072, d: `M0.01,-0.01 L0.0,0.07 Q0.13,0.08 0.1,0.15 Q0.07,0.22 -0.08,0.2` },
};
export const ACC = { 'á': ['a', 'acute'], 'é': ['e', 'acute'], 'í': ['i', 'acute'], 'ó': ['o', 'acute'], 'ú': ['u', 'acute'], 'â': ['a', 'circ'], 'ê': ['e', 'circ'], 'ô': ['o', 'circ'], 'ã': ['a', 'tilde'], 'õ': ['o', 'tilde'], 'ç': ['c', 'ced'] };

function accSVG(type) {
  const a = ACC_PATH[type];
  const inner = typeof a === 'string' ? `<path d="${a}" fill="currentColor"/>` : `<path d="${a.d}" fill="none" stroke="currentColor" stroke-width="${a.stroke}" stroke-linecap="round"/>`;
  return `<svg class="acc" viewBox="-0.5 -1 1 1.4" preserveAspectRatio="none">${inner}</svg>`;
}
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
export function charHTML(ch) {
  if (ch === '-') return '<span class="minus"></span>';
  const a = ACC[ch];
  if (!a) return esc(ch);
  if (ch === 'í') return `<span class="ch"><span class="dl">i</span>${accSVG(a[1])}</span>`;
  return `<span class="ch">${a[0]}${accSVG(a[1])}</span>`;
}
export const textHTML = s => [...s].map(charHTML).join('');

// cria elemento
export function el(tag, cls, parent, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
}
export function setT(e, x, y, s = 1, extra = '') {
  e.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${s.toFixed(4)})${extra}`;
}
export const show = (e, v) => { e.style.display = v ? '' : 'none'; };

// entrada de palavra: nasce na cor de acento e assenta na cor final em ~6 quadros, com mola
export function wordIn(e, t, t0, o = {}) {
  const u = t - t0;
  if (u < 0) { e.style.opacity = 0; return 0; }
  const s = spring(u, o.w0 || 26, o.z || 0.58);
  const size = o.size || 100;
  const y = (1 - s) * (o.dy ?? 0.42) * size;
  const x = (1 - s) * (o.dx ?? 0) * size;
  const sc = lerp(o.s0 ?? 0.55, 1, s);
  e.style.opacity = clamp(u / 0.05);
  e.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${sc.toFixed(4)})`;
  if (o.c0) e.style.color = mix(o.c0, o.c1, clamp((u - 0.02) / 0.1));
  return s;
}

// ---------- texto em canvas (tela do celular) com acentos ----------
export function ctext(ctx, str, x, y, size, color, align = 'left', font = 'H') {
  const chars = [...str];
  const base = chars.map(c => (ACC[c] ? ACC[c][0] : c)).join('');
  ctx.font = `${size}px ${font}`;
  const w = ctx.measureText(base).width;
  const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  // 'í': desenha o i sem o pingo
  const parts = chars.map((c, i) => c);
  const segs = base.split('');
  let cur = '';
  segs.forEach((c, i) => {
    if (chars[i] === 'í') {
      if (cur) ctx.fillText(cur, x0 + ctx.measureText(base.slice(0, i - cur.length)).width, y); cur = '';
      const px = x0 + ctx.measureText(base.slice(0, i)).width;
      ctx.save(); ctx.beginPath(); ctx.rect(px - size, y - XH * size, size * 2, size); ctx.clip(); ctx.fillText('i', px, y); ctx.restore();
    } else cur += c;
  });
  if (cur) ctx.fillText(cur, x0 + ctx.measureText(base.slice(0, base.length - cur.length)).width, y);
  chars.forEach((c, i) => {
    const a = ACC[c]; if (!a) return;
    const pre = ctx.measureText([...base].slice(0, i).join('')).width;
    const cw = ctx.measureText([...base][i]).width;
    const g = ACC_PATH[a[1]];
    ctx.save(); ctx.translate(x0 + pre + cw / 2, y); ctx.scale(size, size);
    if (typeof g === 'string') ctx.fill(new Path2D(g));
    else { ctx.lineWidth = g.stroke; ctx.lineCap = 'round'; ctx.stroke(new Path2D(g.d)); }
    ctx.restore();
  });
  return w;
}
export function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
