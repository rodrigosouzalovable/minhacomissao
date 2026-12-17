# Remover a confirmação CPF+telefone fora das campanhas

## Resultado esperado
- Permitir consultar qualquer CPF válido na calculadora, mesmo quando ele não corresponder ao telefone da conversa.
- Aplicar a mesma liberação ao atendimento manual, ao IAGO, ao portal e à geração de PIX, boletos e acordos UME/Odres.
- Manter a confirmação CPF+telefone integralmente nas campanhas, conforme a escolha feita após o alerta de custo.

## Alterações

### 1. Calculadora e ações do atendente
- Remover a consulta à conversa e a recusa `identidade_nao_confirmada` de `consultar-ume-desconto`, `ume-boleto`, `ume-parcela-atraso` e `ume-acordo-api`.
- Continuar exigindo autenticação, permissão para o CPF, CPF válido, login UME quando aplicável e as validações financeiras já existentes.
- Manter o limite de parcelas por equipe e as regras de valores, datas, confirmação e identificadores das cobranças.

### 2. IAGO e portal
- Remover do atendimento, dos follow-ups e do fechamento automático os bloqueios baseados somente na divergência entre CPF e telefone.
- Remover do portal a recusa `identidade_telefone_cpf`; o telefone continuará obrigatório para contato e envio da confirmação.
- Nas propostas estruturadas do portal atendidas pelo IAGO, manter CPF, credor, carteira, total recalculado e confirmação atual do cliente, sem exigir que o telefone conste na carteira.
- Fazer estados antigos de `identidade_nao_confirmada` deixarem de bloquear uma nova entrada somente quando esse for o único motivo registrado; preservar todas as demais esperas humanas.
- Nas respostas sobre suspeita de golpe, retirar a dependência da correspondência CPF+telefone, mas continuar certificando apenas links de produção emitidos oficialmente e presentes na conversa.

### 3. Campanhas preservadas
- Manter em `carteira-sftp-auto` os filtros que descartam telefones não confirmados na carteira.
- Restringir a verificação de `send-whatsapp-meta-handler` aos envios de campanha/proativos; atendimento manual e confirmações não usarão mais essa trava.
- Não alterar cotas, horários, públicos, intervalos, supressões ou rotinas das campanhas.

### 4. Histórico e regras do projeto
- Manter `cpf_confirmado_em`, `cpf_confirmado_origem` e os históricos existentes como informação de auditoria, sem apagar dados ou criar migração destrutiva.
- Atualizar `supabase/functions/_shared/AGENTS.md` para registrar que a correspondência CPF+telefone é obrigatória somente nas campanhas.

## Detalhes técnicos
- `_shared/identidade-ume.ts` continuará disponível para a proteção das campanhas e para comparação de telefones; os demais fluxos deixarão de chamar `verificarIdentidadeCobranca` e `confirmarIdentidadeOficial`.
- O envio manual será distinguido pelos sinais já existentes `manual_inbox` e `proativo`, sem criar uma segunda regra de campanha.
- Não haverá novo cron, polling, canal em tempo real, tabela ou consulta adicional; a retirada das verificações reduz leituras no banco.

## Verificação
- Adicionar testes de que CPF e telefone divergentes não impedem calculadora, ações manuais, IAGO ou portal, usando chamadas externas simuladas.
- Adicionar teste de que uma campanha com a mesma divergência continua bloqueada antes de qualquer envio ou reserva.
- Testar que CPF inválido, falta de permissão, opt-out, bloqueios específicos, condições desatualizadas e demais esperas humanas continuam recusados.
- Executar os testes relacionados das funções e conferir o resultado da compilação.
- No navegador, consultar um CPF divergente do telefone da conversa no Inbox e usar a calculadora avulsa; confirmar a ausência do erro 409 sem enviar mensagem, fechar acordo ou gerar cobrança real.
