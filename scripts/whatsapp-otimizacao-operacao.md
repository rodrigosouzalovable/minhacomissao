# Validação e retomada da otimização

## Resultado conferido em 16/12/2026

- Três índices redundantes removidos, aproximadamente 285 MB somados nas medições anteriores. Os índices compostos e únicos permanecem; os planos consultados usam os equivalentes.
- Cotas resumidas da operação própria comparadas aos logs: zero divergências. Leitura antiga: 45,538 ms / 19.104 buffers / 38 BMs. Nova: 16,833 ms / 2.256 buffers / 36 BMs próprias. As amostras têm escopos diferentes; não representam uma promessa de redução percentual para todo o banco.
- Cinco funções publicadas; validações sem sessão recusadas. Inbox do dono carregou 40 conversas, atualização e abertura conferidas sem envios.
- Faxina em simulação: 1.000 examinadas, 568 elegíveis, 432 protegidas, zero mensagens excluídas. Estado permanece `simulacao=true`.
- Saúde passou de 72% para 58% de memória e de 9,48 para 9,40 GB em leituras pontuais; não atribuir toda a diferença às alterações, nem afirmar pressão resolvida permanentemente.

## Bloqueio da exclusão

A data/hora da cópia diária disponível precisa ser confirmada pelo proprietário em Mais → Database → Manage → Backups. Nenhuma ferramenta fornece o inventário. A restauração é do banco completo: perde alterações posteriores e reverte o schema; não há restauração parcial ou ponto no tempo. Não ativar exclusão até confirmar uma recuperação adequada e informar esses efeitos.

## Retomada após confirmação

1. Ler o estado e a saúde; manter a referência de corte fixa.
2. Continuar a simulação com `meta_inbox_faxina_lote` em lotes sequenciais até `concluido=true`, registrando elegíveis/protegidas. Ajustar até 5.000 candidatos apenas com saúde e tempos adequados.
3. Com recuperação confirmada, reiniciar somente o cursor da faxina, zerar contadores da simulação e trocar `simulacao=false` por alteração de linhas autorizada. Manter `referencia` fixa, não modificar o estado diário.
4. Executar lotes sequenciais, com pausas e checagem de saúde; interromper sob pressão/bloqueios e retomar do cursor. Nenhum cron novo ou execução desconectada.
5. Medir exclusões reais, tamanho/reutilização e latência. Não prometer RAM ou redução do disco contratado a partir da exclusão de linhas.

## Reversão

As fontes `meta-bm-indice-duplicado-restaurar.sql` e `meta-bm-indices-cobertos-restaurar.sql` recriam os índices via migração se ocorrer regressão. O caminho antigo de cotas permanece disponível para contingência, mas nunca remover a reserva final nem tratar falta de leitura como saldo livre na operação própria. Resumos/reservas são service-only; parceiros seguem o comportamento anterior.
