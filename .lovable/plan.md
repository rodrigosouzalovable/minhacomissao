# Remover “última de” das propostas do IAGO

## Objetivo
Fazer com que cada opção de parcelamento enviada pelo IAGO mostre somente a quantidade e o valor principal da parcela, por exemplo: `4x de R$ 738,27`, sem o complemento `(última de R$ 738,29)`.

## Alterações
- Remover o complemento da proposta enviada após “Falar com atendente” ou pedido direto de renegociação.
- Remover o mesmo complemento quando uma proposta anterior for atualizada e reapresentada.
- Retirar essa informação também do resumo de opções fornecido à resposta automática, para que ela não volte a incluí-la ao conversar com o cliente.
- Manter inalterados os cálculos das parcelas, os centavos residuais, o total do acordo, a parcela mínima, o limite de 10x, a escolha do cliente e a confirmação antes da formalização.
- Não alterar a calculadora, o portal, os boletos nem outras telas.

## Validação
- Atualizar os testes que hoje esperam “última de” para confirmar que esse texto não aparece nas opções.
- Conferir uma proposta com diferença de centavos na última parcela, garantindo que os valores e o total usados no acordo continuem corretos mesmo sem essa explicação na lista.
- Executar os testes relacionados ao IAGO e a verificação de compilação.
- Publicar a rotina `iago-atendimento`; não enviar mensagens reais nem criar cobranças durante os testes.

## Detalhes técnicos
- Ajustar a montagem das opções em `supabase/functions/_shared/iago-proposta-atendente.ts`.
- Ajustar a atualização de propostas em `supabase/functions/iago-atendimento/negociacao-condicao.ts`.
- Ajustar os dois resumos de opções em `supabase/functions/iago-atendimento/index.ts`.
- Atualizar os testes correspondentes em `_shared/iago-proposta-atendente.test.ts` e `iago-atendimento/negociacao-condicao_test.ts`, preservando o teste da confirmação final do acordo.
