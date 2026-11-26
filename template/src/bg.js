// ===== Fundo: só amarelo ou ciano, gradiente leve + círculos grandes com gradiente da mesma cor =====
import { el, noise1 } from './core.js';

const PAL = {
  cyan: { base: ['#14C6FF', '#00B2F5'], circ: [['#3DD0FF', '#00A9EC'], ['#2ACBFF', '#00B0F2'], ['#47D4FF', '#00ABEE']] },
  yellow: { base: ['#FFEA1F', '#FFDE00'], circ: [['#FFF04D', '#FCDC00'], ['#FFEC33', '#F9DA00'], ['#FFF25C', '#FDDF00']] },
};
const CIRC = [ // posição base (centro) e raio
  { x: 420, y: 980, r: 640, ph: 0.3 },
  { x: 1560, y: 120, r: 560, ph: 1.7 },
  { x: 1700, y: 1020, r: 420, ph: 2.9 },
];

export class Panel {
  constructor(parent, color) {
    this.root = el('div', 'panel', parent);
    const p = PAL[color];
    this.root.style.background = `linear-gradient(160deg, ${p.base[0]} 0%, ${p.base[1]} 100%)`;
    this.circles = CIRC.map((c, i) => {
      const d = el('div', 'bgc', this.root);
      d.style.width = d.style.height = c.r * 2 + 'px';
      d.style.background = `linear-gradient(135deg, ${p.circ[i][0]} 8%, ${p.circ[i][1]} 92%)`;
      return d;
    });
  }
  // ox: deslocamento horizontal (pan), z: escala de câmera (parallax), clipL/clipR em px de tela
  render(t, { ox = 0, oy = 0, z = 1, clipL = 0, clipR = 1920, vis = true } = {}) {
    this.root.style.display = vis ? '' : 'none';
    if (!vis) return;
    this.root.style.clipPath = `inset(0 ${Math.max(0, 1920 - clipR)}px 0 ${Math.max(0, clipL)}px)`;
    this.circles.forEach((d, i) => {
      const c = CIRC[i];
      // deriva contínua e lenta (nada parado)
      const dx = noise1(t * 0.34 + c.ph * 3) * 150 + Math.sin(t * 0.55 + c.ph) * 60, dy = noise1(t * 0.3 + c.ph * 5 + 9) * 110 + Math.cos(t * 0.47 + c.ph * 2) * 50;
      const br = 1 + 0.07 * Math.sin(t * 0.8 + c.ph * 1.7);
      const zz = 1 + (z - 1) * 0.35; // parallax: fundo responde menos que o primeiro plano
      const x = (c.x + dx - 960) * zz + 960 - ox * 0.35 - c.r;
      const y = (c.y + dy - 540) * zz + 540 - oy * 0.35 - c.r;
      d.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${(zz * br).toFixed(4)})`;
    });
  }
}
