# Corrigir a repetição e o encaminhamento do IAGO

## Objetivo
Remover a mensagem de conferência cadastral enviada nas imagens. O IAGO deve conversar naturalmente, sem respostas repetidas, e passar propostas quando o vínculo do cliente estiver confirmado. Em dúvida, deve ficar em silêncio e marcar **Aguardando Humano**.

## O que foi verificado
- As imagens mostram o mesmo aviso repetido entre 18h59 e 19h01, inclusive após novas respostas e áudio do cliente.
- O aviso está definido em `negociacao-data.ts` e é enviado explicitamente pelo bloqueio de identidade em `iago-atendimento/index.ts`. O mesmo texto também é retornado pelo auxiliar de formalização quando a identidade não está autorizada.
- Existem proteções de transferência humana no atendimento e nas retomadas. Precisam ser verificadas em conjunto com o plantão para impedir que a conversa volte ao bloqueio e gere novos avisos.

## Etapas
1. **Conferir a conversa real antes de alterar seu estado.** Verificar histórico, entradas processadas, transferência humana e execuções associadas ao telefone das imagens. Identificar por que o bloqueio foi repetido apesar da proteção de transferência. Não enviar mensagens de teste ao cliente.
2. **Encaminhar silenciosamente.** Remover o aviso de identidade dos caminhos de consulta, proposta, confirmação e emissão. Ao identificar dúvida ou vínculo inconclusivo, registrar o motivo somente para a equipe, marcar Aguardando Humano e usar o encaminhamento autorizado da própria caixa. Não enviar desculpas, aviso de cadastro ou promessa de PIX.
3. **Impedir repetição e retomada automática.** Finalizar a entrada processada, cancelar retomadas e manter o estado de conferência protegido em novas mensagens, no plantão e na varredura existente. O IAGO só retoma após resolução registrada e liberação humana; novas mensagens sozinhas não liberam a conversa.
4. **Preservar o atendimento normal.** Com identidade confirmada, seguir o diálogo e oferecer a proposta autorizada, considerando mensagens consecutivas. Manter confirmação da entrada, limite D+10, prevenção de cobrança após pagamento informado e pausa após atendimento humano. Sem identidade confirmada, não revelar dívida, valores nem formalizar acordo.
5. **Responder à suspeita de golpe com informação verificável.** Quando credor e link de pagamento estiverem comprovados pela emissão oficial, responder de forma curta: para UME, informar que o link é oficial da UME; para Odres Cred, informar que é oficial da Odres Cred. Não afirmar que todo link é oficial, não confundir o portal do escritório com um link emitido pelo credor e não certificar links enviados por terceiros. Quando faltar comprovação, encaminhar silenciosamente. Manter a identificação honesta como assistente virtual se perguntarem.
6. **Verificar e publicar as correções.** Testar os caminhos afetados, publicar as funções necessárias e conferir no Inbox a etiqueta da conversa das imagens, preservando o histórico e qualquer atendimento humano posterior.

## Testes de aceitação
- Identidade ausente ou divergente: zero mensagens ao cliente, zero operação financeira, Aguardando Humano.
- Duas chamadas para a mesma entrada e novas respostas/áudios após o encaminhamento: nenhum aviso repetido.
- Plantão e follow-up não reativam a conferência pendente.
- Vínculo confirmado e atendimento liberado: proposta normal, sem aviso cadastral.
- Pergunta sobre golpe: resposta correta para link verificado UME ou Odres Cred; link desconhecido não recebe certificação.
- Pagamento informado, contato errado, resposta humana recente e D+10 continuam protegidos.

## Detalhes técnicos
Revisar `iago-atendimento/index.ts`, `negociacao-data.ts`, os caminhos de PIX e formalização, `iago-followup-tick` e a autorização do plantão. Reutilizar estado, reservas de entrada e etiquetas existentes, verificando erros nas gravações; não criar rotina, polling ou canal adicional. Preservar o modelo de IA atual. Se uma correção do estado da conversa real for necessária, limitar à conversa verificada e manter todo o histórico.

## Segurança e custo
A alteração não remove a validação CPF + telefone e não autoriza propostas personalizadas para um cadastro duvidoso. Não cria novos agendamentos nem aumenta a instância; o silêncio nos casos pendentes deve reduzir respostas e chamadas desnecessárias. Nenhum acordo ou PIX real será criado nos testes.
