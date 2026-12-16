# IAGO — encaminhamento silencioso e links oficiais

## Regra
Dúvida não gera aviso ao cliente: Aguardando Humano, sem retomadas automáticas. Atendimento e proposta continuam quando a identidade está confirmada e o atendimento está liberado. Nunca certificar link desconhecido.

## Evidência real
Conversa 86049d0e-4154-404d-93e5-483766b54822: cinco avisos entre 21h59 e 22h01 UTC. O estado posteriormente tinha aguardando_humano=true, mas não tinha a proteção definitiva no contexto. O caminho geral lia o estado antes de reservar e não o relia após a reserva: podia usar contexto anterior à gravação de outra execução. O aviso explícito não passava pelo filtro geral de repetição. Agora o estado é relido após a reserva, o encaminhamento é gravado antes do rodízio e a espera antiga também bloqueia retomadas.

Rodrigo respondeu às 22h12 e enviou áudio às 22h18. Nada nesses registros foi alterado. A etiqueta Aguardando Humano e a resposta humana foram verificadas no Inbox. Duas chamadas à função publicada retornaram HTTP 200, enviadas=0, conferência humana pendente. A contagem de avisos permaneceu cinco, último às 22h01.

## Caminhos lidos e resultado
- Inbox Meta: mostra histórico e etiquetas; nenhum envio automático desta tela foi alterado. Conferido no navegador.
- Inbox UAZAPI (WhatsAppInbox) e emissão manual ConsultaUmeDialog/AcordoUmeApiDialog: não enviam o aviso; continuam passando conversaId e preservando autorização. Lidos, não executados em emissão real.
- Webhook Meta: chama iago-atendimento; plantão usa o auxiliar compartilhado, agora protegido para espera pendente.
- WhatsApp chatbot/UAZAPI e espelho Inbox: chamam o mesmo atendimento e o mesmo auxiliar de plantão. Proteção compartilhada publicada em ambos os consumidores.
- Atendimento: bloqueio de identidade, PIX, formalização, mídia sem leitura e dúvida geral encaminham sem o aviso; a espera é protegida antes de qualquer resposta. Opções e datas continuam nos fluxos determinísticos existentes.
- PIX de repescagem: falha de emissão passa ao humano silenciosamente, sem cair em nova proposta. Caminho imediato legado permanece desligado.
- Follow-up e varredura: ambos leem a espera protegida e não retomam conferências.
- Devolução matinal: só devolve etiquetas e não libera o estado de atendimento; lida, mantida.
- iago_assumir_plantao_padrao: definição atual lida; já protege transferência definitiva. O auxiliar adiciona a proteção para estados antigos com espera/etapa sem marcador, antes da chamada.
- transferir_iago_para_humano_rodizio e iago_finish_message: definições lidas; a primeira não envia ao cliente e a segunda preserva o contexto atual ao concluir a entrada. Mantidas.
- Links: resposta determinística somente com identidade, credor inequívoco, URL exata de boleto registrada como produção e enviada na própria conversa. UME e ODRES CRED têm respostas separadas; portal do escritório, link do cliente desconhecido ou ausência de emissão não recebem certificação.
- API manual de acordo/boleto: lida e mantida; não afetada pelo silêncio do IAGO.

## Verificações
105 testes Deno + 90 Vitest passaram. Deno check passou para atendimento, follow-up, webhook Meta e WhatsApp chatbot. Compilação automática OK. Quatro funções publicadas. Nenhuma emissão, mensagem ou acordo real criado nos testes.

O navegador registrou três HTTP 400 de recursos durante a leitura do histórico; a etiqueta e a resposta humana estavam visíveis e foram verificadas. A reprodução de mídias antigas não foi testada nesta correção. Respostas oficiais sobre links foram exercitadas em testes, sem envio real ao cliente.
