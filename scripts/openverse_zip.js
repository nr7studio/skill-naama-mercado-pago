// Rodar no Claude in Chrome (javascript_tool) numa aba aberta em https://api.openverse.org/v1/audio/?q=x
// O ambiente do Claude não acessa Openverse/Freesound; o Chrome do aluno acessa. Este script busca SFX CC0,
// baixa as prévias em MP3, monta UM zip com créditos e dispara UM download (peça permissão antes de baixar).
// Depois o aluno arrasta o zip para a conversa.
//
// 1) busca (ajuste WANT: [busca, regex de títulos desejados]); a saída do javascript_tool é curta: guarde em window
const WANT = [
  ['coin drop', 'coin drop on concrete|Real Coin Drop|Coin Dropped|coins dropping on ceramic|Coin dropped on table'],
  ['piggy bank', 'Natural Metal Coin'], ['cash register', 'Cash register|cash register chching'],
  ['whoosh', 'Deep Whoosh #1|Swosh swoosh|Swipe Whoosh|13th Whoosh'], ['swoosh', 'Space Swoosh|Swoosh 3|Swoosh 15'], ['swish', 'Swish 5'],
  ['cinematic impact', 'Cinematic Impact'], ['deep boom', 'Deep Boom|Bass Impact|super low bass'],
  ['ceramic break', 'Breaking Big Dish|Breaking Dish_1|tiles smashing'], ['glass break', 'Glass Break 1'],
  ['pop', 'Pop 2|Pop 5'], ['ui click', 'UI click|SFX UI Button|Menu Scroll'], ['screen tap', 'Screen tap'], ['switch click', 'Switch click'],
  ['notification', 'Notification Sound|Chime Notification'], ['reverse cymbal', 'reverse cymbal|Reversed Crash'], ['riser', 'Riser|Energy Riser'],
  ['reverse whoosh', 'Backwards Whoosh'], ['ding', 'Ding 1|Elevator Ding|bell ding'],
];
const get = async q => (await fetch(`/v1/audio/?q=${encodeURIComponent(q)}&license=cc0&page_size=20`).then(r => r.json())).results
  .filter(a => a.duration <= 4000 && a.source === 'freesound');
const pick = [];
for (const [q, pat] of WANT) { const re = new RegExp(pat, 'i'); for (const a of await get(q)) if (re.test(a.title) && !pick.find(p => p.id === a.id)) pick.push(a); }
window.PICK = pick;
// 2) zip (JSZip do cdnjs) com créditos CC0
await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
const zip = new JSZip(), cred = []; let n = 0;
for (const a of pick) {
  const b = await fetch(a.url).then(r => r.blob());          // cdn.freesound.org libera CORS
  const name = `${String(++n).padStart(2, '0')}_${a.title.replace(/\.(wav|aif|aiff|mp3|ogg|flac)$/i, '').replace(/[^a-z0-9]+/gi, '_').slice(0, 40)}.mp3`;
  zip.file(name, b); cred.push(`${name}\t${a.title}\t${a.creator}\tCC0\t${a.foreign_landing_url}`);
}
zip.file('CREDITOS_openverse_CC0.txt', cred.join('\n'));
window.ZIPBLOB = await zip.generateAsync({ type: 'blob' });
`${n} arquivos, ${(window.ZIPBLOB.size / 1e6).toFixed(2)} MB`;
// 3) SÓ DEPOIS do "sim" do aluno:
// const u = URL.createObjectURL(window.ZIPBLOB); const l = document.createElement('a'); l.href = u; l.download = 'openverse_sfx.zip'; document.body.appendChild(l); l.click();
