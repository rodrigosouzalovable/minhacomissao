# Emitir PIX diretamente ao responder botões de lembretes

## Resultado esperado
- Em conversas UME ou Odres Cred, quando o cliente responder a um lembrete de pagamento com **QUERO O BOLETO**, **ENVIAR PIX AGORA** ou **SIM, ENVIAR PIX AGORA**, o IAGO deve emitir/atualizar a cobrança com vencimento no dia e enviar o PIX/boleto diretamente na conversa.
- Não enviar a pergunta “Você consegue realizar o pagamento hoje?” nesse cenário.
- Se o cliente já tiver informado outra data válida no mesmo turno, manter essa data em vez de substituí-la pela data de hoje.

## Comportamento preservado
- Pedidos de PIX escritos livremente, sem serem esses botões de um lembrete, continuam usando a conversa atual sobre pagamento hoje ou outra data.
- Novo Mundo e credor indefinido continuam encaminhados para atendimento humano, sem emissão automática.
- Permanecem as proteções contra opt-out, número errado, pagamento já informado, operador humano recente, espera humana, duplicidade e limite diário.
- Permanecem a reserva diária, a validação do CPF, a conferência do valor da parcela e da data retornada pela UME, o registro da cobrança e o tratamento silencioso de falhas com **Aguardando Humano**.
- Não alterar valores de acordos, datas das parcelas no sistema, campanhas, horários, cotas ou o fluxo de formalização de novos acordos.

## Alterações técnicas
1. Em `iago-atendimento`, identificar a resposta exata dos botões e confirmar, pelo histórico já carregado, que a última mensagem da empresa antes dessa resposta foi um template de lembrete, reutilizando `ehTemplateLembrete`.
2. Nesse contexto, fazer a decisão do fluxo de PIX emitir para a data atual sem passar pela etapa `hoje`; manter a precedência de uma data explícita válida informada pelo cliente no mesmo turno.
3. Reutilizar o caminho atual de `executarPixData` e `gerarBoletoCpf`, sem criar uma segunda rotina financeira e sem nova tentativa automática após uma falha inconclusiva.
4. Ajustar os testes atuais que esperam pergunta após o botão e acrescentar casos que diferenciem lembrete de outras campanhas e de pedidos escritos livremente.

## Verificação
- Testar **QUERO O BOLETO** após um lembrete: emissão para hoje e envio do resultado, sem pergunta intermediária.
- Testar **ENVIAR PIX AGORA** e **SIM, ENVIAR PIX AGORA** após `nova_parcela_vencida_2`: mesmo comportamento direto.
- Testar que os mesmos textos após uma campanha que não seja lembrete, e pedidos livres como “me manda o PIX”, mantêm o fluxo de pergunta sobre a data.
- Testar data futura explícita no turno, pagamento já informado, recusa, opt-out, operador humano recente e falha da API, garantindo que nenhum desses casos produza emissão indevida ou mensagem de sucesso falsa.
- Executar os testes das funções relacionadas e publicar somente `iago-atendimento`; não gerar cobrança nem enviar mensagem real durante a verificação.

## Custo e dados
- Nenhuma tabela, migração, rotina agendada, consulta periódica ou nova chamada por conversa será adicionada.
- A emissão continuará ocorrendo uma vez por resposta elegível, usando as consultas e a integração já existentes.