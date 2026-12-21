# Aviso na última hora da janela Meta

## Objetivo

Substituir o aviso enviado após uma hora sem resposta por um aviso enviado na última hora da janela de 24 horas da Meta, usando exatamente este texto:

“Caso você precise resolver pendências ou solicitar seu boleto de forma imediata, acesse nosso portal de negociação ou nos chame no (62) 98181-0202, nosso canal oficial para atendimento ao cliente. Estamos à disposição!”

## Comportamento esperado

- Considerar a janela a partir da última mensagem recebida do cliente, como já ocorre no Inbox Meta.
- Selecionar a conversa somente quando faltarem até 60 minutos para o fechamento, ou seja, entre 23 e 24 horas desde a última mensagem do cliente.
- Enviar na primeira passagem do ciclo existente dentro dessa faixa; o horário poderá variar alguns minutos conforme o agendamento atual.
- Interromper imediatamente o envio antigo de “mais de uma hora sem resposta”.
- Manter o alcance atual: somente caixa Padrão, conversas não arquivadas e não lidas, sem resposta posterior à mensagem do cliente e dentro do horário já autorizado de 08h às 19h BRT.
- Preservar “Aguardando Humano”, etiquetas, responsável e indicação de não lida.
- Manter os bloqueios de opt-out, supressão, número errado, falecimento, pagamento informado, CPF bloqueado, parceiros e instâncias inelegíveis.
- Manter uma única reserva permanente por conversa, sem nova tentativa automática quando a entrega ficar incerta.
- Não adicionar link ou qualquer trecho ao texto fornecido.
- Reutilizar o ciclo atual, sem novo agendamento, IA, campanha emergencial ou alteração nas retomadas comerciais existentes.

## Implementação

1. Atualizar a seleção no banco para substituir a condição “mensagem recebida há mais de 60 minutos” pela faixa “mensagem recebida entre 23 e 24 horas”, preservando todos os demais filtros e a reserva atômica.
2. Atualizar a validação feita novamente antes do envio, impedindo a mensagem caso o cliente responda, um atendente ou automação responda, a conversa seja dispensada ou a janela feche durante a reserva.
3. Substituir o texto fixo pelo novo conteúdo e atualizar os comentários técnicos que ainda descrevem o aviso antigo.
4. Aplicar uma migração apenas para substituir as funções de elegibilidade e reserva; não será necessário criar tabela nem alterar os registros de avisos já enviados.
5. Publicar a rotina existente do IAGO e atualizar a memória da regra para registrar o novo horário e texto.

## Detalhes técnicos

- Alterar `scripts/iago-aviso-espera.sql` e criar a migração incremental seguinte em `drizzle/migrations`.
- Ajustar `TEXTO_AVISO_ESPERA` e `elegivelAvisoEspera` em `supabase/functions/iago-followup-tick/aviso-espera.ts`.
- Manter `avisarEspera`, a reserva em `iago_avisos_espera` e a chamada já existente em `iago-followup-tick`.
- Não alterar telas, cálculo visual da janela no Inbox ou o conteúdo das retomadas de 2h, 12h e 23h.

## Verificação

- Atualizar os testes Deno e PGlite para comprovar: antes de 23 horas não envia; entre 23 e 24 horas envia; com 24 horas ou mais não envia; nova resposta ou saída posterior cancela; proteções e reserva única continuam válidas.
- Confirmar que o texto enviado é exatamente o aprovado.
- Rodar os testes relacionados, verificar a compilação e os tipos da função.
- Conferir a seleção real de elegíveis sem disparar mensagens e validar a função publicada com envios simulados ou desativados; nenhum cliente receberá mensagem de teste.
