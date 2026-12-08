# IAGO: horário comercial só nas conversas dele

## Como fica
- Segunda a sexta, 08h às 17h (horário de Brasília), caixa PADRÃO: o IAGO responde somente as conversas com a etiqueta dele. Conversas com etiqueta de funcionário ficam só com o funcionário.
- Das 17h às 08h, e sábado e domingo o dia todo: o IAGO volta a atender todas as conversas da PADRÃO, inclusive as com etiqueta de funcionário, como hoje.
- Conversas sem etiqueta durante o expediente continuam indo para o rodízio normal dos atendentes.
- Continua valendo à noite: silêncio se um humano escreveu nos últimos 10 min ou enviou boleto/PIX nas últimas 24h.
- Botão "Quero o boleto" e o aviso de Novo Mundo seguem o mesmo horário: no expediente, só nas conversas do IAGO.
- A varredura de mensagens sem resposta (a cada 10 min) passa a respeitar a mesma regra, para não responder conversas de funcionários no expediente.
- Outras caixas (AQUECIMENTO, CERTIFICADO, USA) não mudam.

## Detalhes técnicos
- `iago-atendimento/index.ts`: `atendimentoTotal = folderId === null && !modoAquecimento && !modoVendas && deveIagoAssumirForaHorario()`. Fora disso, cai na checagem existente `!ehDoIago → skipped 'conversa de outro atendente'`.
- Aplicar o mesmo gate ao atalho de boleto imediato (linha ~184) para conversas com etiqueta de funcionário no expediente.
- `iago-followup-tick` (varredura): pular conversas com etiqueta de outro atendente quando `!deveIagoAssumirForaHorario()`.
- Teste novo para a regra (16h59 dia útil com etiqueta de funcionário → não responde; 17h00 → responde; sábado → responde).
- Publicar `iago-atendimento` e `iago-followup-tick`; atualizar memória "IAGO atende toda a PADRÃO" e `supabase/functions/AGENTS.md`.
- Sem custo novo.
