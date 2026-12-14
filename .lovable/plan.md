# Novo visual do portal UME, inspirado no site oficial da UME

Referência analisada: ume.com.br. Fundo preto, verde-neon vibrante (#00D574 / #038C52), títulos grandes e bem apertados, números em fonte "máquina de escrever", botões em pílula com uma seta dentro de um círculo e um brilho verde em degradê. A ideia é seguir esse clima, sem copiar.

## Tipografia
A UME usa a **Aeonik**, que é uma fonte paga e não pode ser usada sem licença. Para não arriscar problema de direitos, vou usar duas fontes gratuitas muito parecidas:
- **Geist**: títulos e textos, com o mesmo estilo geométrico e limpo.
- **Geist Mono**: números, valores e etiquetas em caixa alta, como "+4 milhões" no site deles.
Se vocês tiverem a licença da Aeonik, é só me mandar os arquivos que eu troco.

## O que muda no portal /ume
1. **Topo**: logo da Souza e Ribeiro à esquerda, menu central dentro de uma "pílula" com borda e o botão verde "Falar no WhatsApp (62) 98269-0775" com a seta.
2. **Abertura**: fundo preto com um brilho verde ao lado, título grande ("Regularize sua dívida UME em poucos minutos"), campo de CPF e botão "Consultar dívidas" em pílula verde.
3. **Faixa de números** em Geist Mono, separada por linhas finas: "até 18x", "à vista pelo principal", "PIX na hora", "atendimento oficial".
4. **Como funciona**: 3 passos numerados (01, 02, 03) em cartões claros (#F6F6F6), como a 2ª seção do site da UME.
5. **Quem somos** e **Dúvidas frequentes** no mesmo estilo, com etiquetas verdes em caixa alta.
6. **Rodapé** preto com os contatos.
7. **Tela de resultado e da proposta**: as mesmas cores, botões em pílula, valores em Geist Mono e a opção escolhida destacada em verde.

## O que eu mudaria a mais (incluído)
- **Botão de WhatsApp flutuante** no celular, sempre visível.
- **Selo de confiança** perto do CPF ("Escritório oficial de cobrança da UME · Dados protegidos").
- **Visual pensado primeiro para o celular**, já que a maioria dos clientes chega pelo link do WhatsApp: campo e botão grandes e o título menor.
- **Carregamento mais leve**: as fontes passam a vir com o site, sem esperar o Google.
- **Animações discretas** ao rolar a página, desligadas para quem pede menos movimento.

## O que não muda
- Regras de negociação, valores, PIX e confirmação.
- Portal da Odres Cred (/odrescred), que continua com o visual atual.

## Detalhes técnicos
- Fontes: `bun add @fontsource/geist-sans @fontsource/geist-mono`, importadas só no portal.
- Tema novo `.portal-ume` em `index.css` (tokens HSL: fundo 0 0% 4%, primária 152 100% 42%, superfície 0 0% 96%, borda 0 0% 82%), aplicado pelo `PortalShell` quando `escopo.slug === 'ume'`; o `.portal-public` atual fica para Odres.
- Reescrever o layout de `PublicPortalHome.tsx` (ramo UME) e estilizar `PublicPortalResults`/`PortalWalletSection` via tema, sem mexer na lógica.
- Brilho verde feito com CSS (degradês radiais), sem imagem pesada.
- Conferir no navegador em 1280px e 390px: /ume, a consulta de CPF e a escolha da proposta.
