# Botão "PRECISO DA 2ª VIA" respondido pelo IAGO fora do horário

## O que muda
Das 17h às 08h, quando o cliente da UME ou da Odres Cred tocar no botão "PRECISO DA 2ª VIA" (da confirmação de acordo do portal ou de outra mensagem nossa), o IAGO responde na hora com a parcela atualizada: valor, vencimento, PIX copia e cola e link do boleto. Isso acontece mesmo que a conversa esteja com a sua etiqueta ou a de outro atendente, como no caso do Leo.

Segue a mesma regra que o botão "QUERO O BOLETO" já usa:
- só envia se o valor gerado bater com a parcela do acordo; se não bater ou der erro, não envia nada e a conversa fica para a equipe;
- 2h depois manda um único lembrete, se o cliente não responder.

A etiqueta de atendente não muda. Das 08h às 17h, o botão continua indo para a equipe, como hoje. Novo Mundo não muda.

## Detalhes técnicos
- `_shared/boleto-imediato.ts`: nova função pura `ehBotaoSegundaVia(texto)` ("PRECISO DA 2ª VIA" / "segunda via" de botão) e testes em `boleto-imediato_test.ts`.
- `iago-atendimento/index.ts`, bloco "boleto imediato": disparar também quando `ehBotaoSegundaVia(texto) && deveIagoAssumirForaHorario()`, reaproveitando o mesmo fluxo de geração, validação do valor e registro em `ume_boleto_log` (origem `iago_segunda_via_plantao`).
- Confirmar que o webhook já chama o IAGO nessas conversas da PADRÃO mesmo com atendente humano; se não chamar, liberar a chamada só para esse botão fora do horário.
- Deploy de `iago-atendimento` (e do webhook, se precisar); registrar a regra na memória.
