# Corrigir o atendimento à vista do IAGO

## O que foi confirmado
- Na conversa da Tamires, o IAGO ofereceu R$ 198,00 à vista. Ela escolheu essa opção, perguntou sobre desbloqueio e informou “Hoje” e “Se eu quero pagar todo o valor hoje”.
- O estado guardou `opcao_escolhida: à vista`, mas não guardou a data nem o resumo confirmado. Terminou em `aguardando_humano`, com motivo “Cliente confirmou pagamento à vista para hoje e aguarda chave Pix”.
- As perguntas e retomadas de data em `negociacao-data.ts` usam “primeira parcela” inclusive para pagamento à vista.
- O reconhecimento determinístico de desbloqueio não inclui a expressão exata “vcs já liberam o celular”. A orientação fica depois da condução da negociação e pode perder prioridade quando há escolha no mesmo turno.
- O fechamento exige resumo completo das condições entregue e aceite; essa proteção será preservada.

## Correção proposta
1. **Tratar à vista como pagamento único.** Reconhecer “à vista”, “pagar tudo”, “pagar todo o valor” e variantes inequívocas. Perguntar “Em qual data você consegue pagar o valor à vista?” somente quando ainda faltar a data. Não usar “primeira parcela” nem “parcelas mensais” nesse fluxo.
2. **Preservar a negociação entre mensagens.** Reunir escolha, valor ofertado e data vindos das respostas consecutivas da cliente. “Hoje” seguido de “Mas por que parcela?” e “Se eu quero pagar todo o valor hoje” mantém a escolha à vista e a data; não transforma a reclamação sobre a redação em recusa ou motivo de transferência.
3. **Responder à dúvida antes de retomar.** Reconhecer “pagando agora vocês já liberam o celular?”, inclusive abreviações e flexões. Responder: “Sim, a liberação acontece após a confirmação do pagamento. Mantenha o celular conectado ao Wi-Fi e com o chip inserido.” Não prometer liberação instantânea nem afirmar que já houve pagamento. A pergunta condicional, sozinha, não autoriza emissão.
4. **Conduzir ao PIX sem encaminhamento desnecessário.** Com escolha e data claras, apresentar resumo curto com valor único e vencimento. Após confirmação válida do resumo, efetivar pela API e enviar boleto/PIX pelo fluxo existente. Se um resumo idêntico já estiver entregue e confirmado, não perguntar novamente. Revalidar a última mensagem antes da operação financeira.
5. **Retomar apenas o caso afetado com segurança.** Após a correção, conferir se houve resposta humana, pagamento ou acordo posterior. Como “hoje” foi dito em 22/12 e agora é 23/12, não reaproveitar essa data como autorização para cobrar hoje: responder à cliente e confirmar as condições e a data atual antes de emitir. Não liberar outras conversas que aguardam atendimento humano.

## Limites preservados
- Não cancelar acordos automaticamente.
- Manter validação do CPF, credor, valores oficiais, data dentro do prazo e demais permissões financeiras.
- Não baixar pagamentos pela declaração da cliente.
- Em recusa da API ou emissão/envio inconclusivo, manter encaminhamento e aviso ao proprietário existentes, sem repetir a operação financeira.
- Sem novo agendamento, consultas periódicas ou canais ao vivo.

## Detalhes técnicos
- Ajustar `negociacao-data.ts`, `negociacao-condicao.ts`, o reconhecimento em `_shared/iago.ts` e `_shared/iago-recusa-desbloqueio.ts`, e a ordem de decisão em `iago-atendimento/index.ts`.
- Manter a opção/data/termos pendentes ao responder dúvidas; distinguir pergunta condicional de intenção explícita de pagamento.
- Reutilizar a revalidação e o fechamento existentes, sem alterar regras de preço ou escolher outro modelo de IA.

## Verificação
- Adicionar testes para a sequência completa da Tamires, à vista sem data, à vista hoje, pergunta sobre desbloqueio junto à escolha, abreviação “vcs”, reclamação sobre parcelas, ausência de aceite, recusa verdadeira, pagamento já realizado e mudança de dia.
- Testar que perguntas condicionais e resumos não confirmados não fazem operação financeira; aceite de termos válidos executa uma única vez.
- Executar os testes do atendimento e conferir a compilação. Publicar a rotina corrigida e verificar a retomada nos registros, sem emitir cobrança de teste para a cliente.
