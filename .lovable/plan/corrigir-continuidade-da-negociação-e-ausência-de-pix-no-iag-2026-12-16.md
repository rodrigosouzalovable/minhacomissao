# Corrigir continuidade da negociação e ausência de PIX no IAGO

## O que foi confirmado

### Primeira conversa: sábado e repetição de perguntas
- Na conversa da primeira imagem, o cliente informou “vou pagar no sábado” às 17h04 de 16/12. O IAGO respondeu corretamente “sábado (19/12)”.
- Depois de o cliente escolher 3x, o IAGO voltou a perguntar a data. A leitura atual considera somente entradas posteriores à última saída da empresa; assim, a data informada antes da apresentação das opções ficou fora do turno seguinte.
- “Sábado” foi novamente reconhecido às 17h10. A resposta posterior “191226” não é aceita pelo leitor atual, que voltou a pedir a data.
- O cliente confirmou “Sim” às 17h13, mas o estado terminou em atendimento humano, com CPF vazio. Rodrigo enviou o boleto às 18h08; essa conversa não deve receber outro boleto automaticamente.

### Segunda conversa: confirmação sem PIX
- O cliente escolheu 9x, informou 18/12/2026 e confirmou “Sim” às 18h26.
- Os registros mostram identidade CPF+telefone não confirmada, seguida de encaminhamento humano com zero mensagens enviadas. Não há lançamento de acordo nem registro de fechamento pela API para esse CPF no período consultado.
- O telefone da conversa é diferente do telefone da carteira e da consulta oficial armazenada. A trava de identidade deve permanecer; não há evidência suficiente para autorizar o PIX nesse número.
- O caminho de negociação ainda aproveitou a proposta do histórico mesmo após remover o CPF por falta de confirmação. Ao aceitar as condições, não entrou no fechamento financeiro porque o CPF estava vazio, e encaminhou sem explicar ao cliente.
- Também foi confirmado um erro adicional: o número isolado “9”, escolhido como parcelamento, foi interpretado como dia do mês pelo leitor de datas, provocando um aviso de prazo indevido.

## Mudanças propostas, em ordem

### 1. Preservar a data escolhida durante a mesma negociação
- Guardar a data explicitamente informada pelo cliente como parte da negociação em andamento, inclusive quando ele informa a data antes de escolher as parcelas.
- Usar o histórico recente e limitado apenas para recuperar escolhas dessa negociação, com origem na mensagem do cliente; nunca usar uma data inventada na resposta do IAGO.
- Uma nova data, recusa ou declaração de pagamento prevalece sobre a escolha anterior. Encerramento, nova negociação ou atendimento humano invalidam o reaproveitamento indevido de contexto.
- Em quarta-feira 16/12/2026, “sábado” significa 19/12/2026. Depois de “3x”, apresentar o resumo com essa data, sem perguntar novamente.

### 2. Separar parcelamento, data e confirmação
- Tratar “9” como parcelamento quando o cliente está escolhendo entre opções apresentadas, não como dia 9.
- Aceitar datas compactas válidas, como “191226” e “19122026”, em contexto de escolha de data; rejeitar datas impossíveis.
- Manter a exigência de confirmação das condições: informar ou repetir a data não equivale automaticamente a autorizar o acordo.
- Preservar primeira parcela entre hoje e D+10, inclusive. Mudança de data ou de parcelas exige novo resumo e confirmação.

### 3. Não prometer formalização quando a identidade estiver bloqueada
- Fazer a decisão de negociação respeitar a mesma autorização de identidade usada na consulta e no fechamento.
- Sem vínculo confirmado, não apresentar dados de dívida do histórico nem pedir confirmação para uma formalização que está bloqueada.
- Explicar de forma neutra que é necessária conferência do cadastro, sem revelar dívida de outra pessoa, e encaminhar para um atendente da própria caixa com motivo claro.
- Com identidade confirmada, “Sim” após o resumo deve seguir para o fechamento e envio do PIX da data acordada. Em recusa ou falha, explicar o impedimento e encaminhar, nunca deixar o cliente sem resposta.
- Não repetir automaticamente pedidos financeiros quando houver aceitação incerta pela UME; conferir os registros antes de qualquer retomada.

### 4. Conferir os dois casos sem duplicar atendimento
- Preservar o boleto já enviado por Rodrigo na primeira conversa.
- Na segunda, reavaliar o estado e os registros mais recentes antes de agir. Só retomar a emissão se existir confirmação oficial/manual do vínculo e não houver atendimento ou acordo posterior; caso contrário, manter a conferência humana com aviso ao cliente.
- Não corrigir CPF, confirmar identidade ou registrar acordo com base apenas no nome exibido ou no telefone de enriquecimento.

## Validação
- Testar a sequência real: “vou pagar sábado” → apresentação das opções → “3x” → resumo 19/12 → “Sim”.
- Testar “Ok” e “Sábado” em mensagens consecutivas, datas compactas e data modificada após o resumo.
- Testar “9” como opção, sem virar data; confirmação sem resumo não fecha.
- Testar D+10 permitido e D+11 bloqueado, pagamento já informado e pausa após atendimento humano.
- Testar identidade confirmada levando ao fechamento com a data exata, e identidade ausente impedindo consulta/fechamento com resposta e encaminhamento explícitos.
- Conferir compilação, publicar a função afetada e validar o estado no Inbox, sem criar acordos ou emitir PIX reais nos testes.

## Escopo e custo
- Reutilizar o estado da conversa e as consultas limitadas existentes, sem novo cron, polling, tabela pesada ou aumento da instância.
- Manter caixas personalizadas, parceiros, plantão, bloqueios de contato errado e proteção de identidade intactos.

## Detalhes técnicos
- Ajustar a continuidade em `iago-atendimento/index.ts` e a decisão em `negociacao-data.ts`, sem ampliar indiscriminadamente `entradasTurnoPix` para outros fluxos.
- Tornar a leitura em `pix-data.ts` sensível ao contexto de parcelamento/data onde necessário.
- Acrescentar testes de decisão e de integração da autorização com o fechamento; os testes devem verificar chamadas financeiras e mensagens, não apenas o texto do resumo.
- Usar as travas de mensagem e a revalidação de confirmação já existentes antes do POST financeiro.
