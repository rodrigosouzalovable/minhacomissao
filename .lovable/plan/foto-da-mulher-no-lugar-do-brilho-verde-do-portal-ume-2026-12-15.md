# Foto da mulher no lugar do brilho verde do portal UME

## Como vai ficar
- No computador, a foto aparece à direita do título e do campo de CPF, onde hoje está o brilho verde.
- Uso só a parte da mulher segurando o celular com "Crédito liberado". Corto o quadro de texto de cima e a logo de baixo, porque o portal já diz isso e ficaria repetido.
- A foto fica num cartão alto de cantos bem arredondados. As bordas se misturam com o fundo preto, e um brilho verde suave fica atrás dela, mantendo o clima do site da UME.
- Um selo pequeno flutua sobre a foto: "Crédito reativado ao quitar", no mesmo verde.
- No celular, a foto aparece menor logo abaixo do botão "Consultar dívidas", para não empurrar o campo de CPF para baixo.

## Detalhes técnicos
- Recortar a imagem enviada (área da mulher, sem os textos), converter para WebP, por volta de 900px, e subir como asset (`src/assets/ume-hero-mulher.webp.asset.json`).
- `UmeHome.tsx`: hero em grid de 2 colunas (`lg:grid-cols-[1.1fr_0.9fr]`), com a coluna da imagem em `<img loading="eager" alt="Cliente sorrindo com o crédito liberado no celular">` e o selo.
- `index.css`: `.ume-hero-photo` (raio 32px, máscara de degradê nas bordas), brilho reposicionado atrás da foto e versão menor no celular.
- Conferir em 1280px e 390px.
