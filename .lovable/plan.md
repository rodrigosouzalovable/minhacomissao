# Reconhecer relatos de aparelho bloqueado no atendimento do Iago

## Objetivo
Responder à mensagem do cliente sobre o aparelho voltar à tela inicial e só permitir conexão ao Wi-Fi, explicando a relação entre bloqueio por inadimplência e pagamento confirmado, sem reiniciar uma negociação encerrada.

## O que foi verificado
- No print, a cliente descreve tela inicial de configuração, conexão ao Wi-Fi sem avançar e impossibilidade de usar o aparelho após a negociação não prosseguir por falta de uma data válida.
- A regra atual reconhece palavras como “desbloquear” e “telefone bloqueado”, mas não esse relato indireto.
- A orientação existente já exige pagamento confirmado, Wi-Fi conectado e chip inserido.
- A resposta de desbloqueio hoje pode ser combinada com outras mensagens e retomadas da negociação; isso precisa ser controlado neste caso.

## Alterações
1. Ampliar o reconhecimento para combinações de sintomas: tela inicial/configuração + só Wi-Fi/sem avançar/sem conseguir usar. Não classificar menções isoladas a Wi-Fi, tela inicial ou defeito como bloqueio por inadimplência.
2. No atendimento Odres Cred, responder diretamente ao relato, mesmo depois de encerrar a tentativa de negociação. Usar contexto de parcelas pendentes para explicar a causa; sem confirmação suficiente, apresentar o bloqueio como possibilidade, não diagnóstico certo.
3. Manter uma resposta cordial e objetiva, sem transferência desnecessária, sem repetir a pergunta de data e sem interpretar a reclamação como autorização para acordo, boleto ou PIX.

### Mensagem proposta
“Entendo. Pelo que você descreveu, o aparelho pode estar com o bloqueio por falta de pagamento das parcelas. Para liberar esse tipo de bloqueio, é necessário realizar o pagamento e aguardar a confirmação. Mantenha o celular conectado ao Wi-Fi e com o chip inserido para receber a liberação. Quando conseguir pagar, você pode consultar as condições pelo nosso portal de negociação ou falar com nosso atendimento no (62) 98181-0202.”

Quando o bloqueio por inadimplência estiver confirmado no contexto autorizado, substituir “pode estar” por “está”. Não prometer que o pagamento corrige qualquer defeito técnico.

## Proteções preservadas
- Prazo de dez dias para a primeira parcela e limite de 10x, sem formalizar sem confirmação.
- Janela Meta, pausa após atendimento humano, autorização por caixa, opt-out, contatos errados, deduplicação e não lidas.
- Sem campanha, envio em massa, novo agendamento, consulta recorrente ou mudança de modelo de IA.
- Não enviar uma resposta real à cliente durante a validação.

## Detalhes técnicos
- Ampliar as regras puras em `supabase/functions/_shared/iago-recusa-desbloqueio.ts` e os testes adjacentes.
- Ajustar a aplicação em `iago-atendimento/index.ts` para priorizar a orientação e impedir retomada de data após encerramento.
- Conferir os consumidores da regra e qualquer caminho de retomada afetado; preservar os demais fluxos.

## Validação
- Testar a frase completa do print e variações de tela de configuração/Wi-Fi sem uso.
- Testar perguntas explícitas de desbloqueio, defeitos genéricos e menções comuns a Wi-Fi que não devem disparar a orientação.
- Testar atendimento Odres com e sem confirmação suficiente de inadimplência, além de outros credores.
- Testar relato após encerramento por data fora do limite, sem novo aceite, cobrança ou perguntas repetidas.
- Executar os testes do Iago e verificações de compilação; publicar somente a rotina alterada após aprovação.
