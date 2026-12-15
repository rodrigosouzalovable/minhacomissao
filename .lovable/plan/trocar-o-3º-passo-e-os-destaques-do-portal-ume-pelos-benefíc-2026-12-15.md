# Trocar o 3º passo e os destaques do portal UME pelos benefícios da UME

Hoje o 3º passo diz "Após o pagamento, o desbloqueio sai em até 2h", que é uma regra da Odres Cred. Vamos trocar pelo que o cliente ganha ao negociar com a UME.

## Benefícios que vamos mostrar
1. **Crédito reativado para novas compras**: depois de quitar o acordo, o cliente volta a poder comprar com a UME.
2. **Sem juros e multa à vista**: paga só o valor principal.
3. **Parcelado em até 18x**: escolhe a data do 1º pagamento.
4. **PIX na hora pelo WhatsApp**: sem precisar ir a uma loja.
5. **Nome fora do Serasa/SPC**: a restrição é retirada depois que o cliente paga a 1ª parcela do acordo.

## Onde muda
- **Passo 03**: o título passa de "Pague e libere" para "Pague e volte a comprar", com o texto "Pague pelo PIX que chega no WhatsApp. Com a 1ª parcela paga, seu nome sai do Serasa/SPC. Ao quitar, você volta a ter crédito na UME." Sai o desbloqueio em 2h.
- **Faixa de destaques**: "até 18x" · "à vista sem juros" · "PIX no WhatsApp" · "crédito reativado".
- **Nova seção "Por que negociar com a UME"**, logo depois dos 3 passos, com os benefícios em cartões.
- **Dúvidas frequentes**: nova pergunta "Volto a ter crédito na UME?", com uma resposta cuidadosa, sem prometer aprovação automática.

## Cuidado com as promessas
Nenhum texto promete aprovação garantida de crédito nem prazo para a liberação. Regras confirmadas: o nome sai do Serasa/SPC após a 1ª parcela paga, e o crédito para novas compras volta só depois que o acordo é quitado.

## Detalhes técnicos
- Só textos e uma seção nova em `src/components/portal/UmeHome.tsx`, reaproveitando os estilos `.ume-card` e `.ume-stat`. O portal da Odres não muda.
- Conferir no navegador em 1280px e 390px.
