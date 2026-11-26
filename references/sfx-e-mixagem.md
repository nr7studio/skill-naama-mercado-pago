# Efeitos sonoros: o que funcionou e o que foi reprovado

## Reprovado (não repetir)
- **Sons sintetizados no código** (osciladores WebAudio, "sound design" em numpy): "ficaram ruins demais", "genéricos",
  "infantis". Ele quer sons REAIS, satisfatórios, profissionais, cinematográficos.
- SFX competindo com a locução.

## Ordem de fontes que ele pediu
1. **Openverse** (openverse.org) — banco gratuito; filtrar `license=cc0` (uso comercial, sem crédito obrigatório).
   O ambiente do Claude NÃO acessa Openverse nem cdn.freesound.org. Caminho que funcionou:
   Claude in Chrome no computador do aluno → aba em `https://api.openverse.org/v1/audio/?q=x` →
   `scripts/openverse_zip.js` (busca, baixa as prévias MP3, monta UM zip com créditos) → pedir "posso baixar?" →
   download → o aluno arrasta o zip para a conversa. A saída do javascript_tool é curta (~1 KB): guarde os dados em
   `window`, nunca tente passar áudio em base64 pela saída.
   Não funciona no celular (Claude in Chrome só existe no Chrome do computador).
2. **Real SFX** (Clipwing, `github.com/Clipwing/skills/tree/main/skills/real-sfx`): coloca cada som real no quadro
   exato, nivela por papel (role), critica (sync, variedade, hierarquia, headroom, mono).
   `git clone https://github.com/Clipwing/skills` → `config.json` com as bibliotecas (openverse = main, earshot = extra)
   → `python scripts/build_index.py` → cue sheet (exemplo em `exemplos/cues-real-sfx-mercado-pago.json`) →
   `python scripts/mix.py cues.json --out r/mp.wav --voice-safe --sfx-trim-db -4 --ceiling-db -1.5` →
   `python scripts/critique.py r/mp_resolved_cues.json r/mp_sfx_track.wav`.
   Atenção: em modo só-áudio o `base_audio` com a locução NÃO entrou no mix (correlação voz/mix ≈ 0). Use o
   `*_sfx_track.wav` e mixe com `scripts/mixar_voz_sfx.py`.
3. **Earshot** (`github.com/Leonxlnx/earshot`, `pip install "earshot @ git+https://github.com/Leonxlnx/earshot"`):
   sons de gravações em domínio público reconstruídos em código, offline. Usado para o que o Openverse não tinha:
   toque da bolinha (`thump/appear`), entradas de pílula (`pop/soft`, `pop/bubble`, `ui_pop/blip`, `drip/bloop`,
   `type/soft`, `flick/thin`), sucção dos mergulhos (`suck/in`, `rise/reverse`), moeda em copo (`coin/cup`).
   `scripts/earshot_gerar_biblioteca.sh`. (O plugin "earshot" do diretório de plugins é OUTRA coisa: sons de aviso do
   Claude Code. Não serve.)

## Mapa de sons por ação (aprovado)
| Ação | Som |
|---|---|
| moedas entrando no porquinho | moedas reais (Natural Metal Coin, Coin Dropped) com lowpass 6–7 kHz (abafado, dentro do cofre), tom subindo +0,3 st por moeda, pan -0,3; camada de "coins dropping on ceramic plate" baixa acumulando |
| estouro | Breaking Big Dish + Breaking Dish + coin drop on concrete + coins/floor + Deep Boom |
| "Rendimento de hoje" | cash register "chching" |
| corte de cor / transições | prato invertido (Reversed Crash) com pico no corte + Bass Impact baixo |
| mergulho de câmera | Backwards Whoosh / suck/in com o FIM no corte |
| whip pan | Deep Whoosh com o pico no corte |
| entradas de pílula | pops variados (variar família: o critique do Real SFX reprova repetição) |
| toque na tela / toggle | Screen tap / Switch click |
| confirmações | notificações curtas, sempre bem baixas |

## Volume (regra dele: "volume que não tire o foco da locução")
- SFX ~9 LU abaixo da voz + ducking de 6 dB enquanto a voz fala (ataque 15 ms, soltura 250 ms).
- Final −14 LUFS, pico ≤ −1 dBFS (limitador com lookahead).
- Claude não ouve: sempre dizer quais 4–5 momentos ele deve conferir com fone.
