# Acordos fechados pelo IAGO ficam com a etiqueta do Rodrigo

## O que muda
Quando o IAGO fecha um acordo sozinho no Inbox (UME ou Odres Cred, caixa PADRÃO), a conversa recebe na hora a etiqueta "Atendente: RODRIGO RIBEIRO DE SOUZA", junto com "ACORDO FECHADO", trocando qualquer outra etiqueta de atendente.

Se depois o cliente voltar a falar e o IAGO precisar passar para um humano (por exemplo, ao enviar o comprovante), a conversa vai para você, e não para o rodízio entre os operadores.

Conversas que não tiveram acordo fechado pelo IAGO seguem o rodízio normal, como hoje. Caixas personalizadas e AQUECIMENTO não mudam.

## Detalhes técnicos
- `supabase/functions/iago-atendimento/index.ts`: no bloco `if (acordoIagoOk)`, chamar `aplicarEtiquetaRodrigo(supabase, contato_id)` de `_shared/etiqueta-portal-avista.ts` (já troca outra etiqueta de atendente e é idempotente).
- Em `transferirParaHumano`, quando `modoCaixaPadrao` e a conversa já está com `etapa = 'acordo_fechado_iago'` ou `acordoFechado` neste turno, aplicar a etiqueta do Rodrigo em vez de chamar `transferir_iago_para_humano_rodizio`.
- Aplicar a mesma etiqueta para os acordos já fechados pelo IAGO (conversas com etapa `acordo_fechado_iago` e etiqueta ACORDO FECHADO) que hoje estão com outro operador, sem mexer nas demais.
- Deploy de `iago-atendimento`; regra registrada em `supabase/functions/AGENTS.md` e na memória.
