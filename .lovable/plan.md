# Corrigir o plantão do IAGO após as 17h

## O que foi confirmado
- A caixa PADRÃO está configurada para plantão das 17h às 08h, horário de Brasília. Não é um erro de fuso ou de horário configurado.
- No recebimento de mensagens, uma conversa que já tem atendente mantém a etiqueta. A preferência pelo IAGO só é aplicada em parte dos casos sem atendente e pode perder para vínculos encontrados antes dela.
- A atribuição atual preserva um atendente elegível já existente antes de considerar a preferência solicitada.
- A autorização do IAGO ainda exige etiqueta dele ou do Rodrigo, mesmo no plantão. Portanto, a etiqueta de outro funcionário pode impedir a resposta.
- Duas conversas identificadas na imagem (Ronaldo e Vanda) ficaram com Anna Flavia e estado de transferência humana definitiva após clicar em FALAR COM ATENDENTE. Ronaldo já recebeu uma resposta humana às 18h03; não deve receber uma resposta automática duplicada. Os outros cartões precisam ser identificados pelo telefone/instância antes da recuperação.

## Comportamento desejado
Na PADRÃO, uma nova mensagem do cliente entre 17h e 08h deve ser atendida pelo IAGO, mesmo que a conversa tenha etiqueta de outro atendente ou tenha herdado um vínculo de outro número. Isso substitui a restrição anterior de plantão apenas para conversas sem operador.

Preservar a pausa após resposta manual humana nos últimos 10 minutos, os bloqueios de contato errado/pagamento informado, a confirmação de identidade CPF+telefone e as regras de negociação. O clique no botão FALAR COM ATENDENTE inicia atendimento pelo IAGO; um pedido digitado e explícito de pessoa humana continua sendo encaminhado, sem fingir que a IA é humana. Novo Mundo e situações que exigem intervenção humana continuam com seu tratamento específico.

Caixas personalizadas e equipes de parceiros não serão alteradas. Manter o expediente normal das 08h às 17h e a janela de fim de semana já configurada.

## Correção
1. Aplicar a prioridade do plantão antes da manutenção de etiqueta, herança, lembrete e rodízio, respeitando a pausa por atendimento humano recente.
2. Fazer a troca de atendente de forma atômica, limitada à PADRÃO e ao proprietário, validando elegibilidade do IAGO e registrando o vínculo anterior para a devolução existente pela manhã. Não mudar o rodízio das outras caixas.
3. Alinhar todas as autorizações do IAGO à mesma decisão de horário, caixa e mensagem humana recente. Uma etiqueta de funcionário não deve bloquear o plantão.
4. Corrigir o tratamento do botão FALAR COM ATENDENTE para não gerar transferência humana definitiva apenas pelo clique. Liberar somente estados antigos causados por esse botão; manter encaminhamentos reais por intervenção financeira, identidade inconclusiva ou solicitação explícita de humano.
5. Revisar a devolução matinal e as retomadas existentes para não desfazer o plantão nem reabrir atendimentos protegidos. Não criar novos agendamentos nem ampliar a cadência de follow-ups.
6. Recuperar em lote único e limitado as conversas pendentes de hoje após as 17h: identificar os cartões da imagem, conferir a última entrada, resposta humana posterior, identidade, supressão e janela de 24h. Processar somente pendências válidas pelo atendimento existente, uma vez por mensagem, sem reenviar campanha. Apresentar contagem de recuperadas e motivos das que permanecerem com humano.

## Verificação
- Testar 16h59, 17h00, 07h59 e 08h00 em Brasília.
- Testar plantão com etiqueta de outro funcionário, vínculo em outro número e lembrete.
- Testar botão de atendimento com estado antigo de transferência, diferenciando pedido explícito de humano.
- Testar pausa humana de 10 minutos, resposta do IAGO gravada sob usuário admin, opt-out, pagamento informado, Novo Mundo e identidade não confirmada.
- Testar isolamento de caixas personalizadas/parceiros e devolução do vínculo original.
- Publicar as funções afetadas e conferir registros reais de atendimento. No Inbox, verificar a etiqueta do IAGO e a resposta, preservando o indicador de não lida conforme a regra existente.

## Custo e segurança
ALERTA DE CUSTO LOVABLE CLOUD: o IAGO passará a atender conversas que hoje ficam bloqueadas, aumentando chamadas de IA e leituras proporcionais ao número de atendimentos liberados. Não há estimativa monetária confiável sem volume e consumo por conversa; o impacto esperado é variável por atendimento, sem nova carga periódica fixa.

A aprovação do plano autoriza essa ampliação e a recuperação limitada de pendências. Usar o recebimento e as rotinas existentes, consultas delimitadas por conversa e deduplicação; sem novo cron, polling, canal de atualização ou aumento de instância.
