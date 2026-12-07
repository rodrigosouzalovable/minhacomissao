# IAGO nunca deixar mensagem do cliente sem resposta na PADRÃO

## O que vi no caso da Studio Barcelle (Nagila)
- 18:06 campanha enviada; 18:10 chegaram duas respostas automáticas da empresa dela; 18:10 o IAGO perguntou "Consigo falar com a Nagila por este número?".
- 18:13 a cliente tocou em "FALAR COM ATENDENTE". Essa mensagem nunca chegou a ser processada pelo IAGO (não está na lista de entradas tratadas da conversa), e a conversa ficou marcada como "aguardando humano".
- Só às 18:32 o atendente Rodrigo respondeu manualmente.
- Os registros de execução daquele minuto não estão mais disponíveis, então a causa exata da parada ainda precisa ser confirmada (primeiro passo abaixo).

## O que vai mudar
1. **Diagnóstico**: reproduzir o caso em modo simulação (sem enviar nada ao cliente) para registrar em qual trava a mensagem parou, e corrigir essa trava específica.
2. **"Falar com atendente" sempre tem resposta**: na PADRÃO, quando o cliente toca no botão, o IAGO responde na hora ("Olá, tudo bem? Como posso ajudar?") mesmo que a conversa já esteja marcada como "aguardando humano" ou já tenha recebido essa saudação antes; nas mensagens seguintes ele continua atendendo normalmente (regra atual: só se cala se um humano escreveu nos últimos 10 min).
3. **Respostas automáticas não travam a conversa**: mensagens automáticas da empresa do cliente ("não estamos disponíveis", "seja bem-vindo") deixam de marcar a conversa como "aguardando humano" na PADRÃO; o IAGO ignora a automática e responde à próxima mensagem real.
4. **Rede de segurança sem custo novo**: dentro da rotina de follow-up do IAGO que já roda hoje, toda conversa da PADRÃO cuja última mensagem é do cliente, com mais de 3 minutos sem resposta, dentro da janela de 24h, é reenviada ao IAGO uma única vez. Ficam de fora: SAIR, BLOQUEAR CONTATO, "não é o cliente", respostas automáticas e conversas em que um humano respondeu nos últimos 10 min.
5. Responder agora a conversa da Nagila não é necessário: o Rodrigo já respondeu às 18:32.

## Detalhes técnicos
- `iago-atendimento/index.ts`: chamar com `simular` para obter o `skipped`; no bloco `botaoFalarAtendente` remover a dependência de `saudacao_botao_atendente`/`aguardando_humano` quando `atendimentoTotal`; impedir que `ehRespostaAutomatica` grave `aguardando_humano=true` na PADRÃO.
- `iago-followup-tick`: varredura limitada (máx. ~30 conversas por execução, consulta indexada por `folder_id is null`, última entrada > 3 min e < 23h, sem entrada em `entradas_processadas`), reaproveitando o modo `reprocessar` já existente. Nenhum cron novo; custo de IA cresce só pelas respostas que hoje ficam faltando.
- Teste Deno do critério de elegibilidade da varredura (entra/sai: SAIR, bloqueio, humano recente, já processada).
