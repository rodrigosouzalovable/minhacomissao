# Trocar o 3º passo e os destaques do portal UME pelos benefícios da UME

Hoje o 3º passo diz "Após o pagamento, o desbloqueio sai em até 2h", que é uma regra da Odres Cred. Vamos trocar pelo que o cliente ganha ao negociar com a UME.

## Benefícios que vamos mostrar
1. **Crédito reativado para novas compras**: com o acordo em dia, o cliente volta a poder comprar com a UME nas lojas parceiras.
2. **Sem juros e multa à vista**: paga só o valor principal.
3. **Parcelado em até 18x**: escolhe a data do 1º pagamento.
4. **PIX na hora pelo WhatsApp**: sem precisar ir a uma loja.
5. **Nome fora dos órgãos de proteção ao crédito** (só se você confirmar que a UME retira a restrição depois do acordo ou do pagamento).

## Onde muda
- **Passo 03**: o título passa de "Pague e libere" para "Pague e volte a comprar", com o texto "Pague pelo PIX que chega no WhatsApp e volte a ter crédito na UME para novas compras." Sai o desbloqueio em 2h.
- **Faixa de destaques**: "até 18x" · "à vista sem juros" · "PIX no WhatsApp" · "crédito reativado".
- **Nova seção "Por que negociar com a UME"**, logo depois dos 3 passos, com os benefícios em cartões.
- **Dúvidas frequentes**: nova pergunta "Volto a ter crédito na UME?", com uma resposta cuidadosa, sem prometer aprovação automática.

## Cuidado com as promessas
Nenhum texto promete aprovação garantida de crédito nem prazo para a liberação. O texto dirá "volta a ter acesso ao crédito, sujeito à análise da UME", a menos que você me passe a regra exata da UME.

## Detalhes técnicos
- Só textos e uma seção nova em `src/components/portal/UmeHome.tsx`, reaproveitando os estilos `.ume-card` e `.ume-stat`. O portal da Odres não muda.
- Conferir no navegador em 1280px e 390px.
