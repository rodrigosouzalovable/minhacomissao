# Impedir cobrança com CPF de outro cliente

## Diagnóstico confirmado

- A conversa `b8a34c17-3422-487c-b2c1-b0ba97ecb77d`, telefone `5585991650720`, está com o CPF `82508445304`, embora o backoffice mostrado pelo usuário vincule esse telefone à Maria Vitória, CPF `10552595381`.
- O arquivo original `10110113-Enr_Souza_Ume_Odres.csv` já associa o telefone `85991650720` ao CPF `82508445304`, que pertence a Maria Ivania na carteira Odres. A importação não desalinhou colunas nem trocou os CPFs.
- A campanha `Carteira SFTP auto 2026-12-16 complemento Odres` usou esse par enriquecido e enviou à Maria Vitória a oferta de R$ 2.001,24 da outra cliente. Ao criar a conversa, `send-whatsapp-meta-handler` copiou o CPF do item da campanha sem validar a identidade.
- O atendimento humano já informou o CPF correto na conversa, mas o cadastro do contato continua errado. Não há CPF gravado no estado do IAGO dessa conversa.
- Existem 34.343 pares da base enriquecida sem confirmação pelo telefone atual da carteira. Isso não significa que todos estejam errados, mas eles não podem ser tratados como identidade confirmada. Há também 112 telefones associados a mais de um CPF na própria base enriquecida, que exigem bloqueio conservador.

## Correção deste caso

1. Corrigir o contato da Maria Vitória para o CPF `10552595381` e identificar a conversa como Odres Cred, sem apagar mensagens ou alterar o histórico do que foi enviado.
2. Corrigir o vínculo do sufixo `91650720` em `acionamento_telefone_cpf`, hoje apontando para o CPF da Maria Ivania.
3. Remover somente o par incorreto `82508445304 + 5585991650720` da base de telefones enriquecidos, para que ele também deixe de aparecer como telefone da Maria Ivania no COBMAIS.
4. Manter o item histórico da campanha como registro do envio real, sem transformá-lo em um acordo ou pagamento e sem enviar nova mensagem automática.

## Bloqueio antes de novas cobranças

1. Interromper o uso de telefones exclusivamente enriquecidos em templates personalizados de dívida. Um par CPF + telefone dessa base só poderá seguir quando coincidir com o telefone atual da carteira SFTP, com um acordo ativo correspondente ou com uma identidade previamente confirmada.
2. Filtrar os candidatos já em `carteira-sftp-auto`, evitando criar itens de campanha com identidade não confirmada. Telefones associados a CPFs diferentes ficam fora da seleção automática.
3. Adicionar uma segunda trava em `send-whatsapp-meta-handler`, antes de chamar a Meta e antes de criar ou atualizar o contato:
   - CPF e telefone compatíveis com uma fonte confirmada: envio permitido.
   - CPF diferente do CPF confirmado já existente na conversa: envio recusado, sem sobrescrever a identidade.
   - Vínculo ausente, divergente ou inconclusivo: item marcado como `identidade_nao_confirmada`, sem cobrança e sem gravar o CPF na conversa.
4. Aplicar a trava somente às cobranças UME/Odres; não alterar parceiros, Novo Mundo, aquecimento ou campanhas sem CPF.
5. Fazer a verificação em lotes no banco, sem consultar a UME uma vez por destinatário e sem criar agendamentos, polling ou rotinas novas.

## Proteção do atendimento e das operações financeiras

1. Antes de apresentar dívida, simular acordo, emitir PIX/boleto ou formalizar acordo pelo IAGO, conferir se o telefone da conversa corresponde ao cadastro oficial do CPF utilizado.
2. Em divergência ou consulta inconclusiva, não mostrar dados da dívida nem executar operação financeira; encaminhar silenciosamente para atendimento humano.
3. Impedir que uma campanha posterior substitua automaticamente um CPF confirmado na conversa. Correções manuais do administrador permanecem possíveis.
4. Manter o atendimento de assuntos gerais; a trava atinge somente consulta de dívida e ações financeiras.

## Verificação e testes

- Reproduzir o par deste caso e provar que ele é recusado antes da Meta, sem criar contato, mensagem, PIX ou acordo.
- Confirmar que o par correto `10552595381 + 5585991650720` passa quando validado pela fonte oficial.
- Testar CPF divergente já existente, telefone compartilhado por CPFs diferentes, carteira sem telefone e consulta inconclusiva.
- Confirmar que candidatos enriquecidos sem confirmação não entram nos próximos lotes e que candidatos SFTP válidos continuam entrando.
- Rodar os testes existentes relacionados a campanhas, IAGO e emissão de cobrança, publicar as funções alteradas e conferir os registros sem realizar envio real.

## Resultado operacional esperado

- A conversa deste cliente passa a exibir o CPF correto.
- A base enriquecida deixa de gerar cobranças personalizadas sem identidade confirmada.
- O volume dos lotes enriquecidos poderá diminuir, porque os 34.343 pares não confirmados ficarão retidos até validação; os envios com vínculo oficial continuam.
- A mudança reduz o risco de exposição de dados e de PIX/acordo para a pessoa errada, sem adicionar custo de rotinas automáticas.
