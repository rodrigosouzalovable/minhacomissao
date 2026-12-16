# IAGO assume propostas do portal durante o plantão

## Diagnóstico confirmado

- A mensagem da Eloise chegou à PADRÃO em 16/12/2026 às 19:36 BRT, dentro do plantão, com CPF `03294454996`, credor UME, proposta de 6 parcelas e primeiro pagamento em 22/12/2026.
- Não existe acordo nem registro de efetivação para esse CPF. O portal não concluiu o acordo; ele encaminhou a proposta para o WhatsApp.
- O contato da instância que recebeu a mensagem está sem CPF e sem credor. Outros contatos do mesmo telefone, com e sem o nono dígito, já identificam Eloise como UME.
- A busca do IAGO por telefone equivalente usa uma faixa terminada em `~`. No banco real, os registros corretos satisfazem o limite inicial, mas não satisfazem esse limite final; por isso a consulta devolve zero linhas.
- Sem reconhecer o credor, o fluxo registra `credor indefinido requer conferência`, marca Aguardando Humano e chama o rodízio. A conversa ficou com Fernanda. O ramo específico de proposta do portal também transfere para humano, mesmo quando o plantão já autorizou o IAGO.

## Comportamento desejado

- Na caixa PADRÃO, das 17h às 08h e nos fins de semana, uma proposta UME ou Odres Cred enviada pelo portal deve permanecer com o IAGO.
- A própria mensagem estruturada do portal, quando contém CPF, credor, parcelamento, data e pedido explícito para confirmar e receber o boleto, funciona como a confirmação atual daquelas condições.
- Com identidade oficial confirmada e condições ainda válidas, o IAGO formaliza o acordo, envia o PIX/boleto na conversa, grava o acordo no login do administrador e aplica Acordo Fechado e `Atendente: RODRIGO RIBEIRO DE SOUZA`.
- Se houver dúvida de identidade, divergência de valores, acordo ativo, recusa da UME ou falha no PIX, o IAGO não promete formalização, não faz rodízio para outro atendente e não repete tentativa financeira: permanece em silêncio, com IAGO e Aguardando Humano para conferência.
- Fora do plantão, nas caixas personalizadas e nos modos de vendas/aquecimento, o comportamento atual permanece.

## Implementação

1. Corrigir a localização de telefones equivalentes no IAGO.
   - Substituir o limite de faixa com `~` por uma faixa de prefixo válida na collation do banco, preservando o uso do índice invertido e a comparação pelos últimos oito dígitos.
   - Validar a nova faixa com os números reais `554196404069` e `5541996404069` antes de usar o resultado para identificar o cliente.
   - Manter falha fechada: consulta incompleta, CPFs divergentes ou credores conflitantes continuam sem autorizar cobrança.

2. Interpretar a proposta estruturada do portal no início do atendimento.
   - Extrair CPF, credor, número de parcelas, primeiro vencimento e pedido de boleto da mensagem atual.
   - Cruzar o CPF com a carteira oficial e confirmar que o telefone da conversa equivale ao telefone oficial; preencher CPF e credor do contato somente depois dessa validação.
   - Não confiar no total digitado na mensagem: recalcular principal, acréscimo, parcelas, valor mínimo e limite de dez dias no servidor, como já ocorre no fechamento atual do IAGO.

3. Criar o caminho de fechamento no plantão antes das transferências genéricas.
   - Executar somente para PADRÃO, plantão ativo, UME/Odres, proposta atual e sem atendimento humano recente ou espera protegida.
   - Reutilizar `efetivarAcordoIago`, incluindo a segunda verificação de que a proposta continua sendo a última entrada antes do POST financeiro.
   - Em sucesso, enviar a confirmação e o PIX/boleto uma única vez, registrar o acordo no administrador, gravar os identificadores UME, aplicar Acordo Fechado e a etiqueta do Rodrigo e remover Aguardando Humano.
   - Em qualquer impedimento, registrar a espera humana silenciosa sem chamar o rodízio e sem gerar mensagens repetidas. Não repetir automaticamente um POST cuja resposta seja desconhecida.
   - Se o acordo já existir, não criar outro; usar somente o fluxo autorizado de segunda via quando a identidade e os identificadores da parcela estiverem confirmados.

4. Recuperar a conversa da Eloise uma única vez.
   - Corrigir o cadastro da conversa com CPF `03294454996` e UME após confirmar novamente o vínculo com a carteira oficial.
   - Antes de qualquer chamada financeira, verificar se a proposta continua sendo a última entrada, se não surgiu atendimento humano e se ainda não existe acordo ativo.
   - Reprocessar a proposta de 6x com vencimento em 22/12/2026 pelas regras atuais. Se a condição já não for válida ou qualquer resposta for inconclusiva, não forçar o fechamento.
   - Conferir no Inbox o acordo, o PIX/boleto e as etiquetas; se já houver atendimento humano ou acordo criado nesse intervalo, preservar e não duplicar.

## Testes e verificação

- Reproduzir a mensagem exata da Eloise e comprovar a leitura de CPF, UME, 6 parcelas e 22/12/2026.
- Testar telefone com e sem nono dígito, ausência de correspondência, múltiplos CPFs e credores conflitantes.
- Testar proposta válida no plantão: uma formalização, um registro no administrador, PIX/boleto enviado e etiqueta do Rodrigo, sem Fernanda ou rodízio.
- Testar identidade não confirmada, acordo já existente, data fora de dez dias, parcela abaixo do mínimo, recusa da UME, falha na emissão e entrada duplicada: nenhum acordo duplicado, nenhuma promessa falsa e nenhuma nova tentativa financeira inconclusiva.
- Testar que propostas fora do plantão e fora da PADRÃO mantêm o comportamento anterior.
- Executar os testes do IAGO, a verificação de tipos das funções alteradas e a conferência visual da conversa recuperada no Inbox.

## Detalhes técnicos

- Alterar `supabase/functions/iago-atendimento/index.ts` e criar um auxiliar puro para interpretar propostas do portal, com testes junto aos testes atuais do IAGO.
- Reutilizar `_shared/identidade-ume.ts`, `_shared/iago-acordo-auto.ts`, `_shared/iago-anti-repeticao.ts` e `_shared/etiqueta-portal-avista.ts`; não duplicar regras financeiras.
- Nenhuma tabela nova, cron, polling ou canal Realtime é necessário.
- Não alterar o envio pelo 0202 das confirmações de acordos concluídos diretamente pelo portal; esta correção trata das propostas que chegam como mensagem ao Inbox.
- Impacto de custo: somente as consultas limitadas e chamadas UME já existentes quando uma proposta elegível chega; nenhum processo novo em segundo plano e nenhuma retentativa financeira automática.
