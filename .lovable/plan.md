# Corrigir contato errado e pagamento informado no IAGO

## Diagnóstico confirmado
- No primeiro print, o contato já aparece como “Não é o cliente”. Xingamentos, por si só, não comprovam que o telefone pertence a outra pessoa.
- No segundo print, o cliente diz no áudio transcrito “eu já paguei”, depois “Paguei ontem” e “À noite”; o IAGO repete a pergunta de data.
- O código entra no diálogo de PIX quando existe etapa pendente, mesmo sem novo pedido. A decisão desse diálogo só retorna perguntar ou emitir; o reconhecimento de pagamento está mais adiante, depois desse caminho.
- O encerramento atual de contato errado envia uma mensagem de desculpas e marca Aguardando Humano. Alguns caminhos de PIX apenas ignoram a identificação errada, sem executar a supressão.

## 1. Contato confirmado como errado
- Respeitar a qualificação já existente “Não é o Cliente” antes de qualquer resposta, proposta ou emissão.
- Unificar o encerramento para declarações inequívocas de identidade errada: marcar “Não é o Cliente”, registrar o bloqueio por sufixo do telefone e cancelar perguntas de PIX e follow-ups.
- Não enviar desculpas, respostas aos xingamentos nem mensagem de encerramento; não encaminhar esse caso como pendência humana.
- Preservar histórico, acordos e evidências. Não bloquear uma pessoa como contato errado somente porque ficou brava, contestou a dívida ou xingou. Se houver identidade incerta, não adivinhar.
- Conferir se a supressão foi realmente gravada; uma falha de gravação não deve aparecer como bloqueio concluído.

## 2. Pagamento já informado tem prioridade
- Reconhecer “já paguei”, “paguei ontem”, “fiz o pagamento”, “efetuei o pagamento” e equivalentes, inclusive áudio já transcrito.
- Avaliar mensagens consecutivas e o estado persistido: “À noite” deve complementar “Paguei ontem”, não reabrir a negociação depois de uma resposta do IAGO.
- Antes de perguntar data ou gerar PIX, encerrar a etapa pendente e cancelar os follow-ups de cobrança quando o cliente informar pagamento.
- Registrar “Alega Pagamento” para conferência da equipe. Se necessário, dar apenas uma confirmação curta de recebimento da informação, sem repetições.
- Não marcar a parcela como paga, dar quitação ou afirmar que o pagamento foi identificado apenas com base no relato.
- Diferenciar pagamento realizado de intenção futura (“vou pagar sexta”), negativa (“não paguei”) e pedidos explícitos de outra parcela. Não reutilizar alegação antiga para cancelar uma negociação nova sem relação.

## 3. Cobrir os caminhos compartilhados
- Aplicar as mesmas proteções ao atendimento imediato e à rotina de follow-up já existente.
- Manter as permissões das etiquetas Rodrigo/IAGO, proteção após resposta humana, isolamento entre operações e regras de emissão UME/Odres.
- Preservar o contrato existente da base de higienização: origem e motivo da supressão devem continuar alimentando as evidências; não alterar o classificador de suspeitas nem a marcação manual nesta correção.

## 4. Testar e publicar
- Testar contato já marcado, negativa inequívoca de identidade, xingamento isolado, contestação de dívida e erro ao gravar supressão.
- Testar “eu já paguei” em transcrição e “Paguei ontem” + “À noite” com etapa de PIX pendente, inclusive uma saída do IAGO entre as mensagens.
- Testar ausência de nova emissão/pergunta/follow-up após alegação, duplicidade de entrada, pagamento futuro e novo pedido de outra parcela.
- Verificar os registros das duas conversas dos prints antes de corrigir seus estados; não enviar mensagens nem gerar cobranças como teste.
- Executar os testes, conferir erros e publicar somente as funções afetadas. Relatar separadamente validação de lógica e emissão financeira real, que não será feita neste teste.

## Detalhes técnicos e impacto
- Priorizar uma decisão determinística compartilhada antes do fluxo de PIX; persistir a interrupção no estado existente e usar a reserva de mensagens para evitar respostas duplicadas.
- Reutilizar leituras limitadas de mensagens e qualificações e transcrições existentes; não criar tabelas, agendamentos, polling ou novas chamadas de IA.
- Não ampliar a instância nem alterar credenciais UME nesta tarefa. Qualquer necessidade descoberta de aumento de custo será apresentada antes de execução.
