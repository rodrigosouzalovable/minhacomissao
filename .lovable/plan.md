# Reverificar instâncias após pagamento na Meta e devolver as aptas às campanhas

## Situação atual (somente suas instâncias, sem parceiros)
Os dados guardados ainda são de antes do pagamento: 45 GREEN conectadas sem quarentena; 10 GREEN marcadas como BANNED; 6 PENDING; 57 em quarentena (YELLOW/RED). O sistema ainda não fez uma nova consulta à Meta depois que você pagou.

## Passos
1. Fazer uma checagem manual na Meta de todas as suas instâncias ativas, de uma vez (o mesmo botão "conferir agora", em lote). Isso busca o status real, a qualidade e a situação de pagamento de cada número.
2. Listar quais números tinham erro de pagamento e agora estão liberados, e quais ainda têm pendência (para você pagar o restante).
3. Para os números liberados que estão GREEN e conectados: tirar a marca de bloqueio por pagamento e a pausa correspondente, para que voltem ao rodízio das campanhas (SFTP UME/Odres, recuperação e USA B2B).
4. Números YELLOW/RED continuam na esteira de reaquecimento, como hoje. Números com bloqueio real confirmado pela Meta continuam fora.
5. Mostrar o resumo final: quantos voltaram, quantos ficaram com o template Odres/UME aprovado e quantos números ficaram disponíveis para a próxima rodada (12h30).

## Custo
Uma única checagem manual em lote (cerca de 230 consultas à Meta, sem custo de mensagem). Nada novo fica rodando de forma automática.

## Detalhes técnicos
- Usar a checagem manual em lote já existente (owner-scoped), respeitando a regra "checagem inconclusiva nunca libera nem acusa falta de pagamento".
- Liberar só com confirmação individual da Meta; nunca contornar bloqueio real.
- Filtro: user_id do admin, excluindo instâncias de parceiro_meta.
