// ===== Mercado Pago · motion 16:9 · cenas 1 a 4 (Etapa 2) =====
import { CustomEase } from 'gsap/CustomEase';
import { LITE, QS } from './core.js';
import { W, H, C, E, clamp, lerp, prog, seg, spring, momentum, mix, noise1, el, setT, show, textHTML } from './core.js';
import { Panel } from './bg.js';
import { initGL, makePhone, makeCard, makeCoin, makeShadow, coinCapMaterial, PHONE, CARD, COIN_R, sx, sy, DIST, THREE } from './gl.js';
import { makeScreenCanvas, drawAccount, drawPix, drawBoleto, drawAbrir, drawInsta, BTN, INSTA, SCR } from './screen.js';
import fotoURL from '../assets/foto.jpg';
import { SFX } from './sfx.js';
import fontURL from '../assets/font.otf';
import logoSVG from '../assets/logo_color.svg';
import pigURL from '../assets/pig.webp';
import cardFURL from '../assets/card_front.webp';
import cardBURL from '../assets/card_back.webp';
import voiceURL from '../assets/locucao.mp3';
import audioURL from '../assets/mix.mp3';

const END = 32.68;             // vídeo completo
const deg = d => d * Math.PI / 180;
const $ = s => document.querySelector(s);
const stage = $('#stage'), world = $('#world'), fx = $('#fx');
const pigCv = $('#pig'), pctx = pigCv.getContext('2d');
pigCv.width = Math.round(W * QS); pigCv.height = Math.round(H * QS);
const glCv = $('#gl');
const MB = [...document.querySelectorAll('#mbdefs feGaussianBlur')];

// ---------- logo: paths oficiais ----------
const logoDoc = new DOMParser().parseFromString(logoSVG, 'image/svg+xml');
const LP = [...logoDoc.querySelectorAll('path')].map(p => p.getAttribute('d'));
// 0 oval ciano · 1,2,3 mãos brancas · 4 contorno azul · 5..15 letras
const SYM_C = { x: 274.3, y: 212.6 };          // centro do símbolo (unidades do SVG)
const LOGO_C = { x: 524.4, y: 215.4 };         // centro do logo inteiro
const LETTERS = [ // ordem de leitura + máscaras (hastes crescendo + varredura circular)
  { i: 10, c: [507, 168], a0: 180, stems: [[462, 132, 16, 65, 'up'], [499, 140, 16, 57, 'up'], [535, 140, 16, 57, 'up']] }, // m
  { i: 9, c: [588, 166], a0: 0, dir: -1, stems: [] },              // e
  { i: 8, c: [652, 160], a0: 200, stems: [[626, 132, 17, 65, 'up']] }, // r
  { i: 7, c: [696, 166], a0: -40, dir: -1, stems: [] },           // c
  { i: 6, c: [752, 168], a0: -60, dir: -1, stems: [[768, 140, 17, 58, 'down']] }, // a
  { i: 11, c: [815, 167], a0: -90, dir: -1, stems: [[833, 113, 17, 85, 'down']] }, // d
  { i: 5, c: [886, 165], a0: -90, dir: -1, stems: [] },           // o
  { i: 12, c: [500, 254], a0: 180, stems: [[462, 222, 17, 85, 'down']] }, // p
  { i: 14, c: [549, 256], a0: -60, dir: -1, stems: [[565, 229, 17, 58, 'down']] }, // a
  { i: 13, c: [612, 252], a0: -60, dir: -1, stems: [[629, 222, 17, 70, 'down']] }, // g
  { i: 15, c: [684, 254], a0: -90, dir: -1, stems: [] },          // o
];
const wedge = (cx, cy, r, a0, sweep) => {
  if (Math.abs(sweep) >= 359.5) return `M${cx - r},${cy}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0Z`;
  if (Math.abs(sweep) < 0.1) return '';
  const A = deg(a0), B = deg(a0 + sweep), large = Math.abs(sweep) > 180 ? 1 : 0, sw = sweep > 0 ? 1 : 0;
  return `M${cx},${cy}L${cx + r * Math.cos(A)},${cy + r * Math.sin(A)}A${r},${r} 0 ${large},${sw} ${cx + r * Math.cos(B)},${cy + r * Math.sin(B)}Z`;
};

// "?" da fonte (contornos separados: gancho e ponto)
const Q = { k: 0.6, vw: 520, hook: 'M189 195H312V213C315 243 325 265 342 281C394 332 429 369 447 391C468 420 479 453 479 492C479 620 406 684 260 684C122 684 44 629 27 521C27 449 82 465 152 465C159 533 194 566 256 566C315 563 344 540 344 496C344 442 302 405 270 379C203 323 189 300 189 195Z', dot: 'M234 135C200 135 184 118 184 84V0H320V135Z', dc: [252, 67] };
function wordIn(e, t, t0, o = {}) {
  const u = t - t0, size = o.size || 100;
  if (u < 0) { e.style.opacity = 0; e._dx = 0; return 0; }
  const k = 1 - Math.pow(2, -9 * u / 0.5);
  e._dx = 0.42 * size * (1 - k);
  e.style.opacity = Math.min(1, u / 0.08);
  e.style.transform = `translate3d(${e._dx.toFixed(2)}px,${(-0.22 * size * (1 - k)).toFixed(2)}px,0)`;
  if (o.c0) e.style.color = mix(o.c0, o.c1, 1 - Math.pow(2, -7 * u / 0.2));
  return k;
}
// palavra dentro de pílula: nunca aparece fora da pílula enquanto ela cresce
function clipToPill(words2, pillX, pillW) {
  words2.forEach(w => {
    if (w._ol === undefined) { w._ol = w.offsetLeft; w._ow = w.offsetWidth; }
    const cut = w._ol + w._ow + (w._dx || 0) - (pillX + pillW);
    w.style.clipPath = cut > 0.5 ? `inset(-40% ${cut.toFixed(1)}px -40% -40%)` : 'none';
  });
}
const CHECK = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#0A0080"/><path d="M29 52 L44 66 L72 36" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></svg>';
function line(parent, list, size, c0, c1) { const d = el('div', 'txt abs', parent); d.style.fontSize = size + 'px'; return { d, ws: words(d, list), size, c0, c1 }; }
function pillLine(parent, list, size, bg, c0, c1) { const d = el('div', 'txt abs', parent); d.style.fontSize = size + 'px'; const pill = el('div', 'pill abs', d); pill.style.background = bg; return { d, pill, ws: words(d, list), size, c0, c1 }; }
function lineAnim(L, t) { L.ws.forEach(w => wordIn(w, t, +w.dataset.t, { size: L.size, c0: L.c0, c1: L.c1 })); }
function measurePill(P, padK = 0.24, rK = 0.3) {
  const a = box(P.ws[0]), b = box(P.ws[P.ws.length - 1]), f = P.size;
  P.r = { x: a.x - padK * f, y: -0.13 * f, w: b.x + b.w - a.x + 2 * padK * f, h: 1.26 * f };
  P.pill.style.cssText += `left:${P.r.x}px;top:${P.r.y}px;height:${P.r.h}px;border-radius:${P.r.h * rK}px`;
  P.W = P.d.offsetWidth;
}
function pillAnim(P, t, t0, dur = 0.32) {
  const u = t < t0 ? 0 : 1 - Math.pow(2, -9 * (t - t0) / dur);
  P.pill.style.width = P.r.w * u + 'px'; P.pill.style.opacity = t >= t0 ? 1 : 0;
  lineAnim(P, t); clipToPill(P.ws, P.r.x, P.r.w * u);
}
function checkAnim(e, t, t0) {
  const s = E.pop(prog(t, t0, t0 + 0.32)); e.style.transform = `scale(${s})`;
  e.querySelector('path').style.strokeDashoffset = 1 - E.flip(prog(t, t0 + 0.08, t0 + 0.34));
}
function notif(parent, a, b) {
  return el('div', 'abs notif', parent, `<span class="ckc">${CHECK.replace('#0A0080', '#00BCFF').replace('stroke="#fff"', 'stroke="#0A0080"')}</span><span><span class="txt n1">${textHTML(a)}</span><br><span class="txt n2">${textHTML(b)}</span></span>`);
}
function logoMarkup(p) {
  return `<svg width="800" height="420" viewBox="120 100 820 230" style="overflow:visible"><defs>
    <clipPath id="${p}oc"><path d="${LP[0]}"/></clipPath>
    <clipPath id="${p}hc"><path d="${LP[0]}" transform="translate(274.3 208.9) scale(.975) translate(-274.3 -208.9)"/></clipPath>
    <mask id="${p}rm" maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="420"><rect fill="#fff" x="0" y="0" width="600" height="420"/><path d="${LP[0]}" fill="#000" transform="translate(274.3 208.9) scale(.985) translate(-274.3 -208.9)"/></mask>
    <clipPath id="${p}w1"><rect x="430" y="80" width="540" height="119.5"/></clipPath><clipPath id="${p}w2"><rect x="430" y="204" width="320" height="122"/></clipPath></defs>
    <g class="sym"><path fill="${C.cyan}" d="${LP[0]}"/><g clip-path="url(#${p}oc)"><g class="hands"><g clip-path="url(#${p}hc)"><path fill="#fff" d="${LP[1]}"/><path fill="#fff" d="${LP[2]}"/><path fill="#fff" d="${LP[3]}"/><path fill="${C.navy}" d="${LP[4]}"/></g></g></g><path fill="${C.navy}" d="${LP[4]}" mask="url(#${p}rm)"/></g>
    <g clip-path="url(#${p}w1)">${LETTERS.slice(0, 7).map(L => `<g class="lt"><path fill="${C.navy}" d="${LP[L.i]}"/></g>`).join('')}</g><g clip-path="url(#${p}w2)">${LETTERS.slice(7).map(L => `<g class="lt"><path fill="${C.navy}" d="${LP[L.i]}"/></g>`).join('')}</g></svg>`;
}
const HAND = '<svg width="150" height="190" viewBox="0 0 150 190"><path d="M52 12c10 0 17 7 17 17v52l6-2c9-3 18 2 21 10l3 8 6-2c9-2 17 3 20 11l2 6 5-1c9-1 16 5 17 14l2 26c2 26-10 40-28 46l-18 6c-22 7-42-2-55-20L16 114c-6-8-4-18 4-23 7-4 16-2 21 4l7 9V29c0-10 4-17 4-17z" fill="#fff" stroke="#0A0080" stroke-width="7" stroke-linejoin="round"/></svg>';
// ---------- helpers de texto ----------
function words(parent, list, cls = '') { // list: [[texto, tempo], ...]
  return list.map(([w, t], i) => {
    const s = el('span', 'w ' + cls, parent, textHTML(w)); s.dataset.t = t;
    if (i < list.length - 1) parent.appendChild(document.createTextNode(' '));
    return s;
  });
}
const box = e => ({ x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight });

// ======================================================================
const S = {}; // refs
let GL, phone, card, coins = [], pigPlane, fotoImg, pigImg, cardF, cardB, screenCv, sctx, logoImg, shadow;
const bgC = new Panel($('#bg'), 'cyan'), bgY = new Panel($('#bg'), 'yellow'), bgC2 = new Panel($('#bg'), 'cyan'), bgY2 = new Panel($('#bg'), 'yellow');

function build() {
  // ---------------- CENA 1 ----------------
  const s1 = S.s1 = el('div', 'scene', world);
  // pílula "tarifa" -> celular grande (a tela é a própria pílula branca)
  S.ph1 = el('div', 'abs phone1', s1);
  S.scr1 = el('div', 'abs scr1', S.ph1);
  S.exIn = el('div', 'abs exIn', S.scr1);
  el('div', 'txt abs', S.exIn, '9:41').style.cssText += 'font-size:30px;left:44px;top:36px;color:#111';
  el('div', 'abs isl', S.exIn);
  S.exHead = el('div', 'txt abs', S.exIn, textHTML('Extrato')); S.exHead.style.cssText += 'font-size:58px;left:40px;top:126px';
  el('div', 'txt abs', S.exIn, textHTML('lançamentos do mês')).style.cssText += 'font-size:28px;left:42px;top:196px;color:rgba(10,0,128,.5)';
  S.exList = el('div', 'abs', S.exIn); S.exList.style.cssText = 'left:0;top:250px;width:508px;height:838px;overflow:hidden;-webkit-mask-image:linear-gradient(transparent 0,#000 40px,#000 720px,transparent 830px);mask-image:linear-gradient(transparent 0,#000 40px,#000 720px,transparent 830px)';
  S.exRows = el('div', 'abs', S.exList); S.exRows.style.width = '508px';
  const fees = [['tarifa mensal', '-R$ 29,90'], ['tarifa de saque', '-R$ 6,50'], ['tarifa TED', '-R$ 10,90'], ['manutenção', '-R$ 19,90'], ['tarifa DOC', '-R$ 9,90'], ['anuidade', '-R$ 39,90'], ['tarifa Pix', '-R$ 4,50'], ['transferência', '-R$ 12,00'], ['seguro conta', '-R$ 8,90'], ['extrato', '-R$ 3,90']];
  S.nFees = fees.length;
  S.rows = [...fees, ...fees].map(([a, b], i) => {
    const r = el('div', 'row', S.exRows);
    r.innerHTML = `<span class="txt">${textHTML(a)}</span><span class="txt">${textHTML(b)}</span>`;
    r.style.top = i * 104 + 'px'; return r;
  });
  S.l1 = el('div', 'txt abs', s1); S.l1.style.fontSize = '200px';
  S.pill1 = el('div', 'pill abs', S.l1); S.pill1.style.background = '#fff';
  S.w1 = words(S.l1, [['Você', 0.0], ['está', 0.26], ['pagando', 0.48], ['tarifa', 0.84]]);
  // "?" grande (a bolinha vira o ponto dele)
  S.q = el('div', 'abs', s1, `<svg width="${Q.vw * Q.k}" height="${720 * Q.k}" viewBox="0 -700 ${Q.vw} 720" style="overflow:visible"><g transform="scale(1,-1)"><g id="qhg"><path fill="${C.navy}" d="${Q.hook}"/></g><path id="qdot" fill="${C.navy}" d="${Q.dot}"/></g></svg>`);
  S.qhg = $('#qhg'); S.qdot = $('#qdot');
  S.echo = [0, 1, 2, 3, 4].map(() => el('div', 'abs ball echo', s1));
  S.ball = el('div', 'abs ball', s1);
  // bloco da direita
  S.r1 = el('div', 'txt abs', s1); S.r1.style.fontSize = '92px';
  S.w1b = words(S.r1, [['e', 1.48], ['com', 1.68], ['o', 1.88], ['dinheiro', 1.96]]);
  const s1b = S.s1b = el('div', 'scene', world);
  S.zc = el('div', 'abs zcard', s1b, `<div class="txt" style="font-size:44px;color:rgba(10,0,128,.5);position:absolute;left:44px;top:40px">${textHTML('Seu dinheiro')}</div><div class="txt" style="font-size:40px;position:absolute;right:44px;top:44px">${textHTML('rendimento')}</div><div class="txt zpct" style="font-size:120px;position:absolute;left:40px;top:108px">${textHTML('0,00%')}</div><svg class="zline" width="380" height="120" viewBox="0 0 380 120"><path d="M6 80 L374 80" stroke="#00BCFF" stroke-width="10" stroke-linecap="round" fill="none"/><circle class="zdot" cx="374" cy="80" r="14" fill="#0A0080"/></svg>`);
  S.r1b = line(s1b, [['e', 1.48], ['com', 1.68], ['o', 1.88], ['dinheiro', 1.96]], 84, C.white, C.navy);
  S.r2 = el('div', 'txt abs', s1b); S.r2.style.fontSize = '210px';
  S.pill2 = el('div', 'pill abs', S.r2); S.pill2.style.background = C.navy;
  S.w1c = words(S.r2, [['parado?', 2.26]]);

  // ---------------- CENA 2 ----------------
  const s2 = S.s2 = el('div', 'scene', world);
  S.svg2 = el('div', 'abs', s2, `<svg width="1920" height="1080" viewBox="0 0 1920 1080" style="overflow:visible">
    <defs>
      <clipPath id="ovalClip"><path d="${LP[0]}"/></clipPath>
      <mask id="ringMask" maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="420"><rect fill="#fff" x="0" y="0" width="600" height="420"/><path d="${LP[0]}" fill="#000" transform="translate(274.3 208.9) scale(.985) translate(-274.3 -208.9)"/></mask>
      <clipPath id="wmc1"><rect x="430" y="80" width="540" height="119.5"/></clipPath>
      <clipPath id="wmc2"><rect x="430" y="204" width="320" height="122"/></clipPath>
      <clipPath id="handClip"><path d="${LP[0]}" transform="translate(274.3 208.9) scale(.975) translate(-274.3 -208.9)"/></clipPath>
      ${LETTERS.map((L, k) => `<mask id="lm${k}" maskUnits="userSpaceOnUse" x="400" y="80" width="600" height="260"><path class="lw" fill="#fff" d=""/>${L.stems.map(() => '<rect class="ls" fill="#fff" x="0" y="0" width="0" height="0"/>').join('')}</mask>`).join('')}
    </defs>
    <g id="logoAll">
      <g id="sym">
        <path fill="${C.cyan}" d="${LP[0]}"/>
        <g clip-path="url(#ovalClip)"><g id="hands"><g clip-path="url(#handClip)"><path fill="#fff" d="${LP[1]}"/><path fill="#fff" d="${LP[2]}"/><path fill="#fff" d="${LP[3]}"/><path fill="${C.navy}" d="${LP[4]}"/></g></g></g>
        <path fill="${C.navy}" d="${LP[4]}" mask="url(#ringMask)"/>
      </g>
      <g id="wm"><g clip-path="url(#wmc1)">${LETTERS.slice(0, 7).map(L => `<g class="lt"><path fill="${C.navy}" d="${LP[L.i]}"/></g>`).join('')}</g><g clip-path="url(#wmc2)">${LETTERS.slice(7).map(L => `<g class="lt"><path fill="${C.navy}" d="${LP[L.i]}"/></g>`).join('')}</g></g>
    </g></svg>`);
  S.sym = $('#sym'); S.hands = $('#hands'); S.wm = $('#wm'); S.logoAll = $('#logoAll');
  S.lts = [...document.querySelectorAll('#wm .lt')];
  S.l2 = el('div', 'txt abs', s2); S.l2.style.fontSize = '150px';
  S.w2 = words(S.l2, [['isso', 4.96], ['acaba.', 5.20]]);
  // pílula "acaba." que vira o celular (2D) — fica por cima do logo
  S.ph2 = el('div', 'abs phone2d', s2);
  S.ph2bz = el('div', 'abs bz', S.ph2);
  S.ph2.appendChild(screenCv); screenCv.className = 'abs scr';
  S.l2b = el('div', 'txt abs', s2); S.l2b.style.fontSize = '150px'; // "acaba." fica por cima da pílula
  S.w2b = words(S.l2b, [['acaba.', 5.20]]);

  // ---------------- CENA 3a: "Ela é gratuita" + celular 3D ----------------
  const s3 = S.s3 = el('div', 'scene', world);
  S.l3a = line(s3, [['Ela', 6.10], ['é', 6.22]], 112, C.cyan, C.navy);
  S.p3a = pillLine(s3, [['gratuita', 6.36]], 190, C.navy, C.cyan, C.white);
  // ---------------- CENA 3b: mensalidade riscada e zerada ----------------
  const s3b = S.s3b = el('div', 'scene', world);
  S.mcard = el('div', 'abs mcard', s3b);
  S.mIn = el('div', 'abs', S.mcard); S.mIn.style.cssText = 'left:0;top:0;width:980px;height:400px';
  el('div', 'txt abs', S.mIn, 'Mensalidade').style.cssText += 'font-size:58px;left:64px;top:52px;color:rgba(10,0,128,.5)';
  S.mWin = el('div', 'abs', S.mIn); S.mWin.style.cssText = 'left:56px;top:136px;width:860px;height:210px;overflow:hidden';
  S.mOld = el('div', 'txt abs', S.mWin, textHTML('R$ 19,90')); S.mOld.style.cssText += 'font-size:170px;left:0;top:18px';
  S.mNew = el('div', 'txt abs', S.mWin, textHTML('R$ 0,00')); S.mNew.style.cssText += 'font-size:170px;left:0;top:18px';
  S.mStrike = el('div', 'abs mstrike', S.mWin);
  S.mRow = line(s3b, [['sem', 7.16], ['mensalidade', 7.34]], 116, C.cyan, C.navy);
  S.mCk = el('div', 'abs ck2', s3b, CHECK);
  // ---------------- CENA 3c/3d: cartão 3D + "sem anuidade" ----------------
  const s3c = S.s3c = el('div', 'scene', world);
  S.cT = line(s3c, [['cartão', 8.44], ['de', 8.72], ['crédito', 8.86]], 130, C.cyan, C.navy);
  S.cP = pillLine(s3c, [['sem', 9.48], ['anuidade', 9.80]], 116, '#fff', C.cyan, C.navy);
  S.cChip = el('div', 'abs chip', s3c, `<span class="ckw">${CHECK}</span><span class="txt">${textHTML('anuidade')}</span><span class="txt">${textHTML('R$ 0,00')}</span>`);

  // ---------------- CENA 4a: porquinho + "O seu saldo rende todo" ----------------
  const s4 = S.s4 = el('div', 'scene', world);
  S.l4a = line(s4, [['O', 10.76], ['seu', 10.84], ['saldo', 10.96]], 96, C.white, C.navy);
  S.l4b = line(s4, [['rende', 11.44], ['todo', 11.80]], 160, C.white, C.navy);
  // ---------------- CENA 4b: "dia útil" + semana ----------------
  const s4b = S.s4b = el('div', 'scene', world);
  S.dP = pillLine(s4b, [['dia', 12.10], ['útil', 12.46]], 170, '#fff', C.cyan, C.navy);
  S.days = ['seg', 'ter', 'qua', 'qui', 'sex'].map(d => {
    const c = el('div', 'abs daychip', s4b);
    const inn = el('div', 'abs dayin', c, `<div class="txt dlab">${d}</div><div class="dcoin">$</div><div class="txt dval">${textHTML('+R$ 0,27')}</div>`);
    return { c, inn, coin: inn.querySelector('.dcoin') };
  });
  // ---------------- CENA 4c: toggle "Rendimento automático" ----------------
  const s4c = S.s4c = el('div', 'scene', world);
  S.tgL = line(s4c, [['Rendimento', 12.9], ['automático', 12.96]], 76, C.white, C.navy);
  S.tg = el('div', 'abs tgtrack', s4c);
  S.knob = el('div', 'abs tgknob', S.tg);
  S.aP = pillLine(s4c, [['automaticamente', 12.84]], 120, C.navy, C.cyan, C.white);
  // ---------------- CENA 4d: "rende mais que a poupança" ----------------
  const s4d = S.s4d = el('div', 'scene', world);
  S.card4 = el('div', 'abs card4', s4d);
  S.c4in = el('div', 'abs', S.card4); S.c4in.style.cssText = 'left:0;top:0;width:720px;height:420px';
  S.c4t = el('div', 'txt abs', S.c4in); S.c4t.style.cssText += 'font-size:54px;left:44px;top:48px';
  S.w4e = words(S.c4t, [['rende', 14.36], ['mais', 14.64], ['que', 15.00], ['a', 15.12], ['poupança', 15.20]]);
  S.c4r = [['Mercado Pago', 14.64], ['poupança', 15.20]].map(([n, tt], i) => {
    const r = el('div', 'abs c4row', S.c4in); r.style.top = 170 + i * 100 + 'px';
    const lab = el('div', 'txt abs', r, textHTML(n)); lab.style.cssText += 'font-size:42px;left:44px;top:14px';
    const bar = el('div', 'abs bar', r); bar.style.background = i ? 'rgba(10,0,128,.18)' : C.navy;
    return { r, lab, bar, t: tt };
  });

  // ---------------- CENA 5 ----------------
  const s5 = S.s5 = el('div', 'scene', world);
  S.l5a = line(s5, [['Sem', 16.10], ['você', 16.28]], 190, C.cyan, C.navy);
  S.l5b = line(s5, [['precisar', 16.46]], 190, C.cyan, C.navy);
  S.p5 = pillLine(s5, [['fazer', 16.94], ['nada.', 17.20]], 160, C.navy, C.cyan, C.white);
  S.n5 = notif(s5, 'Rendimento de hoje', 'R$ 1,23');
  // ---------------- CENA 6 ----------------
  const s6 = S.s6 = el('div', 'scene', world);
  S.g6a = el('div', 'abs', s6); S.g6a.style.transformOrigin = '0 0';
  S.l6a = line(S.g6a, [['Pix', 18.32]], 300, C.white, C.navy);
  S.l6b = line(S.g6a, [['ilimitado', 18.70]], 150, C.white, C.navy);
  S.p6 = pillLine(s6, [['e', 19.44], ['sem', 19.68], ['taxa', 19.88]], 140, '#fff', C.cyan, C.navy);
  S.n6 = notif(s6, 'Pix enviado', 'R$ 150,00');
  S.l6c = line(s6, [['boleto', 20.66]], 300, C.white, C.navy);
  S.p6c = pillLine(s6, [['pago', 20.98], ['pelo', 21.28], ['app', 21.52]], 130, '#fff', C.cyan, C.navy);
  S.n6c = notif(s6, 'Boleto', 'pago');
  // ---------------- CENA 7 ----------------
  const s7 = S.s7 = el('div', 'scene', world);
  S.fc7 = el('div', 'abs fc7', s7);
  S.l7a = line(s7, [['e', 21.84], ['você', 22.24]], 110, C.cyan, C.navy);
  S.l7b = line(s7, [['abre', 22.46], ['a', 22.68], ['conta', 22.80]], 160, C.cyan, C.navy);
  S.p7 = pillLine(s7, [['em', 22.98], ['minutos', 23.20]], 160, C.navy, C.cyan, C.white);
  S.q7a = el('div', 'abs chip big', s7, `<span class="ckw">${CHECK}</span><span class="txt">${textHTML('sem fila')}</span>`);
  S.q7b = el('div', 'abs chip big', s7, `<span class="ckw">${CHECK}</span><span class="txt">${textHTML('sem papelada')}</span>`);
  // ---------------- CENA 8 ----------------
  const s8 = S.s8 = el('div', 'scene', world);
  S.l8 = line(s8, [['Um', 25.98], ['banco', 26.16], ['que', 26.54], ['joga', 26.74], ['no', 27.26]], 104, C.white, C.navy);
  S.p8 = pillLine(s8, [['seu', 27.30], ['time.', 27.54]], 104, '#fff', C.cyan, C.navy);
  // ---------------- CENA 9 ----------------
  const s9 = S.s9 = el('div', 'scene', world);
  S.k9a = line(s9, [['Quer', 27.98], ['aprender', 28.50]], 150, C.cyan, C.navy);
  S.k9b = line(s9, [['a', 28.86], ['fazer', 28.98], ['esses', 29.20]], 150, C.cyan, C.navy);
  S.p9 = pillLine(s9, [['vídeos?', 29.44]], 200, C.navy, C.cyan, C.white);
  S.ph9 = el('div', 'abs phone9', s9); S.ph9bz = el('div', 'abs bz', S.ph9); S.ph9sc = el('div', 'abs scr9', S.ph9);
  S.l9a = line(s9, [['Segue', 30.16]], 180, C.cyan, C.navy);
  S.p9a = pillLine(s9, [['meu', 30.56], ['perfil', 30.72]], 130, C.navy, C.cyan, C.white);
  S.l9b = line(s9, [['e', 31.20], ['clica', 31.38], ['no', 31.70]], 130, C.cyan, C.navy);
  S.p9b = pillLine(s9, [['link', 31.84], ['da', 32.04], ['Bio.', 32.20]], 130, C.navy, C.cyan, C.white);
  S.logoF = el('div', 'abs', s9, logoMarkup('f'));
  S.hand = el('div', 'abs hand', fx, HAND);
  S.bx = el('div', 'abs bx', fx);
  S.ydisk2 = el('div', 'abs ydisk', $('#bg'));

  // transição 1->2: pílula "parado?" vira disco azul, amarelo se abre por trás, ciano nasce dentro
  S.ydisk = el('div', 'abs ydisk', fx);
  S.ndisk = el('div', 'abs ndisk', fx);
  S.cdisk = el('div', 'abs cdisk', S.ndisk);
}

// medidas (após a fonte carregar)
const M = {};
function measure() {
  const l = S.l1; M.w1 = S.w1.map(box); M.l1w = l.offsetWidth; M.l1h = l.offsetHeight;
  const t = M.w1[3], f = 118;
  M.p1 = { x: t.x - 0.3 * f, y: -0.2 * f, w: t.w + 0.6 * f, h: 1.36 * f };
  S.pill1.style.cssText += `left:${M.p1.x}px;top:${M.p1.y}px;height:${M.p1.h}px;border-radius:${M.p1.h / 2}px`;
  S.pill1.style.visibility = 'hidden'; // a pílula visível é o próprio celular (morph)
  // bloco direito cena 1
  M.r1 = { x: 1004, y: 344 };
  const wp = box(S.w1c[0]); const f2 = 210;
  M.p2 = { x: -0.26 * f2, y: -0.16 * f2, w: wp.w + 0.26 * f2 * 2, h: 1.3 * f2 }; M.wp2 = wp.w;
  S.pill2.style.cssText += `left:${M.p2.x}px;top:${M.p2.y}px;height:${M.p2.h}px;border-radius:${M.p2.h / 2}px`;
  M.r2 = { x: 960 - M.p2.w / 2 - M.p2.x, y: 650 }; S.r1b.W = S.r1b.d.offsetWidth;
  M.bl = parseFloat(getComputedStyle(stage).getPropertyValue('--bl')) || 0.8;
  // cena 2
  const ww = S.w2.map(box); M.w2 = ww;
  M.l2w = S.l2.offsetWidth;
  // cenas 3 e 4
  [S.p3a, S.cP, S.dP, S.aP, S.p5, S.p6, S.p6c, S.p7, S.p8, S.p9, S.p9a, S.p9b].forEach(P => measurePill(P));
  [S.l5a, S.l5b, S.l8, S.k9a, S.k9b].forEach(L => (L.W = L.d.offsetWidth));
  S.q7a._w = S.q7a.offsetWidth; S.q7b._w = S.q7b.offsetWidth;
  M.mOldW = S.mOld.offsetWidth;
  [S.cT, S.mRow, S.l4a, S.l4b, S.tgL].forEach(L => (L.W = L.d.offsetWidth));
  M.l2bw = S.l2b.offsetWidth;
}

// ======================================================================
// CENA 1 — 0 a 3,34 s · fundo ciano
const L1Y = 430;                      // topo da linha
const F1 = 200, QGAP = 50;
const RC = CustomEase.create('mpRecenter', 'M0,0 C0.3,0 0.4,0.05 0.48,0.36 0.55,0.66 0.66,0.93 1,1'); // acelera 8 quadros, freia 9 (ref A)
const T1 = [0, 0.26, 0.48, 0.84, 1.0];
const ANT = 0.12, RDUR = 0.44;        // a linha começa a andar ~7 quadros ANTES do elemento chegar
const expo = (u, k = 10) => (u <= 0 ? 0 : 1 - Math.pow(2, -k * u));
const QW = () => Q.vw * Q.k;
function rightsArr() {
  const r = M.w1.map((b, i) => (i === 3 ? M.p1.x + M.p1.w : b.x + b.w));
  r.push(M.p1.x + M.p1.w + QGAP + (479 - 0) * Q.k);
  return r;
}
function lineRight(t) {
  const R = rightsArr(); let r = R[0];
  for (let i = 1; i < R.length; i++) r += (R[i] - R[i - 1]) * RC(prog(t, T1[i] - ANT, T1[i] - ANT + RDUR));
  return r;
}
function focusX(t) { // palavras gigantes: a câmera acompanha a palavra nova (com antecipação)
  const R = M.w1.map((b, i) => (i === 3 ? M.p1.x + (M.p1.w + QGAP + 479 * Q.k) / 2 : b.x + b.w / 2));
  let f = R[0];
  for (let i = 1; i < 4; i++) f += (R[i] - R[i - 1]) * RC(prog(t, T1[i] - ANT, T1[i] - ANT + RDUR));
  return f;
}
const lineBase = t => 960 - focusX(t);
const lineExit = t => { const u = t - 1.0; return (u > 0 ? -16 * (Math.exp(12.5 * u) - 1) : 0) + 26 * Math.sin(Math.PI * prog(t, 0.86, 1.0)); }; // antecipa, segura e acelera forte
function wordOff(t, i) { // chega de cima/direita (ref B), translúcida, cauda longa
  const u = t - T1[i];
  if (u < 0) return { dx: 0, dy: 0, op: 0, c: 0 };
  const e = expo(u / 0.55, 9);
  return { dx: 0.5 * F1 * (1 - e), dy: -0.26 * F1 * (1 - e), op: clamp(u / 0.09), c: expo(u / 0.2, 7) };
}
const wordX = (t, i) => lineBase(t) + M.w1[i].x + wordOff(t, i).dx + (i < 3 ? lineExit(t) : 0);
function blurOf(el2, id, vx) { // motion blur horizontal proporcional à velocidade
  if (LITE) return;
  const sd = Math.min(16, Math.abs(vx) / 60 * 0.38);
  if (sd < 0.35) { el2.style.filter = 'none'; return; }
  MB[id].setAttribute('stdDeviation', `${sd.toFixed(2)} 0`); el2.style.filter = `url(#mb${id})`;
}
// ---- bolinha: cai no "Você", pula e cai no "pagando", pula de novo e vira o "?" ----
const BD = 130;                                    // diâmetro
const restX = (i, t) => lineBase(t) + M.w1[i].x + M.w1[i].w * 0.5 + wordOff(t, i).dx;
const topOf = i => L1Y + (M.bl - (i === 0 ? 0.70 : 0.545)) * F1; // topo do "V" / x-height
const qX = t => lineBase(t) + M.p1.x + M.p1.w + QGAP;           // origem do glifo "?"
const qBase = () => L1Y + M.bl * F1;
const qDot = t => ({ x: qX(t) + Q.dc[0] * Q.k, y: qBase() });   // base do ponto
const squash = u => (u < 0 ? 0 : 0.36 * Math.exp(-11 * u) * Math.cos(24 * u)); // impacto com mola
function ballState(t) {
  const J1 = [0.38, 0.62], J2 = [0.86, 1.06];
  let x, yb, sy = 1, d = BD, col = 0;
  if (t < 0.17) { const u = prog(t, 0, 0.17); x = restX(0, t); yb = lerp(-140, topOf(0), u * u); sy = 1.18; }
  else if (t < J1[0]) {
    x = restX(0, t); yb = topOf(0);
    sy = 1 - squash(t - 0.17) - 0.3 * E.flip(prog(t, 0.29, J1[0]));            // antecipação: agacha
  } else if (t < J1[1]) {
    const u = prog(t, J1[0], J1[1]);
    x = lerp(restX(0, J1[0]), restX(2, J1[1]), u); yb = lerp(topOf(0), topOf(2), u) - 4 * 230 * u * (1 - u);
    sy = 1 + 0.22 * Math.abs(Math.cos(Math.PI * u)) * (u < 0.5 ? 1 : 0.7);      // estica no impulso
  } else if (t < J2[0]) {
    x = restX(2, t); yb = topOf(2);
    sy = 1 - squash(t - J1[1]) - 0.34 * E.flip(prog(t, 0.76, J2[0]));
  } else {
    const u = prog(t, J2[0], J2[1]);
    const end = qDot(J2[1]);
    x = lerp(restX(2, J2[0]), end.x, u); yb = lerp(topOf(2), end.y, u) - 4 * 300 * u * (1 - u);
    sy = t < J2[1] ? 1 + 0.24 * Math.abs(Math.cos(Math.PI * u)) : 1 - squash(t - J2[1]);
    d = lerp(BD, 136 * Q.k, E.flip(u)); col = E.flip(prog(t, J2[0] + 0.05, J2[1]));
    if (t >= J2[1]) { const q = qDot(t); x = q.x; yb = q.y; }
  }
  const sx = 1 / Math.sqrt(Math.max(0.4, sy)) * (sy < 1 ? 1.06 : 1);
  return { x, yb, sx, sy, d, col };
}
function scene1(t) {
  const vis = t < 3.34; show(S.s1, vis && t < 2.12); if (!vis) { show(S.s1b, false); return; }
  const dt = 1 / 60, lx = lineBase(t);
  setT(S.l1, lx, L1Y);
  S.w1.forEach((w, i) => {
    const o = wordOff(t, i);
    let dx = o.dx + (i < 3 ? lineExit(t) : 0), sc = 1, op = o.op;
    if (i === 3) { const u = E.inQ(prog(t, 1.0, 1.18)); dx += -40 * u; sc = 1 - 0.85 * u; op *= 1 - u; } // some dentro da pílula
    w.style.opacity = op;
    w.style.transform = `translate3d(${dx.toFixed(2)}px,${o.dy.toFixed(2)}px,0) scale(${sc})`;
    w.style.color = mix(i === 3 ? C.cyan : C.white, C.navy, o.c);
    blurOf(w, i, (wordX(t, i) - wordX(t - dt, i)) / dt);
    if (i === 3 && t < 1.2) { w._dx = dx; clipToPill([w], M.p1.x, M.p1.w * expo((t - 0.84) / 0.55, 9)); }
  });
  // bolinha
  const b = ballState(t), bOn = t < 1.06;
  S.ball.style.display = bOn ? '' : 'none'; if (!bOn) S.echo.forEach(e => (e.style.display = 'none'));
  if (bOn) {
    const b0 = ballState(t - dt);
    S.ball.style.cssText += `;width:${b.d}px;height:${b.d}px;background-color:${mix('#FFFFFF', C.navy, b.col)}`;
    // eco: cópias atrasadas que só aparecem quando a bolinha se move rápido
    const spd = Math.hypot(b.x - b0.x, b.yb - b0.yb) / dt;
    S.echo.forEach((e, k) => {
      const p = ballState(Math.max(0, t - (k + 1) * 0.028));
      const op = [0.42, 0.3, 0.2, 0.12, 0.06][k] * clamp((spd - 250) / 900);
      e.style.display = op > 0.01 ? '' : 'none';
      e.style.cssText += `;opacity:${op.toFixed(3)};width:${p.d}px;height:${p.d}px;background-color:${mix('#FFFFFF', C.navy, p.col)};transform:translate3d(${(p.x - p.d / 2).toFixed(1)}px,${(p.yb - p.d).toFixed(1)}px,0) scale(${p.sx.toFixed(3)},${p.sy.toFixed(3)})`;
    });
    S.ball.style.transform = `translate3d(${(b.x - b.d / 2).toFixed(2)}px,${(b.yb - b.d).toFixed(2)}px,0) scale(${b.sx.toFixed(3)},${b.sy.toFixed(3)})`;
    blurOf(S.ball, 4, Math.hypot(b.x - b0.x, b.yb - b0.yb) / dt);
  }
  // "?" : o gancho cresce a partir do ponto (pop com overshoot), impacto, depois salta para fora
  const qOn = t >= 0.94 && t < 1.8; S.q.style.display = qOn ? '' : 'none';
  if (qOn) {
    const hk = E.pop(prog(t, 0.96, 1.2));
    S.qhg.setAttribute('transform', `translate(${Q.dc[0]} ${Q.dc[1]}) scale(${hk}) translate(${-Q.dc[0]} ${-Q.dc[1]})`);
    S.qdot.setAttribute('visibility', t >= 1.06 ? 'visible' : 'hidden');
    const land = 1 - squash(t - 1.06) * 0.6 - 0.24 * E.flip(prog(t, 1.16, 1.24));
    const je = prog(t, 1.24, 1.6), ex = 2100 * Math.pow(je, 4), ey = -900 * Math.sin(Math.PI * 0.5 * je) * je + 0;
    const qx = qX(Math.min(t, 1.24)) - ex * 0.9, qy = qBase() - 700 * Q.k + ey;
    S.q.style.transformOrigin = `${Q.dc[0] * Q.k}px ${700 * Q.k}px`;
    S.q.style.transform = `translate3d(${qx.toFixed(2)}px,${qy.toFixed(2)}px,0) scale(${(1 / Math.sqrt(land)).toFixed(3)},${land.toFixed(3)}) rotate(${(-40 * je).toFixed(1)}deg)`;
    const q0x = qX(Math.min(t - dt, 1.24)) - 2100 * Math.pow(prog(t - dt, 1.24, 1.6), 4) * 0.9;
    blurOf(S.q, 5, (qx - q0x) / dt);
  }
  // ---- pílula "tarifa" -> celular grande com o extrato rolando ----
  const pill = { x: lx + M.p1.x, y: L1Y + M.p1.y, w: M.p1.w * expo((t - 0.84) / 0.55, 9), h: M.p1.h, r: M.p1.h / 2, ry: 0, rx: 0 };
  const A = { x: 600 - 280, y: 620 - 575, w: 560, h: 1150, r: 86, ry: 13, rx: 3 };
  const B = { x: 560 - 260, y: 600 - 534, w: 520, h: 1068, r: 80, ry: 17, rx: 4 };
  const an = 0.1 * Math.sin(Math.PI * prog(t, 0.88, 1.0));
  pill.x += pill.w * an / 2; pill.y += pill.h * an / 2; pill.w *= 1 - an; pill.h *= 1 - an;
  const um = E.flip(prog(t, 1.0, 1.55)), uf = E.flip(prog(t, 1.48, 2.0));
  const R = {}; for (const k in A) R[k] = lerp(lerp(pill[k], A[k], um), B[k], uf);
  R.ry += -4 * E.drift(prog(t, 2.0, 3.0)) + 1.5 * Math.sin(t * 1.4) * prog(t, 1.8, 2.3);
  R.y += 8 * Math.sin(t * 1.7) * prog(t, 1.8, 2.3);
  const fr = 15 * clamp(um * 1.3), ring = 5 * clamp(um * 1.3);
  S.ph1.style.display = t >= 0.84 ? '' : 'none';
  S.ph1.style.cssText += `;left:${R.x}px;top:${R.y}px;width:${R.w}px;height:${R.h}px;border-radius:${R.r}px;transform:perspective(1800px) rotateY(${R.ry}deg) rotateX(${R.rx}deg);box-shadow:0 0 0 ${ring}px #e3e6ee, 0 ${40 * um}px ${90 * um}px rgba(0,60,140,${0.28 * um})`;
  S.scr1.style.cssText += `;left:${fr}px;top:${fr}px;width:${R.w - 2 * fr}px;height:${R.h - 2 * fr}px;border-radius:${Math.max(0, R.r - fr)}px`;
  S.exIn.style.transform = `scale(${((R.w - 2 * fr) / 508).toFixed(4)})`;
  S.exIn.style.opacity = clamp((t - 1.16) / 0.12);
  const sc0 = Math.max(0, t - 1.35);
  const off = (sc0 * sc0 * 50 + sc0 * 110) % (S.nFees * 104);
  S.exRows.style.transform = `translate3d(0,${(-off).toFixed(1)}px,0)`;
  S.rows.forEach((r, i) => { const k = i % S.nFees, u = t - 1.2 - k * 0.045; const e = expo(u / 0.5, 9); r.style.opacity = clamp(u / 0.08); r.style.transform = `translate3d(${(1 - e) * 70}px,0,0)`; });
  // bloco da direita: entra com o mesmo deslize/cor das refs
  const drift = -18 * E.drift(prog(t, 1.6, 2.7));
  setT(S.r1, M.r1.x + drift, M.r1.y);
  S.w1b.forEach(w => { const u = t - +w.dataset.t; const e = expo(u / 0.5, 9); w.style.opacity = clamp(u / 0.08); w.style.transform = `translate3d(${(0.5 * 92 * (1 - e)).toFixed(2)}px,${(-0.26 * 92 * (1 - e)).toFixed(2)}px,0)`; w.style.color = mix(C.white, C.navy, expo(u / 0.2, 7)); });
  // ---- tela B (1,98 s): card "rendimento 0,00%" + "parado?" gigante ----
  show(S.s1b, t >= 2.12 && t < 2.95);
  const zs = spring(t - 2.12, 15, 0.55), zex = outX(t, 2.66);
  S.zc.style.opacity = clamp((t - 2.12) / 0.06);
  setT(S.zc, 960 - 380, 236 + (1 - clamp(zs)) * 80 - zex * 0.9, lerp(0.85, 1, clamp(zs)));
  setT(S.r1b.d, 960 - S.r1b.W / 2, 110 - outX(t, 2.62) * 0.9); lineAnim(S.r1b, t);
  S.zc.querySelector('.zdot').setAttribute('cy', 80 + 3 * Math.sin(t * 9) * prog(t, 2.1, 2.3));
  blurOf(S.zc, 7, 0);
  setT(S.r2, M.r2.x, M.r2.y);
  const wp = S.w1c[0], up = t - 2.26, ep = expo(up / 0.32, 9);
  const col = expo(up / 0.2, 7);
  const uc = E.snap(prog(t, 2.66, 2.84));                                       // segura, depois é sugada rápido
  wp.style.opacity = clamp(up / 0.08) * (1 - uc);
  wp.style.transform = `translate3d(${(-0.25 * 210 * (1 - ep)).toFixed(2)}px,${(-0.2 * 210 * (1 - ep)).toFixed(2)}px,0) scale(${1 - 0.75 * uc})`;
  wp.style.color = mix(C.cyan, C.white, col);
  const pw = M.p2.w * expo(up / 0.3, 9);
  S.pill2.style.width = pw + 'px'; S.pill2.style.opacity = up > 0 && t < 2.82 ? 1 : 0;
  wp.style.clipPath = `inset(-40% ${Math.max(0, M.wp2 - (pw + M.p2.x)).toFixed(1)}px -40% -40%)`;
  // blur da câmera na saída
  const v = (camPanX(t) - camPanX(t - dt)) / dt; blurOf(S.s1, 6, v);
}
const camPanX = t => -1250 * Math.pow(prog(t, 2.78, 3.3), 5.0) + 36 * Math.sin(Math.PI * prog(t, 2.62, 2.78));
// rect da pílula "parado?" em tela no instante da passagem
function pill2Rect() {
  const x = M.r2.x + M.p2.x, y = M.r2.y + M.p2.y;
  const [ax, ay] = camPt(x, y), s = CAM.s;
  return { x: ax, y: ay, w: M.p2.w * s, h: M.p2.h * s };
}
// transição 1 -> 2 (fx, fora da câmera)
const S0 = 2.0;
const RING = { w: 287.2 * S0, h: 198.8 * S0 }, CYO = { w: 281.8 * S0, h: 184.2 * S0, dy: (208.9 - 212.6) * S0 };
const OVS = 1.06;
function trans12(t) {
  const on = t >= 2.82 && t < 3.62;
  S.ndisk.style.display = on ? '' : 'none'; S.ydisk.style.display = t >= 2.96 && t < 3.34 ? '' : 'none';
  if (!on) return;
  const P = trans12.P || (trans12.P = null);
  const p0 = pill2Rect();
  const uC = E.snap(prog(t, 2.82, 3.0));                  // estádio -> círculo
  const uM = E.flip(prog(t, 2.9, 3.26));                  // já está no centro: pequeno ajuste
  const uS = E.pop(prog(t, 3.04, 3.58));                  // cresce até o tamanho do anel (overshoot)
  const c0 = { x: p0.x + p0.w / 2, y: p0.y + p0.h / 2 };
  const cx = lerp(c0.x, 960, uM), cy = lerp(c0.y, 540, uM) - 90 * Math.sin(Math.PI * uM);
  let w = lerp(p0.w, p0.h, uC), h = p0.h;
  w = lerp(w, RING.w * OVS, uS); h = lerp(h, RING.h * OVS, uS);
  S.ndisk.style.cssText += `;left:${cx - w / 2}px;top:${cy - h / 2}px;width:${w}px;height:${h}px;border-radius:${Math.min(w, h) / 2}px / ${h / 2}px`;
  if (uC >= 1) S.ndisk.style.borderRadius = '50%';
  const uI = expo((t - 3.28) / 0.34, 8);                  // o ciano nasce dentro e deixa o anel
  const iw = CYO.w * OVS * uI, ih = CYO.h * OVS * uI;
  S.cdisk.style.cssText += `;left:${w / 2 - iw / 2}px;top:${h / 2 - ih / 2 + CYO.dy * OVS * uI}px;width:${iw}px;height:${ih}px`;
  // amarelo se abre por trás do disco, acelerando (momentum) até cobrir a tela
  const R = 2300 * Math.pow(prog(t, 2.96, 3.33), 3.2);
  S.ydisk.style.clipPath = `circle(${R.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`;
}
// ======================================================================
// CENA 2 — 3,32 a 6,15 s · fundo amarelo
const SYM0 = { x: 960, y: 540 };
function logoT(t) { // logo completo CENTRALIZADO; só sobe quando entra "isso acaba."
  const u = E.flip(prog(t, 4.86, 5.36));
  const k = 1 + 0.03 * prog(t, 4.6, 5.6);
  return { x: 960, y: lerp(540, 330, u), s: lerp(1.25, 1.0, u) * k };
}
function phoneRect(t) { // pílula "acaba." -> celular
  const lw = M.l2w, lx = 960 - lw / 2, ly = 640, aw = M.w2[1], pf = 150;
  const pill = { x: lx + aw.x - 0.24 * pf, y: ly - 0.12 * pf, w: (aw.w + 0.48 * pf) * E.enter(prog(t, 5.2, 5.44)), h: 1.26 * pf, r: 1.26 * pf * 0.32 };
  const P = { x: 1420 - PHONE.w / 2, y: 540 - PHONE.h / 2, w: PHONE.w, h: PHONE.h, r: PHONE.r };
  const u = E.flip(prog(t, 5.5, 6.1)); const R = {}; for (const k in P) R[k] = lerp(pill[k], P[k], u); return R;
}
function scene2(t) {
  const vis = t >= 3.3 && t < 6.2; show(S.s2, vis);
  if (!vis) return;
  // símbolo: assume o lugar do disco (mesmo tamanho) e assenta com mola
  const us = t - 3.62;
  const el2 = us < 0 ? OVS : OVS - (OVS - 1) * spring(us, 15, 0.32);
  const L = logoT(t);
  const fin = { x: L.x + (SYM_C.x - LOGO_C.x) * L.s, y: L.y + (SYM_C.y - LOGO_C.y) * L.s, s: L.s };
  const um = E.flip(prog(t, 4.04, 4.56));
  let sx_ = lerp(SYM0.x, fin.x, um), sy_ = lerp(SYM0.y, fin.y, um), ss = lerp(S0 * el2, fin.s, um);
  S.sym.setAttribute('visibility', t >= 3.62 ? 'visible' : 'hidden');
  S.sym.setAttribute('transform', `translate(${sx_} ${sy_}) scale(${ss}) translate(${-SYM_C.x} ${-SYM_C.y})`);
  // mãos: sobem já se cumprimentando (2,4 apertos/s), maiores enquanto se movem, assentam com mola
  const th = t - 3.64, uh = prog(t, 3.64, 4.5);
  const env = Math.pow(1 - uh, 1.5) * prog(t, 3.64, 3.8);
  const hy = 200 * (1 - spring(th, 12, 0.55)) + 24 * Math.sin(2 * Math.PI * 2.4 * th) * env;
  const hr = 6 * Math.sin(2 * Math.PI * 2.4 * th + 0.7) * env;
  const hs = lerp(1.65, 1, E.flip(uh));
  S.hands.setAttribute('transform', `translate(274.3 ${212.6 + hy}) rotate(${hr}) scale(${hs}) translate(-274.3 -212.6)`);
  S.hands.setAttribute('visibility', t >= 3.64 ? 'visible' : 'hidden');
  // wordmark: cada letra sobe por trás da linha com overshoot
  S.wm.setAttribute('transform', `translate(${L.x} ${L.y}) scale(${L.s}) translate(${-LOGO_C.x} ${-LOGO_C.y})`);
  S.lts.forEach((g, k) => {
    const t0 = k < 7 ? 4.26 + k * 0.045 : 4.48 + (k - 7) * 0.05;
    const y = 125 * (1 - E.pop(prog(t, t0, t0 + 0.45)));
    g.setAttribute('transform', `translate(0 ${y.toFixed(2)})`);
  });
  // "isso acaba."
  const lw = M.l2w, lx = 960 - lw / 2, ly = 640;
  // recuo do logo e do "isso" para trás do celular
  const ur2 = E.flip(prog(t, 5.52, 6.02));
  const PH = phoneRect(t); PH.x += PH.w / 2; PH.y += PH.h / 2 - 20;
  const rk = lerp(1, 0.26, ur2);
  S.logoAll.setAttribute('transform', `translate(${lerp(0, PH.x - 960, ur2)} ${lerp(0, PH.y - 330, ur2)}) translate(960 330) scale(${rk}) translate(-960 -330)`);
  const iw = M.w2[0];
  const ic = { x: lx + iw.x + iw.w / 2, y: ly + 75 };
  setT(S.l2, lx + (PH.x - ic.x) * ur2, ly + (PH.y - ic.y) * ur2, 1, '');
  S.l2.style.transformOrigin = `${iw.x + iw.w / 2}px 75px`;
  S.l2.style.transform += ` scale(${rk})`;
  wordIn(S.w2[0], t, 4.96, { size: 150, c0: C.cyan, c1: C.navy });
  S.w2[1].style.visibility = 'hidden';
  // pílula azul "acaba." -> celular 2D
  const aw = M.w2[1];
  const pf = 150;
  const pill = { x: lx + aw.x - 0.24 * pf, y: ly - 0.12 * pf, w: (aw.w + 0.48 * pf) * E.enter(prog(t, 5.2, 5.44)), h: 1.26 * pf, r: 1.26 * pf * 0.32 };
  const um2 = E.flip(prog(t, 5.5, 6.1));
  const R = phoneRect(t);
  const showPh = t >= 5.2 && t < 6.13;
  S.ph2.style.cssText = `left:${R.x}px;top:${R.y}px;width:${R.w}px;height:${R.h}px;border-radius:${R.r}px;background:${mix(C.navy, '#e4e7ee', clamp(um2 * 1.6))};visibility:${showPh ? 'visible' : 'hidden'}`;
  const bz = clamp(um2 * 1.4);
  S.ph2bz.style.cssText = `inset:${5 * bz}px;border-radius:${Math.max(0, R.r - 5 * bz)}px;background:${mix(C.navy, '#0b0b10', bz)}`;
  const ins = PHONE.bezel * clamp(um2 * 1.2);
  screenCv.style.cssText = `left:${ins}px;top:${ins}px;width:${R.w - ins * 2}px;height:${R.h - ins * 2}px;border-radius:${Math.max(0, R.r - ins)}px;clip-path:circle(${(115 * E.enter(prog(um2, 0.2, 0.75))).toFixed(2)}% at 50% 35%)`;
  // palavra "acaba." por cima da pílula, some quando o morph começa
  setT(S.l2b, lx + aw.x, ly);
  const wa = S.w2b[0];
  wordIn(wa, t, 5.2, { size: 150, c0: C.cyan, c1: C.white });
  clipToPill([wa], -0.24 * 150, (aw.w + 0.48 * 150) * E.enter(prog(t, 5.2, 5.44)));
  const uo = E.inQ(prog(t, 5.44, 5.6));
  if (uo > 0) { wa.style.transform = `translate3d(${40 * uo}px,0,0) scale(${1 - 0.8 * uo})`; wa.style.opacity = 1 - uo; }
}

// ======================================================================
// CENA 3 — 6,1 a 10,72 s · amarelo · 3a celular · 3b mensalidade · 3c cartão · 3d sem anuidade
const PAN = { t0: 10.18, tc: 10.72, t1: 11.2, d1: 900 };
PAN.total = momentum.total(PAN.t0, PAN.tc, PAN.t1, PAN.d1, 6, 4);
const panX = t => momentum(t, PAN.t0, PAN.tc, PAN.t1, PAN.d1, 6, 4) - 40 * Math.sin(Math.PI * prog(t, PAN.t0 - 0.16, PAN.t0));
const KC = 0.78;                                             // escala do cartão em 3c
const expoT = (t, t0, d, k = 9) => (t < t0 ? 0 : 1 - Math.pow(2, -k * (t - t0) / d));
const outX = (t, t0) => (t > t0 ? 18 * (Math.exp(13 * (t - t0)) - 1) : 0) - 22 * Math.sin(Math.PI * prog(t, t0 - 0.15, t0)); // antecipa, segura, acelera forte
function scene3(t) {
  // 3a
  const v3a = t >= 6.0 && t < 7.05; show(S.s3, v3a);
  if (v3a) {
    const dr = 16 * E.drift(prog(t, 6.1, 7.05));
    setT(S.l3a.d, 160 + dr, 300); lineAnim(S.l3a, t);
    setT(S.p3a.d, 160 + 0.24 * 190 + dr, 450); pillAnim(S.p3a, t, 6.36);
  }
  // 3b
  const v3b = t >= 7.05 && t < 8.32; show(S.s3b, v3b);
  if (v3b) {
    const morph = E.flip(prog(t, 7.9, 8.12)), rot = 90 * E.inQ(prog(t, 8.1, 8.3));
    const A = { x: 470, y: 190, w: 980, h: 400, r: 56 };
    const B = { x: 960 - CARD.w * KC / 2, y: 620 - CARD.h * KC / 2, w: CARD.w * KC, h: CARD.h * KC, r: CARD.r * KC };
    const R = {}; for (const k in A) R[k] = lerp(A[k], B[k], morph);
    const fl = 8 * Math.sin((t - 7.05) * 2.4) * (1 - morph);
    S.mcard.style.cssText += `;left:${R.x}px;top:${R.y + fl}px;width:${R.w}px;height:${R.h}px;border-radius:${R.r}px;background:${mix('#FFFFFF', '#111725', clamp(morph * 1.4))};transform:perspective(${DIST.toFixed(0)}px) rotateY(${rot.toFixed(2)}deg) scale(${(1 - 0.05 * Math.sin(Math.PI * prog(t, 7.76, 7.9))).toFixed(4)})`;
    S.mIn.style.opacity = 1 - clamp((t - 7.88) / 0.1);
    const us = E.flip(prog(t, 7.28, 7.46)), ur = E.pop(prog(t, 7.5, 7.84));
    S.mStrike.style.width = (M.mOldW + 24) * us + 'px';
    S.mOld.style.transform = S.mStrike.style.transform = `translate3d(0,${(-210 * ur).toFixed(1)}px,0)`;
    S.mNew.style.transform = `translate3d(0,${(210 * (1 - ur)).toFixed(1)}px,0)`;
    const ex = outX(t, 7.86), ck = 140, rw = S.mRow.W + ck, rx = 960 - rw / 2;
    setT(S.mRow.d, rx + ck - ex, 690); lineAnim(S.mRow, t);
    S.mCk.style.left = rx - ex + 'px'; S.mCk.style.top = 690 + 4 + 'px'; checkAnim(S.mCk, t, 7.12);
    blurOf(S.mRow.d, 6, t > 7.86 ? -ex * 9 : 0);
  }
  // 3c / 3d
  const v3c = t >= 8.1 && t < 11.0; show(S.s3c, v3c);
  if (v3c) {
    const uf = E.flip(prog(t, 9.1, 9.5)), whip = -2400 * E.exit(prog(t, 10.18, 10.62));
    S.cT.d.style.transformOrigin = '0 0';
    const uy = E.flip(prog(t, 9.45, 9.85));
    setT(S.cT.d, lerp(960 - S.cT.W / 2, 900, uf) + whip, lerp(128, 250, uy), lerp(1, 0.72, uf)); lineAnim(S.cT, t);
    setT(S.cP.d, 900 + 0.24 * 116 + whip * 1.04, 420); pillAnim(S.cP, t, 9.48);
    const cs = spring(t - 9.95, 16, 0.55);
    S.cChip.style.opacity = clamp((t - 9.95) / 0.08);
    setT(S.cChip, 900 + whip * 1.08, 640 + (1 - cs) * 70, lerp(0.8, 1, clamp(cs)));
    checkAnim(S.cChip.querySelector('.ckw'), t, 9.98);
  }
}
function obj3(t) { // celular (3a) e cartão (3c/3d)
  phone.visible = false; card.visible = false;
  if (t >= 6.12 && t < 7.05) {
    phone.visible = true;
    const base = -16 * E.flip(prog(t, 6.12, 7.0));
    phone.position.set(sx(1420), sy(540 + Math.sin((t - 6.1) * 1.6) * 7), 0);
    phone.rotation.set(deg(3 * E.flip(prog(t, 6.2, 7.0)) + 1.5 * Math.sin(t * 1.1)), deg(base), deg(-1.2 * Math.sin(t * 0.9)));
  }
  if (t >= 8.3 && t < 11.0) {
    card.visible = true;
    const pan = panX(t), uf = E.flip(prog(t, 9.2, 9.66));
    const spin = 90 + 270 * expoT(t, 8.3, 0.8, 7);            // continua o giro do card 2D (mesma velocidade)
    const ry = spin - 14 * uf + 7 * Math.sin((t - 8.3) * 1.3) * prog(t, 8.9, 9.4) + 120 * E.exit(prog(t, 10.2, 10.72));
    const k = lerp(KC, 0.92, uf) * (1 + 0.03 * prog(t, 9.7, 10.2));
    card.position.set(sx(lerp(960, 520, uf) - pan), sy(lerp(620, 560, uf) + 7 * Math.sin(t * 1.6)), 0);
    card.rotation.set(deg(2 * Math.sin(t * 1.2)), deg(ry), deg(lerp(0, -3, uf) + 1.2 * Math.sin(t * 0.8)));
    card.scale.setScalar(k);
    card.userData.sheen.offset.x = -0.9 + Math.sin(deg(ry)) * 1.1;
  }
}

// ======================================================================
// CENA 4 — 10,72 a 16,1 s · ciano · 4a porquinho · 4b dia útil · 4c toggle · 4d rende mais + estouro
const PIG = { x: 560, y: 600, h: 560, iw: 1432, ih: 1086 };
PIG.w = PIG.h * PIG.iw / PIG.ih;
const LIP = [[620, 238], [890, 132]], SLOT = [752, 186];
const DROPS = [11.22, 11.66, 14.32, 14.55, 14.74, 14.89, 15.0, 15.1, 15.18, 15.25, 15.31, 15.36, 15.4];
const DDUR = [0.62, 0.5, 0.46, 0.42, 0.38, 0.34, 0.31, 0.29, 0.27, 0.26, 0.25, 0.24, 0.24];
const BURST = 15.45;
let SHARDS = [];
const pigOn = t => (t >= 10.3 && t < 12.1) || (t >= 14.0 && t < 16.12);
function pigState(t) {
  let x;
  if (t < 13) x = PIG.x + PAN.total - panX(t);
  else x = PIG.x - 1000 * (1 - spring(t - 14.0, 13, 0.62));          // 4d: entra pela esquerda e assenta com mola
  const v = t < 13 ? 1 - clamp(spring(t - 10.95, 16, 0.42)) : 1 - clamp(spring(t - 14.0, 13, 0.62));
  const sqx = 1 + 0.07 * v, sqy = 2 - sqx;
  const swell = 1 + 0.16 * E.inQ(prog(t, 14.4, BURST));
  let bump = 0; DROPS.forEach((d, i) => { const u = t - (d + DDUR[i]); if (u > 0 && u < 0.3) bump += Math.exp(-u * 18) * Math.sin(u * 40) * 0.03; });
  const A = 12 * E.inQ(prog(t, 14.6, BURST));
  const jx = noise1(t * 38) * A, jy = noise1(t * 41 + 7) * A * 0.6, jr = noise1(t * 33 + 3) * A * 0.18;
  const breathe = 1 + 0.01 * Math.sin(t * 2.4);
  return { x: x + jx, y: PIG.y + jy + Math.sin(t * 1.8) * 5, kx: swell * sqx * breathe * (1 + bump), ky: swell * sqy * breathe * (1 - bump), rot: jr };
}
const pigToScreen = (st, px, py) => {
  const k = PIG.w / PIG.iw; let x = (px - PIG.iw / 2) * k * st.kx, y = (py - PIG.ih / 2) * k * st.ky;
  const r = deg(st.rot); return [st.x + x * Math.cos(r) - y * Math.sin(r), st.y + x * Math.sin(r) + y * Math.cos(r)];
};
function buildShards() { // fragmentos tipo Voronoi do porquinho
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pts = []; for (let i = 0; i < 26; i++) pts.push([120 + rnd() * 1200, 60 + rnd() * 980]);
  const clip = (poly, a, b) => {
    const out = [], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = b[0] - a[0], ny = b[1] - a[1];
    const side = p => (p[0] - mx) * nx + (p[1] - my) * ny;
    for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], sp = side(p), sq = side(q);
      if (sp <= 0) out.push(p); if ((sp <= 0) !== (sq <= 0)) { const k = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } }
    return out;
  };
  SHARDS = pts.map((p, i) => {
    let poly = [[0, 0], [PIG.iw, 0], [PIG.iw, PIG.ih], [0, PIG.ih]];
    pts.forEach((q, j) => { if (j !== i) poly = clip(poly, p, q); });
    const cx = poly.reduce((s2, v) => s2 + v[0], 0) / poly.length, cy = poly.reduce((s2, v) => s2 + v[1], 0) / poly.length;
    const dx = cx - 716, dy = cy - 560, d = Math.hypot(dx, dy) || 1;
    return { poly, cx, cy, vx: dx / d * (700 + rnd() * 900), vy: dy / d * (500 + rnd() * 700) - 500, vr: (rnd() - 0.5) * 9, vz: 0.6 + rnd() * 2.2 };
  });
}
const TG = { x: 750, y: 420, w: 420, h: 220 };
const trackCol = (on, um) => { const a = [214, 211, 236], b = [10, 0, 128], c = [10, 0, 128]; return `rgb(${a.map((v, i) => Math.round(lerp(lerp(v, b[i], on), c[i], um))).join(',')})`; };                 // toggle
const C4 = { x: 1040, y: 330, w: 720, h: 420 };                // card 4d
const MPBAR = { x: C4.x + 360, y: C4.y + 170 + 14, w: 330, h: 52 };
function scene4(t) {
  pctx.setTransform(1, 0, 0, 1, 0, 0); pctx.clearRect(0, 0, pigCv.width, pigCv.height);
  // 4a
  const v4a = t >= 10.3 && t < 12.1; show(S.s4, v4a);
  if (v4a) {
    const off = PAN.total - panX(t), dr = -10 * E.drift(prog(t, 11, 12));
    setT(S.l4a.d, 1010 + off + dr, 300); lineAnim(S.l4a, t);
    setT(S.l4b.d, 1010 + off + dr, 420); lineAnim(S.l4b, t);
  }
  // 4b
  const v4b = t >= 12.06 && t < 12.95; show(S.s4b, v4b);
  if (v4b) {
    setT(S.dP.d, 960 - S.dP.W / 2 + 0.24 * 170 - 12 * E.drift(prog(t, 12.1, 12.9)), 230); pillAnim(S.dP, t, 12.10);
    const uc = E.flip(prog(t, 12.7, 12.92));                    // os dias se juntam e viram o trilho do toggle
    S.days.forEach((d, i) => {
      const t0 = 12.12 + i * 0.055, sp = spring(t - t0, 17, 0.5);
      const x0 = 275 + i * 280 + (i - 2) * 26 * Math.sin(Math.PI * prog(t, 12.56, 12.7)), y0 = 560;
      const x = lerp(x0, TG.x, uc), y = lerp(y0, TG.y, uc), w = lerp(250, TG.w, uc), h = lerp(230, TG.h, uc);
      d.c.style.cssText += `;left:${x}px;top:${y + (1 - clamp(sp)) * 90}px;width:${w}px;height:${h}px;opacity:${clamp((t - t0) / 0.06)};border-radius:${lerp(40, TG.h / 2, uc)}px;background:${mix('#FFFFFF', '#D6D3EC', uc)}`;
      d.c.style.transform = `scale(${lerp(0.7, 1, clamp(sp))})`;
      d.inn.style.opacity = 1 - clamp(uc * 2);
      const t1 = 12.3 + i * 0.07, hop = Math.sin(Math.PI * prog(t, t1, t1 + 0.34));
      d.coin.style.transform = `translate3d(0,${(-46 * hop).toFixed(1)}px,0) scale(${lerp(0.4, 1, E.pop(prog(t, t1, t1 + 0.3)))}) rotateY(${(360 * prog(t, t1, t1 + 0.34)).toFixed(0)}deg)`;
    });
  }
  // 4c
  const v4c = t >= 12.8 && t < 14.5; show(S.s4c, v4c);
  if (v4c) {
    const ex = outX(t, 13.86);
    setT(S.tgL.d, 960 - S.tgL.W / 2 - ex, 250); lineAnim(S.tgL, t);
    setT(S.aP.d, 960 - S.aP.W / 2 + 0.24 * 120 - ex * 1.1, 730); pillAnim(S.aP, t, 12.84);
    blurOf(S.aP.d, 6, t > 13.86 ? -ex * 9 : 0);
    // toggle liga (antecipação: a bolinha recua antes de correr)
    const on = E.pop(prog(t, 13.14, 13.42)), back = -14 * Math.sin(Math.PI * prog(t, 13.04, 13.16));
    const um = E.flip(prog(t, 13.9, 14.32));                    // trilho vira a barra do Mercado Pago
    const ant = 0.08 * Math.sin(Math.PI * prog(t, 13.76, 13.9));
    const R = { x: lerp(TG.x, MPBAR.x, um) + TG.w * ant / 2, y: lerp(TG.y, MPBAR.y, um) + TG.h * ant / 2, w: lerp(TG.w, MPBAR.w, um) * (1 - ant), h: lerp(TG.h, MPBAR.h, um) * (1 - ant) };
    const tv = t >= 12.92;
    S.tg.style.cssText += `;display:${tv && t < 14.32 ? 'block' : 'none'};left:${R.x}px;top:${R.y}px;width:${R.w}px;height:${R.h}px;border-radius:${R.h / 2}px;background:${trackCol(on, um)}`;
    const kd = TG.h - 36;
    S.knob.style.cssText += `;width:${kd}px;height:${kd}px;left:${18 + back + (TG.w - kd - 36) * on}px;top:18px;transform:scale(${1 - clamp(um * 2.5)})`;
  }
  // 4d
  const v4d = t >= 13.95 && t < 16.12; show(S.s4d, v4d);
  if (v4d) {
    const ug = E.flip(prog(t, 14.02, 14.42));
    const R = { x: lerp(MPBAR.x - 20, C4.x, ug), y: lerp(MPBAR.y - 20, C4.y, ug), w: lerp(MPBAR.w + 40, C4.w, ug), h: lerp(MPBAR.h + 40, C4.h, ug) };
    S.card4.style.cssText += `;left:${R.x}px;top:${R.y}px;width:${R.w}px;height:${R.h}px;opacity:${t >= 14.02 ? 1 : 0}`;
    S.c4in.style.left = C4.x - R.x + 'px'; S.c4in.style.top = C4.y - R.y + 'px';
    S.w4e.forEach(w => wordIn(w, t, +w.dataset.t, { size: 54, c0: C.cyan, c1: C.navy }));
    S.c4r.forEach((r, i) => {
      r.lab.style.opacity = clamp((t - r.t) / 0.08);
      r.bar.style.width = (i ? 165 * expoT(t, r.t, 0.5) : (t >= 14.3 ? 330 : 0)) + 'px';
    });
  }
  // ---- porquinho (canvas 2D) ----
  if (!pigOn(t)) return;
  const st = pigState(t);
  pctx.save();
  pctx.setTransform(CAM.s * QS, 0, 0, CAM.s * QS, (CAM.fx * (1 - CAM.s) + CAM.ox) * QS, (CAM.fy * (1 - CAM.s) + CAM.oy) * QS);
  if (t < BURST) {
    pctx.save(); pctx.translate(st.x + 20, st.y + PIG.h * 0.47 * st.ky); pctx.scale(st.kx, 0.18);
    const g = pctx.createRadialGradient(0, 0, 10, 0, 0, PIG.w * 0.42); g.addColorStop(0, 'rgba(0,70,150,.35)'); g.addColorStop(1, 'rgba(0,70,150,0)');
    pctx.fillStyle = g; pctx.beginPath(); pctx.arc(0, 0, PIG.w * 0.42, 0, Math.PI * 2); pctx.fill(); pctx.restore();
    pctx.translate(st.x, st.y); pctx.rotate(deg(st.rot)); pctx.scale(st.kx, st.ky);
    pctx.drawImage(pigImg, -PIG.w / 2, -PIG.h / 2, PIG.w, PIG.h);
  } else {
    const u = t - BURST, k = PIG.w / PIG.iw;
    SHARDS.forEach(s2 => {
      const z = 1 + s2.vz * u * 1.4;
      const x = st.x + ((s2.cx - 716) * k + s2.vx * u) * z, y = st.y + ((s2.cy - 543) * k + s2.vy * u + 1700 * u * u) * z;
      pctx.save(); pctx.translate(x, y); pctx.rotate(s2.vr * u); pctx.scale(k * z * st.kx, k * z * st.ky);
      pctx.beginPath(); s2.poly.forEach((p, i) => (i ? pctx.lineTo : pctx.moveTo).call(pctx, p[0] - s2.cx, p[1] - s2.cy)); pctx.closePath(); pctx.clip();
      pctx.drawImage(pigImg, -s2.cx, -s2.cy); pctx.restore();
    });
  }
  pctx.restore();
}
function coins4(t) {
  coins.forEach(c => (c.visible = false));
  glCv.style.clipPath = 'none';
  if (!pigOn(t) || t < 11.0) return;
  const st = pigState(t);
  const [sx0, sy0] = pigToScreen(st, SLOT[0], SLOT[1]);
  if (t < BURST) {
    const a = camPt(...pigToScreen(st, ...LIP[0])), b = camPt(...pigToScreen(st, ...LIP[1]));
    const m = (b[1] - a[1]) / (b[0] - a[0]);
    glCv.style.clipPath = `polygon(0 0, ${W}px 0, ${W}px ${a[1] + m * (W - a[0])}px, 0 ${a[1] - m * a[0]}px)`;
    DROPS.forEach((d, i) => {
      const u = (t - d) / (DDUR[i] + 0.14);
      if (u < 0 || u > 1) return;
      const c = coins[i]; c.visible = true;
      c.position.set(sx(sx0), sy(lerp(-160, sy0 + 150, Math.pow(u, 1.8))), 0);
      c.rotation.set(deg(-8), deg(lerp(200, -24, E.flip(clamp(u * 1.3)))), deg(lerp(-60, -21, E.flip(clamp(u * 1.4)))));
      c.scale.setScalar(1);
    });
  } else {
    const u = t - BURST;
    let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    coins.forEach((c, i) => {
      const vx = (rnd() - 0.5) * 2600, vy = -rnd() * 1500 - 300, vz = 900 + rnd() * 1600;
      c.visible = true;
      if (i === 0) {
        const h = prog(t, BURST + 0.02, 16.08);
        const k = Math.exp(Math.log(30) * Math.pow(h, 1.7));
        const zz = DIST * (1 - 1 / k);
        const px = lerp(sx0, 1180, E.flip(h)), py = lerp(sy0, 330, E.flip(h));
        c.position.set(sx(px) / k / CAM.s, sy(py) / k / CAM.s, zz);
        c.rotation.set(deg(lerp(-30, 8, E.flip(h))), deg(lerp(260, -10, E.enter(h))), deg(lerp(40, 4, h)));
        coinCapMaterial().emissive.set(C.yellow); coinCapMaterial().emissiveIntensity = Math.pow(prog(t, 15.98, 16.1), 1.5) * 0.9;
      } else {
        c.position.set(sx(sx0) + vx * u, sy(sy0) - (vy * u + 1400 * u * u), Math.min(DIST - 200, vz * u * 1.6));
        c.rotation.set(rnd() * 6 + u * 9 * (rnd() - 0.5), rnd() * 6 + u * 11, rnd() * 3);
      }
    });
  }
  if (t < 15.9) { coinCapMaterial().emissiveIntensity = 0; }
}

// ======================================================================
// CENAS 5 a 9 — 16,1 a 32,68 s
const PH6 = { x: 1420, y: 540 };
const phonePt3 = (u, v) => { // ponto da tela do celular 3D (px do canvas) -> px na tela
  const scr = phone.userData.inner.children[2]; const sw = PHONE.w - PHONE.bezel * 2, sh = PHONE.h - PHONE.bezel * 2;
  const p = new THREE.Vector3((u / SCR.w - 0.5) * sw, (0.5 - v / SCR.h) * sh, 0).applyMatrix4(scr.matrixWorld).project(GL.camera);
  return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H];
};
function popIn(e, t, t0, x, y, ex = 0) { const sp = spring(t - t0, 16, 0.55); e.style.opacity = clamp((t - t0) / 0.06); setT(e, x - ex, y + (1 - clamp(sp)) * 70, lerp(0.8, 1, clamp(sp))); if (e.querySelector('.ckc path')) checkAnim(e.querySelector('.ckc'), t, t0 + 0.04); }
function scene5(t) {
  const v = t >= 16.06 && t < 18.1; show(S.s5, v); if (!v) return;
  const uf = E.flip(prog(t, 16.66, 17.02));
  S.l5a.d.style.transformOrigin = S.l5b.d.style.transformOrigin = '0 0';
  setT(S.l5a.d, lerp(960 - S.l5a.W / 2, 160, uf), lerp(250, 150, uf), lerp(1, 0.52, uf)); lineAnim(S.l5a, t);
  setT(S.l5b.d, lerp(960 - S.l5b.W / 2, 160, uf), lerp(470, 262, uf), lerp(1, 0.52, uf)); lineAnim(S.l5b, t);
  setT(S.p5.d, 160 + 0.24 * 160 + 10 * E.drift(prog(t, 17, 18)), 420); pillAnim(S.p5, t, 16.94);
  popIn(S.n5, t, 17.45, 160, 640);
}
function scene6(t) {
  const v = t >= 18.06 && t < 21.95; show(S.s6, v); if (!v) return;
  const uf = E.flip(prog(t, 19.1, 19.44)), up = outX(t, 20.45), ex = outX(t, 21.55);
  setT(S.g6a, 160, lerp(120, 70, uf) - up * 0.8, lerp(1, 0.5, uf));
  setT(S.l6a.d, 0, 0); lineAnim(S.l6a, t); setT(S.l6b.d, 10, 310); lineAnim(S.l6b, t);
  setT(S.p6.d, 160 + 0.24 * 140, 380 - up * 0.8); pillAnim(S.p6, t, 19.44);
  popIn(S.n6, t, 20.12, 160, 620 - up * 0.8);
  // troca para "boleto" com máscara vertical
  const sb = expoT(t, 20.62, 0.45);
  setT(S.l6c.d, 160 - ex, 140 + (1 - sb) * 240); S.l6c.d.style.clipPath = `inset(-20% -20% ${((1 - sb) * 100).toFixed(1)}% -20%)`; lineAnim(S.l6c, t);
  S.l6c.d.style.opacity = t >= 20.62 ? 1 : 0;
  setT(S.p6c.d, 160 + 0.24 * 130 - ex * 1.1, 470); pillAnim(S.p6c, t, 20.98);
  popIn(S.n6c, t, 21.42, 160, 690, ex * 1.2);
}
function scene7(t) {
  const v = t >= 21.8 && t < 25.96; show(S.s7, v); if (!v) return;
  const card = t >= 22.25;
  S.fc7.style.display = card ? '' : 'none';
  if (card) { mountScreen(S.fc7); const fl = 8 * Math.sin((t - 22.2) * 1.6); S.fc7.style.transform = `translate3d(0,${fl.toFixed(1)}px,0) perspective(2000px) rotateY(${(6 * E.drift(prog(t, 22.3, 25))).toFixed(2)}deg)`; }
  const up = outX(t, 23.75);
  setT(S.l7a.d, 900 + 12 * E.drift(prog(t, 22, 23.7)), 230 - up); lineAnim(S.l7a, t);
  setT(S.l7b.d, 900 + 12 * E.drift(prog(t, 22, 23.7)), 350 - up * 1.1); lineAnim(S.l7b, t);
  setT(S.p7.d, 900 + 0.24 * 160, 560 - up * 1.2); pillAnim(S.p7, t, 22.98);
  const ex = outX(t, 25.5);
  popIn(S.q7a, t, 23.96, 900, 380, ex); popIn(S.q7b, t, 24.92, 900, 560, ex * 1.1);
  [[S.q7a, 23.96], [S.q7b, 24.92]].forEach(([q, t0]) => { q.querySelectorAll('.w,.txt').forEach(w => w.style.opacity = 1); checkAnim(q.querySelector('.ckw'), t, t0 + 0.05); });
}
function scene8(t) {
  const v = t >= 25.9 && t < 28.0; show(S.s8, v); if (!v) return;
  const tot = S.l8.W + 30 + S.p8.W, x0 = 960 - tot / 2;
  setT(S.l8.d, x0, 96); lineAnim(S.l8, t);
  setT(S.p8.d, x0 + S.l8.W + 30 + 0.24 * 104, 96); pillAnim(S.p8, t, 27.30);
}
function scene9(t) {
  const v = t >= 27.96; show(S.s9, v); if (!v) return;
  const ex = outX(t, 29.75);
  setT(S.k9a.d, 960 - S.k9a.W / 2 - ex, 240); lineAnim(S.k9a, t);
  setT(S.k9b.d, 960 - S.k9b.W / 2 - ex * 1.15, 410); lineAnim(S.k9b, t);
  // pílula "vídeos?" vira o celular (frontal, bem perto)
  const um = E.flip(prog(t, 29.82, 30.32));
  const P0 = { x: 960 - S.p9.W / 2 + S.p9.r.x + 0.24 * 200, y: 610 + S.p9.r.y, w: S.p9.r.w * expoT(t, 29.44, 0.32), h: S.p9.r.h, r: S.p9.r.h * 0.3 };
  const P1 = { x: 1360 - 290, y: 140, w: 580, h: 1190, r: 96 };
  const R = {}; for (const k in P1) R[k] = lerp(P0[k], P1[k], um);
  setT(S.p9.d, 960 - S.p9.W / 2 + 0.24 * 200, 610); pillAnim(S.p9, t, 29.44);
  const wv = S.p9.ws[0], uo = E.snap(prog(t, 29.72, 29.86)); if (uo > 0) { wv.style.opacity = 1 - uo; wv.style.transform += ` scale(${1 - 0.7 * uo})`; }
  S.p9.pill.style.display = t < 29.82 ? '' : 'none';
  const ph = t >= 29.82; S.ph9.style.display = ph ? '' : 'none';
  if (ph) {
    S.ph9.style.cssText += `;left:${R.x}px;top:${R.y}px;width:${R.w}px;height:${R.h}px;border-radius:${R.r}px;background:${mix(C.navy, '#e4e7ee', clamp(um * 1.6))}`;
    const bz = clamp(um * 1.4), ins = 16 * clamp(um * 1.2);
    S.ph9bz.style.cssText += `;inset:${5 * bz}px;border-radius:${Math.max(0, R.r - 5 * bz)}px;background:${mix(C.navy, '#0b0b10', bz)}`;
    S.ph9sc.style.cssText += `;left:${ins}px;top:${ins}px;width:${R.w - ins * 2}px;height:${R.h - ins * 2}px;border-radius:${Math.max(0, R.r - ins)}px;clip-path:circle(${(115 * expoT(t, 29.9, 0.4)).toFixed(1)}% at 50% 30%)`;
    mountScreen(S.ph9sc);
  }
  // textos da esquerda
  const sw = outX(t, 31.0);
  setT(S.l9a.d, 160, 200 - sw); lineAnim(S.l9a, t);
  setT(S.p9a.d, 160 + 0.24 * 130, 420 - sw * 1.1); pillAnim(S.p9a, t, 30.56);
  const nb = t >= 31.1; S.l9b.d.style.display = S.p9b.d.style.display = nb ? '' : 'none';
  setT(S.l9b.d, 160, 220); lineAnim(S.l9b, t);
  setT(S.p9b.d, 160 + 0.24 * 130, 410); pillAnim(S.p9b, t, 31.84);
  // mão: toca em "Seguir" e depois no link
  const scrPt = (cx, cy) => camPt(R.x + 16 + cx / SCR.w * (R.w - 32), R.y + 16 + cy / SCR.h * (R.h - 32));
  const a = scrPt(...INSTA.seguir), b = scrPt(...INSTA.link);
  const hIn = expoT(t, 30.25, 0.45, 8), hMove = E.flip(prog(t, 31.3, 31.75)), hOut = Math.pow(prog(t, 32.25, 32.68), 3);
  let hx = lerp(lerp(1950, a[0], hIn), b[0], hMove), hy = lerp(lerp(1250, a[1], hIn), b[1], hMove);
  hx += 400 * hOut; hy += 500 * hOut;
  const press = Math.max(Math.sin(Math.PI * prog(t, 30.56, 30.72)), Math.sin(Math.PI * prog(t, 31.82, 31.98)));
  S.hand.style.display = t >= 30.2 ? '' : 'none';
  S.hand.style.transform = `translate3d(${(hx - 48).toFixed(1)}px,${(hy - 14).toFixed(1)}px,0) scale(${1 - 0.14 * press}) rotate(${-12 + 6 * press}deg)`;
  // logo montado no canto, parado no final
  const L = S.logoF, sy0 = 31.0;
  L.style.transform = `translate3d(${150}px,${790}px,0) scale(0.5)`; L.style.transformOrigin = '0 0';
  L.style.display = 'none'; if (true) return;
  const sym = L.querySelector('.sym'), hands = L.querySelector('.hands');
  const ss = t < sy0 ? 0 : 1.06 - 0.06 * spring(t - sy0, 15, 0.4);
  sym.setAttribute('transform', `translate(274.3 212.6) scale(${E.pop(prog(t, sy0, sy0 + 0.3)) * ss}) translate(-274.3 -212.6)`);
  const th = t - (sy0 + 0.08), uh = prog(t, sy0 + 0.08, sy0 + 0.6), env = Math.pow(1 - uh, 1.5) * prog(t, sy0 + 0.08, sy0 + 0.2);
  hands.setAttribute('transform', `translate(274.3 ${212.6 + 180 * (1 - spring(th, 13, 0.55)) + 20 * Math.sin(2 * Math.PI * 2.6 * th) * env}) scale(${lerp(1.6, 1, E.flip(uh))}) translate(-274.3 -212.6)`);
  L.querySelectorAll('.lt').forEach((g, k) => { const t0 = sy0 + 0.22 + k * 0.035; g.setAttribute('transform', `translate(0 ${(125 * (1 - E.pop(prog(t, t0, t0 + 0.4)))).toFixed(2)})`); });
}
function mountScreen(parent) { if (screenCv.parentNode !== parent) { parent.appendChild(screenCv); screenCv.className = 'abs scr'; screenCv.style.cssText = 'left:0;top:0;width:100%;height:100%'; } }
function transLate(t) { // passagens que precisam de camada própria
  // 6c -> 7: amarelo se abre do celular, acelerando
  const y2 = t >= 21.6 && t < 21.9; S.ydisk2.style.display = y2 ? '' : 'none';
  if (y2) { const R = 2300 * Math.pow(prog(t, 21.6, 21.86), 3); S.ydisk2.style.clipPath = `circle(${R.toFixed(1)}px at ${PH6.x}px ${PH6.y}px)`; }
  // 7 -> 8: botão "Conta aberta" cresce e vira o fundo ciano
  const b = t >= 25.5 && t < 25.95; S.bx.style.display = b ? '' : 'none';
  if (b) {
    const k = 412 / SCR.w, x0 = 354 + BTN.x * k, y0 = 104 + BTN.y * k;
    const [ax, ay] = camPt(x0, y0), s = CAM.s, u = E.snap(prog(t, 25.6, 25.92));
    const R0 = { x: ax, y: ay, w: BTN.w * k * s, h: BTN.h * k * s, r: BTN.h * k * s / 2 }, R1 = { x: -40, y: -40, w: W + 80, h: H + 80, r: 0 };
    const R = {}; for (const kk in R0) R[kk] = lerp(R0[kk], R1[kk], u);
    S.bx.style.cssText += `;left:${R.x}px;top:${R.y}px;width:${R.w}px;height:${R.h}px;border-radius:${R.r}px`;
  }
}
function objLate(t) {
  const setOp = o => phone.userData.inner.children.forEach((m, i) => { if (i !== 2) { m.material.transparent = o < 1; m.material.opacity = o; } });
  setOp(1);
  // 5b + 6: celular à direita
  if (t >= 16.95 && t < 21.62) {
    phone.visible = true;
    const ent = spring(t - 16.95, 11, 0.6), x = lerp(2500, PH6.x, ent);
    const spin = t > 20.45 ? 360 * E.flip(prog(t, 20.45, 20.85)) : 0;
    const drag = (1 - clamp(ent)) * -40;
    phone.position.set(sx(x), sy(PH6.y + 7 * Math.sin(t * 1.6)), 0);
    phone.rotation.set(deg(2 + 1.5 * Math.sin(t * 1.1)), deg(-16 + drag + 5 * Math.sin(t * 0.9) + spin), deg(-1.2 * Math.sin(t * 0.9)));
  }
  // 6c -> 7: celular vem para a esquerda, fica de frente e a moldura some (vira a tela plana)
  if (t >= 21.62 && t < 22.25) {
    phone.visible = true;
    const u = E.flip(prog(t, 21.62, 22.05));
    phone.position.set(sx(lerp(PH6.x, 560, u)), sy(540), 0);
    phone.rotation.set(0, deg(lerp(-16, 0, u)), 0);
    setOp(1 - clamp((t - 21.98) / 0.22));
  }
  // 8: carrossel (celular, cartão, porquinho)
  pigPlane.visible = false;
  if (t >= 25.9 && t < 28.0) {
    const th = -240 * E.flip(prog(t, 26.45, 26.95)) - 120 * E.flip(prog(t, 27.2, 27.7));
    [[phone, 0, 0.95], [card, 120, 0.72], [pigPlane, 240, 0.8]].forEach(([o, a0, k]) => {
      const a = deg(a0 + th), an = Math.atan2(Math.sin(a), Math.cos(a));
      o.visible = true;
      o.position.set(sx(960 + 620 * Math.sin(a)), sy(620 - 30 * (1 - Math.cos(a))), -480 * (1 - Math.cos(a)));
      o.rotation.set(deg(3 * Math.sin(t * 1.3)), -an * 0.22, 0);
      o.scale.setScalar(k);
    });
  }
}
function phoneScreen(t) { // conteúdo da tela conforme a cena
  let f = null;
  if (t > 5.4 && t < 7.1) f = () => drawAccount(sctx, logoImg, { chart: E.flip(prog(t, 6.3, 7.4)), live: t });
  else if (t > 16.9 && t < 18.1) f = () => drawAccount(sctx, logoImg, { chart: E.flip(prog(t, 17.0, 17.9)), live: t });
  else if (t >= 18.1 && t < 20.62) f = () => drawPix(sctx, logoImg, { press: Math.sin(Math.PI * prog(t, 19.9, 20.05)), ripple: prog(t, 19.95, 20.35), sent: t > 20.05 });
  else if (t >= 20.62 && t < 21.98) f = () => drawBoleto(sctx, logoImg, { scan: prog(t, 20.85, 21.25), val: expoT(t, 21.0, 0.3), check: expoT(t, 21.22, 0.4, 7) });
  else if (t >= 21.98 && t < 25.95) f = () => drawAbrir(sctx, { steps: [expoT(t, 22.5, 0.3), expoT(t, 22.8, 0.3), expoT(t, 23.1, 0.3)], btn: expoT(t, 23.4, 0.3) });
  else if (t >= 25.95 && t < 28.0) f = () => drawAccount(sctx, logoImg, { chart: 1, live: t });
  else if (t >= 29.8) f = () => drawInsta(sctx, fotoImg, { press: Math.sin(Math.PI * prog(t, 30.56, 30.72)), follow: t > 30.66 ? 1 : 0, ripple: prog(t, 30.62, 30.95), link: expoT(t, 31.86, 0.3) });
  return f;
}

// ======================================================================
// FUNDO + câmera global
function background(t) {
  const pan = panX(t);
  if (t < 3.33) { const yel = t < 0.84; bgC.render(t, { ox: -camPanX(t), vis: !yel }); bgY.render(t, { vis: yel }); bgC2.render(t, { vis: false }); bgY2.render(t, { vis: false }); return; }
  bgC.render(t, { vis: false });
  if (t < 10.2) { bgY.render(t, {}); bgC2.render(t, { vis: false }); bgY2.render(t, { vis: false }); return; }
  if (t < 16.1) {
    const edge = 1960 - pan; // fronteira amarelo|ciano viaja com a câmera
    bgY.render(t, { ox: pan, clipR: edge, vis: edge > 0 });
    bgC2.render(t, { ox: pan - PAN.total, clipL: edge, z: 1 + 0.6 * E.inQ(prog(t, 15.6, 16.1)) });
    bgY2.render(t, { vis: false }); return;
  }
  bgY.render(t, { vis: false });
  const cyan = (t >= 18.08 && t < 21.86) || (t >= 25.92 && t < 27.98);
  const zin = t < 18.08 ? lerp(1.7, 1, E.enter(prog(t, 16.1, 16.7))) : t < 21.86 ? lerp(1.6, 1, expoT(t, 18.08, 0.6)) : t < 25.92 ? 1 : t < 27.98 ? lerp(1.4, 1, expoT(t, 25.92, 0.6)) : lerp(1.6, 1, expoT(t, 27.98, 0.6));
  bgC2.render(t, { vis: cyan, z: zin }); bgY2.render(t, { vis: !cyan, z: zin });
}
let CAM = { s: 1, fx: 960, fy: 540, ox: 0, oy: 0 };
const camPt = (x, y) => [(x - CAM.fx) * CAM.s + CAM.fx + CAM.ox, (y - CAM.fy) * CAM.s + CAM.fy + CAM.oy];
const SLOT_F = () => { const st = pigState(11.95); return pigToScreen(st, SLOT[0], SLOT[1]); };
function camera(t) {
  let c = { s: 1, fx: 960, fy: 540, ox: 0, oy: 0 };
  if (t < 1.96) c.s = t < 0.95 ? lerp(1.1, 1.0, E.drift(prog(t, 0, 0.95))) : 1 + 0.03 * prog(t, 0.95, 1.96);
  else if (t < 2.12) { const u = prog(t, 1.96, 2.12); c.s = 1.03 * (1 + 0.9 * Math.pow(u, 5)); c.fx = 560; c.fy = 600; } // mergulho no celular
  else if (t < 3.34) { c.s = lerp(1.75, 1, expoT(t, 2.12, 0.5)) * (1 + 0.025 * prog(t, 2.3, 2.8)); c.ox = camPanX(t); }
  else if (t < 6.12) c.s = 1 + 0.045 * prog(t, 3.34, 6.12);
  else if (t < 6.85) c.s = 1.045 + 0.02 * prog(t, 6.12, 6.85);
  else if (t < 7.05) { const u = prog(t, 6.85, 7.05); c.s = 1.065 * (1 + 0.9 * Math.pow(u, 5)); c.fx = 1420; c.fy = 540; } // mergulho no celular
  else if (t < 10.22) c.s = lerp(1.75, 1, expoT(t, 7.05, 0.6)) * (1 + 0.04 * prog(t, 7.3, 10.22));       // abre com zoom out
  else if (t < 11.1) c.s = lerp(1.04, 1.0, E.flip(prog(t, 10.22, 11.1)));
  else if (t < 11.95) c.s = 1 + 0.03 * prog(t, 11.1, 11.95);
  else if (t < 12.08) { const u = prog(t, 11.95, 12.08), f = SLOT_F(); c.s = 1.03 * (1 + 1.0 * Math.pow(u, 5)); c.fx = f[0]; c.fy = f[1]; } // mergulho na fenda
  else if (t < 15.6) c.s = lerp(1.75, 1, expoT(t, 12.08, 0.6)) * (1 + 0.03 * prog(t, 12.4, 15.5));
  else if (t < 16.1) { const d = E.inQ(prog(t, 15.6, 16.1)); c.s = 1.03 + 0.3 * d; c.fx = 860; c.fy = 560; }
  else if (t < 17.95) c.s = lerp(1.3, 1, E.enter(prog(t, 16.1, 16.6))) * (1 + 0.035 * prog(t, 16.6, 17.95));
  else if (t < 18.08) { const u = prog(t, 17.95, 18.08); c.s = 1.035 * (1 + 1.0 * Math.pow(u, 5)); c.fx = 1306; c.fy = 699; } // mergulho no atalho Pix
  else if (t < 21.6) c.s = lerp(1.75, 1, expoT(t, 18.08, 0.55)) * (1 + 0.04 * prog(t, 18.4, 21.6));
  else if (t < 25.92) c.s = 1.04 + 0.03 * prog(t, 21.6, 25.6);
  else if (t < 27.82) c.s = lerp(1.35, 1, expoT(t, 25.92, 0.55)) * (1 + 0.03 * prog(t, 26.2, 27.82));
  else if (t < 27.98) { const u = prog(t, 27.82, 27.98); c.s = 1.03 * (1 + 1.0 * Math.pow(u, 5)); c.fx = 960; c.fy = 600; } // mergulho no celular
  else c.s = lerp(1.75, 1, expoT(t, 27.98, 0.5)) * (1 + 0.025 * prog(t, 28.3, 29.8));
  // desfoque de movimento nos mergulhos
  const bl = 16 * Math.max(prog(t, 2.04, 2.12) * (t < 2.12 ? 1 : 0), (1 - prog(t, 2.12, 2.24)) * (t >= 2.12 && t < 2.24 ? 1 : 0), prog(t, 6.92, 7.05) * (t < 7.05 ? 1 : 0), (1 - prog(t, 7.05, 7.22)) * (t >= 7.05 ? 1 : 0) * (t < 7.22 ? 1 : 0),
    prog(t, 12.0, 12.08) * (t < 12.08 ? 1 : 0), (1 - prog(t, 12.08, 12.24)) * (t >= 12.08 && t < 12.24 ? 1 : 0),
    prog(t, 18.0, 18.08) * (t < 18.08 ? 1 : 0), (1 - prog(t, 18.08, 18.22)) * (t >= 18.08 && t < 18.22 ? 1 : 0),
    prog(t, 27.9, 27.98) * (t < 27.98 ? 1 : 0), (1 - prog(t, 27.98, 28.12)) * (t >= 27.98 && t < 28.12 ? 1 : 0));
  const f = bl > 0.3 ? `blur(${bl.toFixed(1)}px)` : 'none';
  if (!LITE) { world.style.filter = f; glCv.style.filter = f; pigCv.style.filter = f; }
  [1.96, 6.85, 11.95, 17.95, 27.82].forEach(d => { c.s *= 1 - 0.045 * Math.sin(Math.PI * prog(t, d - 0.15, d)); }); // antecipação: recua antes de mergulhar
  CAM = c;
  world.style.transform = `translate(${c.fx + c.ox}px,${c.fy + c.oy}px) scale(${c.s}) translate(${-c.fx}px,${-c.fy}px)`;
  const r = GL.root, Fx = c.fx - 960, Fy = 540 - c.fy;
  r.scale.set(c.s, c.s, 1); r.position.set(Fx * (1 - c.s) + c.ox, Fy * (1 - c.s) - c.oy, 0);
}

// ======================================================================
let lastScreen = -1;
function render(t) {
  t = clamp(t, 0, END);
  camera(t); background(t);
  scene1(t); trans12(t); scene2(t); scene3(t); scene4(t); scene5(t); scene6(t); scene7(t); scene8(t); scene9(t); transLate(t);
  // tela do app
  const sk = Math.round(t * 30), f = phoneScreen(t);
  if (f && sk !== lastScreen) { lastScreen = sk; f(); phone.userData.tex.needsUpdate = true; }
  obj3(t); objLate(t); coins4(t);
  GL.scene.updateMatrixWorld();
  if (t >= 19.5 && t < 20.4) { const [hx, hy] = phonePt3(SCR.w / 2, 1530), hin = expoT(t, 19.5, 0.35, 8), hout = Math.pow(prog(t, 20.1, 20.4), 3), pr = Math.sin(Math.PI * prog(t, 19.9, 20.05));
    S.hand.style.display = ''; S.hand.style.transform = `translate3d(${(lerp(1950, hx, hin) + 500 * hout - 48).toFixed(1)}px,${(lerp(1250, hy, hin) + 600 * hout - 14).toFixed(1)}px,0) scale(${1 - 0.14 * pr}) rotate(${-12 + 6 * pr}deg)`; }
  else if (t < 30.2) S.hand.style.display = 'none';
  GL.renderer.render(GL.scene, GL.camera);
  SFX.tick(t);
}

// ---------- boot ----------
const loadImg = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = src; });
async function boot() {
  const ff = new FontFace('H', `url(${fontURL})`); await ff.load(); document.fonts.add(ff);
  [pigImg, cardF, cardB] = await Promise.all([loadImg(pigURL), loadImg(cardFURL), loadImg(cardBURL)]);
  const wordOnly = logoSVG.replace(/<svg /, '<svg width="1048" height="425" ');
  logoImg = await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(wordOnly));
  // baseline real da fonte (para posicionar os acentos)
  const probe = el('div', 'txt', stage, 'x<span style="display:inline-block;width:1px;height:0"></span>'); probe.style.cssText += 'position:absolute;font-size:100px;line-height:1;top:0;left:0';
  const bl = probe.lastChild.offsetTop / 100; stage.style.setProperty('--bl', bl + 'em'); probe.remove();
  screenCv = makeScreenCanvas(); sctx = screenCv.getContext('2d');
  build(); measure(); buildShards();
  GL = initGL(glCv);
  phone = makePhone(screenCv); GL.root.add(phone);
  card = makeCard(cardF, cardB); GL.root.add(card);
  for (let i = 0; i < 17; i++) { const c = makeCoin(); GL.root.add(c); coins.push(c); }
  { const tx = new THREE.Texture(pigImg); tx.colorSpace = THREE.SRGBColorSpace; tx.needsUpdate = true;
    pigPlane = new THREE.Mesh(new THREE.PlaneGeometry(PIG.w, PIG.h), new THREE.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false })); pigPlane.visible = false; GL.root.add(pigPlane); }
  fotoImg = await loadImg(fotoURL);
  drawAccount(sctx, logoImg, { chart: 0 });
  [phone, card, pigPlane, ...coins].forEach(o => (o.visible = true)); GL.renderer.compile(GL.scene, GL.camera); GL.renderer.render(GL.scene, GL.camera);
  [phone, card, pigPlane, ...coins].forEach(o => (o.visible = false));
  SFX.init(audioURL, [], voiceURL);
  window.__render = render; window.__ready = true; window.__END = END;
  render(0);
  ui();
}
// ---------- player ----------
function ui() {
  const audio = SFX.audio, btn = $('#play'), bar = $('#bar'), tl = $('#tl');
  let playing = false;
  bar.max = END;
  const fit = () => { const wr = $('#stageWrap'); const k = Math.min(wr.clientWidth / W, wr.clientHeight / H); stage.style.transform = `translate(${(wr.clientWidth - W * k) / 2}px,${(wr.clientHeight - H * k) / 2}px) scale(${k})`; };
  new ResizeObserver(fit).observe($('#stageWrap')); fit();
  const loop = () => {
    const t = audio.currentTime;
    if (t >= END) { audio.pause(); playing = false; btn.textContent = '▶'; }
    render(t); bar.value = t; tl.textContent = t.toFixed(2) + ' s';
    if (playing) requestAnimationFrame(loop);
  };
  const toggle = () => {
    if (playing) { audio.pause(); playing = false; btn.textContent = '▶'; return; }
    if (audio.currentTime >= END - 0.02) audio.currentTime = 0;
    audio.play().then(() => { playing = true; btn.textContent = '❚❚'; requestAnimationFrame(loop); }).catch(() => {});
  };
  btn.onclick = toggle;
  document.addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); toggle(); } });
  $('#sfx').onchange = e => SFX.setEnabled(e.target.checked);
  bar.oninput = () => { audio.currentTime = +bar.value; SFX.seek(+bar.value); render(+bar.value); tl.textContent = (+bar.value).toFixed(2) + ' s'; };
}
boot();
