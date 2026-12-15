# Foto da mulher no portal UME: recorte sem fundo, em alta resolução e animado

## O que muda para o cliente
- Sai o cartão arredondado com borda, degradê e selo "Crédito reativado ao quitar". O topo do portal volta ao jeito de antes, com a bola verde brilhando à direita.
- Na frente da bola verde entra só a mulher segurando o celular, sem o fundo da sala, sem o quadro de texto e sem a logo. Ela fica "saindo" do brilho verde.
- A imagem é refeita em alta resolução (cerca de 2x o tamanho atual), com bordas limpas e sem pixels borrados.
- Animação discreta: ela entra suave ao abrir a página (sobe e aparece) e depois flutua devagar para cima e para baixo. A bola verde pulsa de leve atrás dela. Quem desativou animações no celular ou computador vê a imagem parada.
- No computador: à direita do título e do campo de CPF. No celular: menor, abaixo do botão "Consultar dívidas", sem empurrar o campo de CPF para baixo da tela.

## Passos
1. Desfazer o cartão da foto e o selo e voltar o topo ao layout anterior, com a bola verde.
2. Gerar a partir da imagem enviada uma versão só da mulher com o celular, com fundo transparente e ampliada em alta resolução, e conferir se mãos, cabelo e a tela "PIX / Crédito liberado" ficaram perfeitos.
3. Colocar a imagem sobre a bola verde, com a entrada e a flutuação.
4. Conferir no computador e no celular, com a animação ligada e com ela desligada.

## Detalhes técnicos
- Reverter em `UmeHome.tsx` e `index.css` o `figure.ume-hero-photo`, a máscara e o `.ume-photo-badge`, e voltar ao bloco do brilho do commit anterior à foto.
- Recorte e ampliação com o CLI de mídia (edição de imagem: remover o fundo e ampliar), exportado em WebP/PNG com alfa e enviado como asset novo. Apagar o asset antigo `ume-hero-mulher.webp`.
- Animação só com CSS (`@keyframes` de translateY e opacidade, e escala no brilho), com `prefers-reduced-motion: reduce` desligando tudo. Imagem com `width`/`height` fixos e `fetchpriority="high"` para não deslocar o layout.
- Nada muda no banco, nas regras nem nos custos.
