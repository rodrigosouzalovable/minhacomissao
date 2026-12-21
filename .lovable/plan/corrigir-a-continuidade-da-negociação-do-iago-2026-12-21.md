# Corrigir a continuidade da negociação do Iago

## O que foi confirmado
- Os prints mostram que o Iago reconheceu a escolha de 18x e “Hoje para liberar” como primeira parcela em 21/12. Após o cliente confirmar, informou o novo teto de 10x; quando o cliente escolheu 10x, voltou a citar a lista antiga de 4x, 7x, 11x, 14x e 18x.
- A regra atual do Iago permite no máximo 10 parcelas. Não será reaberta a permissão de 18x nem alterado acordo já formalizado.
- A condução de data inclui hoje o prazo máximo na pergunta inicial e em uma retomada, mesmo sem o cliente pedir uma data fora do limite.
- O tratamento de proposta anterior filtra opções acima de 10x, mas não cria uma opção recalculada de 10x quando ela não constava da lista antiga. O fechamento financeiro possui validações próprias de valor, prazo e confirmação.

## Mudanças
1. **Prazo interno, sem anúncio antecipado**
   - Perguntar apenas: “Em qual data você consegue pagar a primeira parcela?”
   - Retirar a data máxima também das retomadas e orientações que possam gerar essa pergunta.
   - Validar internamente de hoje até D+10, inclusive. Explicar o limite de dez dias e a data máxima somente quando o cliente escolher uma data posterior.
   - Para datas passadas ou indefinidas, pedir uma data válida sem anunciar espontaneamente o teto.

2. **Guardar a escolha e a data, sem reiniciar a conversa**
   - Reconhecer “10x”, “10 vezes” e “10 parcelas” como quantidade; “Hoje para liberar” como pagamento hoje.
   - Preservar a última escolha explícita válida e a data na mesma negociação, inclusive após perguntas intermediárias ou correção de uma opção antiga.
   - Não interpretar uma data como quantidade, nem recuperar escolha ou confirmação de outra negociação.
   - Depois de conhecer a quantidade e a data, avançar para confirmação ou fechamento, nunca voltar a perguntar a quantidade sem mudança ou ambiguidade real do cliente.

3. **Resolver ofertas antigas sem contradição**
   - Se pedir 18x, explicar uma vez que o limite atual é 10x; não fechar em 18x nem converter sozinho.
   - Se depois escolher 10x, calcular a condição de 10x pelos dados autorizados e pela mesma regra financeira do fechamento, respeitando parcela mínima e credor. Não exigir que 10x esteja na lista antiga da campanha.
   - Preservar a data válida já informada e apresentar o valor correto da parcela, total e vencimento para uma única confirmação das novas condições.
   - Se não houver dados suficientes ou a condição não for viável, encaminhar para conferência sem inventar valores.

4. **Emitir após o aceite, sem perguntas redundantes**
   - Quando a oferta completa válida já tiver sido apresentada e o cliente confirmar pagar hoje para receber o documento, usar esse aceite contextual sem exigir uma segunda confirmação idêntica.
   - Se só escolheu quantidade e data, mas ainda não recebeu os valores finais, enviar um único resumo para confirmação antes da operação financeira.
   - Na sequência dos prints, a mudança de 18x para 10x exige confirmação dos novos valores. O “Sim” dado para 18x não autoriza um acordo de 10x.
   - Após confirmação válida e atual, formalizar pela API e enviar boleto/PIX; nunca anunciar emissão sem resultado confirmado. Preservar o aviso de falha ao proprietário e o encaminhamento humano existentes, sem repetição financeira automática.

## Verificação e testes
- Antes de atribuir a causa exata da ocorrência a estado persistido, conferir o histórico e o estado dessa conversa, sem enviar mensagens ou alterar o acordo.
- Testar oferta válida → escolha → “Hoje para liberar” → resumo completo quando necessário → “Sim” → fechamento único.
- Testar oferta antiga de 18x → aviso de limite → escolha de 10x → manutenção de hoje → valores recalculados → confirmação → fechamento único, sem ressuscitar a lista antiga.
- Testar D+10 aceito sem anunciar o limite; D+11 recusado com explicação; data passada/ambígua sem data presumida.
- Testar mensagens consecutivas, perguntas intermediárias, mudança de quantidade, recusa, confirmação antiga, parcela mínima e falta de dados.
- Verificar os caminhos de proposta pelo botão, texto livre e retomadas; executar testes e verificações de compilação antes da publicação.
- Não enviar mensagens reais, criar acordos ou gerar cobranças para testar.

## Preservações
Sem novo agendamento, consultas periódicas ou consumo de IA adicional por iniciativa própria. Preservar autenticação, permissões por caixa, pausa após atendimento humano, janela Meta, não lidas, bloqueios, deduplicação, acordos existentes e regras específicas do portal e da calculadora assistida.

## Detalhes técnicos
- Ajustar `iago-atendimento/negociacao-data.ts`, sua integração em `iago-atendimento/index.ts` e as instruções de continuidade.
- Revisar o estado de escolha/data e o contexto enviado à geração de resposta, evitando influência de histórico financeiro obsoleto.
- Revisar `_shared/limite-negociacao.ts`, `_shared/iago-proposta-atendente.ts` e `_shared/iago-acordo-auto.ts` para produzir uma condição atual de 10x somente com principal comprovado, usando os mesmos cálculos e validações do fechamento.
- Cobrir as regras em testes puros de data, escolha e plano financeiro, mais teste de integração da sequência sem chamar a API financeira real.
