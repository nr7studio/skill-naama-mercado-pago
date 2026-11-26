# Template do Motion Mercado Pago

    npm install
    # coloque em assets/: font.otf, logo_color.svg, logo_white.svg, pig.webp, card_front.webp, card_back.webp,
    # foto.jpg, locucao.mp3 e mix.mp3 (locução + SFX; use a própria locução enquanto não houver SFX)
    node build.mjs            # gera build/index.html (um arquivo só, publica como artifact)

Os assets da marca (logos, cartão), a locução e a foto do projeto original não vão junto: use os do seu cliente.
Toda a animação está em src/main.js como funções do tempo t (scene1..scene9, camera, background).
