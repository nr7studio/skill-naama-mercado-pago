# Regras de motion aprovadas (Motion Mercado Pago, nov/2026)

Cada regra veio de uma correção do Naamã. Seguir isso evita repetir as mesmas rodadas.

## O que ele reprovou
- **Cara de PowerPoint**: elemento entra, para e espera; transições independentes; tudo na mesma velocidade.
- **Duro**: entradas com "crescer de escala" genérico, freada seca, cor que troca de uma vez.
- **Cena parada**: tela com uma frase só e nada se movendo por mais de ~2 s.
- **Bugs visuais**: texto vazando para fora da pílula enquanto ela cresce, cor arroxeada no meio da transição,
  letras "quebradas" em revelação por máscaras de pedaços, contorno duplicado no logo, corte seco por salto de zoom.

## Curvas (CustomEase do GSAP, nada linear, nada de ease-in-out genérico)
```
exit   "parada → explode"        M0,0 C0.5,0 0.72,0.04 0.84,0.16 0.93,0.26 0.98,0.55 1,1
enter  "chega rápido, freia forte" M0,0 C0.02,0.38 0.12,0.78 0.3,0.92 0.5,1 0.7,1 1,1
flip   recomposição (pico curvo)  M0,0 C0.6,0 0.44,0.94 0.68,0.99 0.82,1.01 0.92,1 1,1
snap   segura e explode           M0,0 C0.72,0 0.8,0.08 0.86,0.42 0.91,0.82 0.95,0.99 1,1
pop    overshoot ~8%              M0,0 C0.16,0.62 0.28,1.08 0.46,1.08 0.62,1.08 0.78,0.995 1,1
recenter (ref A, 17 quadros @30)  M0,0 C0.3,0 0.4,0.05 0.48,0.36 0.55,0.66 0.66,0.93 1,1
```
Cauda longa de desaceleração: `expo(u) = 1 - 2^(-9u)` (u = tempo/duração). É o que dá a sensação "fluida" da ref B.

## Os princípios, como código
- **Antecipação em TODA saída/transição**: antes de sair, o elemento recua no sentido contrário (~22 px em 0,15 s)
  e só então acelera. Antes de cada mergulho de câmera, a câmera recua ~4,5% em 0,15 s.
  `outX = 18*(exp(13*(t-t0))-1) - 22*sin(pi*prog(t, t0-0.15, t0))`
- **Saída com momentum**: segura mais tempo e acelera forte (exponencial, velocidade ~1,3x por quadro, ref C).
  Pico de velocidade bem curvo (ele pediu "deixar mais curvado o pico do gráfico").
- **Velocity matching**: a cena seguinte entra na mesma direção e velocidade do corte e desacelera em ~0,4 s.
  `momentum(t,t0,tc,t1,d)`: saída x=d·u^p (vel. final p·d/T1), entrada com d2 = v·T2/q para casar a velocidade.
- **Movimento contínuo**: câmera em push-in lento constante, fundo com círculos derivando, objetos 3D oscilando.
  O texto NUNCA treme (sem jitter, sem glow, sem blur no texto parado).
- **Motion blur** só horizontal e proporcional à velocidade (filtro SVG feGaussianBlur stdDeviation "sd 0").
  Some quando para: texto parado fica nítido.
- **Palavras entrando (refs A e B)**: chegam de cima/direita (dx=0,42·tam, dy=-0,22·tam) já no tamanho final,
  translúcidas, e assentam com cauda longa; cor do acento → cor final em ~0,2 s (mais longo vira lilás feio).
  Linha única que **recentraliza** enquanto cresce, com antecipação: a linha começa a andar ~0,12–0,23 s antes da palavra.
- **Palavras gigantes com câmera acompanhando** (abertura): 200 px, a câmera centraliza a palavra nova.
- **Pílulas**: crescem da esquerda com cauda longa; a palavra dentro é RECORTADA pela largura atual da pílula
  (clip-path inset), nunca aparece fora.
- **Troca de tela a cada 1–3 s** (dopamina). Primeira troca em ~1 s.
- **Morphing de verdade**: pílula "tarifa" → celular; pílula "parado?" → círculo → anel do logo; card → cartão 3D
  (mesmo tamanho/posição no swap 2D→3D); dias da semana → trilho do toggle → barra do gráfico → card; botão → fundo.
- **Dynamic layout recomposition (FLIP)**: o que já está na tela reduz e muda de lugar ANTES do novo entrar.
- **Bolinha com squash/stretch**: cai, achata no impacto (mola amortecida), agacha antes de pular (antecipação),
  estica no salto, eco de 5 cópias atrasadas que só aparece com velocidade alta. Cor branca no fundo azul.
- **Corte seco de cor** é bem-vindo como acento (fundo amarelo → azul depois de "pagando").
- **Mergulho de câmera** (zoom exponencial até ~1,9x + blur) num elemento da tela e abertura com zoom out de 1,75 → 1.

## Logo Mercado Pago (SVG oficial, nunca redesenhar)
- Oval ciano nasce com mola; o anel azul aparece UMA vez (máscara só nas mãos).
- Mãos entram juntas já se cumprimentando (~2,4 apertos/s com leve rotação), escala 1,65→1 para esconder o recorte.
- Letras sobem por trás de uma linha (clip por linha) com overshoot, em sequência. Máscaras de "pedaços" parecem bug.
- Logo fica CENTRALIZADO e só sobe quando entra o texto seguinte.
