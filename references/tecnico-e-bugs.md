# Arquitetura técnica e bugs já resolvidos

## Arquitetura (template/)
- UM arquivo HTML (esbuild empacota JS + fonte + imagens + áudio como data URL) publicado como artifact.
- **Render determinístico**: `render(t)` desenha o quadro do tempo t (DOM + canvas 2D + Three.js). O player usa
  `audio.currentTime`; o render de MP4 chama `window.__render(f/60)` quadro a quadro (`scripts/render.py`).
- Keyframes por funções de t (`prog`, `K`, `spring`, `momentum`, `expo`) em vez de timelines do GSAP: cada quadro é
  reproduzível, seek perfeito, nada de estado acumulado. CustomEase do GSAP só para as curvas.
- Three.js: celular (ExtrudeGeometry + tela CanvasTexture), cartão com texturas frente/verso, moedas
  (CylinderGeometry com face e borda em canvas). 1 unidade = 1 px no plano z=0 (`DIST = (H/2)/tan(fov/2)`).
  A câmera DOM e a 3D compartilham o mesmo zoom (aplicar `CAM.s` no `GL.root`).
- Fonte demo sem acentos (Harabara): acentos desenhados como SVG/Path2D sobre a letra base; "í" usa o i sem pingo
  (clip na altura x).
- Logo: paths do SVG oficial (oval, mãos, contorno, letras), animados por transform/clip, nunca redesenhados.

## Verificação (obrigatória antes de entregar)
- `scripts/shot.py URL frames "[t1,t2,...]" pasta` + `scripts/sheet.py pasta saida.png 5`: folhas de quadros.
  Olhar transições densas (a cada 0,03–0,06 s), não só quadros parados.
- `scripts/sweep.py`: roda todos os quadros procurando erro de JS e NaN.
- Testar no Chrome real do usuário (Claude in Chrome) quando ele disser "está bugado".

## Bugs que já aconteceram (e a correção)
| Sintoma | Causa | Correção |
|---|---|---|
| iPhone fecha o preview aos ~3 s | elemento de 4600 px (disco que cresce) + canvas WebGL em Retina + will-change em massa | crescer círculo com `clip-path: circle()` numa camada do tamanho da tela; modo LITE automático no celular (canvas 2/3 da resolução, sem filtros de blur, pixelRatio 1, sem preserveDrawingBuffer) |
| "corte seco" na troca de cena | salto do zoom da câmera entre cenas | zoom contínuo; swap 2D→3D no mesmo tamanho/posição |
| letras do logo "quebradas" | revelação por máscaras de pedaços (hastes + varredura) | letra sobe por trás de uma linha |
| contorno do logo duplicado | anel desenhado na máscara e dentro do clip das mãos | máscara só nas mãos |
| palavra fora da pílula | pílula cresce e a palavra já está inteira | clip-path pela largura atual da pílula |
| cor lilás na entrada | interpolar branco→azul devagar | 0,2 s, curva exponencial |
| travadas na 1ª aparição 3D | compilação de shaders | `renderer.compile()` com tudo visível no boot |
| riser/mergulho fora do corte | alinhar pelo comprimento com reverb | alinhar pela duração seca do som |
| CustomEase "Invalid" | caminho com x fora de ordem | conferir cada curva no node antes |
