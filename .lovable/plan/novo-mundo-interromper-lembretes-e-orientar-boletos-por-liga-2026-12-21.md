# Novo Mundo: interromper lembretes e orientar boletos por ligação

## Objetivo
Aplicar a orientação do proprietário: o vínculo com a Novo Mundo terminou em 18/12/2026 e não conseguimos mais emitir seus boletos. Nenhum lembrete de pagamento deve ser enviado para acordos Novo Mundo. Pedidos recebidos pelo IAGO devem ser encaminhados exclusivamente ao atendimento telefônico da Novo Mundo.

## O que foi conferido
- A seleção central de credores com cobrança ativa já exclui Novo Mundo; os lembretes automáticos e a repescagem utilizam essa seleção.
- O IAGO ainda possui caminhos que avisam o administrador para emitir boleto manualmente e uma resposta de encerramento que promete verificar com a equipe.
- Há orientações do IAGO que ainda apresentam a Novo Mundo como credor atendido pela empresa.
- Não foi verificado nesta etapa se existem lembretes Novo Mundo pendentes nas filas reais.

## Mudanças
1. **Impedir lembretes Novo Mundo em todos os caminhos de envio.** Verificar lembretes automáticos, preventivos, repescagem, recuperação e envios manuais de lembretes. Manter a exclusão na seleção e validar o credor novamente antes do envio, inclusive para itens já enfileirados.
2. **Verificar pendências existentes.** Conferir as filas reais e cancelar somente lembretes ainda não enviados que estejam comprovadamente vinculados a acordos Novo Mundo. Preservar registros de mensagens já enviadas, acordos, parcelas e pagamentos. Não bloquear uma cobrança UME/Odres apenas porque o mesmo CPF também possui acordo Novo Mundo.
3. **Responder pedidos de boleto sem promessa de emissão.** Usar uma resposta direta e sem chamada de IA para esse encaminhamento, após identificar com segurança que o pedido é da Novo Mundo:

   > Nosso atendimento não emite mais boletos da Novo Mundo, pois nosso vínculo com a empresa foi encerrado. Para solicitar seu boleto para pagamento, entre em contato diretamente com a Novo Mundo, exclusivamente por ligação para o telefone (11) 4020-4055.

4. **Retirar os caminhos antigos desse atendimento.** Não solicitar ao administrador ou ao atendente que gere boleto Novo Mundo; não prometer retorno com boleto; não encaminhar esse pedido ao nosso portal ou WhatsApp. Ajustar as orientações gerais para não afirmar que ainda representamos a Novo Mundo. Se o credor não estiver confirmado, pedir esclarecimento sem presumir que seja Novo Mundo.
5. **Preservar as proteções do IAGO.** Manter autorização por caixa, pausa após atendimento humano, janela Meta, opt-out, bloqueio de contato errado, deduplicação e manutenção do não lido. Não enviar aviso em massa aos clientes antigos: a nova resposta é para pedidos recebidos.

## Verificação
- Testar exclusão de acordos Novo Mundo de lembretes, incluindo pendências anteriores e envios manuais.
- Testar que UME e Odres Cred continuam elegíveis, inclusive com CPF compartilhado com Novo Mundo.
- Testar pedido de boleto Novo Mundo: resposta contém (11) 4020-4055 e ligação exclusivamente, sem emissão, promessa de atendente ou aviso de boleto pendente ao administrador.
- Testar identificação ambígua do credor e proteções de atendimento humano, opt-out e duplicidade.
- Conferir erros de compilação e exercitar os caminhos alterados sem emitir cobranças ou enviar mensagens reais de teste.
- Publicar apenas as rotinas alteradas após validação e informar o resultado da conferência das filas.

## Detalhes técnicos e custo
Reutilizar a classificação compartilhada de credores e as rotinas existentes. Ajustar os caminhos de boleto Novo Mundo em `iago-atendimento` e a resposta compartilhada de encerramento, além das orientações de representação. Não criar cron, polling, canal Realtime ou nova rotina de IA. Não alterar a instância principal de contato dos demais credores nem critérios históricos de comissão. Nenhuma mudança na aplicação ou nas filas será executada antes da aprovação do plano.
