# Reduzir a carga do WhatsApp sem aumentar a instância

## Objetivo

Executar uma faxina única nas campanhas paradas há pelo menos 7 dias e que nunca receberam resposta, remover índices comprovadamente redundantes e evitar a recontagem completa das cotas das BMs a cada destinatário. Preservar acordos, atendimentos, evidências, regras de envio e dados de parceiros.

O prazo de 7 dias vale somente para a faxina solicitada. A limpeza automática continua com 30 dias e no horário já aprovado.

## Situação verificada nesta revisão

- O Lovable Cloud está no ar: memória em 72%, disco em 61% e 56 de 120 conexões. Existe um alerta histórico de CPU em 95,6% às 13h39 UTC; ele não comprova pressão atual contínua.
- A limpeza existente limita cada execução a 1.000 candidatos e aproximadamente 12 segundos. O registro consultado mostra 575 conversas e mensagens removidas no total.
- A seleção por data já utiliza `meta_limpeza_ordem_idx`. As proteções incluem respostas no histórico, acordos por telefone/CPF, custos, termos, retornos, etiquetas e outros vínculos.
- Há um par de índices idênticos em `meta_whatsapp_envios_log`: `idx_meta_envios_instancia_date` e `idx_meta_envios_log_inst_data`. O primeiro ocupa aproximadamente 86 MB. Os dois registram zero consultas nas estatísticas disponíveis.
- Outros índices sem consultas registradas não estão comprovadamente dispensáveis. A data de reinício das estatísticas retornou nula. O índice único das mensagens, por exemplo, registra zero consultas, mas protege contra duplicidade e será mantido.
- `meta_bm_uso_24h()` agrega os logs das últimas 24 horas. A seleção de instâncias, a validação de envio e a rotina de atrasados usam essa consulta; esta última a repete dentro do processamento dos destinatários.

## 1. Estabelecer a referência e a recuperação

Antes de apagar dados:

1. Registrar saúde, tamanho das tabelas e índices, latência e chamadas das consultas de cota.
2. Examinar os relacionamentos e regras atuais no banco, incluindo efeitos de exclusões e a proteção contra mensagens concorrentes.
3. Fazer uma simulação somente leitura, paginada, com data de corte fixa para a faxina. Separar candidatos, realmente elegíveis e protegidos; não apresentar candidatos como quantidade que será apagada.
4. Confirmar uma opção de recuperação disponível e registrar o procedimento. Se não houver recuperação adequada, pausar a exclusão e informar a limitação antes de prosseguir. Não criar exportações públicas ou enviar dados a serviços externos.

## 2. Faxina única de campanhas com 7 dias ou mais

- Usar a última mensagem, não a criação do contato, para calcular a idade. Novo envio reinicia o prazo.
- Exigir prova de envio de campanha e ausência de resposta tanto no contato quanto em todo o histórico da conversa.
- Preservar todos os acordos, inclusive encerrados, e todos os atendimentos reais. Manter também fixadas, não lidas, custos, termos, retornos, qualificações, etiquetas e demais evidências protegidas pela limpeza atual.
- Limitar a exclusão à operação própria do administrador. Não afetar parceiros, bloqueios, base de higienização, resultados financeiros nem registros usados para cotas e auditoria.
- Criar uma execução de faxina separada, com corte de 7 dias e cursor próprio; não alterar o prazo nem o cursor da rotina diária de 30 dias.
- Começar com lote controlado, validar seu resultado e aumentar gradualmente o limite de candidatos até 5.000 somente se os tempos e a saúde permitirem. Manter transações curtas, limite de tempo, exclusão mútua e proteção contra entradas concorrentes.
- Processar lotes sequenciais até concluir o recorte, com pausas entre lotes e interrupção em caso de piora de saúde, demora ou bloqueios. Manter progresso retomável; não lançar uma exclusão gigantesca nem deixar tarefa desconectada executando sem acompanhamento.
- Adaptar a proteção de mensagens concorrentes ao corte de 7 dias da faxina, mantendo a proteção de 30 dias da rotina diária. Uma resposta recebida durante a limpeza nunca pode ser apagada.

Ao terminar, registrar conversas e mensagens efetivamente removidas e os motivos de preservação. Usar a manutenção normal do banco para reutilizar espaço e atualizar estatísticas; não executar compactação com bloqueio prolongado, como `VACUUM FULL`, nesta entrega.

## 3. Remover somente índices comprovadamente dispensáveis

1. Confirmar definições, dependências e planos antes de cada remoção.
2. Remover uma cópia do par idêntico confirmado, mantendo a equivalente. A expectativa inicial é retirar aproximadamente 86 MB de arquivos de índice, não 86 MB garantidos de RAM.
3. Avaliar índices cobertos por índices compostos existentes, incluindo busca por instância/sufixo, com planos representativos e regras de acesso. Remover outros apenas quando a redundância estiver demonstrada.
4. Manter chaves primárias, unicidade, índices necessários às referências, permissões, importação, histórico, mídia e limpeza. Zero consultas registradas, sozinho, não autoriza remoção.
5. Preparar a recriação exata de cada índice removido e comparar as consultas afetadas após a mudança. Recriar se houver regressão.

Não haverá meta artificial de remover centenas de megabytes.

## 4. Cache de cotas sem liberar disparos indevidos

Implementar em duas camadas:

- **Seleção e prévia:** compartilhar uma leitura por processamento de lote, deduplicar leituras simultâneas e usar cache curto, inicialmente de até 15 segundos, separado por proprietário e contexto de acesso. Evitar que seleção e rotina de atrasados peçam a mesma contagem repetidamente.
- **Validação final:** usar uma contagem resumida e atualizada por eventos, em vez de confiar no saldo antigo do cache. O limite, o vínculo da instância, o estado da BM e as demais proteções continuam verificados no servidor.

O resumo terá contadores por instância e hora. Horas inteiras da janela de 24 horas serão somadas; somente a hora da fronteira será consultada nos logs com índice, mantendo a janela móvel exata. Atualizações de status, falhas, mudanças de data e exclusões de logs devem refletir no resumo. A associação à BM será resolvida com os vínculos atuais, preservando mudanças de BM e instâncias inativas.

Inicializar somente o histórico necessário, com carga limitada e consistência durante novos envios. Não adicionar cron, polling ou canal de atualização ao vivo. Limitar a retenção do resumo e retirar registros antigos em operações já existentes, sem uma rotina periódica nova.

A autorização final deverá contabilizar envios simultâneos mediante reserva atômica e idempotente, sem dupla contagem quando o log chegar. Falha confirmada libera a reserva; resultado incerto permanece protegido até reconciliação. Todos os caminhos que enviam pela operação própria usarão a mesma validação. Os parceiros permanecem no comportamento atual.

Cache vencido, falha de leitura ou ausência de cota nunca significa saldo livre. Usar consulta válida de contingência ou recusar temporariamente o envio com motivo claro.

## Detalhes técnicos

- Alterações de funções, índices, tabelas e triggers serão aplicadas por migrações do Lovable Cloud; mudanças de linhas serão feitas separadamente.
- Reutilizar as proteções da limpeza existente, parametrizando o corte sem duplicar as decisões financeiras. Separar a instalação da proteção concorrente das alterações de índices para reduzir risco de bloqueio.
- Consultas de faxina usam paginação por data/ID, cursor persistente e limites de tempo. Não chamar o predicado completo sobre todo o estoque numa contagem única.
- Resumos e reservas de cota são dados internos: acesso restrito, sem leitura pública e sem ampliar políticas das tabelas existentes. A API pública existente continua compatível e respeita a autorização de quem consulta.
- Verificar o contrato real da contagem antes de substituí-la: status `failed` não conta; tiers manuais, ilimitados, instâncias ativas e mudanças de vínculo devem manter a mesma semântica.
- Conferir todos os pontos de seleção, prévia e envio, não apenas o primeiro uso encontrado. Registrar as decisões técnicas nas instruções do projeto durante a implementação.

## Testes e validação

- Faxina: menos de 7 dias, exatamente 7 dias, novo envio, qualquer resposta antiga, resposta concorrente, acordo ativo/encerrado, custos e evidências, parceiro, histórico compartilhado, retomada e repetição sem dupla exclusão.
- Rotina diária: regressão do limite de 30 dias, horário e preservações atuais.
- Índices: planos de Inbox, histórico, mídia, busca por telefone e consulta de cota antes/depois.
- Cotas: cache separado por proprietário, expiração, deduplicação, limite exato, fronteira de 24 horas, status alterado, falha, mudança de BM/tier, ilimitado, reserva simultânea, reconciliação e contingência sem liberar saldo indevido.
- Executar os testes existentes e os novos; validar o Inbox como usuário, sem enviar mensagens reais para testar a otimização.
- Medir redução de chamadas completas e latência por lote equivalente. Comparar saúde, espaço reutilizável e tamanho dos índices. Acompanhar a primeira execução diária posterior para confirmar que a faxina não alterou sua regra.

## Impacto e custo

**ALERTA DE CUSTO LOVABLE CLOUD:** a faxina, a inicialização dos resumos e a manutenção de índices geram carga temporária adicional de CPU, disco e registros de transação. Os contadores e reservas acrescentam pequenas escritas por envio para reduzir leituras repetitivas. O impacto será limitado por lotes e monitoramento; não há valor confiável em créditos antes da medição.

Não aumentar a instância, adicionar cron ou mudar frequências. A aprovação deste plano autoriza essa carga temporária controlada e a faxina única com as preservações descritas.

Excluir linhas pode liberar espaço para reutilização sem reduzir imediatamente o tamanho físico dos arquivos ou o disco contratado. Remover índices reduz seus arquivos, mas não garante queda imediata equivalente de RAM. Consultas mais leves melhoram desempenho; não reduzem automaticamente o preço por hora da instância. Informar o resultado medido, sem prometer vários gigabytes nem economia mensal ainda não demonstrada.