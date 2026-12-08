# IAGO: não interferir quando o atendente já fechou a negociação

## O que aconteceu
A atendente Anna Flávia enviou o boleto (PDF) às 09:39. A cliente respondeu "Ser for parcelado" às 09:49, mais de 10 minutos depois. Hoje o IAGO só fica calado se um humano escreveu nos últimos 10 minutos, então ele voltou e mandou uma nova proposta às 09:50.

## O que muda
- Quando um atendente enviar um boleto, PDF, código PIX ou registrar acordo na conversa, o IAGO para de responder aquela conversa e ela fica com o atendente.
- O IAGO só volta a atender se:
  - passar 24h sem nenhuma mensagem do atendente, ou
  - o atendente devolver a conversa ao IAGO (pela etiqueta).
- Enquanto isso, mensagens novas do cliente sobem como não lidas para o atendente, com a etiqueta dele, sem aviso ao cliente.
- A rede de segurança (varredura a cada 10 min) também respeita essa regra, para não reenviar ao IAGO.
- Fora desse caso, nada muda: a regra dos 10 minutos continua para conversas em que o atendente só trocou mensagens.

## Detalhes técnicos
- Em `iago-atendimento/index.ts` (verificação perto da linha 294), além dos 10 min, procurar nas últimas 24h uma saída manual humana com documento/PDF, texto com PIX copia e cola/linha digitável, ou acordo criado por usuário humano para o CPF; se houver, retornar `skipped: 'atendente finalizou negociação'`.
- Reaproveitar o mesmo teste em `_shared/iago-varredura.ts` (`elegivelVarredura`) e no `iago-followup-tick`.
- Função pura com teste (`_shared/negociacao-humana.test.ts`): boleto humano há 11 min → IAGO calado; nenhum documento humano → IAGO responde.
- Publicar `iago-atendimento` e `iago-followup-tick`, registrar a regra em `supabase/functions/AGENTS.md` e na memória do IAGO.
- Sem custo novo: usa consultas já existentes na mesma tabela.
