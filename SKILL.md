---
name: naama-mercado-pago
description: Cria motion graphics comercial de alto nível (estilo Motion Mercado Pago do Naamã) em HTML + Three.js com locução, transições contínuas, morphing, antecipação, preview no celular, SFX reais (Openverse, Real SFX, Earshot) e render MP4 60 fps.
---

# Motion Mercado Pago (método Naamã / NR7)

Comercial 16:9, 1920x1080, 60 fps, guiado pela locução: cada palavra entra no tempo em que é falada, a tela muda a
cada 1–3 s e tudo se conecta por movimento de câmera e morphing. Entrega: preview tocável (artifact HTML) → aprovação →
SFX reais → MP4.

O projeto completo que foi aprovado está em `template/` (código) e o roteiro em `references/storyboard-aprovado.md`.
Partir dele é muito mais rápido e seguro do que começar do zero.

## Antes de tudo, leia
- `references/regras-de-motion.md`: curvas, antecipação, velocity matching, entradas de palavra, o que foi reprovado.
- `references/tecnico-e-bugs.md`: arquitetura e bugs já resolvidos (iPhone, cortes secos, logo, pílulas).
- `references/sfx-e-mixagem.md`: só quando chegar na etapa de som.

## Regras de conduta (do Naamã)
- Ele manda o material em várias mensagens: quando disser "só entenda", responda só "ok" até ele dizer que pode começar.
- Nunca decidir criação no lugar dele quando houver lacuna; perguntar antes, não depois.
- Seguir o roteiro e os tempos exatamente; nunca esticar duração.
- Respostas curtas, sem elogio, sem "—" nos textos.
- Preview sempre antes do render. Render só depois do "aprovado".
- Não renderizar MP4 para aprovação de estilo: o preview é o player HTML.

## Fluxo
1. **Material**: locução (MP3), tempos de cada palavra (ou transcrever), logos SVG oficiais, fonte, imagens
   (cartão frente/verso, porquinho recortado, foto do perfil), referências de motion em quadros.
   Se vierem vídeos de referência: extrair TODOS os quadros (`ffmpeg ... f_%04d.png`), medir o deslocamento por quadro
   (centro de massa do texto) e descrever aceleração, pico, desaceleração, blur e antecipação com números.
2. **Storyboard**: uma tela a cada 1–3 s; primeira troca em ~1 s. Para cada troca, dizer qual objeto vira o próximo
   (morph) ou qual movimento de câmera conecta (mergulho, whip pan com velocity matching, abertura de cor).
3. **Construir a partir do template**: `npm i three gsap esbuild`, assets em `template/assets/`, editar
   `src/main.js` (uma função por cena, tudo função de t), `node build.mjs` → `build/index.html`.
4. **Verificar** com `scripts/shot.py` + `scripts/sheet.py` (folhas densas nas transições) e `scripts/sweep.py`
   (erros/NaN em todos os quadros). Procurar: texto fora da pílula, encavalamento, quadro vazio no meio da transição,
   corte seco, safe area (160 px laterais, 120 px topo/base).
5. **Publicar o preview** como artifact. Modo LITE liga sozinho no celular (iPhone). Pedir ajustes por segundo.
6. **SFX** (só depois de aprovar a imagem), sempre nesta ordem: Openverse (https://openverse.org, só `cc0`, via Chrome) → Real SFX (https://github.com/Clipwing/skills/tree/main/skills/real-sfx) → Earshot (https://github.com/Leonxlnx/earshot) → `scripts/mixar_voz_sfx.py`. Nunca sintetizar som no código.
   Volume sempre abaixo da locução.
7. **Render**: `python scripts/render.py 4` (quadros PNG a 60 fps em paralelo) e
   `ffmpeg -framerate 60 -i frames/f_%05d.png -i mix.wav -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -c:a aac -b:a 320k -shortest saida.mp4`.

## Aprendizados do motion Itaú ia.i (nov/2026)

### Curva de velocidade em sino (pedido dele: "pico forte no meio, início e fim suaves")
- Velocidade proporcional a `u^(a-1)·(1-u)^(b-1)` (posição = beta incompleta). Velocidade **e** aceleração ficam
  exatamente em zero nas pontas: nada de tranco na saída nem na chegada.
- Presets: `std (4,4)` pico 2,2x a média · `hard (5,5)` 2,5x para mergulhos e trocas de tela · `soft (3,3)` 1,9x para
  drifts e assentamentos · `early (3.4,4.6)` pico antes do meio para entradas · `late (4.6,3.4)` pico depois do meio para
  saídas que seguram e aceleram.
```js
const betaEase = (a, b) => { const N = 2048, c = new Float64Array(N + 1);
  for (let i = 1; i <= N; i++) { const u = (i - .5) / N; c[i] = c[i - 1] + u ** (a - 1) * (1 - u) ** (b - 1); }
  for (let i = 0; i <= N; i++) c[i] /= c[N];
  return u => { u = Math.min(1, Math.max(0, u)); const x = u * N, i = Math.min(N - 1, x | 0); return c[i] + (c[i + 1] - c[i]) * (x - i); }; };
```

### "Step by step / travando": a causa e a correção
- Causa 1: keyframes encadeados em que CADA segmento parte e chega com velocidade zero. O objeto para em toda chave.
  Correção: nos pontos de passagem a velocidade continua (tangente monotônica Fritsch-Carlson, Hermite cúbica).
  Velocidade só zera nas pontas e onde o movimento muda de direção (antecipação, pico de overshoot).
  Trecho que começa e termina parado usa o sino.
```js
// tangentes: m[i] = 0 se d[i-1]*d[i] <= 0; senão média harmônica ponderada
// w1 = 2h1+h0, w2 = h1+2h0, m[i] = (w1+w2)/(w1/d[i-1] + w2/d[i]); pontas m = 0
// segmento com m0 = m1 = 0 -> sino; senão Hermite: (2u³-3u²+1)v0 + (u³-2u²+u)h·m0 + (-2u³+3u²)v1 + (u³-u²)h·m1
```
- Causa 2: pico de velocidade alto demais para o fps. A 30 fps, elemento grande acima de ~140 px por quadro vira
  "pulo". Alongar a duração ou encurtar o deslocamento (o arraste card -> busca caiu de 343 para 141 px/quadro).
- Causa 3: preview pesado perdendo quadros. Evitar `backdrop-filter` e `filter: blur()` em elementos grandes;
  glow e anel feitos com gradiente radial de várias paradas (mesmo visual, custo zero).
- Teste de fluidez antes de entregar: amostrar cada canal a 240 Hz e medir o maior salto de velocidade em meio quadro
  (alvo: abaixo de ~12% do pico) e o pico em px por quadro no fps final.

### Continuidade entre cenas (pedido dele)
- **Folha (sheet)**: a cena que sai e a que entra vivem na mesma folha, deslocadas uma tela. Ex.: o card sai pela base
  e arrasta a busca que desce do topo com o MESMO deslocamento; a busca 1 sobe e empurra a busca 2 que vem de baixo.
  Fundo acompanha com parallax ~0,3x.
- **Overlap obrigatório**: a entrada seguinte começa enquanto a anterior ainda sai (anel começa antes da pílula fechar;
  o conjunto B nasce do centro enquanto o A explode para fora, mesma direção radial; o celular sobe enquanto a janela abre).
- **Mergulho como portal** (substitui flash e corte): o objeto herói cresce até passar da câmera e vira a janela da
  próxima cena (`clip-path: inset(... round r)` com o retângulo atual do objeto). A cena de dentro cresce junto:
  `s = (zoom / zoomFinal)^0.55`. Quando o objeto cobre o quadro, tira o clip. Zero corte.
- **Zoom e morph de tamanho** interpolados em escala logarítmica (`exp(lerp(ln a, ln b, u))`): o zoom é percebido
  contínuo, sem acelerar no fim.
- Antecipações que funcionaram: logo encolhe 10% antes de virar card; card sobe 34 px antes de cair; folha desce 18 px
  antes de subir; pílula abre ~6% antes de fechar em círculo; câmera recua ~4,5% antes de cada mergulho.

### Blur direcional
- `feGaussianBlur stdDeviation="sd 0"` num container girado para o ângulo do movimento, com o conteúdo contra-girado
  (objetos em órbita: ângulo radial). O `<svg><filter>` fica FORA do elemento filtrado (irmão), senão o Chrome falha.
- Medir a velocidade por 1/60 s mesmo em 30 fps: o blur fica igual nas duas taxas.

### FPS
- O template é 60 fps, mas no motion Itaú ele pediu **30 fps**. Confirmar o fps antes de começar e escrever todo o
  timing em segundos (`t = frame / fps`), para trocar a taxa sem mexer nas curvas.

### Duração mudou depois da curva pronta
- Trocar o fps (via `t = frame / fps`) não resolve sozinho quando a *duração da cena* muda depois que a curva já
  está calibrada: a velocidade precisa ser recalculada na mesma proporção (`nova_vel = vel_antiga / razão`, onde
  `razão = nova_duração / duração_antiga`), senão a curva perde a forma original e o movimento acelera ou arrasta
  diferente do que foi desenhado.

### Espelho como atalho de entrada/saída
- Para gerar a curva de saída a partir da de entrada (ou o contrário) sem redesenhar: inverter no tempo e trocar os
  pontos de controle de entrada e saída (1-x, 1-y). Mantém a física coerente entre os dois lados do movimento com
  metade do trabalho.

## Checklist de qualidade (pausar em qualquer ponto deve mostrar composição em transformação)
- [ ] Nenhum elemento parado esperando a próxima cena; câmera e fundo sempre em movimento.
- [ ] Antecipação antes de toda saída e de todo mergulho.
- [ ] Saídas que seguram e aceleram forte; entradas na mesma direção/velocidade, desacelerando com cauda longa.
- [ ] Palavras no tempo da fala, cor assentando em ~0,2 s, sem tremer, sem glow, sem blur no texto parado.
- [ ] Pelo menos um morph de objeto por cena; nada de fade de troca.
- [ ] Troca de tela a cada 1–3 s.
- [ ] Preview roda inteiro no iPhone.
- [ ] SFX reais, abaixo da voz, e lista dos momentos para ele ouvir com fone.
- [ ] Curva de velocidade em sino em todo deslocamento, escala, zoom e transição (velocidade e aceleração zero nas pontas).
- [ ] Nenhuma parada em keyframe de passagem (tangente contínua); velocidade só zera em virada de direção.
- [ ] Pico de velocidade dentro do limite do fps (~140 px/quadro a 30 fps em elemento grande) e teste de fluidez rodado.
- [ ] Troca de cena por folha, overlap ou portal: nenhum flash, fade de troca ou corte seco.
- [ ] Preview sem `backdrop-filter` nem blur CSS em elemento grande (não perde quadro no player).
- [ ] Fps confirmado com ele antes de começar.