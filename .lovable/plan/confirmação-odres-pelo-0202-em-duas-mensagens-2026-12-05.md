# Confirmação Odres pelo 0202 em duas mensagens

## O que muda para o cliente
Quando o acordo da Odres Cred feito no portal é confirmado pelo número 0202, o cliente passa a receber duas mensagens seguidas:

1. Mensagem de confirmação, nesta ordem: saudação, negociação, 1º vencimento, link do boleto, "✅ *Após o pagamento via PIX, seu telefone é desbloqueado em até 2h!*", pedido do comprovante e link do portal (meusacordos.com.br/odrescred).
2. Somente o código PIX copia e cola, sozinho, para o cliente tocar e copiar com facilidade.

Se o acordo não tiver código PIX, só a primeira mensagem é enviada. Se a primeira falhar, continua valendo a confirmação pela Meta, como hoje. Se só a segunda (PIX) falhar, a confirmação não é reenviada pela Meta, para o cliente não receber duplicado.

## Detalhes técnicos
- `supabase/functions/_shared/odres-0202.ts`: `textoConfirmacaoOdres` deixa de incluir o PIX, coloca o boleto logo após o vencimento e usa o novo texto "Após o pagamento via PIX..."; nova função devolve a lista de mensagens `[confirmação, pixCode?]`.
- `enviarPeloOdres0202` passa a enviar a lista em sequência, com intervalo aleatório de 1–3 s entre elas (regra de atrasos randomizados ≥1s).
- Ajustar quem chama em `portal-efetivar-acordo` e atualizar o teste Deno da mensagem; deploy de `portal-efetivar-acordo`.
